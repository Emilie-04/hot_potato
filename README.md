## Code Exercise: Emilie and Ryan

# Hot Potato Gameplay

Hot Potato is a game where you pass a "hot potato" until the time runs out. When it does run out, the potato "explodes." If you are the one holding the potato when it "explodes," you lose.

We turned this real-life game into a dApp with Sepolia transactions. Anyone can join this online game, provided you have a minimum of 0.1 ETH and there are at least 2 players to start the game. The game asks for a "down payment" of 0.05 ETH. Anytime you give the potato away, it adds 0.025 ETH to the pot. The timer and who gets the hot potato first are randomly chosen, and if you are holding the hot potato at the end, the person right before you wins and gets the pot. Any ETH that was not put into the pot gets refunded to the player.

The interaction is as simple as possible so it does not confuse the user. There is a **Connect Wallet** button; once clicked, you confirm the transaction in MetaMask. The same button then changes to **Join**, prompting you to put in your ETH, and when everyone is ready, you can start the game by clicking **Start the Round**. During gameplay, that same button lets you know when you can give the hot potato away and when someone else has it. At the end, there are in-game instructions on how to collect your ETH.

## Play

Here are the links to the live game and the transaction history on Etherscan:

- **Live game:** https://emilie-04.github.io/hot_potato/
- **Contract address:** `0x4e706c1184c7644A96a947c93F6b7Bf15339551f`
- **Etherscan:** https://sepolia.etherscan.io/address/0x4e706c1184c7644A96a947c93F6b7Bf15339551f#code

## Process

We started with Tasks 1 to 4 and used them as the base for the dApp—Task 3 was used for the smart contract, while Task 4 was used for the front end. During this process, we brainstormed ideas for the game we wanted to build and came up with one of our childhood favorites, "Hot Potato," since we could easily implement transactions, contract rules, payments, and permissions into it. Because we are not the strongest coders, we used AI from this point onward to help us build the game. For the front end, we did as much as we could ourselves since we have more HTML and CSS knowledge, and used AI to help with the animations and connecting the functions to the buttons.

For the front end, we wanted a cute, simple look. Since it is a game, we went with a slightly retro style to really give it that classic game look and feel. The potato on screen symbolizes the hot potato being played with, and its expression changes throughout the round so players have a visual indication of how much time is left.

Furthermore, we ran into a major functionality issue with MetaMask permissions: gameplay was constantly interrupted because MetaMask asked for permission for every single transaction. To solve this, we used AI, and after a lot of trial and error, the best solution was to let the browser create a session key after your initial permission when joining, so everything else is signed locally by the browser. This poses a slightly higher security risk, but since this uses test ETH, we deemed it worth the trade-off for smooth gameplay.

For AI tools, we used Claude and the built-in AI in VS Code.

## Video Link

https://youtu.be/EV6sTLpT-PI
