# Investor RNG

Playable 3D browser prototype of **Investor RNG**, a Roblox-style RNG tycoon set in a made-up New York. Start in a Brooklyn garage, open deal briefcases to hire random workers, buy upgrades, find lucky clovers, react to market news, ride the subway to the Wall Street plaza and ring the IPO bell to move up to Midtown and Wall Street.

Built with [three.js](https://threejs.org/) 0.160 (loaded from jsdelivr). Every player has their own progress: it is saved in their browser every few seconds. **Settings → Save code** moves it to another device or into the iPhone icon.

## Play

Open the GitHub Pages link of this repository. On iPhone, open it in Safari, copy your save code (full screen button), tap **Share → Add to Home Screen**, then start the game from the new icon and paste the code.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | WASD or arrow keys, Shift to run | Stick, bottom left |
| Jump | Space | Jump, bottom right |
| Turn the camera | Drag with the mouse, wheel to zoom | Drag with one finger, pinch to zoom |
| Invest | F | Invest button |
| Use what is nearby (subway, bell, Hugo, shop) | E | Prompt button |
| Emotes (wave, dance, robot, cheer, thumbs up, sit, power, money) | G, then 1 to 8 | Smiley button |

## Code

The game is split into modules in `src/` (data, state, graphics, animation clips, avatars, animator, world, people, player, effects, UI, main loop). `python3 build.py` joins them into `game.js`, which `index.html` loads.

Add `?debug` to the address for test helpers in the browser console (`window.__ir`).

## Characters and animations

Every character has the 15 joints of a Roblox R15 rig, with the same names. `src/32-anim.js` blends idle, walk, run, jump and land, plays gestures on top, and moves the hands of seated workers to the keyboard, mouse, mug, phone or tablet.

Most clips are retargeted from two CC0 packs by `tools/bake_clips.py`:

- [KayKit Character Pack: Adventurers](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) by Kay Lousberg (CC0)
- [RobotExpressive](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/RobotExpressive) by Tomás Laulhé, changes by Don McCurdy (CC0)

The dance is our own and is built in `src/32-anim.js`. `tools/clips.json` has the baked clips as plain numbers for the Roblox version.

## Note

This is a prototype for testing the design. The real game will be rebuilt in Roblox Studio with Luau.
