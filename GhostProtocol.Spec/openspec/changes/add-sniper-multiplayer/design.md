# Design

## Context

The game is a desktop browser FPS. The visual reference is weathered equipment, rough concrete, tall grass and muted colours. The pacing reference is a quick respawn shooter. The environment supports readable fights; no story, named landmarks or navigation objectives are required.

## Goals / Non-Goals

**Goals:** Let a solo player with a bot and two friends in separate browsers play the same rules. Support both quick scoped shots and deliberate long-range duels. Keep feedback readable without a persistent tactical overlay.

**Non-goals:** Third-person play, a campaign, survival systems, weapon progression, a loadout economy, a map editor or a detailed ballistics simulator. The first playable version does not require every layout or production deployment.

## Decisions

### Start with the smallest complete match

Build one small section with protected spawns, an open sightline and a shorter covered route. Connect the menu, lobby, live match, results and return to lobby before expanding the map. Use the full Team Deathmatch scoring rules even for two participants; the ten-minute clock bounds a low-scoring game.

For the first playtest, record time from gaining control to first contact, time from death to regaining control, and whether the player can raise the scope immediately after sprinting. Compare quick and deliberate play on the same layout. Investigate long empty runs, forced waits and deaths before a player can move.

### Keep input local and outcomes authoritative

`GhostProtocol.UI` captures keyboard and mouse input, renders the 3D world and immediately presents camera movement and aim transitions. `GhostProtocol.API` accepts player intent, validates movement and weapon state, advances the shared match and returns authoritative updates. The client reconciles predicted motion and ammunition with those updates. It never awards its own kills.

| State | Owner | What clients need |
| --- | --- | --- |
| Room and lobby | Server | Public summary before entry; roster, chat and selected rules for members |
| Active player | Server | Own pose, weapon, ammunition, injury and life state |
| Other players | Server | Relevant visible poses, team cues and audible events, not an all-player tracking feed |
| Round | Server | Layout, weather, clock, score and final result |
| Camera and preferences | Local client | Field of view, motion, reticle contrast, caption and scoreboard state |

Bots produce movement and weapon intents through the same gameplay rules. Difficulty changes decision delay, aim settling and follow-up pace, not the information available or the damage dealt.

When a layout is built the server rates firing positions on a 6 m navigation grid. From a crouched eye it counts open sightlines to a grid of probes 15 to 200 m away, weighting 30 to 150 m most, and adds a bonus for nearby cover and height. Each layout keeps the best few positions at least 10 m apart, each with a watch direction toward what it sees. A bot claims a position that no other living bot has claimed within 12 m, preferring good ratings, the middle of the map and short trips. It sprints there along the navigation graph, then crouches for 14 to 30 s, sweeping its watch direction and scoping for most of the time, and moves on. A heard shot turns it toward the sound and can send it to a position facing that area; a wound shortens its hold. Every bot notices opponents the same way: visible within 15 m, or inside its view cone, which is narrower while scoped. Easy, Medium and Hard differ in reaction delay, starting aim error and how fast that error closes, and the pause before a follow-up shot. Eight Easy bots in Free for All take several times longer to reach 20 kills than eight Hard bots, which a simulation check enforces.

### Resolve a round once

Use a lobby, a running round and a results phase. Freeze the selected rules at start. A death transitions a living participant to waiting for respawn exactly once. Resolve scoring before scheduling a respawn. Once a win condition or the Team Deathmatch deadline is reached, freeze the result and cancel outstanding respawns. A rematch creates fresh round state in the same lobby.

### Make the scope part of the world

Render magnification inside the lens while retaining an unmagnified, softly blurred periphery. Keep the camera at the player's eyes rather than moving it above cover. Use the same world geometry for shot obstruction and visible cover. Visual effects can be cheaper on low settings, but concealment and wind cues must survive.

Use a shared weather timeline and a consistent flight model for server shots and the optional correction point. The aid steps the round's flight from the eye with the same muzzle speed, gravity and wind push. It stops at terrain, cover or the boundary and marks the impact, which falls below the reticle and downwind at range. It never tests players, so it cannot identify or follow a target. Keep the short route playable with direct aim; tune visible drop and drift against the longest open route.

Draw the blurred surroundings, the first-person weapon, then the magnified disc, in that order. Match the reticle housing to the disc at 72% of the shorter viewport dimension. Frame it with a heavy eyepiece about 7% wide: a lit lip, a rubber eyecup, a worn outer rim and a soft shade beyond. The bolt and receiver remain below it. Drive the five and ten brass case models from private server inventory, not clicks or cooldown timers. Keep the sight, slide, grip and cutaway magazine on the pistol model.

### Present the menu as field equipment

