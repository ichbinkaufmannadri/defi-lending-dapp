const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("LendingPool: supply & withdraw (NFT positions)", function () {
  let pool, supplyNFT, owner, lender1, lender2, borrower;

  beforeEach(async function () {
    [owner, lender1, lender2, borrower] = await ethers.getSigners();
    const LendingPool = await ethers.getContractFactory("LendingPool");
    pool = await LendingPool.deploy();
    await pool.waitForDeployment();
    supplyNFT = await ethers.getContractAt("SupplyPositionNFT", await pool.supplyPositionNFT());
  });

  it("mints a SupplyPositionNFT to the supplier on supply()", async function () {
    const tx = await pool.connect(lender1).supply({ value: ethers.parseEther("5") });
    const receipt = await tx.wait();
    const event = receipt.logs.map((l) => {
      try {
        return pool.interface.parseLog(l);
      } catch {
        return null;
      }
    }).find((e) => e && e.name === "Supplied");

    const tokenId = event.args.tokenId;
    expect(await supplyNFT.ownerOf(tokenId)).to.equal(lender1.address);
    expect(await pool.supplyPositions(tokenId)).to.equal(ethers.parseEther("5"));
  });

  it("mints a separate NFT for each supply() call, even from the same address", async function () {
    await pool.connect(lender1).supply({ value: ethers.parseEther("1") });
    await pool.connect(lender1).supply({ value: ethers.parseEther("2") });
    expect(await supplyNFT.balanceOf(lender1.address)).to.equal(2n);

    const id1 = await supplyNFT.tokenOfOwnerByIndex(lender1.address, 0);
    const id2 = await supplyNFT.tokenOfOwnerByIndex(lender1.address, 1);
    expect(await pool.supplyPositions(id1)).to.equal(ethers.parseEther("1"));
    expect(await pool.supplyPositions(id2)).to.equal(ethers.parseEther("2"));
  });

  it("only the position's owner can withdraw it", async function () {
    await pool.connect(lender1).supply({ value: ethers.parseEther("1") });
    const tokenId = await supplyNFT.tokenOfOwnerByIndex(lender1.address, 0);

    await expect(pool.connect(lender2).withdraw(tokenId, ethers.parseEther("1"))).to.be.revertedWith(
      "withdraw: not position owner"
    );
  });

  it("lets whoever currently owns a transferred position withdraw it", async function () {
    await pool.connect(lender1).supply({ value: ethers.parseEther("1") });
    const tokenId = await supplyNFT.tokenOfOwnerByIndex(lender1.address, 0);

    // sell/transfer the position to lender2
    await supplyNFT.connect(lender1).transferFrom(lender1.address, lender2.address, tokenId);

    await expect(pool.connect(lender1).withdraw(tokenId, ethers.parseEther("1"))).to.be.revertedWith(
      "withdraw: not position owner"
    );
    await expect(pool.connect(lender2).withdraw(tokenId, ethers.parseEther("1"))).to.not.be.reverted;
  });

  it("burns the NFT once a position's shares are fully withdrawn", async function () {
    await pool.connect(lender1).supply({ value: ethers.parseEther("1") });
    const tokenId = await supplyNFT.tokenOfOwnerByIndex(lender1.address, 0);

    await pool.connect(lender1).withdraw(tokenId, ethers.parseEther("1"));
    await expect(supplyNFT.ownerOf(tokenId)).to.be.reverted; // burned, no longer exists
  });

  it("accrues interest correctly across multiple independent supply positions", async function () {
    await pool.connect(lender1).supply({ value: ethers.parseEther("10") });
    const id1 = await supplyNFT.tokenOfOwnerByIndex(lender1.address, 0);

    await pool.connect(borrower).depositCollateralEth({ value: ethers.parseEther("20") });
    await pool.connect(borrower).borrow(ethers.parseEther("8"));

    await time.increase(365 * 24 * 60 * 60);
    await pool.accrueInterest();

    // a second lender supplies AFTER interest has already grown the
    // exchange rate — should get fewer shares per ETH than lender1 did
    await pool.connect(lender2).supply({ value: ethers.parseEther("10") });
    const id2 = await supplyNFT.tokenOfOwnerByIndex(lender2.address, 0);

    const shares1 = await pool.supplyPositions(id1);
    const shares2 = await pool.supplyPositions(id2);
    expect(shares2).to.be.lt(shares1); // same ETH in, fewer shares, because each share is now worth more
  });
});
