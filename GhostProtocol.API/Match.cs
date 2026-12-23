using System.Numerics;

record Rules(string Mode = "ffa", string Layout = "middle", bool Pistol = true, bool Aid = true);
record Shot(Player Owner, int Life, Vector3 Origin, Vector3 Velocity, Vector3 Acceleration, bool Pistol)
{
    public float Age;
    public readonly HashSet<Player> Struck = [];
    public Vector3 Position(float t) => Origin + Velocity * t + Acceleration * (.5f * t * t);
}

sealed class Player(string name, int difficulty = 0)
{
    public string Id { get; } = Guid.NewGuid().ToString("N")[..12];
    public string Name { get; } = name;
    public int Difficulty { get; } = difficulty;
    public Action<object>? Send;
    public bool Ready, Pistol, Aiming, Sprint, Holding, Air;
    public int Team, Kills, Deaths, Life, Health, Rifle, Sidearm, Beat;
    public float Yaw, Pitch, Forward, Right, EyeHeight, Speed, Heart, HeartPhase, VerticalSpeed;
    public double Respawn, NextShot, Reload, AimStart, HoldUntil, HoldCooldown, LastInput, FlinchUntil, BoltStart, BoltUntil;
    public Vector3 Position, Momentum;
    public Vector3 Eye => Position + Vector3.UnitY * EyeHeight;
    public bool Alive => Health > 0;
    public int Ammo => Pistol ? Sidearm : Rifle;
    public double ReloadLength => Pistol ? 1.1 : 1.65;
    public double ReloadProgress(double time) => Reload > time ? 1 - (Reload - time) / ReloadLength : 0;
    public string? Target;
    public double ThinkAt, FireAt, RouteUntil, StayUntil, Rethink;
    public float AimErrorX, AimErrorY;
    public Queue<Vector3> Route = new();
    public Vector3? Heard, Goal;
    public Vector3 Watch;

    // After a rifle shot the sight stays up briefly, then the shooter must come off the scope to work the bolt.
    public const double BoltHold = .18, BoltCycle = .8, BoltLength = BoltHold + BoltCycle;
    public bool Bolting(double time) => !Pistol && time >= BoltStart + BoltHold && time < BoltUntil;

    public void Aim(bool on, double time)
    {
        on &= !Bolting(time);
        if (on && !Aiming) AimStart = time;
        Aiming = on;
        if (!on) Holding = false;
    }

    public object Roster => new { Id, Name, Team, Ready, Difficulty, Kills, Deaths };
    public object Pose(double time) => new
    {
        Id,
        Life,
        Position,
        Yaw,
        Pitch,
        EyeHeight,
        Pistol,
        Speed,
        Aiming,
        Air,
        reloadProgress = ReloadProgress(time),
        bolt = Pistol ? 0 : Math.Max(0, BoltUntil - time),
        flinch = time < FlinchUntil
    };
    // Ground speed for the current stance and gait, along the direction of the movement keys.
    public float Pace => (EyeHeight < .8f ? 1.9f : EyeHeight < 1.5f ? 3.6f : Sprint && !Aiming ? 8.8f : 5.6f) * (Aiming ? .61f : 1);
    public Vector3 Heading(float speed)
    {
        float sin = MathF.Sin(Yaw), cos = MathF.Cos(Yaw), scale = Math.Max(1, MathF.Sqrt(Forward * Forward + Right * Right));
        return new Vector3(Forward * sin + Right * cos, 0, -Forward * cos + Right * sin) * (speed / scale);
    }
    public Vector3 Velocity => (Air ? Momentum : Heading(Speed)) + Vector3.UnitY * VerticalSpeed;
    public void Stop()
    {
        Forward = Right = Speed = 0;
        Sprint = Aiming = Holding = false;
        HoldUntil = 0;
    }

    public const float JumpSpeed = 4.6f, Gravity = 12;

