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

A multiplayer game on the Ethereum Sepolia test network. Join a round, and
when it starts, one player gets the potato. The holder must "give it" to a
random other player. The potato explodes at a hidden moment. The player who
gave it away last wins the pot.

## Play

- Live game: https://emilie-04.github.io/hot_potato/
- Contract (Sepolia, chain id 11155111): `0x4e706c1184c7644A96a947c93F6b7Bf15339551f`
- Etherscan: https://sepolia.etherscan.io/address/0x4e706c1184c7644A96a947c93F6b7Bf15339551f#code
- ABI: `abi/HotPotato.json`

You need MetaMask on Sepolia and a little SepoliaETH (about 0.1).

You only confirm **once** in MetaMask (the join). The page creates a local
session key, registers it on-chain during join, and funds it with a small gas
stipend from your buy-in. After that, `start()`, `give()`, `settle()`,
`withdraw()` and `refund()` are signed locally in your browser with the session
key — no more MetaMask popups. The session key is stored in browser
localStorage; clearing site data removes it (and its gas money).

## Rules

1. Anyone can join the lobby by paying a 0.05 ETH buy-in. Each address can join once per round. The buy-in is credited to your in-game deposit.
2. With 2 or more players, any player can start the round.
3. A random player gets the potato. A hidden fuse of 1 to 5 minutes starts.
4. The holder calls `give()` to pass the potato to a random other player. Each pass grabs a 0.005 ETH move fee from the holder's deposit into the pot.
5. When the fuse runs out, the potato explodes. The last player who gave it away wins the whole pot.
6. The winner collects the pot with `withdraw()`. After `settle()` a new lobby opens.
7. Unspent deposit is refundable with `refund()` at any time.

## Functions

| Function | Type | Description |
|---|---|---|
| `join(address)` | payable | Join the lobby, send exactly 0.05 ETH buy-in and register a session key |
| `start()` | write | Start the round (2+ players, joined players only) |
| `give()` | write | Pass the potato (holder only), grabs a move fee into the pot |
| `settle()` | write | Finish an exploded round and open a new lobby |
| `withdraw()` | write | Pay out your winnings |
| `refund()` | write | Withdraw your unspent deposit |
| `playerCount()`, `pot()`, `holder()` | view | Game state |
| `started()`, `isExploded()`, `round()` | view | Round state |
| `winnings(address)`, `deposit(address)` | view | Winnings / deposit waiting for an address |

## Interact

**Web:** open the live game, connect MetaMask on Sepolia, and press the button.

**Etherscan:** open the contract page, then **Contract, Write Contract**, connect your wallet, and call the functions.

**Hardhat console:**

    npx hardhat console --network sepolia

    const { ethers } = await network.create();
    const abi = require('./abi/HotPotato.json').abi;
    const c = new ethers.Contract("0xC0F3E7a91dde4c77636aBDf370d6B3B7E9E293e9", abi, ethers.provider);
    await c.playerCount()

## Run it yourself

    npm install
    npx hardhat build
    npx hardhat test
    npx hardhat ignition deploy ignition/modules/HotPotato.ts --network sepolia

Needs a `.env` with `PRIVATE_KEY`, `INFURA_API_KEY` and `ETHERSCAN_API_KEY`. Never commit it.

## Limitations

- The fuse is hidden in the page, but it is stored on the blockchain, so a technical player could read it.
- The randomness comes from block data, which validators could influence. Fine for a test network, not for real money.
- If players join and nobody starts the round, their fees stay in the contract (there is no refund).
- A holder who does not give the potato in time simply loses the round.
- Test network only. Not audited.