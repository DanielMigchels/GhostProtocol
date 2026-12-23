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

An accepted rifle shot SHALL consume one loaded round, produce recoil and automatically cycle the bolt with a distinct sound. The player SHALL be able to stay aimed or move during the cycle. No shot SHALL fire while cycling or empty. Reloading SHALL respect the five-round capacity.

#### Scenario: Rapid follow-up

- **WHEN** a player fires once from full and presses fire again before the bolt closes
- **THEN** only one projectile is produced during that cycle and four rounds remain
- **AND** after the cycle the player can take a follow-up without manually operating the bolt

#### Scenario: Last round

- **WHEN** the fifth shot leaves the rifle empty and the player presses fire
- **THEN** no projectile appears and the loaded count stays at zero
- **AND** a completed reload with sufficient ammunition restores five rounds

### Requirement: Consistent rifle damage

A valid direct head or torso hit from the rifle SHALL be lethal. A single limb hit on an uninjured opponent SHALL wound without preventing movement. Identical hits under the same conditions SHALL NOT use a random damage roll.

#### Scenario: Limb hit

- **WHEN** an uninjured opponent takes one rifle hit to the leg
- **THEN** the opponent receives wound feedback, remains mobile and does not count as a kill

#### Scenario: Lethal hit

- **WHEN** a rifle round hits an opponent directly in the head or torso
- **THEN** the opponent enters the death state once and the active mode resolves the score

### Requirement: Optional pistol

Unless the host disables the pistol, Q or scrolling in either direction SHALL switch weapons subject to the shared switch cooldown. Drawing the pistol SHALL lower the rifle to the left in the left hand and bring up the pistol in the right, keeping both visible. Only the active weapon SHALL fire.

#### Scenario: Rifle-only room

- **WHEN** the host disables the pistol and a player scrolls or presses Q
- **THEN** the rifle stays active

#### Scenario: Switch weapons and back

- **WHEN** a player with three loaded rifle rounds draws the enabled pistol
- **THEN** the player sees both weapons and can inspect the pistol magazine
- **AND** firing the pistol and returning to the rifle leaves three rifle rounds
