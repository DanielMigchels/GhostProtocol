# Ghost Protocol

This game will be a in-browser 3D First Person Shooter. Sniper only, and a secondary pistol. The HUD will be minimal and it's all about seeing things in the world.
The game look is gritty, almost apocalyptic/
Every player looks the same in a ghilie suit.

#implementation
Updat ethe github pipeline to work with this project. I will make sure the secrets are there for pushing the application to the docker regsitry.
Backend goes in ghostprotocol.API. This is a C# backend with SPA hosting the front-end
GhostProtocol.Docker is the dockerfile. Make sure this works for the project.
GhostProtocol.Kubernetes contains what I will apply to the k8s cluster. Make sure the namespace is ghostprotocol and the ingress goes to ghostprotocol.danielmigchels.nl
ghostprotocol.spec is openspec for the project.
Ghostprotocol.UI is space for the UI layer.
Avoid using closed source or paid assets. Everything should be free to use and this game should be a standalone thing.

# On startup
You see the game, already 3d rendered with panshots of the map that you can play in.
You can create or join a session.
Allow setting a password on a session
You go into like a lobby where you can see other players.
You can manage game mode here. and swap players and have a little chat in browser.
You can also add bots for testing with 3 difficulties. Eesy, medium, hard.


#multiplayer
Game state is managed on backend, have as little data on front-end as possible.

# Maps
The game will feature 1 map, but different version of it.
- Small
- East side, middle side, west side.

- medium
East + middle or west+middle

-Large
The entire map.

Make it like a thing where there small maps are playable. 
Obviously its a sniper game so we need plenty of elevations, grass to hide in, and good sniper spots. Maybe a mountain?

# game mode
Team deathmatch. Two teams and just kill each other until points run out. Each team has like 50 points. And a death means 1 point is deducted. The first team that reaches 0 is the team that lost. Put it on like a 10 minute time limit.
Free for all. No teams. The first player to reach 20 kills wins.

# Minimal HUD
You can see how many bullets you have in the clip of the gun.
The handgun

# Switching to secondary.
The player still holds the sniper rifle in its left hand, but pulls a handgun with the right. The rifle will go a bit to the left down and you can use hte handgun.

# Sniping and wind
Weather conditions will impact the round. The weather conditions and distance impacts h
To help you with sniping, you can press F when aimed down sight to see a red marker on where you should aim to work with the weather conditions and bullet drop.

# Dynamic Weather
WE have dynamic weather during the round which is randomized.