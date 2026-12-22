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

The second part of the game: your 5 rarest investors against one big rival per floor. 100 floors, the loot gets better the higher you climb. 20 named rivals come back stronger, nine legends (parodies with made-up names) wait on their own floors, the last one on floor 100. After floor 20 **Endless** opens: wave after wave until you lose or stop. **AUTO** plays by itself, so the tower works while you are AFK, but your own taps are stronger. Auto-Invest makes no deals while you are inside. Rules, rivals and loot are in `src/67-tower.js`, the arena, the moves and the fight are in `src/68-battle.js`.

## Recruiters, Fusion Lab, Takeover

Tabs in the Team window (`src/69-hr.js`, `src/69-pass.js`).

- **Recruiters** (from IPO 1): a worker leaves the desk and makes a deal every 10 seconds with your luck times their own luck, also while you are away.
- **Fusion Lab** (from IPO 2): nine secret recipes, three certain workers become one that no briefcase has. A wrong mix costs nothing.
- **Hostile takeover** (from IPO 2, off by default): poach workers from others, defend your own. The other players are samples in the prototype.

## Invest Pass, Holding, one hour

- **Invest Pass:** 30 levels in 28 days with a free and a premium row, in the Quests window.
- **Holding** (from IPO 10): a deeper restart, income ×3 and luck +50% forever, in the IPO window.
- **One hour in the game** on one day: a free Diamond clover, in the Quests window.

## Big reveals

From Secret up the screen goes completely black and hides the rarity, the dark cracks and shatters, and every worker has a scene of their own (`src/63-*.js`). Try it: Settings → Prototype tools → Next deal rarity.

## Mythical clover

The fourth and rarest clover is red: ×1,000,000 luck for one deal, and the first worker is always Secret or better. Workers at desks almost never find one; 10 Diamond clovers make one in the Workshop.

## Coach bus

Every 10 minutes there is a 5 % chance that the coach bus stops in front of your office for 5 minutes (the first visit is certain). It brings three of seven coaches, who raise your income forever (+10 % to +100 %), and rare goods such as clovers. A coach you cannot pay yet can be held, the price then stays the same until your next IPO. Hired coaches stand in your lobby. Everything is in `src/69-coach.js`. To see the bus right away: Settings, Prototype tools, Coach bus.

## Characters and animations

New workers appear on a stage of their own (`src/62-pull.js`): a stock chart climbs through the rarities, rare workers show as a dark shape first. From Mythic on the lights go out: the case beats like a heart, tears open, shakes, and after a short silence the worker is there. The subway ride (`src/64-metro.js`) is a cutscene with stairs, a station and a train; a tap skips it. `src/66-faces.js` draws the portraits for the Team and Index windows.

Every character has the 15 joints of a Roblox R15 rig, with the same names. `src/32-anim.js` blends idle, walk, run, jump and land, plays gestures on top, and moves the hands of seated workers to the keyboard, mouse, mug, phone or tablet.

Most clips are retargeted from two CC0 packs by `tools/bake_clips.py`:

- [KayKit Character Pack: Adventurers](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) by Kay Lousberg (CC0)
- [RobotExpressive](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/RobotExpressive) by Tomás Laulhé, changes by Don McCurdy (CC0)

The dance is our own and is built in `src/32-anim.js`. `tools/clips.json` has the baked clips as plain numbers for the Roblox version.

## Everything for the Roblox version

- [CLAUDE.md](CLAUDE.md): where an AI session starts
- [docs/HANDOFF.md](docs/HANDOFF.md): state, rules, mechanics, scenes, plan (Ukrainian)
- [docs/game-data.json](docs/game-data.json): every worker, chance, price, item, rival and recipe, exported from the running game
- [docs/Investor_RNG_Spielkonzept.md](docs/Investor_RNG_Spielkonzept.md): the full design document (German)

The 64 item icons are in `icons.webp`, built by `tools/icons/build.js`.

## Design for Roblox

The browser version is about the mechanics. All wishes for the look of the Roblox version are in [docs/roblox-design.md](docs/roblox-design.md).

## Note

This is a prototype for testing the design. The real game will be rebuilt in Roblox Studio with Luau.
