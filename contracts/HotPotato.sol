// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract HotPotato {
    uint public constant TIMEOUT = 5 minutes;
    uint public constant START_PRICE = 0.01 ether;

    address public holder;
    address public previousHolder;
    uint public price = START_PRICE;
    uint public pot;
    uint public lastGrab;
    mapping(address => uint) public winnings;

    event Grabbed(address indexed newHolder, uint price);
    event Exploded(address indexed loser, address indexed winner, uint pot);

    function isExploded() public view returns (bool) {
        return holder != address(0) && block.timestamp > lastGrab + TIMEOUT;
    }

    function grab() external payable {
        if (isExploded()) settle();
        require(msg.value == price, "Pay the exact current price");
        require(msg.sender != holder, "You already hold it");

        pot += msg.value;
        previousHolder = holder;
        holder = msg.sender;
        lastGrab = block.timestamp;
        price = price + price / 10;
        emit Grabbed(msg.sender, msg.value);
    }

    function settle() public {
        require(isExploded(), "Not exploded yet");
        address winner = previousHolder != address(0) ? previousHolder : holder;
        winnings[winner] += pot;
        emit Exploded(holder, winner, pot);
        pot = 0;
        holder = address(0);
        previousHolder = address(0);
        price = START_PRICE;
    }

    function withdraw() external {
        uint amount = winnings[msg.sender];
        require(amount > 0, "Nothing to withdraw");
        winnings[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Transfer failed");
    }
}