    // Exertion raises sway; it falls fastest when lying still.
    public void Exert(float dt)
    {
        bool moving = Speed > .5f;
        float rate =
            Sprint && !Aiming && Speed > 5 ? .1f :
            Air ? 0 :
            EyeHeight < .8f ? (moving ? -.06f : -.12f) :
            EyeHeight < 1.5f ? (moving ? -.04f : -.075f) :
            moving ? -.02f : -.035f;
        Heart = Math.Clamp(Heart + rate * dt, 0, 1);
        HeartPhase += dt * (58 + 112 * Heart) / 60 * MathF.Tau;
        if (HeartPhase >= MathF.Tau)
        {
            HeartPhase -= MathF.Tau;
            Beat++;
        }
    }

    float SwayStrength(double time)
    {
        float settle = Math.Max(0, 1 - (float)(time - AimStart) * 1.4f / (1 + 1.5f * Heart));
        float strength = Holding && time < HoldUntil
            ? .0003f * (1 + 2 * Heart)
            : (.0014f + .004f * settle) * (.5f + 2.5f * Heart);
        return Air ? strength * 2 : strength;
    }

    public float Sway(double time)
    {
        if (!Aiming || Pistol) return 0;
        float pulse = Math.Max(0, Heart - .15f) * .0028f * MathF.Pow(Math.Max(0, MathF.Sin(HeartPhase)), 6);
        return SwayStrength(time) * MathF.Sin((float)time * 3) + pulse;
    }

    public float SwayX(double time) =>
        !Aiming || Pistol ? 0 : SwayStrength(time) * .55f * MathF.Sin((float)time * 2.3f + 1.7f);

    // On the ground the keys steer; in the air the takeoff velocity carries on until landing or a wall.
    public void Move(Arena arena, float dt)
    {
        var step = (Air ? Momentum : Heading(Pace)) * dt;
        var next = arena.Move(Position, step.X, step.Z);
        Speed = MathF.Sqrt((next.X - Position.X) * (next.X - Position.X) + (next.Z - Position.Z) * (next.Z - Position.Z)) / dt;
        if (Air)
        {
            if (step.X != 0 && next.X == Position.X) Momentum.X = 0;
            if (step.Z != 0 && next.Z == Position.Z) Momentum.Z = 0;
            VerticalSpeed -= Gravity * dt;
            float y = Position.Y + VerticalSpeed * dt;
            if (y <= next.Y)
            {
                y = next.Y;
                Air = false;
                VerticalSpeed = 0;
            }
            next.Y = y;
        }
        Position = next;
    }
}

sealed class Room(string title, Player host, string password, Random? seed = null)
{
    readonly Random random = seed ?? Random.Shared;
    public string Id { get; } = Guid.NewGuid().ToString("N")[..10];
    public string Title { get; } = title;
    public Player Host = host;
    public readonly List<Player> Players = [host];
    public Rules Rules = new();
    public bool Locked => password.Length > 0;
    public bool Accepts(string supplied) => password == supplied;
    public Arena Map => Arena.All[Rules.Layout];
    public bool Teams => Rules.Mode == "tdm";
    public string Phase = "lobby";
    public readonly int[] Tickets = [50, 50];
    public double Time;
    public string Result = "";
    public float Wind, Rain, Fog;
    public const float RifleSpeed = 210, WindPush = 8, RespawnDelay = 1.6f;
    readonly List<Shot> shots = [];
    double resultsUntil;
    float weatherOffset;
    bool minuteCalled;

    public void Broadcast(object message)
    {
        foreach (var p in Players) p.Send?.Invoke(message);
    }

    public void Lobby() => Broadcast(new
    {
        type = "lobby",
        Id,
        Title,
        host = Host.Id,
        Rules,
        Locked,
        players = Players.Select(p => p.Roster).ToArray()
    });

    public void Start()
    {
        Phase = "play";
        Time = 0;
        Result = "";
        Tickets[0] = Tickets[1] = 50;
        shots.Clear();
        minuteCalled = false;
        weatherOffset = random.NextSingle() * 500;
        Weather();
        foreach (var p in Players)
        {
            p.Health = p.Kills = p.Deaths = 0;
            p.Ready = p.Difficulty > 0;
            p.Respawn = 0;
        }
        foreach (var p in Players) Spawn(p);
        Broadcast(new { type = "start", Rules, speed = RifleSpeed, push = WindPush, players = Players.Select(p => p.Roster).ToArray() });
        Snapshot();
    }

