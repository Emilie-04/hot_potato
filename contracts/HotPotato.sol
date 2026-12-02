// SPDX-License-Identifier: MIT
pragma solidity ^0.8.18;

/// @title HotPotato
/// @notice A pass-the-potato game. Players buy in once, then a local session
///         key signs moves for them so they only confirm one MetaMask tx.
contract HotPotato {
    // ---- tuning knobs ----
    uint public constant BUY_IN = 0.05 ether;      // one-time entry fee (MetaMask tx)
    uint public constant GAS_STIPEND = 0.01 ether; // forwarded to the session key for gas
    uint public constant MOVE_FEE = 0.005 ether;   // grabbed from the holder on each give()
    uint public constant MIN_FUSE = 1 minutes;     // shortest hidden fuse
    uint public constant MAX_FUSE = 5 minutes;     // longest hidden fuse

    // ---- round state ----
    uint public round = 1;
    address[] public players;
    mapping(uint => mapping(address => bool)) public joined; // round => player => joined
    bool public started;
    address public holder;
    address public lastGiver;
    uint public startedAt;
    uint public pot;
    uint private explodeAt;   // hidden moment the potato blows up
    uint private holderIdx;   // index of the current holder in `players`

    // ---- per-player accounting ----
    mapping(address => address) public sessionKeyOf; // player => their session key
    mapping(address => address) public sessionOwner;  // session key => its player
    mapping(address => uint) public deposit;          // unspent buy-in, refundable
    mapping(address => uint) public winnings;          // pot payout, withdrawable

    event Joined(address indexed player, uint playerCount);
    event Started(address indexed firstHolder, uint round);
    event Given(address indexed from, address indexed to, uint fee);
    event Exploded(address indexed loser, address indexed winner, uint pot);
    event Refunded(address indexed player, uint amount);

    function playerCount() public view returns (uint) {
        return players.length;
    }

    /// @notice True once the hidden fuse has run out.
    function isExploded() public view returns (bool) {
        return started && block.timestamp >= explodeAt;
    }

    /// @notice Join the lobby. The one MetaMask-confirmed transaction.
    /// @param sessionKey Address that will sign moves locally; 0 to skip.
    function join(address sessionKey) external payable {
        if (isExploded()) settle(); // roll over a finished round first
        require(!started, "Game already running");
        require(!joined[round][msg.sender], "Already joined");
        require(msg.value == BUY_IN, "Pay the exact buy-in");

        joined[round][msg.sender] = true;
        players.push(msg.sender);

        if (sessionKey != address(0) && sessionKey != msg.sender) {
            // Register the session key and hand it gas money from the buy-in.
            sessionKeyOf[msg.sender] = sessionKey;
            sessionOwner[sessionKey] = msg.sender;
            deposit[msg.sender] += msg.value - GAS_STIPEND;
            (bool ok, ) = sessionKey.call{value: GAS_STIPEND}("");
            require(ok, "Gas stipend failed");
        } else {
            deposit[msg.sender] += msg.value; // no session key: full buy-in is deposit
        }
        emit Joined(msg.sender, players.length);
    }

    /// @notice Start the round. Callable by any joined player (or their key).
    function start() external {
        require(!started, "Already started");
        require(players.length >= 2, "Need at least 2 players");
        require(joined[round][_player()], "Only players can start");

        started = true;
        startedAt = block.timestamp;
        // Pick a random fuse length and a random first holder.
        explodeAt = block.timestamp + MIN_FUSE + (_random(1) % (MAX_FUSE - MIN_FUSE));
        holderIdx = _random(2) % players.length;
        holder = players[holderIdx];
        emit Started(holder, round);
    }

    /// @notice Pass the potato. Callable by the holder (or their session key).
    function give() external {
        require(started && !isExploded(), "Nothing to give");
        address player = _player();
        require(player == holder, "You do not have the potato");
        require(deposit[player] >= MOVE_FEE, "Not enough deposit to move");

        // Grab a small fee into the pot, then pass to a random other player.
        deposit[player] -= MOVE_FEE;
        pot += MOVE_FEE;
        uint n = players.length;
        holderIdx = (holderIdx + 1 + (_random(3) % (n - 1))) % n;
        lastGiver = holder;
        holder = players[holderIdx];
        emit Given(lastGiver, holder, MOVE_FEE);
    }

    /// @notice Finish an exploded round and open a fresh lobby. Anyone can call.
    function settle() public {
        require(isExploded(), "Not exploded yet");

        // The last player to give it away wins; fallback if nobody gave.
        address winner = lastGiver != address(0)
            ? lastGiver
            : (holderIdx == 0 ? players[1] : players[0]);
        winnings[winner] += pot;
        emit Exploded(holder, winner, pot);

        // Reset round state (deposits are kept so players can refund them).
        delete players;
        pot = 0;
        started = false;
        holder = address(0);
        lastGiver = address(0);
        round++;
    }

    /// @notice Withdraw your winnings. Callable by you or your session key.
    function withdraw() external {
        address player = _player();
        uint amount = winnings[player];
        require(amount > 0, "Nothing to withdraw");
        winnings[player] = 0;
        (bool ok, ) = player.call{value: amount}("");
        require(ok, "Transfer failed");
    }

    /// @notice Withdraw your unspent deposit. Callable by you or your session key.
    function refund() external {
        address player = _player();
        uint amount = deposit[player];
        require(amount > 0, "Nothing to refund");
        deposit[player] = 0;
        (bool ok, ) = player.call{value: amount}("");
        require(ok, "Transfer failed");
        emit Refunded(player, amount);
    }

    /// @dev Resolves the acting address to its owner (player or session key).
    function _player() internal view returns (address) {
        address owner = sessionOwner[msg.sender];
        return owner != address(0) ? owner : msg.sender;
    }

    /// @dev Cheap pseudo-randomness from block data (fine for a testnet).
    function _random(uint salt) private view returns (uint) {
        return uint(keccak256(abi.encodePacked(block.prevrandao, block.timestamp, msg.sender, players.length, salt)));
    }
}