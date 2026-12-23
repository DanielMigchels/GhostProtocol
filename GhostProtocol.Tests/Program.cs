using System.Numerics;

static void Check(bool ok, string reason)
{
    if (!ok) throw new InvalidOperationException(reason);
}
var a = new Player("First");
var b = new Player("Second") { Team = 1 };
var room = new Room("Test", a, "", new Random(14)) { Rules = new("tdm") };
room.Players.Add(b);
room.Start();
a.Team = b.Team;
room.Damage(a, b, 100);
Check(b.Health == 100 && room.Tickets[1] == 50, "Friendly fire");
a.Team = 0;
room.Damage(a, b, 55);
Check(b.Alive && b.Health == 45, "Limb wound");
room.Damage(a, b, 100);
room.Damage(a, b, 100);
Check(a.Kills == 1 && b.Deaths == 1 && room.Tickets[1] == 49, "Duplicate elimination");
for (int i = 0; i < 71; i++) room.Tick(1f / 30);
Check(b.Alive && b.Health == 100 && b.Ammo == 5 && !room.Visible(a, b), "Protected respawn");
var oldShot = new Command("fire", null, null, null, null, null, null, 0, b.Life - 1, 1, 0, 0, 0, false, false, false, 0);
room.Input(b, oldShot);
Check(b.Ammo == 5 && b.Forward == 0, "Prior-life input must not affect a respawn");
room.Tickets[1] = 1;
room.Damage(a, b, 100);
room.Damage(b, a, 100);
Check(room.Result == "Alpha wins" && !b.Alive && a.Alive && room.Tickets[1] == 0, "Final result must freeze");
room.Tick(6.1f);
Check(room.Phase == "lobby", "Return to lobby");
room.Start();
Check(room.Time == 0 && a.Kills == 0 && b.Deaths == 0 && room.Tickets.SequenceEqual(new[] { 50, 50 }), "Rematch");
room.Time = 599.99;
room.Tick(.03f);
Check(room.Result == "Draw", "Deadline draw");
room.Start();
room.Tickets[0] = 12;
room.Tickets[1] = 9;
room.Time = 599.99;
room.Tick(.03f);
Check(room.Result == "Alpha wins", "Deadline leader");
room.Rules = new("ffa");
room.Start();
room.Time = 600;
room.Tick(.03f);
Check(room.Phase == "play", "FFA has no team timer");
a.Kills = 19;
room.Damage(a, b, 100);
Check(room.Result == "First wins", "FFA victory");

room.Start();
a.Position = Arena.Feet(0, 3);
b.Position = Arena.Feet(0, -3);
room.Wind = 0;
a.Yaw = 0;
a.Pitch = MathF.Atan2(b.Eye.Y - a.Eye.Y, 6);
room.Fire(a);
room.Fire(a);
Check(a.Ammo == 4, "Bolt cycle");
room.Tick(.05f);
Check(!b.Alive && a.Kills == 1, "Direct shot");
a.Rifle = 0;
a.NextShot = 0;
room.Fire(a);
Check(a.NextShot == 0 && a.Ammo == 0, "Empty rifle");
var near = new Shot(a, a.Life, a.Eye, -Vector3.UnitZ * Room.RifleSpeed, new(7, -9.8f, 0), false);
var first = near.Position(.1f);
var far = near.Position(.6f);
Check(far.X > first.X && far.Y < first.Y && near.Position(.6f) == far, "Repeatable drift and drop");

// Each rifle shot forces the scope down while the bolt is worked; a held aim returns afterwards.
room.Start();
var scoped = new Command("input", null, null, null, null, null, null, 0, a.Life, 0, 0, 0, 0, false, true, false, 0);
room.Input(a, scoped);
room.Fire(a);
room.Tick(.1f);
Check(a.Aiming && a.Ammo == 4, "The sight should stay up for a moment after the shot");
room.Tick(.15f);
room.Input(a, scoped);
Check(!a.Aiming && a.Bolting(room.Time), "Working the bolt must take the shooter off the scope");
for (int i = 0; i < 25; i++)
{
    room.Input(a, scoped);
    room.Tick(1f / 30);
}
Check(a.Aiming && a.AimStart >= a.BoltUntil, "Held aim should return once the bolt closes");