    public bool Enemy(Player a, Player b) => a != b && (!Teams || a.Team != b.Team);
    public float Visibility(Player p) => 245 - Fog * Math.Clamp(163 - 9 * p.Eye.Y, 60, 190);
    public bool Visible(Player viewer, Player target)
    {
        if (!viewer.Alive || !target.Alive || viewer == target) return false;
        float range = Visibility(viewer);
        return Vector3.DistanceSquared(viewer.Eye, target.Eye) < range * range &&
            (Map.Sight(viewer.Eye, target.Eye) || Map.Sight(viewer.Eye, target.Position + Vector3.UnitY * target.EyeHeight * .58f));
    }

    // Pick a safe start anywhere on the boundary: far from opponents, away from where the player fell and, after
    // the opening, near living teammates. Team Deathmatch opens with Alpha on the south half and Bravo on the north.
    public void Spawn(Player p)
    {
        var alive = Players.Where(o => o.Alive && o != p).ToArray();
        var enemies = alive.Where(o => Enemy(p, o)).ToArray();
        var friends = alive.Where(o => !Enemy(p, o)).ToArray();
        bool opening = Time == 0;
        static float Nearest(Player[] group, Vector3 at) =>
            group.Length == 0 ? 80 : Math.Min(80, group.Min(o => Vector3.Distance(o.Position, at)));
        float Score(SpawnPoint s)
        {
            float score = Nearest(enemies, s.Position) + random.NextSingle() * 24;
            if (Teams && !opening && friends.Length > 0) score -= .3f * Nearest(friends, s.Position);
            if (!opening && Vector3.DistanceSquared(p.Position, s.Position) < 625) score -= 30;
            return score;
        }
        var pick = Map.Spawns
            .Where(s => (!Teams || !opening || (s.Position.Z > 0) == (p.Team == 0)) &&
                alive.All(o => Vector3.DistanceSquared(o.Position, s.Position) > 16) &&
                enemies.All(o => Vector3.DistanceSquared(o.Position, s.Position) >= 100))
            .Select(s => (Spot: s, Score: Score(s)))
            .OrderByDescending(x => x.Score)
            .FirstOrDefault(x => enemies.All(o => !Map.Sight(o.Eye, x.Spot.Position + Vector3.UnitY * 1.65f) &&
                !Map.Sight(o.Eye, x.Spot.Position + Vector3.UnitY * 1.65f * .58f))).Spot;
        if (pick == null)
        {
            p.Respawn = Time + .25;
            return;
        }
        p.Life++;
        p.Position = pick.Position;
        p.Yaw = pick.Yaw;
        p.Pitch = 0;
        p.EyeHeight = 1.65f;
        p.Health = 100;
        p.Rifle = 5;
        p.Sidearm = 10;
        p.Pistol = false;
        p.NextShot = p.Reload = p.HoldCooldown = p.ThinkAt = p.RouteUntil = p.FlinchUntil = p.BoltStart = p.BoltUntil = 0;
        p.StayUntil = p.Rethink = 0;
        p.Air = false;
        p.VerticalSpeed = p.HeartPhase = 0;
        p.Momentum = Vector3.Zero;
        p.Heart = .2f;
        p.Target = null;
        p.Heard = p.Goal = null;
        p.Route.Clear();
        p.Stop();
    }

    public void Input(Player p, Command c)
    {
        if (Phase != "play" || !p.Alive || c.Life != p.Life) return;
        p.LastInput = Time;
        p.Forward = Math.Clamp(c.Forward, -1, 1);
        p.Right = Math.Clamp(c.Right, -1, 1);
        p.Yaw = c.Yaw % MathF.Tau;
        p.Pitch = Math.Clamp(c.Pitch, -1.48f, 1.48f);
        p.Sprint = c.Sprint;
        p.EyeHeight = c.Stance switch { 1 => 1.13f, 2 => .51f, _ => 1.65f };
        p.Aim(c.Aim, Time);
        if (c.Hold && p.Aiming && !p.Holding && Time >= p.HoldCooldown)
        {
            p.HoldUntil = Time + 2.5;
            p.HoldCooldown = Time + 4;
        }
        p.Holding = c.Hold && p.Aiming;
        switch (c.Type)
        {
            case "fire": Fire(p); break;
            case "reload": Reload(p); break;
            case "jump" when !p.Air:
                p.Air = true;
                p.EyeHeight = 1.65f;
                p.Momentum = p.Heading(p.Pace);
                p.VerticalSpeed = Player.JumpSpeed;
                p.Heart = Math.Min(1, p.Heart + .08f);
                break;
            case "switch" when Rules.Pistol && Time >= p.NextShot:
                p.Pistol = !p.Pistol;
                p.Reload = 0;
                p.NextShot = Time + .28;
                break;
        }
    }

