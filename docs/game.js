// Hot Potato - game logic (ethers.js + MetaMask + local session key)

// ---------- config ----------
const CONTRACT = "0x4e706c1184c7644A96a947c93F6b7Bf15339551f";
const SEPOLIA_CHAIN_ID = 11155111n;
const ZERO = "0x0000000000000000000000000000000000000000";
const SESSION_KEY = "hotpotato_session_key"; // localStorage key for the session wallet

// Contract ABI: only the functions and views the page needs.
const abi = [
  "function BUY_IN() view returns (uint256)",
  "function MOVE_FEE() view returns (uint256)",
  "function MIN_FUSE() view returns (uint256)",
  "function MAX_FUSE() view returns (uint256)",
  "function round() view returns (uint256)",
  "function started() view returns (bool)",
  "function holder() view returns (address)",
  "function startedAt() view returns (uint256)",
  "function pot() view returns (uint256)",
  "function playerCount() view returns (uint256)",
  "function joined(uint256,address) view returns (bool)",
  "function isExploded() view returns (bool)",
  "function winnings(address) view returns (uint256)",
  "function deposit(address) view returns (uint256)",
  "function sessionKeyOf(address) view returns (address)",
  "function join(address) payable",
  "function start()",
  "function give()",
  "function settle()",
  "function withdraw()",
  "function refund()",
];

// ---------- element + state ----------
const $ = (id) => document.getElementById(id);

// Wallet/session state. `action` is the pending main-button call;
// `actionSession` is true when it should be signed by the local session key.
let provider, signer, account, sessionWallet = null;
let winnings = 0n, deposit = 0n, action = null, actionSession = false;
let state = {
  fee: 0n, moveFee: 0n, minF: 60n, maxF: 300n, round: 1n,
  started: false, holder: ZERO, startedAt: 0n, pot: 0n,
  count: 0n, exploded: false, me: false,
};

// The session wallet signs in-game txs locally so MetaMask only prompts once.
// It is created on first use and persisted in localStorage.
function getSessionWallet() {
  if (sessionWallet) return sessionWallet;
  const pk = localStorage.getItem(SESSION_KEY);
  if (pk) {
    sessionWallet = new ethers.Wallet(pk);
  } else {
    sessionWallet = ethers.Wallet.createRandom();
    localStorage.setItem(SESSION_KEY, sessionWallet.privateKey);
  }
  return sessionWallet;
}

// ---------- formatting helpers ----------
const short = (a) => a.slice(0, 6) + "..." + a.slice(-4);
const eth = (v) => Number(ethers.formatEther(v)).toFixed(4).replace(/\.?0+$/, "") + " ETH";
const isMine = () => account && state.holder.toLowerCase() === account.toLowerCase();

// ---------- pixel sprite ----------
// The potato is drawn as one SVG <rect> per pixel block, from a math ellipse.
const W = 24, H = 26, CX = 11.5, CY = 14, RX = 10.5, RY = 11.5;
const inBody = (x, y) => ((x - CX) / RX) ** 2 + ((y - CY) / RY) ** 2 <= 1;
const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;

// Per-mood color palettes.
const PAL = {
  idle:    { body: "#e8a64f", shade: "#c07a30", line: "#5a3010" },
  calm:    { body: "#e8a64f", shade: "#c07a30", line: "#5a3010" },
  nervous: { body: "#ee9a45", shade: "#c26f2a", line: "#5a3010" },
  panic:   { body: "#f0803c", shade: "#c2561f", line: "#5a2010" },
  boom:    { body: "#4a3426", shade: "#33241a", line: "#150c07" },
};

let eyeX = 0, eyeY = 0, lastKey = "";

