// Letter Forge: the entry point. It pulls in the screen module, which
// draws the title screen, wires the controls, and reads ?demo=play or
// ?demo=end to seed a mid-game or finished round for screenshots.
import "./ui.js";

// A tiny handle for automated checks: the page exposes its state so a
// headless browser can ask whether a round is in play, won, or lost,
// what the score is, and which words have been forged so far.
window.letterForge = {
  phase: () => document.getElementById("app").className.replace("screen-", ""),
  score: () => document.getElementById("score").textContent,
  forged: () =>
    [...document.querySelectorAll("#forged-words li b")].map((el) => el.textContent),
  feedback: () => document.getElementById("feedback").textContent,
};