    void Reload(Player p)
    {
        if (p.Reload == 0 && p.Ammo < (p.Pistol ? 10 : 5))
            p.Reload = Time + p.ReloadLength;
    }

    public static Vector3 Direction(float yaw, float pitch) =>
        new(MathF.Sin(yaw) * MathF.Cos(pitch), MathF.Sin(pitch), -MathF.Cos(yaw) * MathF.Cos(pitch));
    public Vector3 Acceleration => new(Wind * WindPush, -9.8f, 0);

    public void Fire(Player p)
    {
        if (Phase != "play" || !p.Alive || Time < p.NextShot || p.Reload > 0 || p.Ammo == 0) return;
        if (p.Pistol) p.Sidearm--; else p.Rifle--;
        if (p.Pistol) p.NextShot = Time + .23;
        else
        {
            p.BoltStart = Time;
            p.BoltUntil = p.NextShot = Time + Player.BoltLength;
        }
        var direction = Direction(p.Yaw + p.SwayX(Time), p.Pitch + p.Sway(Time));
        var shot = new Shot(p, p.Life, p.Eye, direction * (p.Pistol ? 100 : RifleSpeed), Acceleration, p.Pistol);
        shots.Add(shot);
        foreach (var o in Players.Where(o => o.Alive))
        {
            var delta = p.Eye - o.Eye;
            float distance = delta.Length();
            if (o != p && distance > (p.Pistol ? 65 : 155) - Rain * 25) continue;
            if (o.Difficulty != 0 && Enemy(o, p)) o.Heard = p.Position;
            float pan = Math.Clamp(Vector3.Dot(delta, new Vector3(MathF.Cos(o.Yaw), 0, MathF.Sin(o.Yaw))) / Math.Max(1, distance), -1, 1);
            float travel = Vector3.Dot(-delta, direction);
            bool passing = travel > 12 && Vector3.DistanceSquared(shot.Position(travel / shot.Velocity.Length()), o.Eye) < 4
                && Map.Sight(p.Eye, o.Eye);
            o.Send?.Invoke(new { type = "shot", own = p == o, p.Pistol, pan, distance, passing });
        }
    }

    // Rifle rounds pass through bodies and can strike several people in a row; pistol rounds stop in the first.
    void Advance(Shot shot, float dt)
    {
        var start = shot.Position(shot.Age);
        shot.Age += dt;
        var segment = shot.Position(shot.Age) - start;
        float length = segment.Length();
        var d = segment / length;
        float wall = Map.Trace(start, d, length);
        var hits = new List<(float T, Player Victim, bool Limb)>();
        foreach (var o in Players)
        {
            if (!o.Alive || o == shot.Owner || shot.Struck.Contains(o)) continue;
            float h = o.EyeHeight;
            float t = Arena.BoxHit(start, d, o.Position - new Vector3(.35f, 0, .35f),
                o.Position + new Vector3(.35f, h + .19f, .35f), length);
            if (t >= wall) continue;
            hits.Add((t, o, start.Y + d.Y * t - o.Position.Y < h * .43f));
        }
        hits.Sort((a, b) => a.T.CompareTo(b.T));
        if (shot.Pistol && hits.Count > 1) hits.RemoveRange(1, hits.Count - 1);
        bool owned = shot.Owner.Life == shot.Life && Players.Contains(shot.Owner);
        foreach (var (t, victim, limb) in hits)
        {
            shot.Struck.Add(victim);
            Impact(start + d * t, d);
            if (owned) Damage(shot.Owner, victim, shot.Pistol ? 34 : limb ? 55 : 100, d, shot.Pistol);
        }
        if (float.IsFinite(wall)) Impact(start + d * wall, d);
        else if (Phase == "play" && !(shot.Pistol && hits.Count > 0) && shot.Age < 2.6f) shots.Add(shot);
    }

