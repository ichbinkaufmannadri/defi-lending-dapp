const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("LendingPool: multi-collateral", function () {
  let pool, collateralNFT, mockToken, mockFeed, owner, user;

  beforeEach(async function () {
    [owner, user] = await ethers.getSigners();
    const LendingPool = await ethers.getContractFactory("LendingPool");
    pool = await LendingPool.deploy();
    await pool.waitForDeployment();
    collateralNFT = await ethers.getContractAt("CollateralPositionNFT", await pool.collateralPositionNFT());

    const MockERC20 = await ethers.getContractFactory("MockERC20");
    mockToken = await MockERC20.deploy("Test USD", "tUSD", 6); // 6 decimals, like real USDC
    await mockToken.waitForDeployment();

    const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
    mockFeed = await MockPriceFeed.deploy(ethers.parseEther("0.0003")); // 1 tUSD = 0.0003 ETH
    await mockFeed.waitForDeployment();

    await mockToken.connect(user).faucet(ethers.parseUnits("10000", 6));
  });

  it("lists ETH as collateral by default, with no action needed", async function () {
    const cfg = await pool.collateralConfigs(ethers.ZeroAddress);
    expect(cfg.listed).to.equal(true);
    expect(cfg.ltvBps).to.equal(7500n);
  });

  it("rejects depositing an unlisted ERC20 as collateral", async function () {
    await mockToken.connect(user).approve(pool.target, ethers.parseUnits("100", 6));
    await expect(
      pool.connect(user).depositCollateralToken(mockToken.target, ethers.parseUnits("100", 6))
    ).to.be.revertedWith("collateral: not listed");
  });

  it("lets the owner list an ERC20 as collateral with its own risk params", async function () {
    await pool.connect(owner).listCollateral(mockToken.target, mockFeed.target, 6, 7000, 7500, 800);
    const cfg = await pool.collateralConfigs(mockToken.target);
    expect(cfg.listed).to.equal(true);
    expect(cfg.ltvBps).to.equal(7000n);
    expect(cfg.liquidationBonusBps).to.equal(800n);
  });

  it("mints a CollateralPositionNFT on first deposit of a new asset, and renews it on later deposits", async function () {
    await pool.connect(owner).listCollateral(mockToken.target, mockFeed.target, 6, 7000, 7500, 800);
    await mockToken.connect(user).approve(pool.target, ethers.parseUnits("1000", 6));

    await pool.connect(user).depositCollateralToken(mockToken.target, ethers.parseUnits("100", 6));
    expect(await collateralNFT.balanceOf(user.address)).to.equal(1n); // one NFT so far
    const tokenId = await pool.collateralPositionId(user.address, mockToken.target);
    expect(await collateralNFT.ownerOf(tokenId)).to.equal(user.address);

    // depositing more of the SAME asset must NOT mint a second NFT
    await pool.connect(user).depositCollateralToken(mockToken.target, ethers.parseUnits("50", 6));
    expect(await collateralNFT.balanceOf(user.address)).to.equal(1n); // still just one
    expect(await pool.collateralAmount(user.address, mockToken.target)).to.equal(ethers.parseUnits("150", 6));
  });

  it("mints a separate NFT per distinct collateral asset for the same user", async function () {
    await pool.connect(owner).listCollateral(mockToken.target, mockFeed.target, 6, 7000, 7500, 800);
    await mockToken.connect(user).approve(pool.target, ethers.parseUnits("100", 6));

    await pool.connect(user).depositCollateralEth({ value: ethers.parseEther("1") }); // ETH position
    await pool.connect(user).depositCollateralToken(mockToken.target, ethers.parseUnits("100", 6)); // tUSD position

    expect(await collateralNFT.balanceOf(user.address)).to.equal(2n);
    const tokens = await pool.getUserCollateralTokens(user.address);
    expect(tokens).to.have.lengthOf(2);
  });

  it("correctly converts ERC20 collateral value to ETH terms via the price feed, accounting for decimals", async function () {
    await pool.connect(owner).listCollateral(mockToken.target, mockFeed.target, 6, 7000, 7500, 800);
    await mockToken.connect(user).approve(pool.target, ethers.parseUnits("1000", 6));
    await pool.connect(user).depositCollateralToken(mockToken.target, ethers.parseUnits("1000", 6));

    // 1000 tUSD * 0.0003 ETH/tUSD = 0.3 ETH
    const valueEth = await pool.collateralValueInEth(user.address, mockToken.target);
    expect(valueEth).to.equal(ethers.parseEther("0.3"));
  });

  it("lets a borrower combine ETH and ERC20 collateral for borrowing power", async function () {
    await pool.connect(owner).listCollateral(mockToken.target, mockFeed.target, 6, 7000, 7500, 800);
    await mockToken.connect(user).approve(pool.target, ethers.parseUnits("10000", 6));

    // 2 ETH collateral (LTV 75%) + 1000 tUSD (= 0.3 ETH value, LTV 70%)
    await pool.connect(owner).supply({ value: ethers.parseEther("10") });
    await pool.connect(user).depositCollateralEth({ value: ethers.parseEther("2") });
    await pool.connect(user).depositCollateralToken(mockToken.target, ethers.parseUnits("1000", 6));

    // borrow power = 2*0.75 + 0.3*0.70 = 1.5 + 0.21 = 1.71 ETH
    const summary = await pool.getAccountSummary(user.address);
    expect(summary.borrowPowerEth).to.equal(ethers.parseEther("1.71"));

    await expect(pool.connect(user).borrow(ethers.parseEther("1.71"))).to.not.be.reverted;
    await expect(pool.connect(user).borrow(ethers.parseEther("0.01"))).to.be.revertedWith("borrow: exceeds LTV limit");
  });
});
