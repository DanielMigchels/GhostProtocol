# Sniper combat

## Purpose

Make the same bolt-action rifle satisfying for quick close encounters and deliberate long-range duels without progression advantages.

## ADDED Requirements

### Requirement: Equal starting equipment

Every participant SHALL spawn wearing the same ghillie suit with a five-round bolt-action hunting rifle and standard scope. New rooms SHALL enable a ten-round backup pistol by default. The game SHALL NOT grant perks, armour tiers, explosives, alternative primaries or unlock advantages.

#### Scenario: Fresh player versus returning player

- **WHEN** a new player, a returning player and a bot spawn in a default room
- **THEN** each holds the same rifle with five rounds loaded and identical weapon behaviour
- **AND** each has the same loaded backup pistol

### Requirement: Responsive movement and aiming

Players SHALL be able to walk, sprint, crouch, go prone and begin aiming directly from a sprint. Slight scope sway SHALL settle naturally. A brief breath hold SHALL steady the view sooner without requiring a stamina meter.

#### Scenario: Quick shot

- **WHEN** a sprinting player presses aim
- **THEN** sprinting stops and the scope begins rising immediately without a recovery cooldown
- **AND** a loaded, ready rifle can fire without waiting for sway to settle

#### Scenario: Deliberate shot

- **WHEN** a player holds their breath after raising the scope
- **THEN** sway settles sooner than for the same movement without breath control
- **AND** normal breathing resumes when the hold ends

### Requirement: Bolt cycle and ammunition

An accepted rifle shot SHALL consume one loaded round, produce recoil and automatically cycle the bolt with a distinct sound. The player SHALL be able to move during the cycle. No shot SHALL fire while cycling or empty. Reloading SHALL respect the five-round capacity.

#### Scenario: Rapid follow-up

- **WHEN** a player fires once from full and presses fire again before the bolt closes
- **THEN** only one projectile is produced during that cycle and four rounds remain
- **AND** after the cycle the player can take a follow-up without manually operating the bolt

#### Scenario: Last round

- **WHEN** the fifth shot leaves the rifle empty and the player presses fire
- **THEN** no projectile appears and the loaded count stays at zero
- **AND** a completed reload with sufficient ammunition restores five rounds

### Requirement: Off the scope for the bolt

The sight SHALL stay up briefly after a rifle shot so the shooter can watch the impact. The server SHALL then take the shooter off the scope to work the bolt and SHALL NOT allow aiming until the bolt closes. If aim is still held, the scope SHALL rise again after the cycle and need a fresh settle.

#### Scenario: No endless hardscope

- **WHEN** a player keeps aim held through several shots
- **THEN** after each shot the scope stays up only briefly, comes down for the bolt and returns when the bolt closes
- **AND** no two shots are taken without the scope coming down between them

### Requirement: Jumping

A player on the ground SHALL be able to jump, including while sprinting or aiming. The server SHALL resolve a short ballistic arc, and the client SHALL begin the same arc without waiting for confirmation. A jump from crouch or prone SHALL stand the player. A jump SHALL NOT climb cover, pass through a wall or leave the playable boundary, and a player in the air SHALL NOT jump again. Rifle aim SHALL be markedly less steady until landing.

#### Scenario: Hop on open ground

- **WHEN** a player presses jump on a slope
- **THEN** the eye rises about one metre, lands on the terrain below and can jump again only after landing

#### Scenario: Hop at a wall

- **WHEN** a player jumps toward a wall taller than the jump
- **THEN** the player stays on the open side of the wall

### Requirement: Committed jumps

A jump SHALL keep the horizontal velocity the player had at take-off until landing. Movement keys and turning SHALL NOT steer it in the air, and meeting a wall SHALL stop only the blocked part of the motion.

#### Scenario: Turn in the air

- **WHEN** a sprinting player jumps, then releases the keys, presses another direction and turns around
- **THEN** the player lands where the take-off velocity and gravity carry them

### Requirement: Exertion

Each participant SHALL have a heart rate that rises with sprinting, jumping and wounds and falls while walking, standing, crouched or prone, fastest when prone. A raised rate SHALL enlarge rifle sway and the time it takes to settle after raising the scope. A low rate SHALL give a steadier sight picture than a participant who has just been running. Breath hold SHALL steady the view without cancelling the effect. The pistol SHALL be unaffected.

#### Scenario: Run, then scope

- **WHEN** a player sprints for about ten seconds and then raises the scope
- **THEN** the sight wanders far more than at rest

#### Scenario: Settle down

- **WHEN** the same player lies prone and waits for several seconds
- **THEN** sway shrinks below the level of a player who has just walked up

### Requirement: Heartbeat

Only the owner SHALL hear their heartbeat, which SHALL quicken with the heart rate and be inaudible when calm. The game SHALL NOT show a heart-rate meter.

#### Scenario: Run, then listen

- **WHEN** a player sprints for about ten seconds
- **THEN** the heartbeat is audible and quick, then fades once the player rests

#### Scenario: Opponent's heart

- **WHEN** a player sprints within sight of an opponent
- **THEN** the opponent receives no heartbeat sound or heart-rate value for that player

### Requirement: Consistent rifle damage

A valid direct head or torso hit from the rifle SHALL be lethal. A single limb hit on an uninjured opponent SHALL wound without preventing movement. Identical hits under the same conditions SHALL NOT use a random damage roll.

#### Scenario: Limb hit

- **WHEN** an uninjured opponent takes one rifle hit to the leg
- **THEN** the opponent receives wound feedback, remains mobile and does not count as a kill

#### Scenario: Lethal hit

- **WHEN** a rifle round hits an opponent directly in the head or torso
- **THEN** the opponent enters the death state once and the active mode resolves the score

### Requirement: Rifle penetration

A rifle round SHALL pass through players and hit each player along its path, in order, until it meets terrain or solid cover. Each hit SHALL apply its own damage, and a round SHALL hit a given player at most once. A pistol round SHALL stop at the first player it hits.

#### Scenario: Two in a line

- **WHEN** a rifle round hits two opponents standing one behind the other in the open
- **THEN** both take a rifle hit and a lethal hit on each counts as a separate kill

#### Scenario: Pistol in the same line

- **WHEN** a pistol round hits the nearer of the same two opponents
- **THEN** only the nearer opponent is damaged

### Requirement: Optional pistol

Unless the host disables the pistol, Q or scrolling in either direction SHALL switch weapons subject to the shared switch cooldown. Drawing the pistol SHALL lower the rifle to the left in the left hand and bring up the pistol in the right, keeping both visible in first person. Other players SHALL see the rifle slung across the back and the pistol in hand. Only the active weapon SHALL fire.

#### Scenario: Rifle-only room

- **WHEN** the host disables the pistol and a player scrolls or presses Q
- **THEN** the rifle stays active

#### Scenario: Switch weapons and back

- **WHEN** a player with three loaded rifle rounds draws the enabled pistol
- **THEN** the player sees both weapons and can inspect the pistol magazine
- **AND** firing the pistol and returning to the rifle leaves three rifle rounds

#### Scenario: Seen with the pistol out

- **WHEN** an opponent watches a player who has drawn the pistol
- **THEN** the opponent sees the rifle on the player's back and a pistol in the hand