    void Impact(Vector3 point, Vector3 d)
    {
        foreach (var o in Players.Where(o => o.Alive && o.Send != null))
            if (Vector3.DistanceSquared(o.Eye, point) < 36 || Map.Sight(o.Eye, point - d * .08f))
                o.Send!(new { type = "impact", point });
    }

    public void Damage(Player shooter, Player victim, int damage, Vector3 direction = default, bool pistol = false)
    {
        if (Phase != "play" || !victim.Alive || !Enemy(shooter, victim)) return;
        // Work out who could see the victim before the hit removes them from view.
        var witnesses = victim.Health - damage > 0 ? Array.Empty<Player>() :
            Players.Where(o => o.Send != null && (o == victim || o == shooter || Visible(o, victim))).ToArray();
        victim.Health -= damage;
        if (victim.Alive)
        {
            victim.FlinchUntil = Time + .25;
            victim.Heart = Math.Min(1, victim.Heart + .25f);
            victim.Send?.Invoke(new { type = "hurt" });
            if (victim.Difficulty > 0)
            {
                victim.Heard = shooter.Position;
                victim.StayUntil = Math.Min(victim.StayUntil, Time + 1);
            }
            return;
        }
        victim.Deaths++;
        shooter.Kills++;
        var down = new
        {
            type = "down",
            id = victim.Id,
            life = victim.Life,
            pistol = victim.Pistol,
            victim.Aiming,
            victim.Air,
            victim.Speed,
            time = Time,
            reloadProgress = victim.ReloadProgress(Time),
            bolt = Math.Max(0, victim.BoltUntil - Time),
            position = victim.Position,
            victim.Yaw,
            victim.Pitch,
            victim.EyeHeight,
            velocity = victim.Velocity,
            direction,
            force = pistol ? 2.5f : 6f
        };
        foreach (var o in witnesses) o.Send!(down);
        victim.Send?.Invoke(new { type = "eliminatedBy", life = victim.Life, name = shooter.Name });
        victim.Stop();
        victim.Respawn = Time + RespawnDelay;
        if (Teams && --Tickets[victim.Team] == 0)
            End(victim.Team == 0 ? "Bravo wins" : "Alpha wins");
        else if (!Teams && shooter.Kills == 20) End($"{shooter.Name} wins");
    }

    public void End(string result)
    {
        if (Phase != "play") return;
        Phase = "results";
        Result = result;
        resultsUntil = Time + 6;
        shots.Clear();
        Broadcast(new { type = "results", Result, Tickets, players = Players.Select(p => p.Roster).ToArray() });
    }

    void Weather()
    {
        float t = (float)Time + weatherOffset;
        Wind = .72f * MathF.Sin(.092f * t) + .28f * MathF.Sin(.156f * t);
        Rain = Math.Max(0, MathF.Sin(.049f * t));
        Fog = Math.Max(0, MathF.Sin(.036f * t + .9f));
    }

    public void Tick(float dt)
    {
        if (Phase == "lobby") return;
        Time += dt;
        if (Phase == "results")
        {
            if (Time >= resultsUntil)
            {
                Phase = "lobby";
                Lobby();
            }
            return;
        }
        if (Teams && Time >= 600)
        {
            End(Tickets[0] == Tickets[1] ? "Draw" : Tickets[0] > Tickets[1] ? "Alpha wins" : "Bravo wins");
            return;
        }
        if (Teams && Time >= 540 && !minuteCalled)
        {
            minuteCalled = true;
            Broadcast(new { type = "minute" });
        }
        Weather();
        foreach (var p in Players)
        {
            if (!p.Alive)
            {
                if (Time >= p.Respawn) Spawn(p);
                continue;
            }
            if (p.Reload > 0 && Time >= p.Reload)
            {
                if (p.Pistol) p.Sidearm = 10; else p.Rifle = 5;
                p.Reload = 0;
            }
            if (p.Aiming && p.Bolting(Time)) p.Aim(false, Time);
            if (p.Difficulty > 0) Bot(p);
            else if (Time - p.LastInput > .35) p.Stop();
            p.Move(Map, dt);
            p.Exert(dt);
        }
        // Process only the shots present at the start of this step.
        int count = shots.Count;
        for (int i = 0; i < count && Phase == "play"; i++) Advance(shots[i], dt);
        if (Phase == "play" && count > 0) shots.RemoveRange(0, count);
    }

