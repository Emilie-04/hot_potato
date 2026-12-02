# Sample Hardhat 3 Project (`mocha` and `ethers`)

This project showcases a Hardhat 3 project using `mocha` for tests and the `ethers` library for Ethereum interactions.

To learn more about Hardhat 3, please visit the [Getting Started guide](https://hardhat.org/docs/getting-started#getting-started-with-hardhat-3). To share your feedback, join our [Hardhat 3](https://hardhat.org/hardhat3-telegram-group) Telegram group or [open an issue](https://github.com/NomicFoundation/hardhat/issues/new) in our GitHub issue tracker.

## Project Overview

This example project includes:

- A simple Hardhat configuration file.
- Foundry-compatible Solidity unit tests.
- TypeScript integration tests using `mocha` and ethers.js
- Examples demonstrating how to connect to different types of networks, including locally simulating OP mainnet.

## Usage

### Running Tests

To run all the tests in the project, execute the following command:

```shell
npx hardhat test
```

You can also selectively run the Solidity or `mocha` tests:

```shell
npx hardhat test solidity
npx hardhat test mocha
```

### Make a deployment to Sepolia

This project includes an example Ignition module to deploy the contract. You can deploy this module to a locally simulated chain or to Sepolia.

To run the deployment to a local chain:

```shell
npx hardhat ignition deploy ignition/modules/Counter.ts
```

To run the deployment to Sepolia, you need an account with funds to send the transaction. The provided Hardhat configuration includes a Configuration Variable called `SEPOLIA_PRIVATE_KEY`, which you can use to set the private key of the account you want to use.

You can set the `SEPOLIA_PRIVATE_KEY` variable using the `hardhat-keystore` plugin or by setting it as an environment variable.

To set the `SEPOLIA_PRIVATE_KEY` config variable using `hardhat-keystore`:

```shell
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

After setting the variable, you can run the deployment with the Sepolia network:

```shell
npx hardhat ignition deploy --network sepolia ignition/modules/Counter.ts
```

# Hot Potato

A small game on the Ethereum Sepolia test network. One player holds the
potato. Anyone can grab it by paying the current price. Each grab raises the
price by 10% and restarts a 5-minute timer. If nobody grabs it in time, the
potato explodes and the player who passed it to the holder wins the pot.

## Deployment

- Network: Sepolia (chain id 11155111)
- Contract address: `0x693Dc70dF2142be5F4ce212Ee724F09A43Fb5fa3`
- Etherscan: https://sepolia.etherscan.io/address/0x693Dc70dF2142be5F4ce212Ee724F09A43Fb5fa3
- ABI: `artifacts/contracts/HotPotato.sol/HotPotato.json` (copy in `abi/HotPotato.json`)
- Live frontend: <your GitHub Pages link>

## Rules

1. Start price: 0.01 ETH. After each grab the price rises by 10%.
2. You must pay the exact current price, and you cannot grab your own potato.
3. If 5 minutes pass without a grab, the potato explodes.
4. The previous holder wins the whole pot (the first player of a round wins it back if nobody follows).
5. Winnings are collected with `withdraw()`.

## Functions

| Function | Type | Description |
|---|---|---|
| `grab()` | payable | Take the potato, send exactly `price()` |
| `settle()` | write | Ends an exploded round |
| `withdraw()` | write | Pay out your winnings |
| `holder()`, `previousHolder()` | view | Current players |
| `price()`, `pot()`, `lastGrab()` | view | Game state |
| `isExploded()` | view | True if the timer ran out |
| `winnings(address)` | view | Winnings waiting for an address |

## How to play

**Web:** open the live frontend, connect MetaMask on Sepolia, click Grab.

**Hardhat console:**

    npx hardhat console --network sepolia

    const { ethers } = await network.create();
    const abi = require('./abi/HotPotato.json').abi;
    const c = new ethers.Contract("0x693Dc70dF2142be5F4ce212Ee724F09A43Fb5fa3", abi, ethers.provider);
    await c.price()
    const signer = await ethers.provider.getSigner();
    const cs = new ethers.Contract("0x693Dc70dF2142be5F4ce212Ee724F09A43Fb5fa3", abi, signer);
    await cs.grab({ value: await c.price() })

## Run it yourself

    npm install
    npx hardhat build
    npx hardhat test
    npx hardhat ignition deploy ignition/modules/HotPotato.ts --network sepolia

Needs a `.env` with `PRIVATE_KEY` and `INFURA_API_KEY` (never commit it).

## Limitations

- One person with two accounts can pass the potato to themselves.
- Nobody ends a round automatically: the next `grab()` or `settle()` does it.
- Test network only, not audited.