The menu is an olive-drab steel field set docked along the bottom of the live scene, not a themed web page. It has a stencilled nameplate, the callsign on a stamped identity tag, heavy Host and Join keys with engaged lamps (Host carries a yellow identification band) and a link lamp that blinks amber until the server answers. Forms are paperwork on canvas-covered boards that rest on the set: a request form to host, a session directory to join, and the lobby as a five-paragraph operation order (situation and terrain map, mission, execution rules, personnel, signal log). In the lobby the set folds to a status strip. Pause, final results, settings and errors use the same paper, binder and teletype materials.

Typefaces follow how a mark was made: crate stencil for the name, painted equipment stencil for keys and stamps, printed condensed gothic for form labels and typewriter for entries and live data. Paint wear, paper fibre, canvas weave and stamp ink are generated in CSS and inline SVG; all fonts are bundled with licences. Keep every control a native button, input, select or checkbox so keyboard focus and testing are unchanged.

### Enter play on the server start message

Show a callsign shuffle, paired session actions and stacked mode choices over the live world. Share the radio word list with the server; bots choose unused words. Keep lobby rules authoritative. Enable the pistol for new rooms, not as a saved host preference.

Activate local controls for all players on start. Mouse capture is separate: a browser can reject pointer lock on a remote start or after Escape. Keep the game live and retry capture on mouse input at initial entry. Escape or capture loss releases held controls; only the Resume button resumes from the menu. Rate-limit wheel bursts and send the same switch intent as Q.

### Make the terrain playable

Use one horizontal strip with a 72 m wide extension at each end of the north-south axis on Large. Match the preview, perimeter, movement, bot grid and traces to that outline. Mirror the server height field in the terrain mesh and prediction. The western hall has four open approaches; its roof blocks projectiles above the walkable floor. The central summit and eastern saddle are terrain, not decorative meshes.

Spawns line the whole outer edge of each layout instead of fixed lanes. Slots start 13 m from each corner and repeat about every 12 m, 5 m in from the fence. Each gets a two-wall bunker, a 7 m front wall facing the interior and a 6 m side wall, that hides it from the interior and opens diagonally into play. A slot is shifted or mirrored when the walls would overlap cover or another spawn. It is dropped if the shelter fails or a one-second sprint out of the opening does not gain 6.5 m into the layout. Selection rejects points within 4 m of anyone, within 10 m of an enemy or in sight of an enemy's eye or torso. It scores the rest by distance to the nearest enemy plus a random term, with a penalty for staying near the death point. In Team Deathmatch, after the opening, it also penalises closeness to teammates. Visibility is checked lazily in score order. The round's opening places Free for All players on spread points and puts Alpha on the south half and Bravo on the north.

### Keep movement and exertion authoritative

Jumping gives the server-side player a vertical velocity: 4.6 m/s upward under 12 m/s² gravity, about 0.9 m high and 0.77 s in the air. The horizontal velocity at take-off is stored and used until landing, so keys and the view cannot steer the jump; a wall cancels only the blocked axis. Horizontal collision is unchanged, so cover, walls and the boundary stay solid and a jump never climbs onto an object. A jump press from crouch or prone stands the player first. The client starts the same arc with the same stored velocity immediately. While airborne it ignores vertical corrections and lands locally if the server reports the player on the ground for more than half a second.

Heart rate is a private 0 to 1 server value for each participant. It rises while sprinting (full in about ten seconds), jumps and wounds, and falls while walking, standing, crouched and prone, with prone fastest (calm again in about eight seconds). Aim sway is the old baseline times a factor from 0.5 at rest to 3 at full exertion, plus a small pulse locked to the heartbeat. A raised rate also lengthens settling after the scope comes up, and breath hold steadies but does not erase it. Airborne aim is doubly unsteady. The beat count is sent with the owner's snapshot so audio and the pulse agree. The heartbeat uses soft, low-frequency paired pulses with a quiet overtone for small speakers. Opponents never receive it. There is no meter, number or bar.

### Resolve eliminations the moment the shot lands

Waiting for the next periodic snapshot made kills feel late. The server now sends a private `down` event from damage resolution to the victim and to every participant who could see the victim just before the hit, carrying life, position, facing, stance, velocity and bullet direction. Periodic state also runs at the simulation rate of 30 Hz. Clients stop drawing the live figure for that life immediately and ignore stale poses.

Each client seeds a cosmetic Verlet ragdoll from the same posed soldier: sixteen body joints plus the rifle butt and muzzle, distance constraints, terrain, block and boundary collision, and friction low enough to slide down the central hill. The event includes the victim's equipped weapon, movement, aim, bolt and reload phase. The simulation differs slightly between clients and never affects hits. It rests after a few seconds, then sinks away. The victim's camera follows the head joint of their own ragdoll for half a second and then fades to black. It never turns toward or shows the shooter. The respawn delay drops from 2.2 s to 1.6 s. Rifle muzzle velocity rises from 165 to 210 m/s and the wind factor from 7 to 8, which shortens long flights while keeping drop and drift readable. The server and the scoped correction aid share both numbers.

