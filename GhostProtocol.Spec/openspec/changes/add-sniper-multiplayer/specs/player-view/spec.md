# Player view

## Purpose

Communicate the state of a firefight through first-person animation, the environment and sound while keeping the aiming area clear.

## ADDED Requirements

### Requirement: First-person camera

The live camera SHALL remain at the player's eyes through all stances. The game SHALL NOT offer shoulder, corner or third-person gameplay cameras. External cinematic views SHALL be confined to the menu and lobby.

#### Scenario: Crouched behind cover

- **WHEN** a player crouches below a wall and turns toward the other side
- **THEN** the camera cannot see over the wall until the player's eyes clear it
- **AND** changing field of view does not move the camera origin

#### Scenario: Visible body and equipment

- **WHEN** the player looks down and starts crawling
- **THEN** worn sleeves, ghillie fibres and the lowered rifle move with the player's stance

### Requirement: Scoped sight picture

The rifle SHALL rise smoothly to the shoulder. Only the image inside the lens SHALL sharpen and magnify. The surroundings SHALL remain visible at normal scale with a soft blur rather than a black mask.

#### Scenario: Peripheral movement

- **WHEN** an opponent crosses just outside the lens while the player aims
- **THEN** the player can detect blurred movement outside the magnified image
- **AND** the rifle receiver and bolt remain visible below the optic without covering the reticle
- **AND** lowering the rifle restores the full clear view without a persistent reticle

### Requirement: Minimal play overlay

Both weapons SHALL show their own loaded cartridges through a physical magazine window when held at rest. The game SHALL NOT show an ammunition overlay, hip-fire crosshair, minimap, compass ribbon, enemy tags, hit markers, kill feed, directional damage arrows, health bar or stamina bar.

#### Scenario: Move and fire unscoped

- **WHEN** a player walks, sprints and fires a loaded rifle without aiming
- **THEN** one cartridge disappears per accepted shot and no targeting or scoring overlay appears

#### Scenario: Inspect the sidearm

- **WHEN** the player empties the pistol
- **THEN** the slide stays back and its magazine window is empty
- **AND** a completed reload restores ten cases without changing the rifle magazine

#### Scenario: Inspect standings

- **WHEN** a player holds Tab
- **THEN** the roster and current mode's scores appear, with time remaining for a timed match
- **AND** releasing Tab dismisses the scoreboard

#### Scenario: Final minute

- **WHEN** a timed match reaches one minute remaining
- **THEN** a brief radio call announces the final minute without adding a permanent clock

### Requirement: In-world combat feedback

Players SHALL receive spatial sound and visible world reactions instead of artificial hit confirmation. The game SHALL distinguish near misses, surface impacts and injury without obscuring the centre of the view.

#### Scenario: A shot passes nearby

- **WHEN** a distant shot passes the player and strikes concrete beside them
- **THEN** the player hears a passing crack followed by a distant report and echoes, and sees debris at the impact
- **AND** no arrow identifies the shooter

#### Scenario: A shot wounds an opponent

- **WHEN** an opponent takes a nonlethal hit
- **THEN** the wounded player hears a sharp breath and sees a bloodied sleeve
- **AND** the shooter can observe a visible reaction but receives no confirmation tone or hit marker

### Requirement: Teammate identification

Team Deathmatch SHALL distinguish teammates with a stitched shape on hood and shoulders and a subtle symbol only when looking directly at a visible teammate. No symbol SHALL appear for an enemy, behind cover or in Free for All.

#### Scenario: Teammate crosses behind a wall

- **WHEN** the player looks directly at a teammate who moves behind solid cover
- **THEN** the friendly symbol disappears as visibility is lost and does not track the teammate through the wall

### Requirement: Accessible presentation

The client SHALL provide adjustable field of view, reduced camera motion, high-contrast reticles and optional captions for audible cues. These settings SHALL NOT reveal additional game information.

#### Scenario: Captions and reduced motion enabled

- **WHEN** a player enables captions and reduced motion and hears a distant shot
- **THEN** camera effects are reduced without changing shot outcomes
- **AND** the caption gives no more precise location than the sound and never identifies the shooter