// A rifle round passes through one body into the next; a pistol round stops in the first.
var line = new Room("Collateral", new Player("Marksman"), "", new Random(5)) { Rules = new("ffa", "west") };
line.Players.AddRange([new Player("Front"), new Player("Back")]);
var (marksman, front, back) = (line.Players[0], line.Players[1], line.Players[2]);
void LineUp()
{
    line.Start();
    marksman.Position = Arena.Feet(-72, 12);
    front.Position = Arena.Feet(-72, 6);
    back.Position = Arena.Feet(-72, 2);
    marksman.Yaw = marksman.Pitch = 0;
}
LineUp();
line.Fire(marksman);
for (int i = 0; i < 3; i++) line.Tick(1f / 30);
Check(!front.Alive && !back.Alive && marksman.Kills == 2, "Rifle rounds should pass through to a second target");
LineUp();
marksman.Pistol = true;
line.Fire(marksman);
for (int i = 0; i < 3; i++) line.Tick(1f / 30);
Check(front.Health == 66 && back.Health == 100, "Pistol rounds should stop in the first target");

// Observe the same unobstructed encounter at each difficulty.
var reactions = new List<double>();
var errors = new List<float>();
for (int level = 1; level <= 3; level++)
{
    var bot = new Player("Opponent", level);
    var other = new Player("Target") { Team = 1 };
    var encounter = new Room("Difficulty", bot, "", new Random(62));
    encounter.Players.Add(other);
    encounter.Start();
    encounter.Tick(.01f);
    Check(bot.Target == null && bot.Ammo == 5, "Bot saw through spawn cover");
    bot.Position = Arena.Feet(0, 3);
    other.Position = Arena.Feet(0, -3);
    bot.ThinkAt = 0;
    float error = 0;
    int observations = 0;
    while (bot.Ammo == 5 && encounter.Time < 3)
    {
        encounter.Tick(.025f);
        if (bot.Target != null)
        {
            error += Math.Abs(bot.Yaw);
            observations++;
        }
    }
    Check(bot.Ammo == 4, "Bot failed to react");
    reactions.Add(encounter.Time);
    errors.Add(error / observations);
}
Check(reactions[0] > reactions[1] && reactions[1] > reactions[2], "Reaction order");
Check(errors[0] > errors[1] && errors[1] > errors[2], "Aim consistency order");

foreach (var (name, map) in Arena.All)
{
    Check(map.Spawns.Any(s => s.Position.X < map.Left + 6) && map.Spawns.Any(s => s.Position.X > map.Right - 6) &&
        map.Spawns.Any(s => s.Position.Z < 6 - map.Depth) && map.Spawns.Any(s => s.Position.Z > map.Depth - 6),
        $"{name}: an edge has no spawns");
    Check(map.Vantages.Count >= 6, $"{name}: too few vantage points");
    foreach (var spawn in map.Spawns)
    {
        var s = spawn.Position;
        var deep = s + spawn.Inward * 25;
        Check(map.Clear(s.X, s.Z), $"{name}: blocked spawn");
        Check(!map.Sight(s + Vector3.UnitY * 1.65f, Arena.Feet(deep.X, deep.Z) + Vector3.UnitY * 1.65f), $"{name}: unprotected spawn");
        var stopped = s;
        for (int n = 0; n < 90; n++) stopped = map.Move(stopped, spawn.Inward.X * .2f, spawn.Inward.Z * .2f);
        Check(Vector3.Dot(stopped - s, spawn.Inward) < 4, $"{name}: movement crossed concrete");
        Check(map.Route(s, map.Centre).Count > 0, $"{name}: missing route");
        var runner = new Player("Runner") { EyeHeight = 1.65f, Forward = 1, Sprint = true, Yaw = spawn.Yaw, Position = s };
        for (int i = 0; i < 30; i++) runner.Move(map, 1f / 30);
        Check(Vector3.Dot(runner.Position - s, spawn.Inward) > 6, $"{name}: forward exit blocked at {s}");
    }
    room.Rules = new(Layout: name);
    room.Start();
    a.Position = map.Spawns[0].Position;
    b.Health = 0;
    room.Spawn(b);
    Check(b.Alive && b.Position != a.Position && !room.Visible(a, b), $"{name}: unsafe respawn");
    var duelists = new Room("All slots", new Player("0"), "", new Random(7)) { Rules = new("ffa", name) };
    for (int i = 1; i < 12; i++) duelists.Players.Add(new(i.ToString()));
    duelists.Start();
    Check(duelists.Players.All(p => p.Alive && !duelists.Players.Any(o => duelists.Visible(p, o))),
        $"{name}: full lobby cannot spawn safely");
    // Free for All starts spread around the boundary rather than along one line.
    var starts = duelists.Players.Select(p => p.Position).ToArray();
    Check(starts.Select(p => (Math.Sign(MathF.Round(p.X - map.Centre.X)), Math.Sign(MathF.Round(p.Z)))).Distinct().Count() >= 3 &&
        starts.All(p => starts.Count(o => Vector3.DistanceSquared(o, p) < 100) == 1), $"{name}: crowded free-for-all start");
    duelists.Rules = new("tdm", name);
    for (int i = 0; i < duelists.Players.Count; i++) duelists.Players[i].Team = i % 2;
    duelists.Start();
    Check(duelists.Players.All(p => p.Alive && (p.Position.Z > 0) == (p.Team == 0) &&
        !duelists.Players.Any(o => duelists.Enemy(p, o) && duelists.Visible(p, o))), $"{name}: exposed team start");
}
var west = Arena.All["west"];
Check(new Rules().Mode == "ffa" && new Rules().Pistol, "New rooms default to Free for All with the pistol");

