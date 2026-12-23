# Implementation checklist

## 1. First playable match

- [x] 1.1 Serve the `GhostProtocol.UI` desktop SPA from `GhostProtocol.API` and connect two browser clients to one server-owned room.
- [x] 1.2 Build one Small layout with two protected spawn areas, a long sightline, a short covered route and solid collision.
- [x] 1.3 Implement first-person movement, immediate sprint-to-aim, the lens-only zoom, sway, breath control and the loaded round count.
- [x] 1.4 Implement the common five-round rifle, bolt cycle, reload, projectile impacts, wound and death states on the server.
- [x] 1.5 Implement Team Deathmatch with 50 tickets per team, friendly fire off, a ten-minute deadline, safe respawns, final standings and return to lobby.
- [x] 1.6 Let a solo host add one opposing bot that moves, fires, dies and respawns under the same rules.
- [x] 1.7 Test duplicate deaths, friendly hits, last-ticket victory, timed wins and draws, empty rifles, exposed spawns and late events after round end.
- [x] 1.8 Play the complete loop in two browsers and again with one browser and a bot. Record time to first contact, sprint-to-scope response, respawn time and any deaths before control returns.

Local container playtest: two Chromium clients agreed on the 20-kill result and returned to the lobby. The first visible opponent appeared at 0.36 s; the first observed respawn took 2.18 s with no opponent in sight. The sprint-to-visible-scope browser check took 3.06 s including Playwright input and SwiftShader software rendering. This is not a hardware-accelerated latency measurement.

## 2. Sessions and additional rules

- [x] 2.1 Add the live map flyover, room list, public creation, password-protected entry, retry feedback and the empty-room-list state.
- [x] 2.2 Add the shared roster, suit preview, ready states, lobby chat, layout preview and host-only team and rule controls.
- [x] 2.3 Implement Free for All with individual scoring, no friendly cues and immediate victory at 20 kills.
- [x] 2.4 Add the optional pistol, two-weapon draw animation and separate ammunition state.
- [x] 2.5 Add Easy, Medium and Hard bot behaviour and test perception, reaction delay and consistency against the same encounters.
- [x] 2.6 Test admission, room isolation, host permissions, frozen match settings and rematches with fresh scores and equipment.

## 3. Arena and weather

- [x] 3.1 Complete West, Middle and East and define boundaries and spawn sets for the six permitted layouts.
- [x] 3.2 Check all layouts for alternate routes, exposed spawns, blocked shots through concrete and consistent grass concealment at different graphics settings.
- [x] 3.3 Synchronize gradual weather sequences and add wind cues, rain audio and low-ground fog.
- [x] 3.4 Tune flight time, drop and drift for direct short shots and readable long-range corrections. Test repeatability across clients.
- [x] 3.5 Implement hold-F correction and its room toggle. Verify stationary surfaces, moving opponents, scope exit, key release and disabled rooms.

## 4. Presentation and multiplayer verification

- [x] 4.1 Finish first-person body and weapon animation, worn materials, spatial shot sounds, debris, wound feedback and the brief death transition.
- [x] 4.2 Add visible-only friendly identification, the Tab scoreboard and last-minute radio call. Check for unwanted HUD elements across both modes.
- [x] 4.3 Add field of view, motion, contrast and caption preferences. Compare across presets to check for unintended information advantages.
- [x] 4.4 Test authoritative correction, hidden-player visibility, delayed inputs and agreement on final results across separate browsers.

## 5. Standalone delivery

- [x] 5.1 Bundle the SPA, game assets, licence inventory and required notices with the C# host. Check runtime loading without external asset services.
- [x] 5.2 Build `GhostProtocol.Docker\Dockerfile` and exercise a complete two-browser match against the container.
- [x] 5.3 Update `.github\workflows\publish-docker.yml` to build and tag the Ghost Protocol image.
- [ ] 5.3a Check missing-secret failure and publication with owner-provided registry credentials on GitHub Actions.
- [x] 5.4 Add deployment, service and ingress manifests to `GhostProtocol.Kubernetes` for `ghostprotocol` and `ghostprotocol.danielmigchels.nl`.
- [ ] 5.5 Verify the release through the configured ingress, from menu to shared match and back to the lobby.

