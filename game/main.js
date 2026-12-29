// Aurora Sheet — match flow: ends, hammer, turns, sweeping and scoring.
// You skip the red stones against the Aurora Curling Club over 4 ends,
// four stones each per end. Aim with the mouse, set the turn, hold to
// charge the weight, release to throw, then sweep to bend the line.

import {
  SHEET, makeStone, stepAllStones, anyMoving, markOutOfPlay, scoreEnd,
} from "./physics.js";
import { SKIPS, planAiShot, throwAiShot } from "./ai.js";
import {
  TEAM_COLORS, drawIce, drawHouse, drawBrushTrail, drawStone,
  drawBrooms, drawAimLine, shotStoneOf,
} from "./render.js";
import {
  setSoundEnabled, playRelease, playHit, playSweep, playScore, playBlank,
} from "./sound.js";

const STONES_PER_END = 4;
const ENDS = 4;
const canvas = document.getElementById("sheet");
const ctx = canvas.getContext("2d");
const el = (id) => document.getElementById(id);

const game = {
  state: "aim",           // aim | charge | slide | aiWait | endDone | matchDone
  stones: [],
  trail: [],
  end: 1,
  thrown: { you: 0, ai: 0 },
  score: { you: 0, ai: 0 },
  endScores: [],
  hammer: "you",
  turn: "you",
  aimX: SHEET.houseX,
  curlDir: 1,
  power: 0.55,
  chargeDir: 1,
  sweeping: 0,
  activeStone: null,
  activeCurl: 1,
  aiTimer: 0,
  aiCall: "",
  message: "Your stone. Aim, then hold SPACE or the mouse to set the weight.",
  difficulty: "provincial",
  time: 0,
  lastSweepSound: 0,
};

function stonesLeft(team) {
  return STONES_PER_END - game.thrown[team];
}

function other(team) {
  return team === "you" ? "ai" : "you";
}

function resetEnd() {
  game.stones = [];
  game.trail = [];
  game.thrown = { you: 0, ai: 0 };
  game.turn = other(game.hammer); // hammer throws last
  game.activeStone = null;
  game.state = game.turn === "you" ? "aim" : "aiWait";
  game.aiTimer = 1.1;
  game.message = game.turn === "you"
    ? `End ${game.end}. You throw first, hammer with ${game.hammer === "you" ? "you" : "Aurora CC"}.`
    : `End ${game.end}. Aurora CC throws first.`;
  syncHud();
}

function newMatch() {
  game.end = 1;
  game.score = { you: 0, ai: 0 };
  game.endScores = [];
  game.hammer = "you";
  resetEnd();
}

// A ready-made late-end position, so anyone can jump into the tactics.
function exhibitionEnd() {
  newMatch();
  game.end = 3;
  game.score = { you: 3, ai: 2 };
  game.endScores = [{ you: 2, ai: 0 }, { you: 1, ai: 2 }];
  game.hammer = "ai";
  const placed = [
    ["ai", SHEET.houseX - 14, SHEET.houseY - 20],
    ["you", SHEET.houseX + 44, SHEET.houseY + 30],
    ["ai", SHEET.houseX - 66, SHEET.houseY + 44],
    ["you", SHEET.houseX + 8, SHEET.houseY + 118],
    ["ai", SHEET.houseX - 30, SHEET.houseY + 196],
    ["you", SHEET.houseX + 92, SHEET.houseY - 52],
  ];
  game.stones = placed.map(([team, x, y]) => {
    const stone = makeStone(team, x, y);
    stone.angle = x * 0.01;
    return stone;
  });
  game.thrown = { you: 3, ai: 3 };
  game.turn = "you";
  game.state = "aim";
  // A fading brush trail from the last swept stone.
  for (let i = 0; i < 26; i++) {
    game.trail.push({
      x: SHEET.houseX + 60 - i * 2.4,
      y: SHEET.houseY + 330 - i * 11,
      angle: 0.12, age: i * 0.03,
    });
  }
  game.message = "Exhibition end: one stone each left, hammer with Aurora CC. Take the shot stone out or draw inside it.";
  syncHud();
}

function releaseStone(team, vx, vy, curlDir) {
  const stone = makeStone(team, SHEET.houseX, SHEET.hackY);
  stone.vx = vx;
  stone.vy = vy;
  stone.spin = curlDir * 0.9;
  stone.moving = true;
  game.stones.push(stone);
  game.thrown[team] += 1;
  game.activeStone = stone;
  game.activeCurl = curlDir;
  game.sweeping = 0;
  game.state = "slide";
  playRelease();
  syncHud();
}

function throwPlayerStone() {
  const speed = 150 + game.power * 220;
  const dx = game.aimX - SHEET.houseX;
  const dy = SHEET.hackY - SHEET.houseY;
  const len = Math.hypot(dx, dy);
  game.message = "Stone away — sweep with SPACE / S / mouse wiggle to bend it!";
  releaseStone("you", (dx / len) * speed, -(dy / len) * speed, game.curlDir);
}

