// Optional helper: deploys a test ERC20 + a mock price feed, then lists
// that token as collateral on an already-deployed LendingPool. Useful for
// trying out the ERC20-collateral feature without needing a real testnet
// token or a real price oracle.
//
// Usage:
//   POOL_ADDRESS=0xYourDeployedPoolAddress \
//   npx hardhat run scripts/deploy-mock-collateral.js --network sepolia

const hre = require("hardhat");
const { getDeployerSigner } = require("./lib/getDeployerSigner");

async function main() {
  const poolAddress = process.env.POOL_ADDRESS;
  if (!poolAddress) {
    throw new Error(
      "Set POOL_ADDRESS to your already-deployed LendingPool address, e.g.\n" +
        "  POOL_ADDRESS=0x... npx hardhat run scripts/deploy-mock-collateral.js --network sepolia"
    );
  }

  const deployer = await getDeployerSigner(hre);
  console.log("Using deployer/owner account:", deployer.address);
  console.log("Target LendingPool:", poolAddress);

  const MockERC20 = await hre.ethers.getContractFactory("MockERC20", deployer);
  const token = await MockERC20.deploy("Test USD", "tUSD", 6); // 6 decimals, like real USDC
  await token.waitForDeployment();
  console.log("\n✅ MockERC20 (tUSD) deployed to:", await token.getAddress());

  const MockPriceFeed = await hre.ethers.getContractFactory("MockPriceFeed", deployer);
  const feed = await MockPriceFeed.deploy(hre.ethers.parseEther("0.0003")); // 1 tUSD = 0.0003 ETH (~$1 if ETH is ~$3,300)
  await feed.waitForDeployment();
  console.log("✅ MockPriceFeed deployed to:", await feed.getAddress());

  const pool = await hre.ethers.getContractAt("LendingPool", poolAddress, deployer);
  const tx = await pool.listCollateral(
    await token.getAddress(),
    await feed.getAddress(),
    6, // tokenDecimals
    7000, // ltvBps = 70%
    7500, // liquidationThresholdBps = 75%
    800 // liquidationBonusBps = 8%
  );
  await tx.wait();
  console.log("✅ Listed tUSD as collateral on LendingPool (70% LTV, 75% liquidation threshold, 8% bonus)");

  // Mint the deployer some test tokens so there's immediately something to deposit.
  const faucetTx = await token.connect(deployer).faucet(hre.ethers.parseUnits("100000", 6));
  await faucetTx.wait();
  console.log(`✅ Minted 100,000 tUSD to ${deployer.address} via faucet()`);

  console.log("\nAnyone else can get test tokens too — tUSD's faucet() is public, no restrictions.");
  console.log("Update the price anytime with: await feed.setPrice(newWeiPerWholeToken)");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
