// Letter Forge: the screen. It draws the state, wires mouse and keyboard,
// and keeps the heat countdown ticking while a round is in play.

import {
  COLS,
  ROWS,
  HEAT_SECONDS,
  bestWord,
  clearSelection,
  dropTile,
  forgeWord,
  letterValue,
  newRound,
  tapTile,
  tickHeat,
} from "./forge.js";
import { scoreWord } from "./words.js";

const $ = (id) => document.getElementById(id);

const trayEl = $("tray");
const scoreEl = $("score");
const nextTileEl = $("next-tile");
const heatFillEl = $("heat-fill");
const heatNoteEl = $("heat-note");
const ordersEl = $("orders");
const currentWordEl = $("current-word");
const wordPointsEl = $("word-points");
const forgedListEl = $("forged-words");
const feedbackEl = $("feedback");
const forgeBtn = $("forge-btn");

let state = newRound();
let heatTimer = null;
let shakeCells = new Set();

function cellKey(r, c) {
  return r + "," + c;
}

function selectedWord() {
  return state.selected.map(({ r, c }) => state.grid[r][c]).join("");
}

function drawTray() {
  trayEl.innerHTML = "";
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      const letter = state.grid[r][c];
      if (letter !== null) {
        const tile = document.createElement("button");
        tile.className = "tile";
        tile.dataset.r = String(r);
        tile.dataset.c = String(c);
        tile.type = "button";
        if (state.selected.some((p) => p.r === r && p.c === c)) tile.classList.add("picked");
        if (shakeCells.has(cellKey(r, c))) tile.classList.add("shake");
        if (state.freshCell && state.freshCell.r === r && state.freshCell.c === c) tile.classList.add("fresh");
        tile.innerHTML = `<span>${letter}</span><span class="val">${letterValue(letter)}</span>`;
        tile.addEventListener("click", () => {
          tapTile(state, r, c);
          drawAll();
        });
        cell.appendChild(tile);
      }
      trayEl.appendChild(cell);
    }
  }
}

function drawOrders() {
  ordersEl.innerHTML = "";
  for (const order of state.orders) {
    const box = document.createElement("div");
    box.className = "order" + (order.done ? " done" : "");
    box.innerHTML = `<div class="order-name">${order.name}</div><div class="order-desc">${order.desc}</div>`;
    ordersEl.appendChild(box);
  }
}

function drawSide() {
  scoreEl.textContent = String(state.score);
  nextTileEl.textContent = state.phase === "playing" ? state.nextLetter : "—";
  const word = selectedWord();
  currentWordEl.textContent = word || "—";
  wordPointsEl.textContent = word.length >= 3 ? `worth ${scoreWord(word)} points if forged` : "";
  forgeBtn.disabled = state.selected.length < 3;
  forgedListEl.innerHTML = "";
  for (const entry of [...state.forged].reverse().slice(0, 8)) {
    const li = document.createElement("li");
    li.innerHTML = `<b>${entry.word}</b> <span class="pts">+${entry.points}</span>`;
    forgedListEl.appendChild(li);
  }
  heatFillEl.style.width = `${(100 * (HEAT_SECONDS - state.heatLeft)) / HEAT_SECONDS}%`;
  heatNoteEl.textContent =
    state.phase === "playing" ? `next auto-drop in ${state.heatLeft}s` : "the forge rests";
  feedbackEl.textContent = state.message;
  feedbackEl.className = "feedback" + (state.messageKind ? " " + state.messageKind : "");
}

function drawAll() {
  drawTray();
  drawOrders();
  drawSide();
}

function showScreen(name) {
  for (const id of ["title-screen", "play-screen", "end-screen"]) {
    $(id).classList.toggle("hidden", id !== name + "-screen");
  }
  document.getElementById("app").className = "screen-" + name;
}

function startHeat() {
  stopHeat();
  heatTimer = window.setInterval(() => {
    tickHeat(state);
    if (state.phase !== "playing") {
      stopHeat();
      if (state.phase !== "playing") showEnd();
    }
    drawAll();
  }, 1000);
}

