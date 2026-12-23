# Implementation checklist

## 1. First playable match

- [ ] 1.1 Serve the `GhostProtocol.UI` desktop SPA from `GhostProtocol.API` and connect two browser clients to one server-owned room.
- [ ] 1.2 Build one Small layout with two protected spawn areas, a long sightline, a short covered route and solid collision.
- [ ] 1.3 Implement first-person movement, immediate sprint-to-aim, the lens-only zoom, sway, breath control and the loaded round count.
- [ ] 1.4 Implement the common five-round rifle, bolt cycle, reload, projectile impacts, wound and death states on the server.
- [ ] 1.5 Implement Team Deathmatch with 50 tickets per team, friendly fire off, a ten-minute deadline, safe respawns, final standings and return to lobby.
- [ ] 1.6 Let a solo host add one opposing bot that moves, fires, dies and respawns under the same rules.
- [ ] 1.7 Test duplicate deaths, friendly hits, last-ticket victory, timed wins and draws, empty rifles, exposed spawns and late events after round end.
- [ ] 1.8 Play the complete loop in two browsers and again with one browser and a bot. Record time to first contact, sprint-to-scope response, respawn time and any deaths before control returns.

## 2. Sessions and additional rules

- [ ] 2.1 Add the live map flyover, room list, public creation, password-protected entry, retry feedback and the empty-room-list state.
- [ ] 2.2 Add the shared roster, suit preview, ready states, lobby chat, layout preview and host-only team and rule controls.
- [ ] 2.3 Implement Free for All with individual scoring, no friendly cues and immediate victory at 20 kills.
- [ ] 2.4 Add the optional pistol, two-weapon draw animation and separate ammunition state, keeping new rooms rifle-only.
- [ ] 2.5 Add Easy, Medium and Hard bot behaviour and test perception, reaction delay and consistency against the same encounters.
- [ ] 2.6 Test admission, room isolation, host permissions, frozen match settings and rematches with fresh scores and equipment.

## 3. Arena and weather

- [ ] 3.1 Complete West, Middle and East and define boundaries and spawn sets for the six permitted layouts.
- [ ] 3.2 Check all layouts for alternate routes, exposed spawns, blocked shots through concrete and consistent grass concealment at different graphics settings.
- [ ] 3.3 Synchronize gradual weather sequences and add wind cues, rain audio and low-ground fog.
- [ ] 3.4 Tune flight time, drop and drift for direct short shots and readable long-range corrections. Test repeatability across clients.
- [ ] 3.5 Implement hold-F correction and its room toggle. Verify stationary surfaces, moving opponents, scope exit, key release and disabled rooms.

## 4. Presentation and multiplayer verification

- [ ] 4.1 Finish first-person body and weapon animation, worn materials, spatial shot sounds, debris, wound feedback and the brief death transition.
- [ ] 4.2 Add visible-only friendly identification, the Tab scoreboard and last-minute radio call. Check for unwanted HUD elements across both modes.
- [ ] 4.3 Add field of view, motion, contrast and caption preferences. Compare across presets to check for unintended information advantages.
- [ ] 4.4 Test authoritative correction, hidden-player visibility, delayed inputs and agreement on final results across separate browsers.

## 5. Standalone delivery

- [ ] 5.1 Bundle the SPA, game assets, licence inventory and required notices with the C# host. Check runtime loading without external asset services.
- [ ] 5.2 Build `GhostProtocol.Docker\Dockerfile` and exercise a complete two-browser match against the container.
- [ ] 5.3 Update `.github\workflows\publish-docker.yml` to build and tag the Ghost Protocol image. Check missing-secret failure and publication with owner-provided registry credentials.
- [ ] 5.4 Add deployment, service and ingress manifests to `GhostProtocol.Kubernetes` for `ghostprotocol` and `ghostprotocol.danielmigchels.nl`.
- [ ] 5.5 Verify the release through the configured ingress, from menu to shared match and back to the lobby.
