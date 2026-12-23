# Weather and ballistics

## Purpose

Keep close-range shots intuitive while letting players read and compensate for distance and changing weather across long sightlines.

## ADDED Requirements

### Requirement: Shared dynamic weather

The server SHALL choose a randomized weather sequence for each round and transition gradually between conditions. Players and bots SHALL experience the same wind, rain and fog at the same match time.

#### Scenario: Weather changes mid-round

- **WHEN** conditions shift from still air to crosswind and rain during a round
- **THEN** players on opposite sides observe the same wind direction and onset of rain
- **AND** the change is gradual rather than a sudden replacement of the scene

### Requirement: Readable environmental cues

Each major sightline SHALL include a wind cue such as moving grass, loose cables or fabric on every graphics preset. Rain SHALL change ambient sound and fog SHALL reduce visibility, starting in low ground before higher terrain.

#### Scenario: Compare graphics presets

- **WHEN** two players view the same long sightline during a crosswind, one on low and one on high
- **THEN** both can read the wind direction from the environment and neither needs an on-screen wind meter

#### Scenario: Fog and rain arrive

- **WHEN** fog builds low on the map and rain falls on metal
- **THEN** distant shapes become harder to see through fog and rain is audible against the metal
- **AND** neither effect adds random inaccuracy to the rifle

### Requirement: Distance-dependent projectile flight

The server SHALL resolve projectile travel time, drop and lateral wind drift. Direct aim SHALL work at short range. Travel time and drop SHALL increase with distance, with more noticeable drift over longer flights in a steady crosswind.

#### Scenario: Compare near and far shots

- **WHEN** a player fires level shots at stationary targets on the short and long routes in the same steady crosswind
- **THEN** aiming at the centre of the nearby target hits it without correction
- **AND** the distant shot arrives later and impacts lower and farther downwind relative to the line of aim

#### Scenario: Repeatable shot

- **WHEN** two shots have the same origin, direction, geometry and weather throughout flight
- **THEN** they resolve to the same impact point regardless of graphics settings

### Requirement: Optional scoped correction

With the room aid enabled, holding F while scoped SHALL show a small red point where a round fired now would land. The point SHALL follow the round's drop and wind drift until it meets terrain, solid cover or the boundary, so at range it sits below the reticle and downwind of it. It SHALL ignore players: it SHALL NOT identify, stop on, lock onto, track or lead an opponent. Releasing F or leaving the scope SHALL immediately hide the point.

#### Scenario: Read the drop on a stationary surface

- **WHEN** the player aims level at a distant wall in steady crosswind and holds F
- **THEN** the point appears below and downwind of the reticle, where the round would strike the wall, even though no player is present
- **AND** a nearby surface puts the point on the reticle

#### Scenario: Moving opponent

- **WHEN** an opponent crosses the sight picture between the shooter and the wall
- **THEN** the point does not stop on or follow the opponent, change to indicate a target or predict the opponent's movement

#### Scenario: Assistance unavailable

- **WHEN** a player holds F while unscoped or in a room with the aid disabled
- **THEN** no correction point appears and the projectile flight rules remain unchanged
