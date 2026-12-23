# Ghost Protocol

A fast-paced, sniper-only multiplayer FPS for desktop browsers. Jump into Team Deathmatch or Free for All, get into a firefight within seconds and respawn quickly. Everyone wears the same ghillie suit and carries the same scoped hunting rifle.

The look is gritty and almost apocalyptic. The controls are quick and responsive. You can play aggressively, take quick shots on the move or settle in for a long-range duel.

## Perspective: first person throughout the match

Looking over a wall means exposing yourself. An over-the-shoulder camera would let a player watch an entire crossing from behind solid cover. In a game about being the first to see movement, that changes the whole contest. No camera toggle, corner camera or third-person view on death.

Keep the physical presence of a third-person game: look down to see muddy sleeves and tangled suit fibres, see the rifle lower as you crawl, hear the stock settle as you aim. Save wide shots for the opening flyover and the lobby, where players can see their suits together.

## Core gameplay

1. **Spawn ready.** Rifle in hand, with cover and a short route straight into the action.
2. **Take the shot.** Snap into the scope for a quick shot or hold your aim for a more precise one.
3. **Keep moving.** The bolt cycles automatically after each shot. Keep aiming for a follow-up or sprint to another angle.
4. **Respawn fast.** When you die, get back into the match within seconds. No long death animation or run back across an empty map.

## One kit, no upgrades

**The rifle.** A worn, five-round bolt-action hunting rifle with a standard scope. Scratches in the wood, a dull finish and a distinct mechanical clack each time the bolt closes. A clean head or torso hit is lethal; a limb hit leaves the player wounded but mobile. No armour tiers or random damage rolls.

**Looking through the glass.** The rifle comes smoothly to the shoulder. The image inside the lens sharpens and magnifies as the eye lines up. Outside the scope, the world stays at normal scale, softly blurred, never blacked out. You can catch movement at the edge of the screen, but you have to lower the rifle to make sense of it.

**Movement.** Walk, sprint, crouch and go prone. You can aim straight out of a sprint. A little scope sway settles naturally, or you can hold your breath to steady it sooner. No stamina bar.

**Optional sidearm.** Matches are rifle-only by default. Hosts can enable a backup pistol for everyone. The left hand lowers the rifle to the left while the right draws the handgun. Keep both in view. No other primaries, explosives, perks or unlocks.

## Almost no HUD

The only persistent overlay is a small count of rounds in the current weapon. The reticle belongs to the optic. No hip-fire crosshair, minimap, compass ribbon, enemy tags, hit markers, kill feed or directional damage arrows.

| What you need to know | How the game tells you |
| --- | --- |
| Where a shot came from | A passing crack, then a distant report and echoes. A nearby impact kicks grit off the wall. |
| Whether you hit | Watch the reaction through the glass or look for an impact behind the target. No confirmation sound. |
| Whether you're hurt | A sharp intake of breath and a bloodied sleeve. Keep the centre of the view clear. |
| Who's friendly | In team play, a stitched shape on the hood and shoulders, echoed by a subtle friendly-only symbol when looking directly at a visible teammate. Never through cover. Friendly fire is off. |
| How the match is going | Hold **Tab** for the roster, score and clock. A short radio call announces the last minute of a timed match. |

Offer adjustable field of view, reduced camera motion, high-contrast reticles and optional captions for audible cues. Captions should never give a more precise location than the sound itself.

## Weather and long-range shots

Wind moves the grass, loose cables and strips of plastic caught on fences. Rain drums on sheet metal. Fog gathers in the low ground before it reaches the ridge. Give every major view at least one readable wind cue, even on low graphics settings.

At short range, aim directly at the other player. Bullet travel time, drop and wind become noticeable on longer shots. Rain changes what players hear and fog changes what they see; neither adds random misses. The server chooses a random weather sequence for each round and blends between conditions gradually for everyone.

**While scoped, hold F** to show a small red aim point for the distance under the reticle, corrected for current wind and drop. It works on an empty wall just as it does on a player. It never identifies a target, tracks movement or predicts where someone will run. Release F and the glass is clean again. Hosts can turn the aid off for the entire room.

## One map, six playable layouts

Build three connected sections. Each needs to work as a complete multiplayer arena on its own, with long sightlines for sniper duels, shorter routes for aggressive play, changes in elevation and plenty of cover. No single position should overlook every route or see into a spawn.

- **Small:** West, Middle or East alone. Best for quick duels and small groups.
- **Medium:** West + Middle or Middle + East.
- **Large:** All three sections for a full lobby.

Give each layout its own spawn points and boundaries. Pick a size that keeps players running into each other regularly, even with only a few people online.

Grass conceals; concrete stops rounds. Keep concealment consistent across draw distances and graphics presets. No player should disappear into reeds on their own screen while lying on bare ground on someone else's.

## Matches and respawns

- **Team Deathmatch:** Two teams start with 50 tickets each. Every death costs that team one ticket. The first team to reach zero loses. After 10 minutes, the team with more tickets wins; equal tickets mean a draw.
- **Free for All:** No teams or friendly symbols. First player to 20 kills wins.

On death, cut briefly to black and respawn outside enemy sightlines, close to the action. No killer outline, replay or free camera. The round ends with a scoreboard and a return to the same lobby.

## From browser to match

Open straight onto a live 3D pan across the map. Keep **Create session** and **Join session** over the scene. Public rooms show their layout, rules, player count and ping. Private rooms can require a password.

In the lobby, see the players, chat, ready up and preview the selected layout. The host chooses the mode, layout, pistol and aim-aid rules, swaps players between teams and fills empty places with bots.

**Easy, Medium and Hard** bots differ in reaction time and aim consistency. All use the same visibility, sound, weather and weapon rules as players. A solo player can start a room with just bots to learn the map.

## First playable slice

Start with one small section, two players or one player and a bot, Team Deathmatch and the rifle-only loadout. Include a long sightline and a short route between cover so both styles of play are possible.

Focus the first playtest on three things: how quickly players find a fight after spawning, how responsive the scope feels coming out of a sprint and whether a player can respawn without immediately being shot again.

## Technical direction

- `GhostProtocol.API`: C# backend serving the SPA and owning sessions, match state, movement validation, weather, ballistics, damage, scoring and bots. Send clients only the state needed to render and play. Never rely on the UI to hide private game information.
- `GhostProtocol.UI`: Browser-based 3D client, lobby and HUD. Keep local input and camera movement responsive while the server resolves outcomes.
- `GhostProtocol.Spec`: OpenSpec specifications for gameplay and infrastructure.
- `GhostProtocol.Docker`: Dockerfile for the standalone application. Adapt the GitHub Actions pipeline to build and push the image using registry secrets supplied by the project owner.
- `GhostProtocol.Kubernetes`: Deployment manifests for namespace `ghostprotocol` with ingress at `ghostprotocol.danielmigchels.nl`.

Use only original or freely reusable open assets. Record licences and attribution, ship assets with the game and require no paid or proprietary asset services.