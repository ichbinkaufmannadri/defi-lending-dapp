const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("LendingPool: independent loans", function () {
  let pool, loanNFT, owner, lender, borrower;

  beforeEach(async function () {
    [owner, lender, borrower] = await ethers.getSigners();
    const LendingPool = await ethers.getContractFactory("LendingPool");
    pool = await LendingPool.deploy();
    await pool.waitForDeployment();
    loanNFT = await ethers.getContractAt("LoanPositionNFT", await pool.loanPositionNFT());

    await pool.connect(lender).supply({ value: ethers.parseEther("100") });
    await pool.connect(borrower).depositCollateralEth({ value: ethers.parseEther("20") }); // plenty of room
  });

  it("lets a single borrower hold several open loans at once", async function () {
    await pool.connect(borrower).borrow(ethers.parseEther("1"));
    await pool.connect(borrower).borrow(ethers.parseEther("2"));
    await pool.connect(borrower).borrow(ethers.parseEther("3"));

    expect(await loanNFT.balanceOf(borrower.address)).to.equal(3n);
    const ids = await pool.getUserLoanIds(borrower.address);
    expect(ids).to.have.lengthOf(3);

    const total = await pool._accountTotalDebt(borrower.address);
    expect(total).to.be.closeTo(ethers.parseEther("6"), ethers.parseEther("0.0001"));
  });

  it("tracks each loan's debt independently as interest accrues", async function () {
    await pool.connect(borrower).borrow(ethers.parseEther("5"));
    await time.increase(365 * 24 * 60 * 60);
    await pool.accrueInterest();

    // a second loan opened AFTER interest already grew the borrowIndex
    await pool.connect(borrower).borrow(ethers.parseEther("5"));

    const ids = await pool.getUserLoanIds(borrower.address);
    const debt1 = await pool.currentLoanDebt(ids[0]);
    const debt2 = await pool.currentLoanDebt(ids[1]);

    expect(debt1).to.be.gt(ethers.parseEther("5")); // first loan has accrued interest
    expect(debt2).to.equal(ethers.parseEther("5")); // second loan is brand new, no interest yet
  });

  it("lets one loan be repaid in full while another stays open", async function () {
    await pool.connect(borrower).borrow(ethers.parseEther("1"));
    await pool.connect(borrower).borrow(ethers.parseEther("2"));
    const ids = await pool.getUserLoanIds(borrower.address);

    await pool.connect(borrower).repay(ids[0], { value: ethers.parseEther("1.001") });

    expect(await pool.currentLoanDebt(ids[0])).to.equal(0n);
    expect(await pool.currentLoanDebt(ids[1])).to.be.closeTo(ethers.parseEther("2"), ethers.parseEther("0.0001"));

    const remainingIds = await pool.getUserLoanIds(borrower.address);
    expect(remainingIds).to.have.lengthOf(1);
    expect(remainingIds[0]).to.equal(ids[1]);

    await expect(loanNFT.ownerOf(ids[0])).to.be.reverted; // closed loan's NFT is burned
    expect(await loanNFT.ownerOf(ids[1])).to.equal(borrower.address); // still open
  });

  it("lets anyone repay anyone else's loan (permissionless repayment)", async function () {
    await pool.connect(borrower).borrow(ethers.parseEther("1"));
    const [id] = await pool.getUserLoanIds(borrower.address);

    // owner (a totally unrelated account) pays down borrower's loan
    await expect(pool.connect(owner).repay(id, { value: ethers.parseEther("1.001") })).to.not.be.reverted;
    expect(await pool.currentLoanDebt(id)).to.equal(0n);
  });

  it("borrowing power is the sum across all open loans, not per-loan", async function () {
    // 20 ETH collateral * 75% LTV = 15 ETH total borrow power
    await pool.connect(borrower).borrow(ethers.parseEther("10"));
    await pool.connect(borrower).borrow(ethers.parseEther("4.99"));
    await expect(pool.connect(borrower).borrow(ethers.parseEther("0.02"))).to.be.revertedWith(
      "borrow: exceeds LTV limit"
    );
  });
});

describe("LendingPool: position NFT transferability rules", function () {
  let pool, collateralNFT, loanNFT, owner, lender, borrowerA, borrowerB;

  beforeEach(async function () {
    [owner, lender, borrowerA, borrowerB] = await ethers.getSigners();
    const LendingPool = await ethers.getContractFactory("LendingPool");
    pool = await LendingPool.deploy();
    await pool.waitForDeployment();
    collateralNFT = await ethers.getContractAt("CollateralPositionNFT", await pool.collateralPositionNFT());
    loanNFT = await ethers.getContractAt("LoanPositionNFT", await pool.loanPositionNFT());

    await pool.connect(lender).supply({ value: ethers.parseEther("50") });
  });

  it("blocks transferring a CollateralPositionNFT", async function () {
    await pool.connect(borrowerA).depositCollateralEth({ value: ethers.parseEther("1") });
    const tokenId = await pool.collateralPositionId(borrowerA.address, ethers.ZeroAddress);

    await expect(
      collateralNFT.connect(borrowerA).transferFrom(borrowerA.address, borrowerB.address, tokenId)
    ).to.be.revertedWith("CollateralPositionNFT: non-transferable");
  });

  it("allows transferring a LoanPositionNFT, but never changes whose collateral is at risk", async function () {
    await pool.connect(borrowerA).depositCollateralEth({ value: ethers.parseEther("10") });
    await pool.connect(borrowerA).borrow(ethers.parseEther("1"));
    const [loanId] = await pool.getUserLoanIds(borrowerA.address);

    // borrowerA transfers the loan NFT to borrowerB
    await loanNFT.connect(borrowerA).transferFrom(borrowerA.address, borrowerB.address, loanId);
    expect(await loanNFT.ownerOf(loanId)).to.equal(borrowerB.address);

    // the debt is still tracked against borrowerA's collateral, not borrowerB's
    expect(await pool._accountTotalDebt(borrowerA.address)).to.equal(ethers.parseEther("1"));
    expect(await pool._accountTotalDebt(borrowerB.address)).to.equal(0n);

    // borrowerB (now holding the NFT) has zero collateral, but liquidation
    // still correctly targets borrowerA's health factor, not borrowerB's
    const healthA = await pool.healthFactor(borrowerA.address);
    expect(healthA).to.be.gt(ethers.parseEther("1")); // borrowerA is healthy, has the collateral

    // borrowerB still can't be liquidated for a loan they don't actually carry risk for
    const healthB = await pool.healthFactor(borrowerB.address);
    expect(healthB).to.equal(ethers.MaxUint256); // no debt attributed to borrowerB at all
  });
});
