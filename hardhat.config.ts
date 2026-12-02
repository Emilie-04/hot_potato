import "dotenv/config"; // loads PRIVATE_KEY, INFURA_API_KEY and ETHERSCAN_API_KEY from the .env file
import hardhatToolboxMochaEthersPlugin from "@nomicfoundation/hardhat-toolbox-mocha-ethers";
import { configVariable, defineConfig } from "hardhat/config";

const compiler = {
  version: "0.8.39",
  settings: { evmVersion: "paris" },
};

export default defineConfig({
  plugins: [hardhatToolboxMochaEthersPlugin],
  solidity: {
    profiles: {
      default: compiler,
      production: compiler,
    },
  },
  networks: {
    sepolia: {
      type: "http",
      chainType: "l1",
      url: configVariable("INFURA_API_KEY", "https://sepolia.infura.io/v3/{variable}"),
      accounts: [configVariable("PRIVATE_KEY")],
    },
  },
  verify: {
    etherscan: {
      apiKey: configVariable("ETHERSCAN_API_KEY"),
    },
  },
});