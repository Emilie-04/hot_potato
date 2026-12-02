import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();
const fee = ethers.parseEther("0.01");

describe("HotPotato", function () {
  it("counts players who join", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    await p.connect(a).join({ value: fee });
    await p.connect(b).join({ value: fee });
    expect(await p.playerCount()).to.equal(2n);
  });

  it("pays the last giver when the potato explodes", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    await p.connect(a).join({ value: fee });
    await p.connect(b).join({ value: fee });
    await p.connect(a).start();

    const first = await p.holder();
    const giver = first === a.address ? a : b;
    const other = first === a.address ? b : a;
    await p.connect(giver).give();
    expect(await p.holder()).to.equal(other.address);

    await ethers.provider.send("evm_increaseTime", [301]);
    await ethers.provider.send("evm_mine", []);
    await p.settle();
    expect(await p.winnings(giver.address)).to.equal(fee * 2n);
  });
});