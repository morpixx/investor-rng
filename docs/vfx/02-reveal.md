# Reveal

## What other games teach
- Common results: quick and satisfying. Drama grows with rarity. A visible skip is a sign that a show is too long. [excerpt: N3TWORK card reveal]
- The strongest second is the one where the player knows **how rare** it is but not **who** it is. [excerpt: HostedGG]
- Short pause, rising pitch, clean closing sound. Too short feels worthless, too long feels like manipulation. [excerpt: JPost]
- Never block skipping. [excerpt]
- In Sol's RNG a star animation starts at 1 in 10,000, some auras have a scene of their own (black screen, star, flash, thunder), and players can set from which rarity they see one. [excerpt: guides]
- Feedback on another RNG game: the cutscene "with the star when you roll something rare is boring". Copying the genre's star is not enough. [excerpt: DevForum]

## Our rules [ours]
1. Up to Rare: under 2 seconds, no cutscene.
2. Epic and Legendary: the chart climbs, one dark shape, one hit.
3. Mythic: lights out, a heartbeat, then the dark shape.
4. From Secret: the chart breaks off at Legendary and the lights fail. **Black screen, no colour, no name of the rarity**: nobody knows if it is Secret or ???. Every heartbeat puts a crack into the dark. Then it shatters and the worker's **own scene** starts (`src/63-*.js`, one per worker: the Golden Bull runs through a wall of falling prices, the Bear Boss shows up behind a wall of fog, and so on).
   Colours: a scene may use its own colours while the worker is a dark figure. From the light on, the background, rays, confetti and the word use the colour of the rarity. A scene must never end in the red of Mythic: the Bear Boss fights in red, then everything red turns to gold (`b1gold` in `src/63-b1.js`).
5. A deal with the Mythical clover comes down in red lightning.
6. Order at the end: build up, a breath of silence, impact frames, the dark shape (rarity known, identity not), then the worker.
7. The big show only plays when the result is new or really rare at the player's current luck. A show that comes often is noise.
8. A tap always moves on.
9. Reduced motion: no shake, no impact frames, no glass and no scenes, only the quiet version from the dark.

Sources: [Card pack opening](https://medium.com/n3twork/choreographed-emotion-6-steps-to-a-great-card-reveal-ux-a6e6bb8487dd), [Pull reveals and colour](https://hostedgg.com/blog/gacha-pull-reveal-color-culture), [JPost](https://www.jpost.com/business-and-innovation/tech-and-start-ups/article-913281), [Sol's RNG star animation](https://itemlevel.net/sols-rng-all-star-pull-animation/), [AbyssalHunter scene](https://progameguides.com/?p=782599), [DevForum feedback](https://devforum.roblox.com/t/feedback-on-my-rng-game-aims-rng-bricks/2880624)
