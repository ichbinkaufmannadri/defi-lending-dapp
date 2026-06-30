require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      evmVersion: "cancun",
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhat: {
      // The contract is hard-locked to Sepolia's chain ID (11155111) as a
      // safety backstop, so we make the local in-memory network (used by
      // `npx hardhat test` and `npx hardhat node`) report that same chain
      // ID. This is purely a local simulation — no real Sepolia network
      // is involved when running tests.
      chainId: 11155111,
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY || "",
  },
};
