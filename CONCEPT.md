# Ghost Protocol

A fast-paced, sniper-only multiplayer FPS for desktop browsers. Jump into Free for All (the default) or Team Deathmatch, get into a firefight within seconds and respawn quickly. Everyone wears the same ghillie suit and carries the same scoped hunting rifle.

The look is gritty and almost apocalyptic. The controls are quick and responsive. You can play aggressively, take quick shots on the move or settle in for a long-range duel.

## Perspective: first person throughout the match

Looking over a wall means exposing yourself. An over-the-shoulder camera would let a player watch an entire crossing from behind solid cover. In a game about being the first to see movement, that changes the whole contest. No camera toggle, corner camera or third-person view on death.

Keep the physical presence of a third-person game: look down to see muddy sleeves and tangled suit fibres, see the rifle lower as you crawl, hear the stock settle as you aim. Save wide shots for the opening flyover and the lobby, where players can see their suits together.

Across the yard, read a sniper's stance from his silhouette. An adult-sized soldier folds at the knees to crouch, plants his elbows to go prone and brings his cheek to the stock to aim. His hood, webbing, gloves and weapons stay with him when he falls.

## Core gameplay

1. **Spawn ready.** You start in a small bunker on the edge of the map, rifle in hand, with a short route straight into the action. Spawns line every edge, so nobody arrives in a neat row.
2. **Take the shot.** Snap into the scope for a quick shot or hold your aim for a more precise one. Rounds carry on through a body, so two players in a line can fall to one shot.
3. **Keep moving.** After each shot the sight stays up just long enough to see the impact. Then you come off the scope and your hand works the bolt. You can move while it cycles, and holding aim brings the scope straight back up when the bolt closes. No endless hardscoping.
4. **Respawn fast.** A hit registers at once and the victim drops as a ragdoll, tumbling down steep ground. Your view follows your body briefly, then you are back in the match within seconds. No long death animation or run back across an empty map.

## One kit, no upgrades

**The rifle.** A worn, five-round bolt-action hunting rifle with a standard scope. Scratches in the wood, a dull finish and a distinct mechanical clack each time the bolt closes. A clean head or torso hit is lethal; a limb hit leaves the player wounded but mobile. No armour tiers or random damage rolls.

The same 1.22 m rifle sits in your hands and on another player's shoulder. Woven burlap hugs the fore-end and barrel, with short, loose ties breaking up the outline. Keep the muzzle, bolt, magazine and glass clear.

**Looking through the glass.** The rifle comes smoothly to the shoulder. The image inside the lens sharpens and magnifies as the eye lines up, framed by a heavy eyepiece. The optic moves with the rifle, including its kick when you fire. Outside the scope, the world stays at normal scale, softly blurred, never blacked out. You can catch movement at the edge of the screen, but you have to lower the rifle to make sense of it.

**Movement.** Walk, sprint, jump, crouch and go prone. You can aim straight out of a sprint. While you run, the rifle is carried low across the body and swings with an unhurried stride. At rest it is held level. Jumping is a short hop that carries you where your take-off speed and gravity take you; you cannot steer in the air, and it does not climb cover. A little scope sway settles naturally, or you can hold your breath to steady it sooner. No stamina bar.

**Heartbeat.** Sprinting, jumping and wounds raise your heart rate, so the sight wanders more and takes longer to settle. Stay low and still and the pulse fades and aim steadies, fastest when prone. You hear your own heartbeat, quickening with the rate; there is no meter, and nobody else hears it.

**Backup pistol.** Enabled by default; hosts can opt into rifle-only play. Scroll or press Q to lower the rifle to the left while the right hand draws the handgun. Keep both in view; other players see the rifle slung across your back. No other primaries, explosives, perks or unlocks.

## Almost no HUD

Read the remaining rounds from the rifle, not a HUD counter. Each magazine is open at the back so the bases of the brass cartridges show, though you cannot always count them. The reticle belongs to the optic, with the rifle and bolt visible underneath. No hip-fire crosshair, minimap, compass ribbon, enemy tags, hit markers, kill feed, directional damage arrows or heart-rate meter.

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