## 6. First playtest revisions

- [x] 6.1 Redesign menu and lobby, add callsign generation for humans and bots and synchronize highlighted mode buttons.
- [x] 6.2 Start in play, support Escape to resume, enable the pistol by default and add wheel switching.
- [x] 6.3 Replace HUD ammunition with cartridge geometry, detail the sidearm and keep the rifle visible under the optic.
- [x] 6.4 Build the western hall, central sniper hill, eastern peaks and northern and southern extensions. Update collision, navigation, fencing and preview.
- [x] 6.5 Exercise protected full-room starts and forward exits on every layout and replay the two-browser flow.

## 7. Second playtest revisions

- [x] 7.1 Default new rooms to Free for All and highlight the viewer's row on the scoreboard and final standings.
- [x] 7.2 Add server-authoritative jumping with matching client prediction and test walls, slopes, stance changes and double jumps.
- [x] 7.3 Add heart rate, sway scaling, the owner-only heartbeat and tests that sprinting raises and resting lowers sway.
- [x] 7.4 Send eliminations immediately to those who saw them, run state at 30 Hz, shorten respawn and tune the rifle's flight.
- [x] 7.5 Add the ragdoll, slope sliding, victim fall camera and removal after rest. Keep a seen winning kill falling for about two seconds before the final standings.
- [x] 7.6 Redraw both magazines with visible case bases, rebuild the reload, add bolt work and a sprint carry and move the optic with the rifle.
- [x] 7.7 Update tests, check the browser flow and screenshots, rebuild the image and re-validate the specification.

## 8. Field equipment menu

- [x] 8.1 Rebuild the menu as an olive-drab field set with a stamped callsign tag, Host and Join keys, a link lamp and paperwork boards for hosting, the session directory and the operation-order lobby.
- [x] 8.2 Restyle pause, scoreboard, settings and error notices in the same materials, bundle the stencil, printed and typewriter faces with licences and keep the browser flow passing.

## 9. Third playtest revisions

- [x] 9.1 Remove the browser flow from the publish workflow, keep the simulation checks in the image build and put the slower browser checks behind `GAME_THOROUGH=1`.
- [x] 9.2 Line every layout edge with bunkered spawns, score them by enemy distance, death point and team spread, scatter the opening and test protection, exits, spread and team halves.
- [x] 9.3 Keep jump take-off velocity in the air on the server and client, and test that keys and turning cannot steer a jump.
- [x] 9.4 Force the scope down for the bolt after a short hold, refuse aim until it closes and test that hardscoping cannot chain shots.
- [x] 9.5 Let rifle rounds hit every player along their path, stop pistol rounds at the first and test both.
- [x] 9.6 Rate firing positions per layout, send bots to unclaimed positions toward the middle, hold and scan, react to gunfire and tune difficulty so Easy bots no longer race to the kill limit.
- [x] 9.7 Level the hip rifle, keep it visible low-left with the pistol and slung for other players, slow the stride cadence, move the optic with recoil, thicken the eyepiece and mark the predicted impact with the aid.
- [x] 9.8 Check weapon poses and the scoped view in screenshots, run both browser passes, rebuild the image and re-validate the specification.

## 10. Soldier, equipment and arena visuals

- [x] 10.1 Replace scaled bodies with articulated adult figures, fitted field gear and terrain-aware poses. Initialize falls from the same joints and equipped weapon.
- [x] 10.2 Share rifle and pistol geometry, hand positions, bolt travel and magazine paths. Fit woven camouflage and jute ties clear of the optic and action.
- [x] 10.3 Root varied grass, leafy shrubs and conifers in the landscape. Preserve wind cues and concealing cutouts while fading close blades and culling distant detail.
- [x] 10.4 Add weathered, human-scale industrial detail and improve terrain, rock and skyline geometry without changing arena collision.
- [x] 10.5 Inspect first-person, scoped and external poses, compare foliage on both graphics presets, and exercise weapon handling and witnessed falls in the browser.
