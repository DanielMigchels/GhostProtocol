# Match rules

## Purpose

Keep both multiplayer modes fast and fair by giving every participant the same authoritative round state, score and result.

## ADDED Requirements

### Requirement: Immediate control

The game SHALL activate the match for all members at round start without a separate confirmation. Escape SHALL open the local match menu without pausing the server. Resuming from that menu SHALL require clicking Resume.

#### Scenario: Guest did not click Start

- **WHEN** the host starts a match
- **THEN** the guest can move immediately without clicking an entry button, even if the browser defers mouse capture

#### Scenario: Resume from the menu

- **WHEN** a player opens the match menu with Escape and presses Escape again
- **THEN** the menu remains open and mouse capture is not requested
- **AND** clicking Resume restores control after mouse capture succeeds, without retaining held inputs

### Requirement: Authoritative game state

The server SHALL own movement validation, life state, weapon state, shot outcomes, damage, scoring, bots and round timing. Clients SHALL receive only the state needed to present and play their match.

#### Scenario: Local and server state disagree

- **WHEN** a client predicts movement beyond a solid wall or reports a kill without a valid shot
- **THEN** the authoritative position remains on the playable side and the unearned kill is not recorded
- **AND** the client reconciles with the accepted position and score

#### Scenario: Hidden opponent

- **WHEN** a silent opponent is fully concealed behind solid cover and irrelevant to the local view
- **THEN** the client receives no live tracking data for that opponent beyond the information needed for the roster and score

### Requirement: Team Deathmatch tickets

Team Deathmatch SHALL start with two teams of 50 tickets each and a ten-minute clock. Each death SHALL deduct exactly one ticket from the victim's team. Friendly fire SHALL be off. A team reaching zero SHALL lose immediately.

#### Scenario: First death and repeated notification

- **WHEN** the first player on team A dies and the same death is processed again
- **THEN** team A has 49 tickets and team B has 50

#### Scenario: Friendly shot

- **WHEN** a player hits a teammate
- **THEN** the teammate takes no damage and neither team loses a ticket

#### Scenario: Last ticket

- **WHEN** a player dies with one ticket remaining on their team
- **THEN** that team reaches zero, the opposing team wins and the victim does not respawn

### Requirement: Team Deathmatch deadline

If both teams still have tickets after ten minutes, the server SHALL award victory to the team with more remaining tickets or declare a draw if they are equal.

#### Scenario: Time expires with a leader

- **WHEN** the clock expires with team A on 12 and team B on 9
- **THEN** team A wins with the final score 12 to 9

#### Scenario: Level scores

- **WHEN** the clock expires with both teams on 7 tickets
- **THEN** the result is a draw without overtime

### Requirement: Free for All

Free for All SHALL have no teams, friendly markers or shared tickets. Each participant SHALL begin on zero kills. The first participant to reach 20 kills SHALL win immediately.

#### Scenario: Winning elimination

- **WHEN** a participant on 19 kills eliminates another participant
- **THEN** their count reaches 20, they win and the victim does not respawn

#### Scenario: No team deadline

- **WHEN** ten minutes pass and the highest individual kill count is 18
- **THEN** the Free for All round continues

### Requirement: Fast return to play

During an active round, a death SHALL interrupt control, let the camera fall for about half a second, fade to black and return the player to a protected spawn within two seconds when one is safe. A dog tag SHALL privately show the killer's callsign until respawn. The game SHALL NOT reveal the killer through a replay, outline, third-person view or free camera.

#### Scenario: Respawn during a firefight

- **WHEN** a wounded player dies while a safe point is available
- **THEN** the player returns ready to move, unwounded, with a loaded rifle and a short route to the fight
- **AND** the camera never follows the killer
- **AND** a dog tag identifies the killer without showing their position, and disappears on respawn

### Requirement: Prompt elimination feedback

The server SHALL announce an elimination as soon as the shot is resolved rather than at the next periodic update, to the victim and to every participant who could see the victim before the hit. Periodic state SHALL be sent at the simulation rate. A stale snapshot SHALL NOT redraw an eliminated player.

#### Scenario: Distant kill

- **WHEN** a shooter eliminates a visible opponent
- **THEN** the opponent stops standing and starts to fall in the same update that records the kill
- **AND** a participant who could not see the opponent receives nothing about the fall

### Requirement: Round completion and rematch

The server SHALL freeze the final result, cancel pending respawns, show a shared scoreboard and return players to the same lobby. When the winning elimination is seen, the client SHALL keep drawing the fall for about two seconds before the scoreboard covers it. Starting another round SHALL reset scores, timers and life states.

#### Scenario: Winning elimination plays out

- **WHEN** a player sees the elimination that ends the round
- **THEN** they receive the fall before the result and watch the body keep falling for about two seconds
- **AND** the final standings then appear and the lobby follows on the normal schedule

#### Scenario: Late events and a rematch

- **WHEN** a shot resolves or a respawn becomes due after the winning event
- **THEN** the final standings do not change and nobody re-enters the completed round
- **AND** starting Team Deathmatch again from that lobby restores both sides to 50 tickets and the clock to ten minutes