// Redraw the sprite only when the mood or eye direction actually changes.
function drawSprite(mood) {
  const key = mood + eyeX + eyeY;
  if (key === lastKey) return;
  lastKey = key;

  const p = PAL[mood];
  let s = '<g transform="translate(2 2)">';

  // Body: fill the ellipse, outline the edge, shade the bottom-right.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inBody(x, y)) continue;
    const edge = !inBody(x - 1, y) || !inBody(x + 1, y) || !inBody(x, y - 1) || !inBody(x, y + 1);
    let c = p.body;
    if (edge) c = p.line;
    else if (!inBody(x + 1, y + 1) || !inBody(x + 2, y) || !inBody(x, y + 2)) c = p.shade;
    s += rect(x, y, 1, 1, c);
  }

  // Face details (skipped when exploded).
  if (mood !== "boom") {
    s += rect(5, 5, 3, 1, "#f8d48a") + rect(4, 6, 1, 2, "#f8d48a"); // shine
    s += rect(15, 6, 1, 1, p.shade) + rect(8, 20, 1, 1, p.shade) + rect(18, 19, 1, 1, p.shade) + rect(4, 18, 1, 1, p.shade); // freckles
  }

  // Stem + green leaf on top.
  s += rect(11, 1, 1, 3, "#5a3010") + rect(12, 0, 3, 1, "#5ee06a") + rect(12, 1, 2, 1, "#5ee06a") + rect(14, 1, 1, 1, "#2a8f38");
  // Feet.
  s += rect(6, 24, 5, 3, p.line) + rect(13, 24, 5, 3, p.line);
  // Cheeks.
  s += rect(3, 16, 2, 1, "#ff8aa6") + rect(19, 16, 2, 1, "#ff8aa6");

  const ex = eyeX, ey = eyeY;

  // Eyes (open) for calm/idle/nervous.
  if (mood === "calm" || mood === "idle" || mood === "nervous") {
    s += rect(7 + ex, 11 + ey, 2, 3, "#14091f") + rect(15 + ex, 11 + ey, 2, 3, "#14091f");
    s += rect(7 + ex, 11 + ey, 1, 1, "#fff") + rect(15 + ex, 11 + ey, 1, 1, "#fff");
  }
  // Smile for calm/idle.
  if (mood === "calm" || mood === "idle") {
    [[8, 17], [9, 18], [10, 19], [11, 19], [12, 19], [13, 19], [14, 18], [15, 17]]
      .forEach((m) => s += rect(m[0], m[1], 1, 1, "#14091f"));
  }
  // Wobbly mouth + sweat for nervous.
  if (mood === "nervous") {
    [[8, 18], [9, 17], [10, 18], [11, 17], [12, 18], [13, 17], [14, 18], [15, 17]]
      .forEach((m) => s += rect(m[0], m[1], 1, 1, "#14091f"));
    s += rect(21, 8, 2, 3, "#4fc3ff") + rect(21, 7, 1, 1, "#4fc3ff");
  }
  // Wide panicked eyes + open mouth + sweat for panic.
  if (mood === "panic") {
    s += rect(6, 10, 3, 4, "#fff") + rect(15, 10, 3, 4, "#fff");
    s += rect(7 + ex, 11 + ey, 1, 2, "#14091f") + rect(16 + ex, 11 + ey, 1, 2, "#14091f");
    s += rect(10, 17, 4, 4, "#14091f") + rect(11, 18, 2, 2, "#c0392b");
    s += rect(21, 8, 2, 3, "#4fc3ff") + rect(21, 7, 1, 1, "#4fc3ff") + rect(2, 20, 1, 2, "#4fc3ff") + rect(21, 20, 1, 2, "#4fc3ff");
  }
  // X eyes + flat mouth for the explosion.
  if (mood === "boom") {
    [[7, 11], [9, 11], [8, 12], [7, 13], [9, 13], [15, 11], [17, 11], [16, 12], [15, 13], [17, 13]]
      .forEach((m) => s += rect(m[0], m[1], 1, 1, "#ffd23f"));
    s += rect(9, 18, 6, 1, "#ffd23f");
  }

  s += "</g>";

  // Explosion sparks around the body.
  if (mood === "boom") {
    s += '<g class="spark">';
    [[2, 4, "#ffd23f"], [25, 5, "#ff4d2e"], [26, 16, "#ffd23f"], [1, 18, "#ff4d2e"], [24, 26, "#ffd23f"], [3, 26, "#ff4d2e"], [14, 1, "#fff"]]
      .forEach((q) => {
        s += rect(q[0] - 1, q[1], 3, 1, q[2]) + rect(q[0], q[1] - 1, 1, 3, q[2]);
      });
    s += "</g>";
  }

  $("sprite").innerHTML = s;
}

