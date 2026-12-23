# Ghost Protocol: sniper multiplayer

## Why

The [game concept](../../../../CONCEPT.md) calls for quick multiplayer firefights where everyone has the same scoped rifle. A player should be able to open a browser, join friends or add a bot, and get straight into a duel without learning a simulation or unlocking gear.

## What Changes

- Build a first-person arcade shooter with a gritty, almost apocalyptic look. Keep aiming responsive straight out of a sprint and make respawns short.
- Start everyone with the five-round hunting rifle and a backup pistol. Hosts can select rifle-only play.
- Replace the ammunition overlay with visible rounds in each weapon. Keep the rifle in view under the optic.
- Give the menu its own visual identity as old woodland field equipment, editable radio callsigns and stacked mode buttons. Start in play, without an entry prompt.
- Support Team Deathmatch and Free for All on six layouts of one map, with shared dynamic weather and optional scoped aim assistance.
- Differentiate the factory, central summit and eastern peaks. Extend Large north and south and point spawns through open exits.
- Add jumping and a private heart rate: sprinting and jumping unsteady the rifle, resting settles it.
- Make eliminations land immediately and read physically: a ragdoll that tumbles down slopes, a quick fall for the victim and a shorter wait to respawn.
- Animate each weapon from server timers: bolt work after every rifle shot, a full magazine change, a lowered sprint carry and a scope that moves with the rifle.
- Redraw magazines with the rear of the brass visible. Default new rooms to Free for All and highlight the viewer's own scoreboard row.
- Spread bunkered spawns along every edge and scatter the opening. Send bots to rated sniper positions toward the middle, each to its own spot, and slow Easy bots down.
- Take the shooter off the scope to work the bolt, let rifle rounds pass through players, and keep jumps on their take-off path.
- Hold the rifle level, keep it visible with the pistol drawn, calm the sprint, move the optic with recoil, thicken the eyepiece and show the aid as the predicted impact point.
- Keep browser tests out of the publishing workflow; the image build still runs the simulation checks.
- Give live and fallen snipers adult proportions and articulated stances. Share the rifle, pistol, hand positions and fitted rifle camouflage across first-person and external views.
- Dress the existing cover at human scale. Replace flat grass strips with rooted, wind-responsive vegetation that retains concealment at range.
- Serve the browser client and authoritative matches from one deployable application.

## Capabilities

### New Capabilities

- [game-sessions](specs/game-sessions/spec.md): Room discovery, admission, lobby rules, teams and bots.
- [match-rules](specs/match-rules/spec.md): Round lifecycle, scoring, server authority, death and respawn.
- [sniper-combat](specs/sniper-combat/spec.md): Movement, aiming, weapon handling, damage and the optional sidearm.
- [player-view](specs/player-view/spec.md): First-person presentation, HUD, sound, identification and accessibility.
- [weather-ballistics](specs/weather-ballistics/spec.md): Shared weather, shot flight and the scoped correction aid.
- [arena-layouts](specs/arena-layouts/spec.md): Playable boundaries, routes, cover and spawn safety.
- [game-delivery](specs/game-delivery/spec.md): Standalone hosting, redistributable assets, image publishing and deployment.

### Modified Capabilities

None. This is the initial game specification.

## Impact

The [design](design.md) splits the work between `GhostProtocol.API`, `GhostProtocol.UI`, `GhostProtocol.Docker`, `GhostProtocol.Kubernetes` and GitHub Actions. The [implementation checklist](tasks.md) starts with a playable two-participant Team Deathmatch on a single small layout before expanding to the full game.
