// SPDX-License-Identifier: MIT
pragma solidity ^0.8.18;

contract HotPotato {
    uint public constant BUY_IN = 0.05 ether;
    uint public constant MOVE_FEE = 0.005 ether;
    uint public constant MIN_FUSE = 1 minutes;
    uint public constant MAX_FUSE = 5 minutes;

    uint public round = 1;
    address[] public players;
    mapping(uint => mapping(address => bool)) public joined;
    bool public started;
    address public holder;
    address public lastGiver;
    uint public startedAt;
    uint public pot;
    uint private explodeAt;
    uint private holderIdx;
    mapping(address => uint) public deposit;
    mapping(address => uint) public winnings;

    event Joined(address indexed player, uint playerCount);
    event Started(address indexed firstHolder, uint round);
    event Given(address indexed from, address indexed to, uint fee);
    event Exploded(address indexed loser, address indexed winner, uint pot);
    event Refunded(address indexed player, uint amount);

    function playerCount() public view returns (uint) {
        return players.length;
    }

    function isExploded() public view returns (bool) {
        return started && block.timestamp >= explodeAt;
    }

    function join() external payable {
        if (isExploded()) settle();
        require(!started, "Game already running");
        require(!joined[round][msg.sender], "Already joined");
        require(msg.value == BUY_IN, "Pay the exact buy-in");
        joined[round][msg.sender] = true;
        players.push(msg.sender);
        deposit[msg.sender] += msg.value;
        emit Joined(msg.sender, players.length);
    }

    function start() external {
        require(!started, "Already started");
        require(players.length >= 2, "Need at least 2 players");
        require(joined[round][msg.sender], "Only players can start");
        started = true;
        startedAt = block.timestamp;
        explodeAt = block.timestamp + MIN_FUSE + (_random(1) % (MAX_FUSE - MIN_FUSE));
        holderIdx = _random(2) % players.length;
        holder = players[holderIdx];
        emit Started(holder, round);
    }

    function give() external {
        require(started && !isExploded(), "Nothing to give");
        require(msg.sender == holder, "You do not have the potato");
        require(deposit[msg.sender] >= MOVE_FEE, "Not enough deposit to move");
        deposit[msg.sender] -= MOVE_FEE;
        pot += MOVE_FEE;
        uint n = players.length;
        holderIdx = (holderIdx + 1 + (_random(3) % (n - 1))) % n;
        lastGiver = holder;
        holder = players[holderIdx];
        emit Given(lastGiver, holder, MOVE_FEE);
    }

    function settle() public {
        require(isExploded(), "Not exploded yet");
        address winner = lastGiver != address(0)
            ? lastGiver
            : (holderIdx == 0 ? players[1] : players[0]);
        winnings[winner] += pot;
        emit Exploded(holder, winner, pot);
        delete players;
        pot = 0;
        started = false;
        holder = address(0);
        lastGiver = address(0);
        round++;
    }

    function withdraw() external {
        uint amount = winnings[msg.sender];
        require(amount > 0, "Nothing to withdraw");
        winnings[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Transfer failed");
    }

    function refund() external {
        uint amount = deposit[msg.sender];
        require(amount > 0, "Nothing to refund");
        deposit[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Transfer failed");
        emit Refunded(msg.sender, amount);
    }

    function _random(uint salt) private view returns (uint) {
        return uint(keccak256(abi.encodePacked(block.prevrandao, block.timestamp, msg.sender, players.length, salt)));
    }
}