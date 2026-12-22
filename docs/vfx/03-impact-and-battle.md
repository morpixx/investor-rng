# Impact and battle

## Layers of a hit
From a breakdown of a stylised explosion with 18 layers [excerpt: realtimevfx]:

| Layer | When | How long |
|---|---|---|
| Shockwave | first | expands, thins out, dissolves |
| Flash | same moment | 2 to 3 frames only |
| Core | with the flash | pushes outwards, dissolves from the middle |
| Sparks | with the core | die just after the ring |
| Smoke | from the start | stays longest, low contrast |

In the game: `VFX.hit(position, colour, power)` in `src/61-vfx.js`.

## Hit stop
Sources disagree, these are starting points [excerpt]: light hits 2 to 4 frames, medium 5 to 8, heavy 6 to 10. Over 20 feels like a bug. Freeze attacker **and** target.

## Camera shake
- Keep a "trauma" value from 0 to 1, let it fall over time, shake with trauma squared. Small hits barely move, big ones kick. [excerpt: Eiserloh, GDC 2016]
- Use smooth noise, not random jumps per frame, and mostly rotation. [excerpt]
- Shake only for hits that matter, otherwise players stop noticing it. [excerpt]

## Timed battle
- A press at the right moment makes the attack stronger, a timed block during the enemy's turn takes damage away. That keeps players active without a complicated system. [excerpt: Clair Obscur reviews and interviews]
- Reward follows readability: slow, clear enemy attacks. [excerpt]
- Attacks always hit, only the strength changes. Less luck, more skill. [excerpt]

Sources: [Explosion breakdown](https://realtimevfx.com/t/stylized-frag-launcher-explosion-overwatch-inspiration-breakdown-posted/1894?page=2), [Hit stop](https://gamejuice.pages.dev/articles/hit-stop-frame-trick), [Hitstop and smears](https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026), [Juicing your cameras with math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing), [Expedition 33 combat](https://news.xbox.com/en-us/2024/08/28/clair-obscur-expedition-33-combat-breakdown-preview/), [Interview](https://mobilesyrup.com/2025/11/27/clair-obscur-expedition-33-devs-combat-hard-juicy/)
