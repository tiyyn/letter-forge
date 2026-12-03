# letter-forge

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tiyyn/letter-forge/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tiyyn/letter-forge/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Letter Forge — forge words from falling letter tiles. Drop letters into a six-column tray, link touching tiles into real words, and stamp all three orders (a long word, a word with a rare letter, four forgings) before the tray overflows. Rare letters pay more, but the forge drops a tile of its own every few seconds, so every word is a race against the heat.

## How a round plays

1. Click a column (or press `1`–`6`) to drop the next letter tile into it.
2. Click tiles that touch side-by-side to build a word of 3 or more letters, then press `Enter` or **FORGE**.
3. A real word vanishes, the tiles above fall down, and it scores points and stamps any order it matches. Fill all three orders to win; if a column fills to the top, the tray overflows and the round ends.
4. Letter values sit on each tile's corner: Q and Z are worth 10, J and X are worth 8, and longer words earn a length bonus.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No install, no network — the game is plain static files under `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pt730fvh&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