// ---------- fuse meter (one block per player) ----------
const SEG = 20;
$("fuse").innerHTML = "<i></i>".repeat(SEG);
function setPlayers(n) {
  [...$("fuse").children].forEach((el, i) => { el.className = i < n ? "on" : ""; });
}

// ---------- wallet / network ----------
function showStatus(html, isError = false) {
  $("status").innerHTML = html;
  $("status").className = isError ? "error" : "";
}

// Returns a shared BrowserProvider, or shows a warning if MetaMask is missing.
function getProvider() {
  if (!window.ethereum) {
    $("warning").style.display = "block";
    $("warning").textContent = "No wallet found. Open this page in the browser with MetaMask.";
    throw new Error("MetaMask not found");
  }
  if (!provider) provider = new ethers.BrowserProvider(window.ethereum);
  return provider;
}

// Checks the wallet is on Sepolia; updates the footer/warning accordingly.
async function showNetwork() {
  const n = await getProvider().getNetwork();
  const ok = n.chainId === SEPOLIA_CHAIN_ID;
  $("network").textContent = ok ? "Sepolia" : "chain " + n.chainId;
  $("warning").style.display = ok ? "none" : "block";
  if (!ok) $("warning").textContent = "Wrong network. Switch MetaMask to Sepolia.";
  return ok;
}

// ---------- game state ----------
// Reads all on-chain state in parallel and re-renders.
async function refresh() {
  try {
    if (!(await showNetwork())) return;
    const c = new ethers.Contract(CONTRACT, abi, getProvider());
    const [fee, moveFee, minF, maxF, round, started, holder, startedAt, pot, count, exploded] = await Promise.all([
      c.BUY_IN(), c.MOVE_FEE(), c.MIN_FUSE(), c.MAX_FUSE(), c.round(),
      c.started(), c.holder(), c.startedAt(), c.pot(), c.playerCount(), c.isExploded(),
    ]);
    state = { fee, moveFee, minF, maxF, round, started, holder, startedAt, pot, count, exploded, me: false };
    if (account) {
      state.me = await c.joined(round, account);
      winnings = await c.winnings(account);
      deposit = await c.deposit(account);
    }
    render();
  } catch (e) {
    showStatus("Could not read the game: " + (e.shortMessage || e.message), true);
  }
}

// Updates the HUD and decides what the main button does next.
function render() {
  $("players").textContent = state.count.toString();
  $("pot").textContent = eth(state.pot);
  $("holder").textContent = state.started ? (isMine() ? "YOU!" : short(state.holder)) : "NOBODY YET";

  const b = $("mainBtn");
  action = null;
  actionSession = false;

  if (!account) {
    b.textContent = "Connect wallet";
    b.disabled = false;
  } else if (state.exploded) {
    b.textContent = "Boom! Clean up first";
    b.disabled = true;
  } else if (state.started && isMine()) {
    b.textContent = "Give it!";
    b.disabled = false;
    action = (c) => c.give();
    actionSession = true; // signed locally, no MetaMask
  } else if (state.started) {
    b.textContent = state.me ? "Wait for it..." : "Round running";
    b.disabled = true;
  } else if (!state.me) {
    b.textContent = "Join (" + eth(state.fee) + ")";
    b.disabled = false;
    // The one MetaMask-confirmed tx: registers + funds the session key.
    action = (c) => c.join(getSessionWallet().address, { value: state.fee });
  } else if (state.count < 2n) {
    b.textContent = "Waiting for players";
    b.disabled = true;
  } else {
    b.textContent = "Start the round!";
    b.disabled = false;
    action = (c) => c.start();
    actionSession = true;
  }

  $("settleBtn").classList.toggle("hidden", !(account && state.exploded));
  $("withdrawBtn").classList.toggle("hidden", winnings === 0n);
  $("withdrawBtn").textContent = "Cash out " + eth(winnings);
  $("refundBtn").classList.toggle("hidden", deposit === 0n);
  $("refundBtn").textContent = "Refund " + eth(deposit);

  tick();
}

