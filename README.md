# Ghost Protocol

Browser-based, first-person multiplayer for 2-12 participants per room. Everyone starts with a scoped bolt-action rifle and backup pistol. The host can disable the pistol and the scope's wind and drop correction independently. Free for All (the default) ends at 20 kills; Team Deathmatch lasts up to ten minutes.

## Play

Use a desktop browser with WebGL 2, hardware acceleration, keyboard and mouse. Shuffle or edit your callsign, choose **Create session** and open the lobby. For solo play select **Add bot**. Friends can use **Join session** on the same site before the round starts. Protected rooms still appear in the list but require a password.

The host selects a mode and layout. Try the western factory, central sniper hill or eastern ridge individually, combine two adjacent sectors, or choose Large for all five sectors including the northern rocks and southern freight yard. In Team Deathmatch click a player's team button to move them. Ready status is informational.

**Start match** puts everyone straight into play. If the browser defers mouse capture, the next aim or fire press retries it. Escape opens the menu without pausing the match; click **Resume** to return and capture the mouse. If capture is blocked, the menu stays open.

| Input | Action |
| --- | --- |
| WASD / mouse | Move / look |
| Space | Jump (you keep your take-off speed; you cannot steer in the air) |
| Shift | Sprint, or briefly steady the scope while aiming |
| C / Z | Toggle crouch / prone |
| Right mouse / left mouse | Hold to aim / fire |
| F | Hold while scoped, if enabled, for a red point where the round would land (below the reticle at range) |
| R | Reload |
| Q or mouse wheel | Switch weapons if enabled |
| Tab | Hold up the standings clipboard |

Everything is read from the rifle: each magazine is open at the back, so you can see the brass cartridge bases without a HUD ammo counter. After every rifle shot the sight stays up for a moment, then you come off the scope while your hand works the bolt; keep aim held and the scope returns when the bolt closes. Rifle rounds pass through players, so one shot can hit two in a line. A reload lifts the rifle, swaps the magazine and lowers it again. Spawns are bunkers spread along every edge of the layout, and bots head for sniper spots toward the middle, each to its own. Your pulse is audible but never shown: sprinting and jumping raise your heart rate and make the scope wander, while lying still or crouching lets it settle. Eliminated players ragdoll, tumbling down steep ground, and your own view follows your body until respawn. Open **Controls & settings** to change sensitivity, field of view, motion, captions, volume, reticle contrast or graphics quality.

## Screenshots

| Main menu | In the field |
| --- | --- |
| ![Main menu overlooking the arena](screenshots/home.png) | ![First-person rifle view in the arena](screenshots/spawn.png) |

| Scoped view | Match standings |
| --- | --- |
| ![Scoped rifle sight](screenshots/lens.png) | ![In-game match standings clipboard](screenshots/clipboard.png) |

## Publish and deploy

The `Publish to Docker Hub` workflow runs on pushes to `main` or a manual dispatch on `main`. Configure GitHub Actions secrets `DOCKER_USERNAME` and `DOCKER_PASSWORD` with a Docker Hub account and write-capable token for `danielmigchels/ghostprotocol`. It builds a Linux amd64 image, runs the simulation checks during the build, then pushes the image with the commit SHA and `latest` tags. Browser checks are not part of the workflow; run them locally before a release. The workflow does not access the cluster.

After publication, ensure the cluster can pull the image and point `ghostprotocol.danielmigchels.nl` at the `public` ingress controller. The controller must support WebSocket upgrades and preserve the original Host header. The Ingress requests a certificate from cert-manager's `lets-encrypt` ClusterIssuer and uses the `ghostprotocol-tls` secret. HTTP is not redirected automatically; use HTTPS for room passwords.

If upgrading from the original manifest, remove the old Ingress named `ghostprotocol` in the `ghostprotocol` namespace before applying the renamed Ingress to avoid a duplicate host and path. The old Service named `ghostprotocol` can be retired after the new route works.

From the repository root in PowerShell:

```powershell
kubectl apply -f .\GhostProtocol.Kubernetes
kubectl rollout status deployment/ghostprotocol -n ghostprotocol
kubectl get ingress -n ghostprotocol
kubectl get certificate -n ghostprotocol
```

Open `https://ghostprotocol.danielmigchels.nl`, check that `/healthz` returns HTTP 200 and the menu shows **Online**, then join the same room from two browsers. The SPA, `/arenas` and `/ws` must all route to the same service. To check the service independently of DNS and ingress, run `kubectl port-forward -n ghostprotocol service/ghostprotocol-service 8080:8080` and open `http://127.0.0.1:8080`.

**Keep one replica.** Rooms are in server memory. Restarting the pod ends all matches. Applying unchanged YAML does not fetch a new `latest` image. After a new publish, run `kubectl rollout restart deployment/ghostprotocol -n ghostprotocol` between matches, or replace `latest` in the manifest with the published commit tag before applying it.

## Run locally

With Docker Desktop in Linux container mode:

```powershell
docker build -f .\GhostProtocol.Docker\Dockerfile -t ghostprotocol:local .
docker run --rm -p 127.0.0.1:8080:8080 ghostprotocol:local
```

Alternatively, with the .NET 10 SDK and Node.js 24:

```powershell
npm.cmd --prefix .\GhostProtocol.UI ci
dotnet run --project .\GhostProtocol.API --urls http://127.0.0.1:8080
```

Open `http://127.0.0.1:8080`. The .NET build copies the client modules, Three.js, fonts and notices into the output. Rebuild after UI edits. The game needs no separate frontend service, database or external asset host.

## Checks

Run `dotnet run --project .\GhostProtocol.Tests -c Release` for deterministic match, weapon, arena and bot checks. With the server running, use a second PowerShell terminal for the browser checks:

```powershell
Set-Location .\GhostProtocol.UI
npm.cmd ci
npx.cmd playwright install chromium --only-shell
npm.cmd test
```

By default the browser checks cover one quick two-browser pass: protected entry, lobby sync, start, movement, jump, scope and correction point, a shot with the bolt, the pistol, a reload, the scoreboard and the return to the lobby. Set `GAME_URL` to override the default loopback URL. Set `GAME_THOROUGH=1` to add the slower checks: room-list refresh focus, heartbeat build-up, pistol fire and return, the staged winning-kill fall and a solo bot match with rifle-only rules. Set `GAME_FULL_ROUND=1` as well to run a real-time Free for All through a 20-kill finish and compare both browsers' scoreboards. Use a dedicated test instance: these checks create rooms.

See the [OpenSpec proposal](GhostProtocol.Spec/openspec/changes/add-sniper-multiplayer/proposal.md) and [asset credits](GhostProtocol.UI/credits.txt).