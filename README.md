# Investor RNG

Playable 3D browser prototype of **Investor RNG**, a Roblox-style RNG tycoon set in a made-up New York. Start in a Brooklyn garage, open deal briefcases to hire random workers, buy upgrades, find lucky clovers, react to market news, ride the subway to the Wall Street plaza and ring the IPO bell to move up to Midtown and Wall Street.

Built with [three.js](https://threejs.org/) 0.160 (loaded from jsdelivr). Progress is saved in your browser.

## Play

Open the GitHub Pages link of this repository. On iPhone, open it in Safari, tap **Share → Add to Home Screen**, then start the game from the new icon to play full screen.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | WASD or arrow keys, Shift to run | Stick, bottom left |
| Jump | Space | Jump, bottom right |
| Turn the camera | Drag with the mouse, wheel to zoom | Drag with one finger, pinch to zoom |
| Invest | F | Invest button |
| Use what is nearby (subway, bell, Hugo, shop) | E | Prompt button |

## Code

The game is split into modules in `src/` (data, state, graphics, avatars, world, player, effects, UI, main loop). `python3 build.py` joins them into `game.js`, which `index.html` loads.

Add `?debug` to the address for test helpers in the browser console (`window.__ir`).

## Note

This is a prototype for testing the design. The real game will be rebuilt in Roblox Studio with Luau.
