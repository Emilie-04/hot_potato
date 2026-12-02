import "dotenv/config"; // loads PRIVATE_KEY and INFURA_API_KEY from the .env file
import hardhatToolboxMochaEthersPlugin from "@nomicfoundation/hardhat-toolbox-mocha-ethers";
import { configVariable, defineConfig } from "hardhat/config";

// "paris" bytecode runs everywhere we deploy to: Hardhat, Ganache and Sepolia.
const compiler = {
  version: "0.8.39",
  settings: { evmVersion: "paris" },
};

export default defineConfig({
  plugins: [hardhatToolboxMochaEthersPlugin],
  solidity: {
    profiles: {
      default: compiler, // used by "npx hardhat build" and the console
      production: compiler, // used by "npx hardhat ignition deploy"
    },
  },
  networks: {
    sepolia: {
      type: "http",
      chainType: "l1",
      // Infura is the Ethereum node we talk to. {variable} is replaced
      // by the INFURA_API_KEY value from your .env file.
      url: configVariable("INFURA_API_KEY", "https://sepolia.infura.io/v3/{variable}"),
      // The account that signs and pays for your transactions.
      accounts: [configVariable("PRIVATE_KEY")],
    },
  },
});
