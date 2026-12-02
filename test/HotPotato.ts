import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();
const buyIn = ethers.parseEther("0.05");
const moveFee = ethers.parseEther("0.005");

describe("HotPotato", function () {
  it("counts players who join and credits their deposit", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    await p.connect(a).join({ value: buyIn });
    await p.connect(b).join({ value: buyIn });
    expect(await p.playerCount()).to.equal(2n);
    expect(await p.deposit(a.address)).to.equal(buyIn);
    expect(await p.pot()).to.equal(0n);
  });

  it("grabs a move fee into the pot on each give", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    await p.connect(a).join({ value: buyIn });
    await p.connect(b).join({ value: buyIn });
    await p.connect(a).start();

    const first = await p.holder();
    const giver = first === a.address ? a : b;
    const other = first === a.address ? b : a;
    await p.connect(giver).give();
    expect(await p.holder()).to.equal(other.address);
    expect(await p.pot()).to.equal(moveFee);
    expect(await p.deposit(giver.address)).to.equal(buyIn - moveFee);
  });

  it("pays the last giver the pot when the potato explodes", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    await p.connect(a).join({ value: buyIn });
    await p.connect(b).join({ value: buyIn });
    await p.connect(a).start();

    const first = await p.holder();
    const giver = first === a.address ? a : b;
    await p.connect(giver).give();

    await ethers.provider.send("evm_increaseTime", [301]);
    await ethers.provider.send("evm_mine", []);
    await p.settle();
    expect(await p.winnings(giver.address)).to.equal(moveFee);
  });

  it("lets players refund their leftover deposit", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    await p.connect(a).join({ value: buyIn });
    await p.connect(b).join({ value: buyIn });
    await p.connect(a).start();

    const first = await p.holder();
    const giver = first === a.address ? a : b;
    await p.connect(giver).give();

    await ethers.provider.send("evm_increaseTime", [301]);
    await ethers.provider.send("evm_mine", []);
    await p.settle();

    await p.connect(giver).refund();
    expect(await p.deposit(giver.address)).to.equal(0n);
  });
});