**While scoped, hold F** to show a small red point where your round would land right now, after drop and wind. At range it sits below the reticle and downwind; put that point on the target. It traces the flight against the ground and cover, not players, so it never identifies a target, tracks movement or predicts where someone will run. Release F and the glass is clean again. Hosts can turn the aid off for the entire room.

## One map, six playable layouts

Use familiar sizes to judge distance: waist-high timber bracing, freight doors and rows of steel-framed windows in the foundry. Short grass gives way to windblown seed heads and leafy scrub on the slopes. Tall patches still hide a prone soldier from across the map, even on low settings. They never stop a shot.

Fight through the open doors of the western foundry, climb the 16 m central sniper hill or thread the pass between the eastern peaks. Each core section works on its own. No single position should overlook every route or see into a spawn.

- **Small:** West, Middle or East alone. Best for quick duels and small groups.
- **Medium:** West + Middle or Middle + East.
- **Large:** Connect the three core sections with northern high ground and a southern freight yard for a cross-shaped arena.

Give each layout its own boundaries, with spawn bunkers spread along every edge. Pick a size that keeps players running into each other regularly, even with only a few people online.

Grass conceals; concrete stops rounds. Keep concealment consistent across draw distances and graphics presets. No player should disappear into reeds on their own screen while lying on bare ground on someone else's.

## Matches and respawns

- **Free for All (default):** No teams or friendly symbols. First player to 20 kills wins.
- **Team Deathmatch:** Two teams start with 50 tickets each. Every death costs that team one ticket. The first team to reach zero loses. After 10 minutes, the team with more tickets wins; equal tickets mean a draw.

On death the player collapses as a ragdoll carrying their momentum and the force of the hit, sliding down steep ground, and only players who could see them before the hit see the fall. Your own view follows your body briefly, never turns toward the shooter, and fades to black before you respawn outside enemy sightlines, close to the action. A small dog tag names the killer without revealing their location. No killer outline, replay or free camera. The round ends with a scoreboard and a return to the same lobby. If you saw the winning kill, the body finishes falling for a couple of seconds before the scoreboard appears.

## From browser to match

Open straight onto a live 3D pan across the map. Below it sits the menu: an olive-drab field set with the callsign on a stamped identity tag and heavy **Host** and **Join** keys. Hosting fills in a request form and joining opens a session directory, both clipped to boards that rest on the set. Public rooms show their layout, rules, player count and ping. Private rooms can require a password.

Roll a radio callsign or type your own. The lobby is an operation order: see the players, chat on the signal log, ready up and preview the selected layout on a printed field map. The host ticks the mode, chooses the layout, pistol and aim-aid rules, swaps players between teams and fills empty places with named bots. Start drops everyone into play. Escape opens the local menu; clicking Resume returns to play. Hold Tab to inspect standings on a clipboard.

Bots head for good sniper spots, preferring the middle of the map. Each takes a different spot, so teams spread out instead of bunching up. They settle in, scan through the scope, turn toward gunfire and move on after a while. **Easy, Medium and Hard** bots differ in reaction time, aim and how quickly they follow up a shot; Easy bots give a new player time to keep up. All use the same visibility, sound, weather and weapon rules as players. A solo player can start a room with just bots to learn the map.

## Technical direction

- `GhostProtocol.API`: C# backend serving the SPA and owning sessions, match state, movement validation, weather, ballistics, damage, scoring and bots. Send clients only the state needed to render and play. Never rely on the UI to hide private game information.
- `GhostProtocol.UI`: Browser-based 3D client, lobby and HUD. Keep local input and camera movement responsive while the server resolves outcomes.
- `GhostProtocol.Spec`: OpenSpec specifications for gameplay and infrastructure.
- `GhostProtocol.Docker`: Dockerfile for the standalone application. Adapt the GitHub Actions pipeline to build and push the image using registry secrets supplied by the project owner.
- `GhostProtocol.Kubernetes`: Deployment manifests for namespace `ghostprotocol` with ingress at `ghostprotocol.danielmigchels.nl`.

Use only original or freely reusable open assets. Record licences and attribution, ship assets with the game and require no paid or proprietary asset services.