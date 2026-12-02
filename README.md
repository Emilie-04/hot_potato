# Hot Potato Gameplay
Hot potato is a game where you pass a "hot potato" till the time runs out.
When it does run put the potato "explodes". 
If you are the one holding the potato when it "explodes" you lose.
We turned this real life game into a dApp with sepolia transactions.
Anyone can join this online game but you have to have a minimun of 0.1 ETH
and it needs a minimun of 2 players to be able to start he game. The game 
asks a "down payement" of 0.05 ETH. Anytime you give the potato away it 
adds 0.025 to the pot. The timer and who gets the hot potato are randomly 
chosen and if you are the one holding the hot potato at the end the person 
right before you wins and gets the pot. Any ETH that was not put into the pot 
gets refunded to the player.


## Play
Here is the link to the game and the link to the transaction history in etherscan.
- Live game: https://emilie-04.github.io/hot_potato/
- Contract (Sepolia, chain id 11155111): `0x4e706c1184c7644A96a947c93F6b7Bf15339551f`
- Etherscan: https://sepolia.etherscan.io/address/0x4e706c1184c7644A96a947c93F6b7Bf15339551f#code

## Process
We started on task 1 to 4. We used this as base for the dApp. Task 3 is used for the
contract while task 4 was used for the front end. During this process we brainstormed 
some ideas for the game we wanted to turn this into and how we came up with one of our 
childhood games "hot potato". We could easily implement transactions, contract rules, 
payments and permissions into this game. Since we are not the best at code from this
point on AI was used to help us in the process of building the game. For the frontend
we did as most as wel could ourselfs since we have a more html and css knowledge but 
used the help of ai for the animations and connecting the functions to the buttons.

For the front end we wanted a cute but simple look. Since it is a game we went a bit
more retro to really give it that game look and feel. The potato simbilazes the 
 hot potato that is played with. Its expression changes during the game based on 
 how much time is left so the player have an indication of how much time is left.

Furthermore we ran into a big problem functionality wise with the metaMask permission.
It seemed that the game was interupted all the time during the gameplay since 
metaMask was asked for permission for every transaction. To solve this we did use AI
and after a lot of trial and error the best solution was to let the browser create a 
serssion key when you join after the inital permission and eveything else is signed locally
by the browser. This is a bigger risk security wise but since this is test money we 
deemend it would be worth it to have it run this way.




## Rules

1. Anyone can join the lobby by paying a 0.05 ETH buy-in. Each address can join once per round. The buy-in is credited to your in-game deposit.
2. With 2 or more players, any player can start the round.
3. A random player gets the potato. A hidden fuse of 1 to 5 minutes starts.
4. The holder calls `give()` to pass the potato to a random other player. Each pass grabs a 0.005 ETH move fee from the holder's deposit into the pot.
5. When the fuse runs out, the potato explodes. The last player who gave it away wins the whole pot.
6. The winner collects the pot with `withdraw()`. After `settle()` a new lobby opens.
7. Unspent deposit is refundable with `refund()` at any time.



## Limitations

- The fuse is hidden in the page, but it is stored on the blockchain, so a technical player could read it.
- The randomness comes from block data, which validators could influence. Fine for a test network, not for real money.
- If players join and nobody starts the round, their fees stay in the contract (there is no refund).
- A holder who does not give the potato in time simply loses the round.
- Test network only. Not audited.

## Video Link