function throwAiTurn() {
  const skip = SKIPS[game.difficulty];
  const plan = planAiShot(game.stones, stonesLeft("ai"), game.hammer === "ai", skip);
  const shot = throwAiShot(plan, skip);
  game.aiCall = shot.call;
  game.message = `Aurora CC skip calls: “${shot.call}.” Sweep their stone? No — hands off!`;
  releaseStone("ai", shot.vx, shot.vy, shot.curlDir);
}

function finishStone() {
  markOutOfPlay(game.stones, game.activeStone);
  game.activeStone = null;
  game.sweeping = 0;
  const totalThrown = game.thrown.you + game.thrown.ai;
  if (totalThrown >= STONES_PER_END * 2) return finishEnd();
  game.turn = other(game.turn);
  if (stonesLeft(game.turn) === 0) game.turn = other(game.turn);
  if (game.turn === "you") {
    game.state = "aim";
    const shot = shotStoneOf(game.stones);
    game.message = shot
      ? `${TEAM_COLORS[shot.team].label} sits shot. ${stonesLeft("you")} stone(s) left for you.`
      : "House is empty. Draw one in.";
  } else {
    game.state = "aiWait";
    game.aiTimer = 1.15;
    game.message = "Aurora CC is reading the house…";
  }
  syncHud();
}

function finishEnd() {
  const result = scoreEnd(game.stones);
  const row = { you: 0, ai: 0 };
  if (result.team) {
    row[result.team] = result.points;
    game.score[result.team] += result.points;
    game.hammer = other(result.team); // scored-on team gets hammer
    playScore();
  } else {
    playBlank(); // blank end: hammer stays
  }
  game.endScores.push(row);
  if (game.end >= ENDS) {
    game.state = "matchDone";
    const verdict = game.score.you > game.score.ai
      ? "You win the Aurora Sheet!"
      : game.score.you < game.score.ai
        ? "Aurora CC takes it. Run it back?"
        : "A tied match — honours even on the sheet.";
    game.message = `Final: YOU ${game.score.you} — ${game.score.ai} AURORA CC. ${verdict}`;
  } else {
    game.state = "endDone";
    game.message = result.team
      ? `End ${game.end}: ${TEAM_COLORS[result.team].label} scores ${result.points}. Hammer to ${game.hammer === "you" ? "you" : "Aurora CC"}.`
      : `End ${game.end} blanked — no score, hammer stays.`;
  }
  syncHud();
}

function nextEnd() {
  if (game.state === "matchDone") return newMatch();
  game.end += 1;
  resetEnd();
}

function update(dt) {
  game.time += dt;
  for (const mark of game.trail) mark.age += dt;
  game.trail = game.trail.filter((m) => m.age < 2.6);

  if (game.state === "charge") {
    game.power += game.chargeDir * dt * 0.85;
    if (game.power > 1) { game.power = 1; game.chargeDir = -1; }
    if (game.power < 0.08) { game.power = 0.08; game.chargeDir = 1; }
    syncHud();
  }
  if (game.state === "aiWait") {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0) throwAiTurn();
  }
  if (game.state === "slide") {
    // The AI sweeps its own stone when it is travelling light.
    let sweeping = game.sweeping;
    if (game.activeStone && game.activeStone.team === "ai") {
      const speed = Math.hypot(game.activeStone.vx, game.activeStone.vy);
      sweeping = speed < 240 && game.activeStone.y > SHEET.houseY ? 0.85 : 0.25;
    }
    const sub = 3;
    for (let i = 0; i < sub; i++) {
      stepAllStones(game.stones, dt / sub, game.activeStone, game.activeCurl,
        sweeping, (a, b) => playHit(Math.min(1, Math.hypot(a.vx, a.vy) / 500)));
    }
    if (game.activeStone && sweeping > 0.1 && game.activeStone.moving) {
      const s = game.activeStone;
      const speed = Math.hypot(s.vx, s.vy) || 1;
      game.trail.push({
        x: s.x + (s.vx / speed) * 30,
        y: s.y + (s.vy / speed) * 30,
        angle: Math.atan2(s.vy, s.vx) + Math.PI / 2,
        age: 0,
      });
      if (game.time - game.lastSweepSound > 0.16) {
        playSweep();
        game.lastSweepSound = game.time;
      }
    }
    game.sweeping = Math.max(0, game.sweeping - dt * 2.4);
    if (!anyMoving(game.stones)) finishStone();
  }
}

function draw() {
  drawIce(ctx, 1234567);
  drawHouse(ctx);
  drawBrushTrail(ctx, game.trail);
  if ((game.state === "aim" || game.state === "charge") && game.turn === "you") {
    drawAimLine(ctx, game.aimX, game.curlDir, game.power);
    const preview = makeStone("you", SHEET.houseX, SHEET.hackY);
    preview.angle = game.curlDir * 0.5;
    drawStone(ctx, preview, false);
  }
  const shot = shotStoneOf(game.stones);
  for (const stone of game.stones) {
    if (!stone.out) drawStone(ctx, stone, stone === shot);
  }
  if (game.state === "slide" && game.activeStone) {
    const sweeping = game.activeStone.team === "ai" ? 0.8 : game.sweeping;
    drawBrooms(ctx, game.activeStone, sweeping, game.time);
  }
}