function stopHeat() {
  if (heatTimer !== null) {
    window.clearInterval(heatTimer);
    heatTimer = null;
  }
}

function startRound() {
  state = newRound();
  shakeCells = new Set();
  showScreen("play");
  drawAll();
  startHeat();
}

function showEnd() {
  stopHeat();
  const won = state.phase === "won";
  $("end-title").textContent = won ? "The forge is yours!" : "The tray overflowed";
  $("end-story").textContent = state.endReason;
  $("end-score").textContent = String(state.score);
  $("end-words").textContent = String(state.forged.length);
  const best = bestWord(state);
  $("end-best").textContent = best ? `${best.word} (+${best.points})` : "—";
  const list = $("end-orders");
  list.innerHTML = "";
  for (const order of state.orders) {
    const li = document.createElement("li");
    li.className = order.done ? "done" : "missed";
    li.textContent = `${order.done ? "✓" : "✗"} ${order.name} — ${order.desc}`;
    list.appendChild(li);
  }
  showScreen("end");
}

function tryForge() {
  const before = state.selected.map((p) => cellKey(p.r, p.c));
  const ok = forgeWord(state);
  if (!ok && state.selected.length >= 3) {
    shakeCells = new Set(before);
    drawAll();
    window.setTimeout(() => {
      shakeCells = new Set();
      drawAll();
    }, 400);
  } else {
    drawAll();
  }
  if (state.phase !== "playing") showEnd();
}

$("start-btn").addEventListener("click", startRound);
$("again-btn").addEventListener("click", startRound);
$("clear-btn").addEventListener("click", () => {
  clearSelection(state);
  drawAll();
});
forgeBtn.addEventListener("click", tryForge);
document.querySelectorAll(".column-hints button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const col = Number(btn.dataset.col);
    dropTile(state, col);
    drawAll();
    if (state.phase !== "playing") showEnd();
  });
});

document.addEventListener("keydown", (event) => {
  if (state.phase !== "playing") return;
  if (event.key >= "1" && event.key <= String(COLS)) {
    dropTile(state, Number(event.key) - 1);
    drawAll();
    if (state.phase !== "playing") showEnd();
  } else if (event.key === "Enter") {
    tryForge();
  } else if (event.key === "Escape") {
    clearSelection(state);
    drawAll();
  }
});

/**
 * Demo states for screenshots: the page reads ?demo=play or ?demo=end and
 * seeds a real mid-game or finished round, so a screenshot shows the game
 * as it is actually played.
 */
export function seedDemo(kind) {
  if (kind === "play") {
    state = newRound(() => "E");
    state.grid[5] = ["F", "O", "R", "G", "E", null];
    state.grid[4] = ["S", "M", "I", "T", "H", null];
    state.grid[3] = [null, null, "A", null, null, null];
    state.nextLetter = "N";
    state.score = 33;
    state.forged = [
      { word: "SMITH", points: 30 },
      { word: "ORE", points: 3 },
    ];
    state.orders[0].done = true;
    state.selected = [
      { r: 5, c: 0 },
      { r: 5, c: 1 },
      { r: 5, c: 2 },
      { r: 5, c: 3 },
      { r: 5, c: 4 },
    ];
    state.message = `"SMITH" forged! +30 points. Order stamped: LONG HEAT.`;
    state.messageKind = "good";
    state.heatLeft = 9;
    showScreen("play");
    drawAll();
    startHeat();
  } else if (kind === "end") {
    state = newRound(() => "E");
    state.phase = "won";
    state.score = 140;
    state.forged = [
      { word: "SMITH", points: 30 },
      { word: "FORGE", points: 27 },
      { word: "QUENCH", points: 80 },
      { word: "ORE", points: 3 },
    ];
    for (const order of state.orders) order.done = true;
    state.endReason = "Every order is stamped — the forge is yours.";
    showEnd();
  }
  // "title" (or anything else) leaves the plain title screen up.
}

const demo = new URLSearchParams(window.location.search).get("demo");
if (demo === "play" || demo === "end") seedDemo(demo);
drawAll();
