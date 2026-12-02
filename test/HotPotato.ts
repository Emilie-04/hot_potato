import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("HotPotato", function () {
  it("lets a player grab the potato", async function () {
    const [a] = await ethers.getSigners();
    const potato = await ethers.deployContract("HotPotato");
    await potato.grab({ value: ethers.parseEther("0.01") });
    expect(await potato.holder()).to.equal(a.address);
  });

  it("pays the previous holder when it explodes", async function () {
    const [a, b] = await ethers.getSigners();
    const potato = await ethers.deployContract("HotPotato");
    await potato.connect(a).grab({ value: ethers.parseEther("0.01") });
    await potato.connect(b).grab({ value: ethers.parseEther("0.011") });

    await ethers.provider.send("evm_increaseTime", [301]);
    await ethers.provider.send("evm_mine", []);

    await potato.settle();
    expect(await potato.winnings(a.address)).to.equal(ethers.parseEther("0.021"));
  });

  it("rejects the wrong price", async function () {
    const potato = await ethers.deployContract("HotPotato");
    await expect(
      potato.grab({ value: ethers.parseEther("0.5") })
    ).to.be.revertedWith("Pay the exact current price");
  });
});