// Jumping rises under gravity, lands, ignores a second press and never crosses walls.
var hop = new Room("Hop", new Player("Jumper"), "", new Random(3)) { Rules = new("ffa", "west") };
hop.Players.Add(new Player("Other"));
hop.Start();
var jumper = hop.Players[0];
Command Press(string type, Player p, int stance = 0, float forward = 0, float yaw = 0) =>
    new(type, null, null, null, null, null, null, 0, p.Life, forward, 0, yaw, 0, false, false, false, stance);
jumper.Position = Arena.Feet(-72, 0);
hop.Input(jumper, Press("jump", jumper, 2));
Check(jumper.Air && jumper.EyeHeight > 1.6f, "A jump from prone should stand the player");
float apex = 0;
for (int i = 0; i < 6; i++) hop.Tick(1f / 30);
float climbing = jumper.VerticalSpeed;
hop.Input(jumper, Press("jump", jumper));
Check(jumper.VerticalSpeed == climbing, "Double jump");
for (int i = 0; i < 54; i++)
{
    hop.Tick(1f / 30);
    apex = Math.Max(apex, jumper.Position.Y - Arena.Ground(jumper.Position.X, jumper.Position.Z));
}
Check(apex is > .75f and < 1.05f, $"Jump height {apex}");
Check(!jumper.Air && jumper.Position.Y == Arena.Ground(jumper.Position.X, jumper.Position.Z), "Jump must land on the terrain");
// The takeoff velocity carries the jump; turning or changing keys in the air does not steer it.
jumper.Position = Arena.Feet(-72, 8);
var takeoff = jumper.Position;
hop.Input(jumper, Press("jump", jumper, forward: 1));
for (int i = 0; i < 40 && jumper.Air; i++)
{
    hop.Input(jumper, Press("input", jumper, forward: i % 2 == 0 ? 1 : -1, yaw: MathF.PI / 2));
    hop.Tick(1f / 30);
}
Check(!jumper.Air && MathF.Abs(jumper.Position.X - takeoff.X) < .05f && takeoff.Z - jumper.Position.Z is > 3.8f and < 4.8f,
    $"Jump was steered in the air ({jumper.Position - takeoff})");
var shelter = west.Spawns[0];
jumper.Position = shelter.Position;
float wallward = MathF.Atan2(shelter.Inward.X, -shelter.Inward.Z);
hop.Input(jumper, Press("jump", jumper, forward: 1, yaw: wallward));
for (int i = 0; i < 60; i++)
{
    hop.Input(jumper, Press("input", jumper, forward: 1, yaw: wallward));
    hop.Tick(1f / 30);
}
Check(Vector3.Dot(jumper.Position - shelter.Position, shelter.Inward) < 4, "Jumping crossed a wall");

