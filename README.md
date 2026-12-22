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
| Rival Tower: hit and block when the ring closes, ALL IN | Space, E | Tap anywhere, ALL IN button |
| Emotes (wave, dance, robot, cheer, thumbs up, sit, power, money) | G, then 1 to 8 | Smiley button |

## Code

The game is split into modules in `src/` (data, state, graphics, animation clips, avatars, animator, world, people, player, effects, UI, main loop). `python3 build.py` joins them into `game.js`, which `index.html` loads. It also gives every build a version (`version.json`): an open game checks it every few minutes and loads a newer build by itself.

Add `?debug` to the address for test helpers in the browser console (`window.__ir`).

## Gear

Every worker and every tower rival has a tool of their own (`src/31-gear.js`): from the coffee cannon of the intern and the hacker laptop of the Spreadsheet Nerd to the time spear and the sword of The Megacorp. From Mythic on they wear armour. Gold, Diamond and Rainbow versions colour the whole outfit. At a desk the weapon hangs on the back, in a tower fight it follows the hand.

## Rival Tower

The second part of the game: your 5 rarest investors against one big rival per floor, 20 floors and then endless ones with better loot the higher you climb. Auto-Invest makes no deals while you are inside. Rules, rivals and loot are in `src/67-tower.js`, the arena, the moves and the fight are in `src/68-battle.js`.

## Coach bus

Every 10 minutes there is a 5 % chance that the coach bus stops in front of your office for 5 minutes (the first visit is certain). It brings three of seven coaches, who raise your income forever (+10 % to +100 %), and rare goods such as clovers. A coach you cannot pay yet can be held, the price then stays the same until your next IPO. Hired coaches stand in your lobby. Everything is in `src/69-coach.js`. To see the bus right away: Settings, Prototype tools, Coach bus.

## Characters and animations

New workers appear on a stage of their own (`src/62-pull.js`): a stock chart climbs through the rarities, rare workers show as a dark shape first. From Mythic on the lights go out: the case beats like a heart, tears open, shakes, and after a short silence the worker is there. The subway ride (`src/64-metro.js`) is a cutscene with stairs, a station and a train; a tap skips it. `src/66-faces.js` draws the portraits for the Team and Index windows.

Every character has the 15 joints of a Roblox R15 rig, with the same names. `src/32-anim.js` blends idle, walk, run, jump and land, plays gestures on top, and moves the hands of seated workers to the keyboard, mouse, mug, phone or tablet.

Most clips are retargeted from two CC0 packs by `tools/bake_clips.py`:

- [KayKit Character Pack: Adventurers](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) by Kay Lousberg (CC0)
- [RobotExpressive](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/RobotExpressive) by Tomás Laulhé, changes by Don McCurdy (CC0)

The dance is our own and is built in `src/32-anim.js`. `tools/clips.json` has the baked clips as plain numbers for the Roblox version.

## Note

This is a prototype for testing the design. The real game will be rebuilt in Roblox Studio with Luau.
