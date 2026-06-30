const { promptPrivateKey } = require("./promptPrivateKey");

/**
 * Resolves the signer to deploy with:
 *   1. Local dev networks (hardhat/localhost) already have pre-funded
 *      default accounts — just use the first one, no key needed at all.
 *   2. A remote network (e.g. sepolia) where PRIVATE_KEY was set in .env
 *      or the environment — hardhat.config.js already wired that up as
 *      this network's account, so use it as normal.
 *   3. A remote network with NO configured accounts — instead of
 *      requiring a .env file, prompt for the key interactively. Nothing
 *      typed here ever touches disk or shell history.
 */
async function getDeployerSigner(hre) {
  const signers = await hre.ethers.getSigners();
  if (signers.length > 0) {
    return signers[0];
  }

  if (process.env.PRIVATE_KEY) {
    let privateKey = process.env.PRIVATE_KEY.trim();
    if (!privateKey.startsWith("0x")) {
      privateKey = "0x" + privateKey;
  }
    console.log(`Using PRIVATE_KEY from environment.`);
    return new hre.ethers.Wallet(privateKey, hre.ethers.provider);
  }

  console.log(`\nNo account configured for network "${hre.network.name}".`);
  let privateKey = await promptPrivateKey();
  if (!privateKey) {
    throw new Error("No private key provided.");
  }
  if (!privateKey.startsWith("0x")) {
    privateKey = "0x" + privateKey;
  }
  return new hre.ethers.Wallet(privateKey, hre.ethers.provider);
}

module.exports = { getDeployerSigner };