// Exertion rises with sprinting, falls fastest when prone and scales rifle sway.
var runner2 = new Player("Runner") { Heart = .2f, EyeHeight = 1.65f, Sprint = true, Speed = 8.8f };
int beats = runner2.Beat;
for (int i = 0; i < 30 * 11; i++) runner2.Exert(1f / 30);
Check(runner2.Heart > .95f && runner2.Beat - beats > 20, "Sprinting should exhaust the player");
float Wobble(Player p) { p.Aiming = true; p.AimStart = 0; return Enumerable.Range(0, 300).Max(i => Math.Abs(p.Sway(20 + i * .01))); }
float tired = Wobble(runner2);
runner2.Sprint = false;
runner2.Speed = 0;
runner2.EyeHeight = .51f;
for (int i = 0; i < 30 * 9; i++) runner2.Exert(1f / 30);
Check(runner2.Heart < .1f, "Lying still should calm the heart");
float calm = Wobble(runner2);
Check(tired > calm * 4 && calm < .0016f, $"Sway should follow exertion ({tired} vs {calm})");
runner2.Pistol = true;
Check(runner2.Sway(5) == 0, "Pistol is unaffected by exertion");

// Eliminations are announced at once, and only to those who could see them.
var shooter = new Player("Shooter");
var victim = new Player("Victim");
var watcher = new Player("Watcher");
var hidden = new Player("Hidden");
var heard = new Dictionary<string, List<string>>();
foreach (var p in new[] { shooter, victim, watcher, hidden })
{
    heard[p.Name] = [];
    var name = p.Name;
    p.Send = m => heard[name].Add(System.Text.Json.JsonSerializer.Serialize(m));
}
var arena = new Room("Witness", shooter, "", new Random(11)) { Rules = new("ffa", "middle") };
arena.Players.AddRange([victim, watcher, hidden]);
arena.Start();
shooter.Position = Arena.Feet(0, -27);
victim.Position = Arena.Feet(0, -31);
watcher.Position = Arena.Feet(-4, -28);
hidden.Position = Arena.Feet(0, 30);
Check(arena.Visible(watcher, victim), "Witness should see the victim");
Check(!arena.Visible(hidden, victim), "Hidden participant should not see the victim");
foreach (var list in heard.Values) list.Clear();
victim.Pistol = true;
victim.Reload = arena.Time + victim.ReloadLength / 2;
arena.Damage(shooter, victim, 100, -Vector3.UnitZ);
Check(heard["Victim"].Concat(heard["Shooter"]).Concat(heard["Watcher"]).Count(m => m.Contains("\"type\":\"down\"")) == 3
    && !heard["Hidden"].Any(m => m.Contains("\"down\"")), "Elimination reached the wrong participants");
Check(heard["Watcher"].Any(m => m.Contains("\"direction\"") && m.Contains($"\"id\":\"{victim.Id}\"")), "Down event details");
var fallen = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(
    heard["Watcher"].Single(m => m.Contains("\"type\":\"down\"")));
Check(fallen.GetProperty("pistol").GetBoolean() && Math.Abs(fallen.GetProperty("reloadProgress").GetDouble() - .5) < .001,
    "A witnessed fall should start with the victim's weapon and reload pose");
var killerTag = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(
    heard["Victim"].Single(m => m.Contains("\"type\":\"eliminatedBy\"")));
Check(killerTag.GetProperty("name").GetString() == shooter.Name && killerTag.GetProperty("life").GetInt32() == victim.Life,
    "The victim should receive the killer's callsign for the correct life");
Check(!heard["Shooter"].Concat(heard["Watcher"]).Concat(heard["Hidden"]).Any(m => m.Contains("\"eliminatedBy\"")),
    "The killer's callsign should only be sent to the victim");
