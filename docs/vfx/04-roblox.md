# From the prototype to Roblox

All facts here are from the [Roblox creator docs](https://github.com/Roblox/creator-docs) [doc].

| Prototype (`src/61-vfx.js`) | Roblox |
|---|---|
| Sparks (streaks along their path) | `ParticleEmitter`, `Orientation = VelocityParallel`, `Squash` above 0 |
| Flash, core, smoke | `ParticleEmitter:Emit(n)`, flipbook with `FlipbookMode = OneShot` |
| Ring on the ground | `ParticleEmitter`, `Orientation = VelocityPerpendicular` |
| Pulling in (anticipation) | `Shape = Sphere`, `ShapeInOut = Inward` (parent must be a part, not an attachment) |
| Light blades, gate, lasers | `Beam` between two attachments |
| Slash | `Trail` on the hand, `FaceCamera = true` |
| Additive light | `LightEmission = 1` |
| Dark shape | black character with `Highlight` as outline |
| Shake, camera | camera `CFrame` on the client |

Limits
- One emitter: up to 400 particles per second, **100 on phones**.
- Particle lifetime: 20 seconds at most. Flipbooks: 2x2, 4x4, 8x8 or custom, up to 30 frames per second.
- Flipbooks cost memory. Old phones switch them off when memory is low, so an effect must also work without them.
- Cost is overdraw: big and overlapping transparent particles are the expensive ones. Few and well shaped beats many.
- Changing properties of emitters all the time is expensive. Prepare emitters and call `Emit`.
- Fade particles at the start and end of their life, otherwise they pop.
- Effects run on the client. The server only says what happened and where. The result of a deal or a battle is always decided by the server.
