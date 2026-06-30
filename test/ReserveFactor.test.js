const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("LendingPool reserve factor (platform fee)", function () {
  let pool, owner, lender, borrower;

  beforeEach(async function () {
    [owner, lender, borrower] = await ethers.getSigners();
    const LendingPool = await ethers.getContractFactory("LendingPool");
    pool = await LendingPool.deploy();
    await pool.waitForDeployment();
  });

  it("defaults to a 10% reserve factor", async function () {
    expect(await pool.reserveFactorBps()).to.equal(1000n);
  });

  it("splits accrued interest 90/10 between suppliers and the protocol", async function () {
    await pool.connect(lender).supply({ value: ethers.parseEther("5") });
    await pool.connect(borrower).depositCollateralEth({ value: ethers.parseEther("10") });
    await pool.connect(borrower).borrow(ethers.parseEther("3"));

    await time.increase(5 * 365 * 24 * 60 * 60);
    await pool.accrueInterest();

    const totalBorrows = await pool.totalBorrows();
    const interestAccumulated = totalBorrows - ethers.parseEther("3");
    const expectedReserveCut = (interestAccumulated * 1000n) / 10000n;

    expect(await pool.totalReserves()).to.equal(expectedReserveCut);
    expect(expectedReserveCut).to.be.gt(0n);
  });

  it("does not let withdrawing reserves dilute supplier funds", async function () {
    await pool.connect(lender).supply({ value: ethers.parseEther("5") });
    await pool.connect(borrower).depositCollateralEth({ value: ethers.parseEther("10") });
    await pool.connect(borrower).borrow(ethers.parseEther("3"));

    await time.increase(5 * 365 * 24 * 60 * 60);
    await pool.accrueInterest();

    const [loanId] = await pool.getUserLoanIds(borrower.address);
    const debt = await pool.currentLoanDebt(loanId);
    await pool.connect(borrower).repay(loanId, { value: debt + ethers.parseEther("0.01") });

    const lenderClaimBefore = await pool.exchangeRateStored();
    const reserves = await pool.totalReserves();
    expect(reserves).to.be.gt(0n);

    await pool.connect(owner).withdrawReserves(owner.address, reserves);

    const lenderClaimAfter = await pool.exchangeRateStored();
    expect(lenderClaimAfter).to.equal(lenderClaimBefore);
    expect(await pool.totalReserves()).to.equal(0n);
  });

  it("caps reserve withdrawals at both totalReserves and totalCash", async function () {
    await pool.connect(lender).supply({ value: ethers.parseEther("5") });
    await pool.connect(borrower).depositCollateralEth({ value: ethers.parseEther("10") });
    await pool.connect(borrower).borrow(ethers.parseEther("4.9")); // leaves only 0.1 ETH idle cash

    await time.increase(5 * 365 * 24 * 60 * 60);
    await pool.accrueInterest();

    const reserves = await pool.totalReserves();
    const cash = await pool.totalCash();
    expect(reserves).to.be.gt(cash);
    await expect(pool.connect(owner).withdrawReserves(owner.address, reserves)).to.be.revertedWith(
      "withdrawReserves: insufficient pool liquidity"
    );

    await expect(
      pool.connect(owner).withdrawReserves(owner.address, ethers.parseEther("1000"))
    ).to.be.revertedWith("withdrawReserves: exceeds reserves");
  });

  it("only allows the owner to withdraw reserves or change the reserve factor", async function () {
    await expect(
      pool.connect(lender).withdrawReserves(lender.address, 1n)
    ).to.be.revertedWithCustomError(pool, "OwnableUnauthorizedAccount");

    await expect(pool.connect(lender).setReserveFactor(2000)).to.be.revertedWithCustomError(
      pool,
      "OwnableUnauthorizedAccount"
    );
  });

  it("caps the reserve factor at 50%", async function () {
    await expect(pool.connect(owner).setReserveFactor(5001)).to.be.revertedWith("reserve factor too high");
    await expect(pool.connect(owner).setReserveFactor(5000)).to.not.be.reverted;
  });
});