    // Bots hold vantage points, preferring the middle, and leave spots another bot holds or is heading for.
    // They notice opponents in front of them or close by, then engage with difficulty-dependent reaction and aim.
    void Bot(Player p)
    {
        if (p.Ammo == 0) Reload(p);
        if (Time >= p.ThinkAt)
        {
            p.ThinkAt = Time + .13;
            var target = Notice(p);
            if (target != null)
            {
                Engage(p, target);
                return;
            }
            if (p.Target != null)
            {
                p.Target = null;
                p.StayUntil = Math.Max(p.StayUntil, Time + 4);
            }
            if (p.Ammo < 3 && p.Reload == 0) Reload(p);
            if (p.Heard is { } sound)
            {
                p.Heard = null;
                p.Watch = sound;
                // Relocate towards distant fire now and then; nearer fire is watched from where the bot is.
                bool distant = p.Goal is not { } aim || Vector3.DistanceSquared(aim, sound) > 3600;
                if (distant && Time > p.Rethink)
                {
                    Go(p, Choose(p, sound));
                    p.Rethink = Time + 10;
                }
            }
            bool holding = p.StayUntil > 0;
            if (p.Goal == null || (!holding && Time > p.RouteUntil) || (holding && Time > p.StayUntil)) Go(p, Choose(p));
        }
        if (p.Target != null) return;
        while (p.Route.TryPeek(out var next) && Vector3.DistanceSquared(next, p.Position) < .17f)
            p.Route.Dequeue();
        if (p.Route.TryPeek(out var dest))
        {
            var diff = dest - p.Position;
            p.EyeHeight = 1.65f;
            p.Aim(false, Time);
            p.Yaw = MathF.Atan2(diff.X, -diff.Z);
            p.Pitch = 0;
            p.Forward = 1;
            p.Sprint = p.Goal is not { } goal || Vector3.DistanceSquared(goal, p.Position) > 144;
            return;
        }
        // Hold the spot crouched: sweep the watched ground, mostly through the scope.
        p.Forward = 0;
        p.Sprint = false;
        if (p.StayUntil == 0) p.StayUntil = Time + 14 + random.NextDouble() * 16;
        p.EyeHeight = 1.13f;
        float phase = Players.IndexOf(p) * 1.7f;
        var look = p.Watch - p.Eye;
        p.Yaw = MathF.Atan2(look.X, -look.Z) + .6f * MathF.Sin((float)Time * .45f + phase);
        p.Pitch = Math.Clamp(MathF.Atan2(look.Y, MathF.Sqrt(look.X * look.X + look.Z * look.Z)), -.5f, .3f);
        p.Aim((int)(Time / 3 + phase) % 3 != 0, Time);
    }

    Player? Notice(Player p)
    {
        var forward = new Vector2(MathF.Sin(p.Yaw), -MathF.Cos(p.Yaw));
        float cone = p.Aiming ? .87f : .3f;
        Player? best = null;
        float nearest = float.MaxValue;
        foreach (var o in Players)
        {
            if (!Enemy(p, o) || !Visible(p, o)) continue;
            var delta = o.Eye - p.Eye;
            float distance = delta.Length();
            var flat = new Vector2(delta.X, delta.Z) / Math.Max(.01f, MathF.Sqrt(delta.X * delta.X + delta.Z * delta.Z));
            if ((distance < 15 || o.Id == p.Target || Vector2.Dot(flat, forward) > cone) && distance < nearest)
            {
                best = o;
                nearest = distance;
            }
        }
        return best;
    }

