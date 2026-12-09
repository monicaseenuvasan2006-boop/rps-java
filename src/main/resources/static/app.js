const EMOJI = { rock: "✊", paper: "✋", scissors: "✌️" };
const COUNTDOWN = ["Rock...", "Paper...", "Scissors...", "SHOOT!"];
const STEP_MS = 450;

// game modes: first to N points wins the match (0 = endless)
const MODES = [
  { label: "Best of 5", target: 3 },
  { label: "Best of 3", target: 2 },
  { label: "Best of 9", target: 5 },
  { label: "Endless", target: 0 },
];

let modeIndex = 0;
let scoreYou = 0, scoreCpu = 0, round = 1, streak = 0;
let busy = false;
let soundOn = true;
let history = [];

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- sound (tiny beeps made in the browser, no files) ---------- */
let audio;
function beep(freq, ms, type, vol) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.value = vol || 0.08;
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + ms / 1000);
    o.connect(g); g.connect(audio.destination);
    o.start(); o.stop(audio.currentTime + ms / 1000);
  } catch (e) { /* sound is optional */ }
}
function winSound()  { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 160, "triangle", 0.1), i * 110)); }
function loseSound() { [330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 200, "sawtooth", 0.06), i * 140)); }

/* ---------- confetti ---------- */
const canvas = $("confetti");
const ctx = canvas.getContext("2d");
let pieces = [];
function resizeCanvas() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener("resize", resizeCanvas); resizeCanvas();

function confetti(amount) {
  const colors = ["#ffd23f", "#5dffb0", "#ff7a8a", "#6ec1ff", "#c79bff"];
  for (let i = 0; i < amount; i++) {
    pieces.push({
      x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.4,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
      size: 6 + Math.random() * 7, color: colors[i % colors.length],
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 120 + Math.random() * 60,
    });
  }
  if (pieces.length === amount) requestAnimationFrame(drawConfetti);
}
function drawConfetti() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  pieces = pieces.filter((p) => p.life > 0 && p.y < canvas.height + 20);
  pieces.forEach(function (p) {
    p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  });
  if (pieces.length) requestAnimationFrame(drawConfetti);
  else ctx.clearRect(0, 0, canvas.width, canvas.height);
}

/* ---------- UI helpers ---------- */
function setBanner(text, cls) {
  const b = $("banner");
  b.textContent = text;
  b.className = "banner" + (cls ? " " + cls : "");
}
function setChoicesEnabled(on) {
  document.querySelectorAll(".choice").forEach((c) => { c.disabled = !on; });
}
function bump(id) {
  const el = $(id);
  el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
}
function updateScoreboard() {
  $("score-you").textContent = scoreYou;
  $("score-cpu").textContent = scoreCpu;
  $("round-label").textContent = "Round " + round;
  $("btn-mode").textContent = MODES[modeIndex].label;
  $("streak").textContent = streak >= 2 ? "🔥 " + streak + " win streak!" : "";
}
function renderHistory() {
  const box = $("history");
  box.innerHTML = "";
  history.slice(-10).forEach(function (r) {
    const d = document.createElement("div");
    d.className = "dot " + r;
    d.textContent = r === "win" ? "W" : r === "lose" ? "L" : "D";
    box.appendChild(d);
  });
}

/* ---------- one round ---------- */
async function playRound(choice) {
  if (busy) return;
  busy = true;
  setChoicesEnabled(false);
  document.querySelector('.choice[data-choice="' + choice + '"]').classList.add("picked");

  const you = $("hand-you"), cpu = $("hand-cpu");
  you.className = "hand left shaking"; cpu.className = "hand right shaking";
  you.textContent = EMOJI.rock; cpu.textContent = EMOJI.rock;

  // ask the Java server for the result while the hands are shaking
  const request = fetch("/api/play", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ choice: choice }),
  }).then((r) => { if (!r.ok) throw new Error("bad response"); return r.json(); });

  for (let i = 0; i < COUNTDOWN.length; i++) {
    setBanner(COUNTDOWN[i], "countdown");
    beep(i < 3 ? 440 : 880, 120, "square", 0.05);
    await sleep(STEP_MS);
  }

  let result;
  try { result = await request; }
  catch (e) {
    you.className = "hand left"; cpu.className = "hand right";
    setBanner("Server problem. Try again!", "lose");
    document.querySelectorAll(".choice").forEach((c) => c.classList.remove("picked"));
    setChoicesEnabled(true); busy = false;
    return;
  }

  // reveal
  you.textContent = EMOJI[result.player]; cpu.textContent = EMOJI[result.computer];
  you.className = "hand left reveal"; cpu.className = "hand right reveal";

  if (result.result === "win") {
    scoreYou++; streak++; bump("score-you");
    you.classList.add("winner"); cpu.classList.add("loser");
    setBanner("You win this round!", "win"); winSound(); confetti(70);
  } else if (result.result === "lose") {
    scoreCpu++; streak = 0; bump("score-cpu");
    cpu.classList.add("winner"); you.classList.add("loser");
    setBanner("Computer wins this round!", "lose"); loseSound();
    $("app").classList.remove("shake"); void $("app").offsetWidth; $("app").classList.add("shake");
  } else {
    setBanner("It's a draw!", "draw"); beep(400, 200, "sine", 0.08);
  }

  history.push(result.result);
  round++;
  updateScoreboard();
  renderHistory();

  await sleep(900);
  document.querySelectorAll(".choice").forEach((c) => c.classList.remove("picked"));

  const target = MODES[modeIndex].target;
  if (target && (scoreYou >= target || scoreCpu >= target)) {
    showMatchOver(scoreYou >= target);
  } else {
    setChoicesEnabled(true);
  }
  busy = false;
}

/* ---------- match over ---------- */
function showMatchOver(youWon) {
  $("modal-emoji").textContent = youWon ? "🏆" : "🤖";
  $("modal-title").textContent = youWon ? "You won the match!" : "Computer won the match";
  $("modal-text").textContent = "Final score: You " + scoreYou + " - " + scoreCpu + " Computer";
  $("overlay").classList.remove("hidden");
  if (youWon) { winSound(); confetti(160); setTimeout(() => confetti(120), 400); }
  else loseSound();
}

function resetGame() {
  scoreYou = 0; scoreCpu = 0; round = 1; streak = 0; history = [];
  busy = false;
  $("overlay").classList.add("hidden");
  $("hand-you").className = "hand left"; $("hand-cpu").className = "hand right";
  $("hand-you").textContent = EMOJI.rock; $("hand-cpu").textContent = EMOJI.rock;
  setBanner("Pick your move!");
  setChoicesEnabled(true);
  updateScoreboard(); renderHistory();
}

/* ---------- wiring ---------- */
document.querySelectorAll(".choice").forEach(function (c) {
  c.addEventListener("click", () => playRound(c.dataset.choice));
});
$("btn-reset").addEventListener("click", resetGame);
$("btn-again").addEventListener("click", resetGame);
$("btn-mode").addEventListener("click", function () {
  modeIndex = (modeIndex + 1) % MODES.length;
  resetGame();
});
$("btn-sound").addEventListener("click", function () {
  soundOn = !soundOn;
  $("btn-sound").innerHTML = soundOn ? "&#128266;" : "&#128263;";
});
addEventListener("keydown", function (e) {
  const map = { r: "rock", p: "paper", s: "scissors" };
  const choice = map[e.key.toLowerCase()];
  if (choice && !e.ctrlKey && !e.metaKey && !e.altKey) playRound(choice);
});

updateScoreboard();
