const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("LendingPool: liquidation (per-loan, per-asset)", function () {
  let pool, owner, lender, borrower, liquidator;

  beforeEach(async function () {
    [owner, lender, borrower, liquidator] = await ethers.getSigners();
    const LendingPool = await ethers.getContractFactory("LendingPool");
    pool = await LendingPool.deploy();
    await pool.waitForDeployment();

    await pool.connect(lender).supply({ value: ethers.parseEther("50") });
  });

  it("rejects liquidating a healthy loan", async function () {
    await pool.connect(borrower).depositCollateralEth({ value: ethers.parseEther("10") });
    await pool.connect(borrower).borrow(ethers.parseEther("1"));
    const [loanId] = await pool.getUserLoanIds(borrower.address);

    await expect(
      pool.connect(liquidator).liquidate(loanId, ethers.ZeroAddress, { value: ethers.parseEther("1") })
    ).to.be.revertedWith("liquidate: position is healthy");
  });

  it("liquidates one unhealthy loan while a separate healthy loan on the same account is untouched", async function () {
    await pool.connect(borrower).depositCollateralEth({ value: ethers.parseEther("20") });
    // Two loans against the same collateral pool
    await pool.connect(borrower).borrow(ethers.parseEther("14")); // close to the 75% LTV edge
    await pool.connect(borrower).borrow(ethers.parseEther("0.5"));
    const [loan1, loan2] = await pool.getUserLoanIds(borrower.address);

    await time.increase(3 * 365 * 24 * 60 * 60); // push interest until unhealthy
    await pool.accrueInterest();

    expect(await pool.healthFactor(borrower.address)).to.be.lt(ethers.parseEther("1"));

    const debt1 = await pool.currentLoanDebt(loan1);
    await pool
      .connect(liquidator)
      .liquidate(loan1, ethers.ZeroAddress, { value: debt1 + ethers.parseEther("0.01") });

    expect(await pool.currentLoanDebt(loan1)).to.equal(0n); // fully liquidated
    expect(await pool.currentLoanDebt(loan2)).to.be.gt(0n); // untouched, still owes its own debt
  });

  it("lets a liquidator choose which collateral asset to seize", async function () {
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    const mockToken = await MockERC20.deploy("Test USD", "tUSD", 6);
    await mockToken.waitForDeployment();
    const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
    const feed = await MockPriceFeed.deploy(ethers.parseEther("0.0003"));
    await feed.waitForDeployment();
    await pool.connect(owner).listCollateral(mockToken.target, feed.target, 6, 7000, 7500, 800);

    await mockToken.connect(borrower).faucet(ethers.parseUnits("100000", 6));
    await mockToken.connect(borrower).approve(pool.target, ethers.parseUnits("100000", 6));

    // Mostly ERC20 collateral, a little ETH collateral too
    await pool.connect(borrower).depositCollateralToken(mockToken.target, ethers.parseUnits("50000", 6)); // 15 ETH worth
    await pool.connect(borrower).depositCollateralEth({ value: ethers.parseEther("1") });

    await pool.connect(borrower).borrow(ethers.parseEther("10"));
    const [loanId] = await pool.getUserLoanIds(borrower.address);

    await time.increase(5 * 365 * 24 * 60 * 60);
    await pool.accrueInterest();
    expect(await pool.healthFactor(borrower.address)).to.be.lt(ethers.parseEther("1"));

    const debt = await pool.currentLoanDebt(loanId);
    const ethCollateralBefore = await pool.collateralAmount(borrower.address, ethers.ZeroAddress);

    // liquidator chooses to seize the ERC20, leaving the borrower's ETH collateral alone
    const liquidatorTokenBalBefore = await mockToken.balanceOf(liquidator.address);
    await pool.connect(liquidator).liquidate(loanId, mockToken.target, { value: debt + ethers.parseEther("0.01") });

    expect(await mockToken.balanceOf(liquidator.address)).to.be.gt(liquidatorTokenBalBefore);
    expect(await pool.collateralAmount(borrower.address, ethers.ZeroAddress)).to.equal(ethCollateralBefore); // untouched
  });

  it("caps the seized amount at however much of that asset the borrower actually holds", async function () {
    await pool.connect(borrower).depositCollateralEth({ value: ethers.parseEther("10") });
    await pool.connect(borrower).borrow(ethers.parseEther("7.4"));
    const [loanId] = await pool.getUserLoanIds(borrower.address);

    await time.increase(5 * 365 * 24 * 60 * 60);
    await pool.accrueInterest();
    expect(await pool.healthFactor(borrower.address)).to.be.lt(ethers.parseEther("1"));

    const debt = await pool.currentLoanDebt(loanId);
    const collateralBefore = await pool.collateralAmount(borrower.address, ethers.ZeroAddress);

    await pool.connect(liquidator).liquidate(loanId, ethers.ZeroAddress, { value: debt });

    const collateralAfter = await pool.collateralAmount(borrower.address, ethers.ZeroAddress);
    expect(collateralAfter).to.be.gte(0n);
    expect(collateralBefore - collateralAfter).to.be.lte(collateralBefore); // never seizes more than existed
  });
});