    void Engage(Player p, Player target)
    {
        var delta = target.Eye - p.Eye;
        float distance = delta.Length();
        // Easy bots notice and settle slowly, wander further off target and wait longer between shots.
        float scatter = p.Difficulty switch { 1 => .05f, 2 => .026f, _ => .005f };
        if (p.Target != target.Id)
        {
            p.FireAt = Time + p.Difficulty switch { 1 => 2.2 + distance / 45, 2 => 1.4 + distance / 90, _ => .45 + distance / 260 };
            p.AimErrorX = (random.NextSingle() * 2 - 1) * scatter * 3;
            p.AimErrorY = (random.NextSingle() * 2 - 1) * scatter * 3;
        }
        float settle = MathF.Exp(-.13f / (p.Difficulty switch { 1 => 2.5f, 2 => 1.5f, _ => .5f }));
        p.AimErrorX *= settle;
        p.AimErrorY *= settle;
        p.Target = target.Id;
        p.Watch = target.Position;
        p.RouteUntil = Math.Max(p.RouteUntil, Time + 3);
        p.Forward = p.Right = 0;
        p.Sprint = false;
        p.Aim(!p.Pistol, Time);
        float flight = distance / RifleSpeed;
        delta.Y -= .14f;
        delta -= Acceleration * (.5f * flight * flight);
        p.Yaw = MathF.Atan2(delta.X, -delta.Z) + p.AimErrorX + (random.NextSingle() * 2 - 1) * scatter;
        p.Pitch = MathF.Asin(Math.Clamp(delta.Y / Math.Max(.01f, delta.Length()), -1, 1)) + p.AimErrorY +
            (random.NextSingle() * 2 - 1) * scatter;
        if (Time < p.FireAt || !p.Aiming || Time - p.AimStart < .25) return;
        int loaded = p.Ammo;
        Fire(p);
        if (p.Ammo < loaded) p.FireAt = Time + Player.BoltLength + p.Difficulty switch { 1 => 2.4, 2 => 1.3, _ => .2 };
    }

    // Weigh each free vantage by its rating, closeness to the middle and, after a shot, closeness to the sound.
    Vantage? Choose(Player p, Vector3? focus = null)
    {
        var centre = Map.Centre;
        float reach = Math.Max(Map.Right - Map.Left, 2 * Map.Depth) / 2f;
        float best = Map.Vantages.Count == 0 ? 1 : Map.Vantages.Max(v => v.Score);
        var taken = Players.Where(o => o != p && o.Alive && o.Goal != null).Select(o => o.Goal!.Value).ToArray();
        return Map.Vantages
            .Where(v => taken.All(t => Vector3.DistanceSquared(t, v.Position) > 144) &&
                Vector3.DistanceSquared(v.Position, p.Position) > 36)
            .MaxBy(v => v.Score / best + 1.2f * (1 - Math.Min(1, Vector3.Distance(v.Position, centre) / reach)) -
                (focus is { } f ? Vector3.Distance(v.Position, f) / reach : 0) + random.NextSingle() * .6f);
    }

    void Go(Player p, Vantage? spot)
    {
        p.Goal = spot?.Position ?? Map.Patrol(random);
        p.Watch = spot?.Watch ?? Map.Centre;
        p.Route = Map.Route(p.Position, p.Goal.Value);
        p.RouteUntil = Time + 5 + p.Route.Count * .3;
        p.StayUntil = 0;
    }

    public void Snapshot()
    {
        if (Phase != "play") return;
        var roster = Players.Select(p => p.Roster).ToArray();
        foreach (var p in Players.Where(p => p.Send != null))
        {
            p.Send!(new
            {
                type = "state",
                Time,
                Tickets,
                Wind,
                Rain,
                Fog,
                visibility = Visibility(p),
                players = roster,
                self = new
                {
                    p.Position,
                    p.EyeHeight,
                    p.Speed,
                    p.Yaw,
                    p.Pitch,
                    p.Life,
                    p.Alive,
                    wounded = p.Health < 100,
                    p.Pistol,
                    p.Ammo,
                    p.Rifle,
                    p.Sidearm,
                    p.Air,
                    heart = p.Heart,
                    beat = p.Beat,
                    sway = p.Sway(Time),
                    swayX = p.SwayX(Time),
                    reload = Math.Max(0, p.Reload - Time),
                    reloadLength = p.ReloadLength,
                    bolt = p.Pistol ? 0 : Math.Max(0, p.BoltUntil - Time),
                    cooldown = Math.Max(0, p.NextShot - Time)
                },
                seen = Players.Where(o => Visible(p, o)).Select(o => o.Pose(Time)).ToArray()
            });
        }
    }
}
