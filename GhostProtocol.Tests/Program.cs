using System.Numerics;

static void Check(bool ok, string reason)
{
    if (!ok) throw new InvalidOperationException(reason);
}
var a = new Player("First");
var b = new Player("Second") { Team = 1 };
var room = new Room("Test", a, "", new Random(14));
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
    foreach (var s in map.Spawns)
    {
        Check(map.Clear(s.X, s.Z), $"{name}: blocked spawn");
        Check(!map.Sight(s + Vector3.UnitY * 1.65f, Arena.Feet(s.X, 0) + Vector3.UnitY * 1.65f), $"{name}: unprotected spawn");
        var stopped = s;
        for (int n = 0; n < 90; n++) stopped = map.Move(stopped, 0, -Math.Sign(s.Z) * .2f);
        Check(Math.Abs(stopped.Z) > Math.Abs(s.Z) - 4, $"{name}: movement crossed concrete");
        Check(map.Route(s, Arena.Feet(s.X, 0)).Count > 0, $"{name}: missing route");
    }
    room.Rules = new(Layout: name);
    room.Start();
    a.Position = map.Spawns[0];
    b.Health = 0;
    room.Spawn(b);
    Check(b.Alive && b.Position != a.Position && !room.Visible(a, b), $"{name}: unsafe respawn");
    var duelists = new Room("All slots", new Player("0"), "", new Random(7)) { Rules = new("ffa", name) };
    for (int i = 1; i < 12; i++) duelists.Players.Add(new(i.ToString()));
    duelists.Start();
    Check(duelists.Players.All(p => p.Alive && !duelists.Players.Any(o => duelists.Visible(p, o))),
        $"{name}: full lobby cannot spawn safely");
    duelists.Rules = new(Layout: name);
    for (int i = 0; i < duelists.Players.Count; i++) duelists.Players[i].Team = i % 2;
    duelists.Start();
    Check(duelists.Players.All(p => p.Alive && (p.Position.Z > 0) == (p.Team == 0) &&
        !duelists.Players.Any(o => duelists.Enemy(p, o) && duelists.Visible(p, o))), $"{name}: exposed team start");
    foreach (var spawn in map.Spawns)
    {
        var runner = duelists.Players.First(p => Math.Sign(p.Position.Z) == Math.Sign(spawn.Z));
        runner.Position = spawn;
        runner.Forward = 1;
        runner.Sprint = true;
        for (int i = 0; i < 30; i++) runner.Move(map, 1f / 30);
        Check(Math.Abs(runner.Position.Z) < Math.Abs(spawn.Z) - 6, $"{name}: forward exit blocked at {spawn}");
    }
}
var west = Arena.All["west"];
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
var full = new Room("Full match", new Player("Alpha", 3), "", new Random(50)) { Rules = new("ffa") };
for (int i = 1; i < 8; i++) full.Players.Add(new($"Bot {i}", 3));
full.Start();
for (int i = 0; i < 30 * 240 && full.Phase == "play"; i++) full.Tick(1f / 30);
Check(full.Phase == "results" && full.Players.Max(p => p.Kills) == 20, "No winner in full FFA simulation");
Console.WriteLine($"FFA: {full.Result} after {full.Time:F1}s. Match, weapon, arena and bot checks passed.");
