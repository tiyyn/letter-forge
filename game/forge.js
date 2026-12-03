// Letter Forge: the rules of the game, kept apart from the screen.
// A state object is plain data; every move returns a fresh event list the
// screen turns into messages and highlights.

import { isForgeable, LETTER_BAG, LETTER_VALUES, scoreWord } from "./words.js";

export const COLS = 6;
export const ROWS = 6;
export const HEAT_SECONDS = 14;
export const RARE_LETTERS = new Set(["Q", "Z", "J", "X"]);

/** The three orders a round asks for. Each one names its own test. */
export function freshOrders() {
  return [
    {
      id: "long",
      name: "LONG HEAT",
      desc: "Forge a word of 5 or more letters.",
      done: false,
      test: (word) => word.length >= 5,
    },
    {
      id: "rare",
      name: "RARE ORE",
      desc: "Forge a word holding Q, Z, J or X.",
      done: false,
      test: (word) => [...word].some((ch) => RARE_LETTERS.has(ch)),
    },
    {
      id: "four",
      name: "FOUR FORGINGS",
      desc: "Forge 4 words in one round.",
      done: false,
      test: (_word, forgedCount) => forgedCount >= 4,
    },
  ];
}

/** A brand-new round. `pick` draws letters so tests can fix the bag. */
export function newRound(pick = drawLetter) {
  return {
    phase: "playing", // "playing" | "won" | "lost"
    grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
    nextLetter: pick(),
    pick,
    score: 0,
    forged: [], // { word, points } in the order they were forged
    orders: freshOrders(),
    selected: [], // [{ r, c }] in the order the player tapped them
    message: "Drop a tile, then link tiles into a word.",
    messageKind: "",
    heatLeft: HEAT_SECONDS,
    endReason: "",
    freshCell: null, // { r, c } of the tile that just landed, for the drop animation
  };
}

export function drawLetter() {
  return LETTER_BAG[Math.floor(Math.random() * LETTER_BAG.length)];
}

/** The lowest empty row of a column, or -1 when the column is full. */
export function landingRow(state, col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (state.grid[r][col] === null) return r;
  }
  return -1;
}

function wordOf(state) {
  return state.selected.map(({ r, c }) => state.grid[r][c]).join("");
}

function neighbours(a, b) {
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
}

/**
 * Drop the next letter into a column. Returns false when the column is
 * full (the tray overflows and the round is lost).
 */
export function dropTile(state, col) {
  if (state.phase !== "playing") return false;
  const row = landingRow(state, col);
  if (row < 0) {
    endRound(state, "lost", "The tray overflowed — column " + (col + 1) + " was already full.");
    return false;
  }
  state.grid[row][col] = state.nextLetter;
  state.freshCell = { r: row, c: col };
  state.nextLetter = state.pick();
  state.selected = [];
  state.message = "Tile dropped. Link tiles into a word, or drop another.";
  state.messageKind = "";
  return true;
}

/** The forge heats up: a tile falls into a random column on its own. */
export function heatDrop(state) {
  if (state.phase !== "playing") return;
  const col = Math.floor(Math.random() * COLS);
  const row = landingRow(state, col);
  if (row < 0) {
    endRound(state, "lost", "The forge overheated and the tray overflowed.");
    return;
  }
  state.grid[row][col] = state.pick();
  state.freshCell = { r: row, c: col };
  state.selected = [];
  state.message = "The forge dropped a tile of its own into column " + (col + 1) + ".";
  state.messageKind = "";
  state.heatLeft = HEAT_SECONDS;
}

/** One second of heat: the countdown ticks, and at zero the forge drops. */
export function tickHeat(state) {
  if (state.phase !== "playing") return;
  state.heatLeft -= 1;
  if (state.heatLeft <= 0) heatDrop(state);
}

/**
 * Tap a tile: start a chain, extend it to a touching tile, or step back
 * to an earlier tile in the chain.
 */
export function tapTile(state, r, c) {
  if (state.phase !== "playing") return;
  if (state.grid[r][c] === null) return;
  const at = state.selected.findIndex((p) => p.r === r && p.c === c);
  if (at >= 0) {
    state.selected = state.selected.slice(0, at + 1);
  } else if (state.selected.length === 0) {
    state.selected = [{ r, c }];
  } else {
    const last = state.selected[state.selected.length - 1];
    if (neighbours(last, { r, c })) state.selected.push({ r, c });
  }
  state.freshCell = null;
  const word = wordOf(state);
  state.message = word ? `Selected: ${word}` : "Drop a tile, then link tiles into a word.";
  state.messageKind = "";
}

/** Clear the current chain without forging it. */
export function clearSelection(state) {
  state.selected = [];
  state.message = "Selection cleared.";
  state.messageKind = "";
}

/**
 * Forge the selected chain into a word. A real word vanishes from the
 * tray, scores, and may stamp orders; anything else shakes and stays.
 */
export function forgeWord(state) {
  if (state.phase !== "playing") return false;
  const word = wordOf(state);
  if (word.length < 3) {
    state.message = "Pick at least 3 letters to forge a word.";
    state.messageKind = "bad";
    return false;
  }
  if (!isForgeable(word)) {
    state.message = `"${word}" is not in the wordbook — try another link.`;
    state.messageKind = "bad";
    return false;
  }
  const points = scoreWord(word);
  state.score += points;
  state.forged.push({ word, points });
  for (const { r, c } of state.selected) state.grid[r][c] = null;
  settleTray(state);
  state.selected = [];
  state.freshCell = null;
  const stamped = [];
  for (const order of state.orders) {
    if (!order.done && order.test(word, state.forged.length)) {
      order.done = true;
      stamped.push(order.name);
    }
  }
  const best = state.forged.reduce((a, b) => (b.word.length > a.word.length ? b : a), state.forged[0]);
  state.message =
    `"${word}" forged! +${points} points.` +
    (stamped.length ? ` Order stamped: ${stamped.join(", ")}.` : "") +
    (best.word === word && word.length >= 5 ? " A fine long word." : "");
  state.messageKind = "good";
  if (state.orders.every((o) => o.done)) {
    endRound(state, "won", "Every order is stamped — the forge is yours.");
  }
  return true;
}

function endRound(state, phase, reason) {
  state.phase = phase;
  state.endReason = reason;
  state.selected = [];
}

/** Gravity: after a forge, the tiles above a gap fall down to fill it. */
function settleTray(state) {
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (state.grid[r][c] !== null) {
        state.grid[write][c] = state.grid[r][c];
        if (write !== r) state.grid[r][c] = null;
        write -= 1;
      }
    }
  }
}

/** The player's best (longest) forged word, or null when none yet. */
export function bestWord(state) {
  if (state.forged.length === 0) return null;
  return state.forged.reduce((a, b) => (b.word.length > a.word.length ? b : a));
}

/** Letter value shown on a tile's corner. */
export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 1;
}
