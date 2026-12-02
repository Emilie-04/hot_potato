import { expect } from "chai";
import { network } from "hardhat";

// One shared in-memory chain for this test file.
const { ethers } = await network.create();

// Game constants mirrored from the contract for assertions.
const buyIn = ethers.parseEther("0.05");
const moveFee = ethers.parseEther("0.005");
const stipend = ethers.parseEther("0.01");

describe("HotPotato", function () {
  it("counts players who join and credits their deposit minus the gas stipend", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    // Each player registers a fresh session key on join.
    const sessionA = ethers.Wallet.createRandom();
    const sessionB = ethers.Wallet.createRandom();
    await p.connect(a).join(sessionA.address, { value: buyIn });
    await p.connect(b).join(sessionB.address, { value: buyIn });

    expect(await p.playerCount()).to.equal(2n);
    expect(await p.deposit(a.address)).to.equal(buyIn - stipend); // buy-in minus gas forward
    expect(await p.sessionKeyOf(a.address)).to.equal(sessionA.address);
    expect(await p.sessionOwner(sessionA.address)).to.equal(a.address);
    expect(await p.pot()).to.equal(0n); // pot starts empty
  });

  it("lets a session key start and give without the owner", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    // Connect session wallets to the chain so they can send txs themselves.
    const sessionA = ethers.Wallet.createRandom().connect(ethers.provider);
    const sessionB = ethers.Wallet.createRandom().connect(ethers.provider);
    await p.connect(a).join(sessionA.address, { value: buyIn });
    await p.connect(b).join(sessionB.address, { value: buyIn });

    await p.connect(sessionA).start(); // session key starts, not the owner
    const first = await p.holder();
    const giverSession = first === a.address ? sessionA : sessionB;
    const other = first === a.address ? b : a;

    await p.connect(giverSession).give(); // session key gives, no MetaMask
    expect(await p.holder()).to.equal(other.address);
    expect(await p.pot()).to.equal(moveFee); // one move fee in the pot
  });

  it("pays the last giver the pot when the potato explodes", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    const sessionA = ethers.Wallet.createRandom().connect(ethers.provider);
    const sessionB = ethers.Wallet.createRandom().connect(ethers.provider);
    await p.connect(a).join(sessionA.address, { value: buyIn });
    await p.connect(b).join(sessionB.address, { value: buyIn });
    await p.connect(sessionA).start();

    const first = await p.holder();
    const giverSession = first === a.address ? sessionA : sessionB;
    const giverOwner = first === a.address ? a : b;
    await p.connect(giverSession).give();

    // Jump past the longest fuse, then settle.
    await ethers.provider.send("evm_increaseTime", [301]);
    await ethers.provider.send("evm_mine", []);
    await p.settle();
    expect(await p.winnings(giverOwner.address)).to.equal(moveFee);
  });

  it("lets the owner refund leftover deposit and the session key withdraw", async function () {
    const [a, b] = await ethers.getSigners();
    const p = await ethers.deployContract("HotPotato");
    const sessionA = ethers.Wallet.createRandom().connect(ethers.provider);
    const sessionB = ethers.Wallet.createRandom().connect(ethers.provider);
    await p.connect(a).join(sessionA.address, { value: buyIn });
    await p.connect(b).join(sessionB.address, { value: buyIn });
    await p.connect(sessionA).start();

    const first = await p.holder();
    const giverSession = first === a.address ? sessionA : sessionB;
    const giverOwner = first === a.address ? a : b;
    await p.connect(giverSession).give();

    await ethers.provider.send("evm_increaseTime", [301]);
    await ethers.provider.send("evm_mine", []);
    await p.settle();

    // Owner refunds unspent deposit directly.
    await p.connect(giverOwner).refund();
    expect(await p.deposit(giverOwner.address)).to.equal(0n);

    // Session key withdraws the winnings on the owner's behalf.
    await p.connect(giverSession).withdraw();
    expect(await p.winnings(giverOwner.address)).to.equal(0n);
  });
});