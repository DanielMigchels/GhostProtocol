# Arena layouts

## Purpose

Use one connected map to support small duels and larger matches without making players cross empty terrain to find the next fight.

## ADDED Requirements

### Requirement: Six selectable layouts

The host SHALL be able to select exactly six layouts from one map with three core sections and two extensions. Each layout SHALL have its own playable boundary and spawn set.

| Size | Available layouts |
| --- | --- |
| Small | West; Middle; East |
| Medium | West + Middle; Middle + East |
| Large | West + Middle + East + North + South |

#### Scenario: Small duel

- **WHEN** the host selects any one Small layout
- **THEN** both participants spawn in the selected section and can complete the match without entering either other section

#### Scenario: Medium boundary

- **WHEN** the host selects Middle + East
- **THEN** players can move between Middle and East but cannot enter or respawn in West
- **AND** the lobby does not offer a disconnected West + East layout

#### Scenario: Full map

- **WHEN** the host selects Large
- **THEN** the rocky north approach and southern freight yard connect through Middle to form a cross
- **AND** players and bots cannot traverse the missing corners or shoot through them

### Requirement: Distinct terrain

West SHALL contain an enterable roofed industrial hall. Middle SHALL feature a climbable 16 m sniper hill with cover and flanking lanes. East SHALL offer two offset peaks separated by a pass. Preview, movement and shot obstruction SHALL use the same terrain and bounds.

#### Scenario: Shoot through the hall

- **WHEN** players enter from opposite ends
- **THEN** the floor is navigable, openings allow shots, and the roof and walls block them

#### Scenario: Cross a summit

- **WHEN** a player moves from the foot of the hill to the top
- **THEN** the viewpoint rises with the ground and the crest blocks shots between the lower slopes

### Requirement: Human-scale industrial cover

The hall, crates, containers, bunkers and rock faces SHALL follow the existing terrain and solid volumes. Surface detail SHALL use consistent physical scale, material grain and weathering. Decorative panels, framing and fixtures SHALL NOT close playable openings or introduce new collision or shot blockers.

#### Scenario: Approach the foundry

- **WHEN** a player crosses the freight yard and enters the 34 m by 40 m hall
- **THEN** ribbed freight doors, timber braces, framed wall panels, roof trusses and columns read at the scale of the soldier
- **AND** the 7 m roof and solid walls retain their existing collision while the through-route remains open

### Requirement: Rooted vegetation

The arena SHALL mix curved, tapered blades of varying height and width, seed heads, leafy shrubs and perimeter trees. Distribution SHALL vary with terrain and avoid solid blocks and the hall floor. Wind SHALL bend the tips while keeping roots fixed. The renderer SHALL instance and cull patches spatially and reduce close detail with distance without removing the concealing layer.

#### Scenario: Follow a grassy slope

- **WHEN** a player crawls past a tall patch, moves away and looks back through the scope
- **THEN** nearby blades follow the incline, wind remains readable and the patch keeps its position and silhouette
- **AND** switching graphics presets does not remove the patch or create a clear firing view

### Requirement: Multiple viable routes

Each section SHALL support a complete match with open long sightlines, shorter covered routes, tall grass, changes in elevation and multiple approaches. No single firing position SHALL overlook every route or see into a protected spawn.

#### Scenario: Check each section independently

- **WHEN** two participants play each Small layout in turn
- **THEN** each layout offers both a long-range duel and a short route between cover
- **AND** a player holding the longest sightline cannot watch every alternate approach

### Requirement: Perimeter spawns

Spawn points SHALL line every outer edge of the active layout. Each SHALL be sheltered by a low bunker that hides it from the interior and opens toward play. At round start, Free for All players SHALL be scattered around the edges rather than lined up, and each Team Deathmatch team SHALL start on its own half (Alpha south, Bravo north).

#### Scenario: Every edge

- **WHEN** the host selects any layout
- **THEN** spawn bunkers sit along its north, south, east and west edges, including the ends of the Large cross

#### Scenario: Full lobby

- **WHEN** twelve players start a Free for All on any layout
- **THEN** all spawn in separate protected positions around at least three sides of the layout, no two within 10 m
- **AND** each can sprint straight ahead for one second out of the bunker and into the layout

#### Scenario: Team start

- **WHEN** a Team Deathmatch begins
- **THEN** Alpha starts on the southern half and Bravo on the northern half

### Requirement: Safe spawn selection

The server SHALL pick an unoccupied spawn out of every enemy's sight and at least 10 m from enemies, preferring points far from opponents and from where the player last died. If every candidate is exposed, the server SHALL retry rather than place the player in direct view.

#### Scenario: One spawn is watched

- **WHEN** an opponent can see the nearest spawn and another protected spawn is clear
- **THEN** the returning player appears at a safe point instead of the watched one

#### Scenario: All points temporarily exposed

- **WHEN** no spawn is safe at the end of the respawn delay
- **THEN** the player remains out of play without a spectator view
- **AND** the server retries and returns the player when a point becomes safe if the round is still active

### Requirement: Concealment and solid cover

Grass SHALL conceal players without stopping bullets. Concrete SHALL block shots. Concealment SHALL remain consistent across supported graphics presets and gameplay viewing distances.

#### Scenario: Distant grass on low settings

- **WHEN** a player lies prone in tall grass and an opponent views that position from the far end of the sightline on low settings
- **THEN** reducing foliage detail does not expose the player against bare ground

#### Scenario: Compare cover materials

- **WHEN** a player fires through grass and then into a solid concrete barrier
- **THEN** the first round passes through the grass and the second stops at the barrier without damaging a player behind it