arena.Players.ForEach(p => p.BoltUntil = 0);
shooter.Rifle = 5;
shooter.Pistol = false;
shooter.NextShot = 0;
arena.Fire(shooter);
Check(shooter.BoltUntil > arena.Time + .9, "Rifle shots start a bolt cycle");
// A winning kill reaches witnesses as a fall before the result, so their clients can still show it.
arena.Start();
shooter.Position = Arena.Feet(0, -27);
victim.Position = Arena.Feet(0, -31);
watcher.Position = Arena.Feet(-4, -28);
shooter.Kills = 19;
foreach (var list in heard.Values) list.Clear();
arena.Damage(shooter, victim, 100, -Vector3.UnitZ);
int fall = heard["Watcher"].FindIndex(m => m.Contains("\"type\":\"down\""));
int final = heard["Watcher"].FindIndex(m => m.Contains("\"type\":\"results\""));
Check(arena.Phase == "results" && fall >= 0 && final > fall, "Winning kill must reach witnesses before the result");
Check(west.Clear(-72, 0) && !west.Clear(-82, 19), "West hall interior or walls invalid");
Check(west.Sight(new(-72, 1, -23), new(-72, 1, 23)), "Open doors should not block shots");
Check(!west.Sight(new(-72, 1, 0), new(-72, 10, 0)), "West hall roof must stop shots");
var middle = Arena.All["middle"];
var climber = Arena.Feet(0, 34);
for (int i = 0; i < 170; i++) climber = middle.Move(climber, 0, -.2f);
Check(climber.Y > 15 && Arena.Ground(64, -13) > 15, "Summits must be climbable terrain");
Check(!middle.Sight(new(0, 4, -33), new(0, 4, 33)), "Shots should not cross the hill");
var large = Arena.All["large"];
Check(large.Clear(0, 80) && large.Clear(0, -80) && !large.Clear(60, 80) &&
      !Arena.All["middle"].Clear(0, 80), "Incorrect north/south boundary");
Check(large.Route(Arena.Feet(0, 80), Arena.Feet(0, -80)).Count > 75, "North/south route missing");
Check(!large.Sight(new(0, 30, 80), new(90, 30, 40)), "Shots should not cross excluded corners");
var bots = new Room("Bots", new Player("A", 3), "", new Random(29));
bots.Players.Add(new("B", 3) { Team = 1 });
for (int test = 0; test < 3; test++)
{
    bots.Start();
    for (int i = 0; i < 30 * 90 && bots.Players.All(p => p.Kills == 0); i++) bots.Tick(1f / 30);
    Check(bots.Players.Sum(p => p.Kills) > 0, "Bots did not find a fight");
}
// Bots spread over separate vantage points and favour the middle of the map.
var squads = new Room("Squads", new Player("Lead", 2), "", new Random(41)) { Rules = new("tdm", "large") };
for (int i = 1; i < 12; i++) squads.Players.Add(new($"Bot {i}", 2) { Team = i % 2 });
squads.Start();
var origin = squads.Players.Average(p => Vector3.Distance(p.Position, large.Centre));
for (int i = 0; i < 30 * 3; i++) squads.Tick(1f / 30);
var goals = squads.Players.Where(p => p.Alive && p.Goal != null).Select(p => p.Goal!.Value).ToArray();
Check(goals.Length >= 10 && goals.All(g => goals.Count(o => Vector3.DistanceSquared(o, g) <= 144) == 1),
    "Bots should not head for the same spot");
Check(goals.Average(g => Vector3.Distance(g, large.Centre)) < origin - 15, "Bots should head for the middle");
// Leading kills after a few minutes of an eight-bot Free for All at each difficulty.
(int Kills, double Time) Leader(int level, int seconds)
{
    var match = new Room("Pace", new Player("Bot 0", level), "", new Random(50)) { Rules = new("ffa") };
    for (int i = 1; i < 8; i++) match.Players.Add(new($"Bot {i}", level));
    match.Start();
    for (int i = 0; i < 30 * seconds && match.Phase == "play"; i++) match.Tick(1f / 30);
    return (match.Players.Max(p => p.Kills), match.Time);
}
var hard = Leader(3, 240);
var easy = Leader(1, 900);
Check(hard.Kills == 20 && easy.Kills == 20 && easy.Time > 4 * hard.Time,
    $"Easy bots should take far longer to reach the kill cap ({easy.Time:F0}s vs {hard.Time:F0}s)");
Console.WriteLine($"FFA to 20 kills: hard bots {hard.Time:F1}s, easy bots {easy.Time:F1}s. Match, weapon, arena and bot checks passed.");