function stonePips(team) {
  let html = "";
  for (let i = 0; i < STONES_PER_END; i++) {
    const used = i < game.thrown[team];
    html += `<span class="pip ${team}${used ? " used" : ""}"></span>`;
  }
  return html;
}

function syncHud() {
  el("end-label").textContent = `END ${Math.min(game.end, ENDS)} / ${ENDS}`;
  el("hammer-label").textContent = game.hammer === "you" ? "🔨 HAMMER: YOU" : "🔨 HAMMER: AURORA CC";
  el("score-you").textContent = game.score.you;
  el("score-ai").textContent = game.score.ai;
  el("pips-you").innerHTML = stonePips("you");
  el("pips-ai").innerHTML = stonePips("ai");
  el("message").textContent = game.message;
  el("power-fill").style.width = `${Math.round(game.power * 100)}%`;
  el("curl-label").textContent = game.curlDir > 0 ? "Turn: OUT-TURN ↷" : "Turn: IN-TURN ↶";
  el("throw-btn").disabled = !(game.state === "aim" && game.turn === "you");
  el("next-btn").style.display =
    game.state === "endDone" || game.state === "matchDone" ? "" : "none";
  el("next-btn").textContent = game.state === "matchDone" ? "▶ New match" : "▶ Next end";
  const rows = game.endScores.map((row, i) =>
    `<tr><td>${i + 1}</td><td>${row.you}</td><td>${row.ai}</td></tr>`).join("");
  el("ends-table").innerHTML =
    `<tr><th>End</th><th>You</th><th>Aurora</th></tr>${rows}` +
    `<tr class="total"><td>Total</td><td>${game.score.you}</td><td>${game.score.ai}</td></tr>`;
}

// ---- controls -------------------------------------------------------------
function canvasX(event) {
  const rect = canvas.getBoundingClientRect();
  return (event.clientX - rect.left) * (SHEET.width / rect.width);
}

let lastMouseX = null;
canvas.addEventListener("mousemove", (event) => {
  const x = canvasX(event);
  if (game.state === "aim" && game.turn === "you") {
    game.aimX = Math.max(40, Math.min(SHEET.width - 40, x));
  }
  if (game.state === "slide" && game.activeStone?.team === "you" && lastMouseX !== null) {
    game.sweeping = Math.min(1, game.sweeping + Math.abs(x - lastMouseX) / 55);
  }
  lastMouseX = x;
});
canvas.addEventListener("mousedown", () => {
  if (game.state === "aim" && game.turn === "you") {
    game.state = "charge";
    game.power = 0.12;
    game.chargeDir = 1;
  }
});
window.addEventListener("mouseup", () => {
  if (game.state === "charge") throwPlayerStone();
});

window.addEventListener("keydown", (event) => {
  if (event.repeat && event.code !== "Space") return;
  if (event.code === "ArrowLeft") game.aimX = Math.max(40, game.aimX - 9);
  if (event.code === "ArrowRight") game.aimX = Math.min(SHEET.width - 40, game.aimX + 9);
  if (event.code === "KeyQ") { game.curlDir = -1; syncHud(); }
  if (event.code === "KeyE") { game.curlDir = 1; syncHud(); }
  if (event.code === "Space") {
    event.preventDefault();
    if (game.state === "aim" && game.turn === "you" && !event.repeat) {
      game.state = "charge";
      game.power = 0.12;
      game.chargeDir = 1;
    } else if (game.state === "slide" && game.activeStone?.team === "you") {
      game.sweeping = Math.min(1, game.sweeping + 0.34);
    }
  }
  if (event.code === "KeyS" && game.state === "slide" && game.activeStone?.team === "you") {
    game.sweeping = Math.min(1, game.sweeping + 0.34);
  }
});
window.addEventListener("keyup", (event) => {
  if (event.code === "Space" && game.state === "charge") throwPlayerStone();
});

el("throw-btn").addEventListener("click", () => {
  if (game.state === "aim" && game.turn === "you") throwPlayerStone();
});
el("curl-btn").addEventListener("click", () => {
  game.curlDir *= -1;
  syncHud();
});
el("power").addEventListener("input", (event) => {
  game.power = Number(event.target.value) / 100;
  syncHud();
});
el("next-btn").addEventListener("click", nextEnd);
el("new-btn").addEventListener("click", newMatch);
el("exhibition-btn").addEventListener("click", exhibitionEnd);
el("difficulty").addEventListener("change", (event) => {
  game.difficulty = event.target.value;
  game.message = `Aurora CC skip: ${SKIPS[game.difficulty].name}.`;
  syncHud();
});
el("sound-btn").addEventListener("click", (event) => {
  const on = event.target.dataset.on !== "1";
  event.target.dataset.on = on ? "1" : "0";
  event.target.textContent = on ? "🔊 Sound on" : "🔇 Sound off";
  setSoundEnabled(on);
});

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastFrame) / 1000);
  lastFrame = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

newMatch();
requestAnimationFrame(frame);

// Hooks for automated play-testing and screenshots.
window.__aurora = { game, newMatch, exhibitionEnd, throwPlayerStone, nextEnd, SHEET };
