# Game sessions

## Purpose

Let friends enter a match together from a desktop browser and let a single player practise against bots without a separate offline mode.

## ADDED Requirements

### Requirement: Live main menu and room discovery

The game SHALL open on a live 3D pan across the playable map with Host and Join session actions. The public room list SHALL show layout, mode, weapon and aim-aid rules, player count and ping.

#### Scenario: Find a rifle-only match

- **WHEN** a player opens Join from the main menu
- **THEN** the player can identify a rifle-only room, see its layout and network latency, and select it before entering

#### Scenario: No public rooms

- **WHEN** no public sessions are available
- **THEN** the browser shows an empty list with an option to create a session

### Requirement: Operator identity

The menu SHALL present an editable, persistent callsign and a shuffle button alongside distinct Host and Join actions. Players and bots SHALL use the same military-style generator vocabulary.

#### Scenario: Roll another callsign

- **WHEN** a new player opens the menu and uses shuffle
- **THEN** the generated word changes and the new callsign (for example, Raven 2-4) can be edited or used immediately
- **AND** the selected callsign survives a reload

#### Scenario: Fill a session

- **WHEN** a host adds several bots
- **THEN** each receives a radio word not already on the roster plus a numeric suffix

### Requirement: Lobby mode selection

The lobby SHALL display both modes as vertically stacked buttons, with one highlighted and marked as pressed. Only the host SHALL be able to change the selection.

#### Scenario: Change the mode

- **WHEN** the host selects Free for All
- **THEN** every client sees Free for All highlighted instead of Team Deathmatch and guests cannot edit the mode

#### Scenario: New room

- **WHEN** a host opens a new lobby
- **THEN** Free for All is highlighted until the host chooses another mode

### Requirement: Password-protected admission

The host SHALL be able to protect a session with a password. The server SHALL admit players to a protected lobby only after validating their supplied password, without exposing the password in room data.

#### Scenario: Missing or incorrect password

- **WHEN** a player tries to enter a protected room without the correct password
- **THEN** the player sees an admission error and can retry
- **AND** the room roster does not change and lobby chat remains unavailable

#### Scenario: Successful entry

- **WHEN** the player supplies the correct password to an available protected room
- **THEN** the player enters that room and appears once on its roster

### Requirement: Shared lobby

Members SHALL be able to see one another in their ghillie suits, view the roster and ready states, chat, mark themselves ready and preview the selected layout. Lobby messages SHALL stay within the session.

#### Scenario: Two rooms open

- **WHEN** a player sends a lobby message and marks themselves ready
- **THEN** members of that room see the message and updated status
- **AND** members of another room see neither update

### Requirement: Host-controlled match setup

Only the host SHALL be able to select Team Deathmatch or Free for All, select a layout, toggle the sidearm and aim aid, assign teams, manage bots and start the round. The server SHALL apply one shared set of rules for the entire round.

#### Scenario: Set up a team round

- **WHEN** the host swaps two players between teams, selects Small West and disables the aim aid
- **THEN** every member sees the revised roster, layout preview and rules before play
- **AND** the match starts with those teams, boundaries and aim-aid settings

#### Scenario: Invalid rule change

- **WHEN** a non-host attempts to edit the settings or the host tries to change them mid-round
- **THEN** the server refuses the change, reports the refusal to the requester and preserves the agreed rules

### Requirement: Bot opponents

The host SHALL be able to add and remove Easy, Medium and Hard bots. Bots SHALL turn toward gunfire they hear and SHALL fight back when wounded. Difficulty SHALL vary reaction time, aim settling and the pace of follow-up shots, not visibility, hearing, weapon statistics, weather effects or scoring rules.

#### Scenario: Solo practice

- **WHEN** a host adds one opposing bot and starts Team Deathmatch without other humans
- **THEN** the host and bot spawn on opposing teams and both participate in normal scoring and respawning

#### Scenario: Difficulty comparison

- **WHEN** Easy, Medium and Hard bots encounter the same visible opponent in repeated trials
- **THEN** higher difficulties react faster and aim more consistently on average
- **AND** no difficulty can track an unseen, silent player through concrete or use a disabled pistol

#### Scenario: Easy lobby

- **WHEN** a player joins a Free for All with eight Easy bots
- **THEN** the bots take far longer to reach the kill limit than Hard bots and give a new player time to compete

### Requirement: Bot positioning

Bots SHALL move to rated firing positions with long, covered sightlines, preferring positions toward the middle of the map, then hold them crouched while scanning through the scope before relocating. Each bot SHALL claim a different position, so bots, including teammates, spread out instead of gathering at one spot.

#### Scenario: Taking positions

- **WHEN** a full Team Deathmatch of bots starts on Large
- **THEN** within a few seconds each bot heads for a different firing position, closer to the middle than its spawn
- **AND** no two bots head for points within 12 m of each other
