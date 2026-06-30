const hre = require("hardhat");
const { getDeployerSigner } = require("./lib/getDeployerSigner");

async function main() {
  const deployer = await getDeployerSigner(hre);
  console.log("Deploying LendingPool to network:", hre.network.name);
  console.log("Using deployer:", deployer.address);

  const LendingPool = await hre.ethers.getContractFactory("LendingPool", deployer);
  const pool = await LendingPool.deploy();
  await pool.waitForDeployment();

  const address = await pool.getAddress();
  // LendingPool's constructor deploys all three position NFTs itself —
  // surface their addresses too, since you'll want them for Etherscan
  // verification and later for the frontend.
  const collateralNFT = await pool.collateralPositionNFT();
  const supplyNFT = await pool.supplyPositionNFT();
  const loanNFT = await pool.loanPositionNFT();

  console.log("\n✅ LendingPool deployed to:", address);
  console.log("   ├─ CollateralPositionNFT:", collateralNFT);
  console.log("   ├─ SupplyPositionNFT:    ", supplyNFT);
  console.log("   └─ LoanPositionNFT:      ", loanNFT);

  console.log("\nNext steps:");
  console.log("1. Copy the LendingPool address into frontend/app.js (CONTRACT_ADDRESS)");
  console.log("2. If on a testnet, verify all four contracts on Etherscan:");
  console.log(`   npx hardhat verify --network ${hre.network.name} ${address}`);
  console.log(`   npx hardhat verify --network ${hre.network.name} ${collateralNFT} ${address}`);
  console.log(`   npx hardhat verify --network ${hre.network.name} ${supplyNFT} ${address}`);
  console.log(`   npx hardhat verify --network ${hre.network.name} ${loanNFT} ${address}`);
  console.log("3. (Optional) To test ERC20 collateral, see scripts/deploy-mock-collateral.js");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
