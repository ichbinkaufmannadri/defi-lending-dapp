const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("LendingPool chain lock", function () {
  it("is hard-coded to Sepolia's chain ID", async function () {
    const LendingPool = await ethers.getContractFactory("LendingPool");
    const pool = await LendingPool.deploy();
    await pool.waitForDeployment();
    expect(await pool.ALLOWED_CHAIN_ID()).to.equal(11155111n);
  });

  it("deploys and operates normally on the configured (Sepolia-simulating) network", async function () {
    const network = await ethers.provider.getNetwork();
    expect(network.chainId).to.equal(11155111n); // confirms the local test network is simulating Sepolia

    const LendingPool = await ethers.getContractFactory("LendingPool");
    const pool = await LendingPool.deploy();
    await pool.waitForDeployment();

    const [user] = await ethers.getSigners();
    await expect(pool.connect(user).supply({ value: ethers.parseEther("1") })).to.not.be.reverted;
  });

  // Hardhat's local simulated network can't have its chain ID flipped
  // mid-test-run, so we can't literally redeploy LendingPool "on mainnet"
  // within this suite. Instead, ChainGuardProbe isolates the exact guard
  // pattern LendingPool's constructor uses
  // (`require(block.chainid == X, ...)`) so we can prove that pattern
  // really does revert on a mismatch, on this same network.
  describe("guard pattern correctness (via ChainGuardProbe)", function () {
    it("succeeds when the expected chain ID matches the actual one", async function () {
      const network = await ethers.provider.getNetwork();
      const Probe = await ethers.getContractFactory("ChainGuardProbe");
      await expect(Probe.deploy(network.chainId)).to.not.be.reverted;
    });

    it("reverts when the expected chain ID does not match the actual one", async function () {
      const Probe = await ethers.getContractFactory("ChainGuardProbe");
      await expect(Probe.deploy(1n)).to.be.revertedWith("ChainGuardProbe: wrong chain"); // 1 = Ethereum mainnet
    });
  });
});