// Switches the stage mood/animation to match the current phase.
function setMood(mood, motion) {
  $("stage").className = "stage " + (mood === "boom" ? "boom-pop" : motion);
  document.body.classList.toggle("boom", mood === "boom");
  drawSprite(mood);
}

// No countdown: the potato just gets more nervous the longer the round runs.
function tick() {
  setPlayers(Number(state.count));
  if (state.exploded) { setMood("boom", ""); $("big").textContent = "BOOM!"; return; }
  if (!state.started) { setMood("idle", "bounce"); $("big").textContent = "LOBBY"; return; }

  const elapsed = Math.floor(Date.now() / 1000) - Number(state.startedAt);
  const min = Number(state.minF), max = Number(state.maxF);
  $("big").textContent = Math.floor(Date.now() / 1000) % 2 ? "TICK" : "TOCK";

  if (elapsed < min) setMood("calm", "bounce");
  else if (elapsed < (min + max) / 2) setMood("nervous", "wobble");
  else setMood("panic", "shake");
}

// ---------- actions ----------
// Connects MetaMask and shows the account in the footer.
async function connect() {
  try {
    signer = await getProvider().getSigner();
    account = await signer.getAddress();
    $("account").textContent = "Player " + short(account);
    await refresh();
  } catch (e) {
    showStatus("Could not connect: " + (e.shortMessage || e.message), true);
  }
}

// Sends a tx. When useSession is true it signs with the local session
// wallet (no MetaMask popup); otherwise MetaMask confirms.
async function send(label, makeTx, useSession = false) {
  try {
    $("mainBtn").disabled = true;
    const wallet = useSession ? getSessionWallet().connect(provider) : signer;
    showStatus(useSession ? "Sending (no MetaMask needed)..." : "Confirm in MetaMask...");
    const tx = await makeTx(new ethers.Contract(CONTRACT, abi, wallet));
    showStatus('Sent! Waiting for the block...<br><a target="_blank" rel="noopener" href="https://sepolia.etherscan.io/tx/' + tx.hash + '">View on Etherscan</a>');
    await tx.wait();
    showStatus(label + '<br><a target="_blank" rel="noopener" href="https://sepolia.etherscan.io/tx/' + tx.hash + '">View on Etherscan</a>');
  } catch (e) {
    showStatus("Failed: " + (e.shortMessage || e.message), true);
  }
  await refresh();
}

// ---------- wire up buttons ----------
$("mainBtn").onclick = () => {
  if (!account) return connect();
  if (action) send("Done!", action, actionSession);
};
$("settleBtn").onclick = () => send("Round cleaned up.", (c) => c.settle(), true);
$("withdrawBtn").onclick = () => send("Winnings sent to your wallet.", (c) => c.withdraw(), true);
$("refundBtn").onclick = () => send("Deposit refunded to your wallet.", (c) => c.refund(), true);

// Footer contract link.
$("contractLink").textContent = short(CONTRACT);
$("contractLink").href = "https://sepolia.etherscan.io/address/" + CONTRACT;

// Reload on network/account change so state stays correct.
if (window.ethereum) {
  window.ethereum.on?.("chainChanged", () => location.reload());
  window.ethereum.on?.("accountsChanged", () => location.reload());
}

// Eyes follow the cursor.
document.addEventListener("pointermove", (e) => {
  const r = $("sprite").getBoundingClientRect();
  const nx = Math.round(Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 250)));
  const ny = Math.round(Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 250)));
  if (nx !== eyeX || ny !== eyeY) { eyeX = nx; eyeY = ny; tick(); }
});

// ---------- boot ----------
drawSprite("idle");
refresh();
setInterval(refresh, 5000); // poll the chain
setInterval(tick, 500);     // animate the potato