After the fall event, the server privately sends the victim the killer's callsign and victim life number. A dog tag displays the name until respawn or the results screen; witnesses receive no new killer identification, and stale messages from an earlier life are ignored.

### Model the equipment once, in metres

Build the soldier around the server's eye heights. Pose the pelvis, spine and feet against the terrain and solve the elbows from the shoulders and weapon grips. Use the same silhouette for the lobby, visible opponents and falls. Keep the existing eye camera and server hit volumes; joints are presentation only.

Build both weapons from common profiles and mounting points. Bake fixed pieces by material, share geometry across soldiers and keep the bolt, slide and magazines independent. The close model adds machining, cartridge heads and finer curves. Spiral woven tape around the stock and tapered barrel; root short jute strips on the wrap rather than scattering rigid tufts around the optic.

### Keep distant cover readable

Sample the existing height field and dress the server's solid blocks with weathered panels, steel framing, timber braces and freight hardware. Back window panes with the existing solid walls. Tile procedural surface grain in world units. Cache static shadows; moving soldiers use local contact shading instead of leaving silhouettes in the cached map.

Seed vegetation independently of scenery. Use the same growth pattern for soil colour and grass height. Group grass and shrubs into 16 m cells, align their bases to the terrain and bend tips in the wind shader. Keep splayed grass cutouts at all distances on both presets, including the lens pass. Fade the extra curved blade meshes between 7 and 12 m and cull their cells beyond that range. Cull perimeter trees and terrain in larger 48 m tiles. This bounds close-up geometry without removing concealment. Thin foliage can still alias at low resolution.

### Animate weapons from authoritative timers

The owner's snapshot carries the remaining reload time and its length, the remaining bolt cycle, rifle and pistol cartridges, heart rate and beat count. The client derives animation phases from these and eases toward them, so the magazine is replaced and the bolt is closed exactly when the server accepts the next action. Remote poses include bolt time and normalized reload progress, not private ammunition counts.

The rifle reload lifts the rifle, brings the left hand to the box magazine, withdraws it, brings a full one in, seats it and lowers the rifle. After a shot the sight stays up for 0.18 s so the shooter sees the impact. The server then forces aim off for the 0.8 s bolt cycle and refuses aim until it ends. A held aim comes back with a fresh settle, so hardscoping cannot chain shots. During the cycle the client lowers the optic and moves the right hand from the grip to the bolt, lifts the handle, draws it back while a spent case ejects, pushes it forward, locks it and returns. The rifle is held level, with no cant, at the hip and on the shoulder.

The sprint carry lowers and angles the rifle and swings it with the stride. Stride phase advances with time rather than distance, at about two steps per second walking and about 2.6 sprinting, so a sprint no longer looks frantic. While aiming, the lens, housing and reticle move by the on-screen offset of the rifle model's optic from its rest pose, including stride sway and the recoil kick. The optic therefore moves with the rifle, and the aim point does not change.

With the pistol drawn, the rifle stays in view low on the left in the left hand, dropping out of view while that hand reloads the pistol and returning afterwards. Other players see it slung diagonally across the back and a pistol in the hand.

During play, holding Tab raises a clipboard in the left hand; its paper shows the current standings, including the highlighted local player. The accessible text mirrors the clipboard. Final results retain the separate results screen.

Magazines show the rear faces of the brass in an open back. Cartridges disappear as they are used, but an exact count is not a requirement.

### Let rifle rounds carry through

Each step of a round's flight collects every player box it crosses before the first wall or terrain hit and sorts them by distance. A rifle round damages each in turn, so one shot can drop two opponents in a line. A pistol round stops at the first. Each round remembers whom it has hit so a body is not hit twice on a later step.

### Package one game

Build the SPA into the C# host and include the assets and licence notices in the container. Publish the game image from the repository workflow and deploy that image to the `ghostprotocol` namespace. The image build runs the simulation checks, so a failing check stops publication. The Chromium browser flow is slow on hosted runners and stays out of the workflow. Run it locally: the default pass covers the main two-browser flow, and `GAME_THOROUGH=1` adds the slower checks. Start with one match authority per room; distributing live matches across replicas is outside this change.

## Risks / Trade-offs

- **Short respawns versus safe spawns:** Provide multiple protected exits and reject exposed spawn points. If none is safe, retry rather than placing a player in view. Treat repeated delays as a layout defect.
- **Atmosphere versus readability:** Compare the same scene on low and high presets. Check silhouettes, wind cues, friendly identification and visibility through grass, not just frame rate.
- **Instant feedback versus network delay:** Start local camera and weapon animations immediately, but resolve hits and scores on the server. Exercise delayed and repeated input before tuning weapon cadence.

## Tuning decisions for playtesting

The concept fixes the rifle capacity, scoring and Team Deathmatch duration. It does not fix room capacity, exact respawn delay, scope magnification, bolt and reload timings, reserve ammunition, cumulative wound damage, pistol damage or wind strength. Tune these against the first playable match rather than treating guessed values as acceptance criteria.
