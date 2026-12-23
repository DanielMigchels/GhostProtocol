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

### Requirement: Articulated soldier

Other players and lobby figures SHALL resemble adult male snipers with proportionate heads, shoulders, gloved hands, torsos and limbs. Stance changes SHALL articulate the hips, knees, elbows and shoulders without scaling down the body or changing the authoritative hit volume.

#### Scenario: Observe a stance change

- **WHEN** a standing sniper crouches and then goes prone on a slope
- **THEN** his knees bend, his torso lowers, and his boots and elbows follow the ground
- **AND** his head, equipment and limbs retain their scale at eye heights of 1.65 m, 1.13 m and 0.51 m

### Requirement: Shared equipment scale

The first-person and external models SHALL use the same dimensions and grip locations for an approximately 1.22 m scoped rifle and 0.20 m pistol. Close views SHALL show the shaped stock, receiver, fitted optic, barrel, trigger guard, grips and removable magazines. The rifle wrap SHALL follow the fore-end and barrel without loose geometry across the muzzle, action, magazine or sight.

#### Scenario: Compare handling from two clients

- **WHEN** a sniper aims, cycles the bolt, changes a magazine and draws the pistol
- **THEN** the owner and a witness see gloved hands follow the appropriate grip, bolt and magazine
- **AND** the same wrapped rifle remains visible low on the owner's left and slung on the witnessed sniper
- **AND** the scope stays clear and the aiming ray is unchanged

### Requirement: Scoped sight picture

The rifle SHALL rise smoothly to the shoulder. Only the image inside the lens SHALL sharpen and magnify. The lens SHALL be framed by a substantial dark eyepiece housing. The surroundings SHALL remain visible at normal scale with a soft blur rather than a black mask.

#### Scenario: Peripheral movement

- **WHEN** an opponent crosses just outside the lens while the player aims
- **THEN** the player can detect blurred movement outside the eyepiece housing and the magnified image
- **AND** the rifle receiver and bolt remain visible below the optic without covering the reticle
- **AND** lowering the rifle restores the full clear view without a persistent reticle

### Requirement: Minimal play overlay

Both weapons SHALL carry a magazine whose open back shows the rear faces of the cartridges. Cartridges SHALL disappear as they are fired, but the player need not be able to read an exact count. The game SHALL NOT show an ammunition overlay, hip-fire crosshair, minimap, compass ribbon, enemy tags, hit markers, kill feed, directional damage arrows, health bar, stamina bar or heart-rate meter.

#### Scenario: Move and fire unscoped

- **WHEN** a player walks, sprints and fires a loaded rifle without aiming
- **THEN** the magazine has fewer cartridges after each accepted shot and no targeting or scoring overlay appears

#### Scenario: Inspect the sidearm

- **WHEN** the player empties the pistol
- **THEN** the slide stays back and its magazine shows no cartridges
- **AND** a completed reload fills the pistol magazine without changing the rifle magazine

#### Scenario: Inspect standings

- **WHEN** a player holds Tab
- **THEN** the player holds up a physical clipboard showing the roster and current mode's scores, with time remaining for a timed match
- **AND** the player's own row is highlighted, including on the final standings
- **AND** releasing Tab dismisses the scoreboard

#### Scenario: Final minute

- **WHEN** a timed match reaches one minute remaining
- **THEN** a brief radio call announces the final minute without adding a permanent clock

### Requirement: Readable weapon handling

Weapon actions SHALL be animated from the authoritative timers. The rifle SHALL be held level, without a cant, at the hip and in the aim. A rifle reload SHALL lift the rifle, swap the magazine with the left hand and lower the rifle. A pistol reload SHALL drop the magazine from the grip and seat a fresh one.

#### Scenario: Reload the pistol

- **WHEN** a player reloads the pistol
- **THEN** the rifle drops out of view as the left hand exchanges the pistol magazine
- **AND** the rifle returns to the support hand when the reload finishes or is interrupted

#### Scenario: Reload the rifle

- **WHEN** a player reloads from a partial magazine
- **THEN** the rifle lifts, the old magazine leaves, a new one goes in, and the rifle is back at rest when the server reports five rounds

### Requirement: Visible bolt work

After each rifle shot the sight SHALL stay up briefly. The rifle SHALL then come off the shoulder while the right hand leaves the grip, draws the bolt back as the spent case ejects, pushes it forward and returns, for as long as the server's cycle. Other players' soldiers SHALL visibly work the bolt.

#### Scenario: Fire, then follow up

- **WHEN** a player fires the rifle and keeps aim held
- **THEN** the sight stays up for a moment, lowers while the bolt is worked and rises again when the bolt closes

### Requirement: Sprint carry

While sprinting, the rifle SHALL be carried low and angled across the body and SHALL swing with an unhurried running cadence of fewer than three steps per second, rising smoothly into the aim. Walking SHALL bob at about two steps per second.

#### Scenario: Sprint

- **WHEN** a player sprints
- **THEN** the rifle drops into a running carry with a stronger but unhurried stride bob and returns to the shoulder when the player aims

### Requirement: Moving optic

While scoped, the lens, housing and reticle SHALL move with the rifle model, including its stride sway and recoil, while the blurred surroundings stay with the world. The reticle SHALL continue to mark the actual aim point.

#### Scenario: Walk while aimed

- **WHEN** a scoped player walks forward
- **THEN** the optic and the rifle below it move together
- **AND** the correction point, when held, stays aligned to the lens

#### Scenario: Fire while aimed

- **WHEN** a scoped player fires
- **THEN** the optic kicks up with the rifle and starts settling before the bolt takes the sight down

### Requirement: Physical eliminations

An eliminated player SHALL collapse as a ragdoll from where they stood, carrying their movement and the force of the hit, and SHALL slide and tumble down steep ground. The body SHALL be solid against terrain and cover, SHALL remain for several seconds and SHALL NOT affect hit detection.

#### Scenario: Shot on the hill

- **WHEN** a player is eliminated on the central summit
- **THEN** the body tumbles and slides down the slope and comes to rest lower on the hill

#### Scenario: Fall while handling the sidearm

- **WHEN** a visible sniper falls during a pistol reload
- **THEN** the same articulated body, suit, pistol and slung rifle start the fall from the witnessed stance and weapon pose

### Requirement: Witnessed eliminations

Only participants who could see the player before the hit SHALL see the fall. The victim's view SHALL follow their own falling body briefly, SHALL NOT turn toward the shooter and SHALL fade to black before respawn.

#### Scenario: Unseen kill

- **WHEN** an elimination happens behind solid cover from a participant's viewpoint
- **THEN** that participant receives no ragdoll event

#### Scenario: Own elimination

- **WHEN** the local player is eliminated
- **THEN** the view follows the falling body without turning toward the shooter and fades to black before the respawn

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
