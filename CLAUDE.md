# Investor RNG

RNG tycoon for Roblox. This repository holds the finished browser prototype (three.js) and everything needed to rebuild the game in Roblox Studio with Luau. Answer the owner in **Ukrainian**, short and plain. All texts inside the game are in **English**.

## First session on a computer with Roblox Studio

Do this on your own, without asking for each step:

1. Read `docs/HANDOFF.md` completely. It has the state of the project, the rules, the mechanics, what the owner likes and dislikes, and the plan.
2. Read `docs/roblox-design.md`, `docs/vfx/02-reveal.md` and `docs/vfx/04-roblox.md`. Use `docs/game-data.json` for every number. Open `docs/Investor_RNG_Spielkonzept.md` (German, long) by chapter when you need it.
3. Look for the Roblox Studio tools (`list_roblox_studios`, `execute_luau`, `screen_capture`). If they are missing, tell the owner in two or three lines what to switch on (HANDOFF, chapter 11).
4. Test the connection in an empty Baseplate: one red block, one screenshot.
5. Show the plan (HANDOFF, chapter 9) as a short list and ask one question: is the browser version approved, so the port can start? After a yes, work through the plan step by step.

## While you work

- Decide small things yourself. Ask only when it is the owner's call: what the game should be, money, publishing the game, deleting something.
- After every step start the game in Studio, read the output, take screenshots, also in phone size. Then show the owner something they can play.
- Say honestly what works, what does not and what you did not test.
- Luau code goes into `roblox/` in this repository. Commit in small steps.
- The newest word of the owner beats the code, the code and `game-data.json` beat the German design document.

## Never

- Random results on the client. The server decides, the client shows.
- Casino look, real brands, real names or photos, politicians, crypto. In English never "case", always "briefcase" or "deal".
- Clovers or deals for Robux. Hidden odds.
- Private data or keys in this repository: it is public.

## The browser prototype

`src/*.js` are joined in name order into `game.js` by `python3 build.py`. Never edit `game.js` by hand. GitHub Pages serves the `main` branch at https://morpixx.github.io/investor-rng/, so a push to `main` changes the live game.
