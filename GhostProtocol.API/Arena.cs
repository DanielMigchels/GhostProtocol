using System.Numerics;
using System.Text.Json.Serialization;

record Block(float X, float Z, float W, float D, float Bottom, float Top, string Kind)
{
    public bool Overlaps(float x, float z, float margin) =>
        MathF.Abs(x - X) < W / 2 + margin && MathF.Abs(z - Z) < D / 2 + margin;

    public bool Overlaps(Block o, float margin) =>
        MathF.Abs(o.X - X) < (W + o.W) / 2 + margin && MathF.Abs(o.Z - Z) < (D + o.D) / 2 + margin;

    public float Hit(Vector3 origin, Vector3 direction, float length) =>
        Arena.BoxHit(origin, direction, new(X - W / 2, Bottom, Z - D / 2), new(X + W / 2, Top, Z + D / 2), length);
}

// A bunkered start on the boundary, facing out of its open end.
record SpawnPoint(Vector3 Position, float Yaw, Vector3 Inward);

// A firing position with long sightlines and the ground it overlooks.
record Vantage(Vector3 Position, Vector3 Watch, float Score);

sealed class Arena
{
    public static readonly Dictionary<string, Arena> All = new()
    {
        ["west"] = new(-1, -1),
        ["middle"] = new(0, 0),
        ["east"] = new(1, 1),
        ["west-middle"] = new(-1, 0),
        ["middle-east"] = new(0, 1),
        ["large"] = new(-1, 1)
    };
    public int Left { get; }
    public int Right { get; }
    public int Depth { get; }
    public List<Block> Blocks { get; } = [];
    public List<SpawnPoint> Spawns { get; } = [];
    [JsonIgnore] public List<Vantage> Vantages { get; } = [];
    [JsonIgnore] public Vector3 Centre => Feet((Left + Right) / 2f, 0);

    // Identical height field in the renderer, movement prediction and projectile tests.
    static float Hill(float x, float z, float height)
    {
        float f = Math.Max(0, 1 - x * x - z * z);
        return height * f * f;
    }

    public static float Ground(float x, float z)
    {
        float baseHeight = 1.65f * MathF.Sin(x * .108f) * MathF.Cos(z * .079f) + .65f * MathF.Sin(z * .15f + x * .05f);
        // A level factory floor, central summit, and two offset peaks with a pass.
        if (x < -36) return baseHeight * Math.Clamp((Math.Max(Math.Abs(x + 72), Math.Abs(z)) - 19) / 10, 0, 1);
        return baseHeight + Hill(x / 27, z / 33, 16)
            + Hill((x - 64) / 26, (z + 13) / 25, 19)
            + Hill((x - 85) / 21, (z - 13) / 24, 12)
            + Hill((x + 13) / 21, (z + 66) / 18, 7);
    }
    public static Vector3 Feet(float x, float z) => new(x, Ground(x, z), z);

    private Arena(int first, int last)
    {
        Left = first * 72 - 36;
        Right = last * 72 + 36;
        Depth = first == -1 && last == 1 ? 98 : 50;
        for (int section = first; section <= last; section++)
        {
            int c = section * 72;
            void Add(int x, int z, float w, float d, float height, string kind = "wall")
            {
                float y = Ground(c + x, z);
                Blocks.Add(new(c + x, z, w, d, kind == "roof" ? y + height - .5f : y - 5, y + height, kind));
            }

            foreach (int s in new[] { -1, 1 })
            {
                if (section == -1)
                {
                    foreach (int side in new[] { -1, 1 })
                    {
                        Add(10 * side, 19 * s, 12, 1, 6.6f, "factory");
                        Add(16 * side, 11 * s, 1, 16, 6.6f, "factory");
                    }
                    Add(7 * s, 6 * s, 2, 2, 6.6f, "factory");
                    Add(-7 * s, 10 * s, 7, 3, 2.6f, "container");
                    Add(10 * s, 27 * s, 9, 3, 2.8f, "container");
                    Add(26 * s, 9 * s, 4, 6, 2, "crate");
                    Add(-25 * s, 24 * s, 5, 3, 1.5f, "crate");
                }
                else if (section == 0)
                {
                    Add(12 * s, 31 * s, 5, 3, 1.35f, "crate");
                    Add(-27 * s, 25 * s, 7, 3, 2.9f, "container");
                    Add(27 * s, 12 * s, 2, 9, 3.6f);
                    Add(23 * s, 17 * s, 7, 1.4f, 2.6f);
                    Add(-7 * s, 19 * s, 3, 2, 1.55f, "crate");
                    Add(-24 * s, 5 * s, 3, 7, 2.8f, "container");
                    Add(5 * s, 4 * s, 5, 1.2f, 1.45f);
                    Add(31 * s, -6 * s, 3.2f, 3.2f, 2, "crate");
                }
                else
                {
                    foreach (var (x, z, w, h) in new[] { (25, 12, 6, 4), (15, 27, 5, 3), (-17, 7, 4, 3),
                        (-7, 23, 3, 2), (3, 8, 3, 3), (-27, 19, 6, 5), (18, -8, 4, 3), (23, -31, 4, 3) })
                        Add(x * s, z * s, w, 4, h, "rock");
                    Add(-11 * s, 31 * s, 5, 2, 1.5f, "crate");
                }
                if (section == 0 && Depth > 50)
                {
                    Add(22 * s, -62, 4, 5, 4, "rock");
                    Add(8 * s, -77, 6, 4, 3, "rock");
                    Add(14 * s, 64, 3, 13, 3, "container");
                    Add(21 * s, 76, 10, 3, 3, "container");
                    Add(5 * s, 74, 4, 4, 2, "crate");
                }
            }
            if (section == -1) Add(0, 0, 34, 40, 7, "roof");
        }
        BuildSpawns();
        BuildNavigation();
        BuildVantages();
    }

    // The playable outline corner by corner; Large adds the northern and southern extensions.
    Vector2[] Outline() => Depth > 50
        ? [new(Left, -50), new(-36, -50), new(-36, -Depth), new(36, -Depth), new(36, -50), new(Right, -50),
            new(Right, 50), new(36, 50), new(36, Depth), new(-36, Depth), new(-36, 50), new(Left, 50)]
        : [new(Left, -Depth), new(Right, -Depth), new(Right, Depth), new(Left, Depth)];

    // Ring every edge with bunkered starts that open towards the middle of their edge, so corners stay clear.
    // A slot that clashes with scenery tries nearby positions and the other orientation.
    void BuildSpawns()
    {
        var corners = Outline();
        for (int i = 0; i < corners.Length; i++)
        {
            Vector2 a = corners[i], b = corners[(i + 1) % corners.Length];
            float length = Vector2.Distance(a, b);
            var along = (b - a) / length;
            var inward = new Vector2(-along.Y, along.X);
            var middle = (a + b) / 2;
            if (!Inside(middle.X + inward.X, middle.Y + inward.Y)) inward = -inward;
            int count = (int)MathF.Ceiling((length - 26) / 12) + 1;
            for (int k = 0; k < count; k++)
            {
                float slot = count == 1 ? length / 2 : 13 + k * (length - 26) / (count - 1);
                bool Place()
                {
                    foreach (float shift in new[] { 0f, 3, -3, 6, -6 })
                        foreach (bool flip in new[] { false, true })
                        {
                            float offset = slot + shift;
                            var open = along * ((offset <= length / 2) != flip ? 1 : -1);
                            if (offset >= 9 && offset <= length - 9 && TryBunker(a + along * offset + inward * 5, inward, open, along))
                                return true;
                        }
                    return false;
                }
                Place();
            }
        }
        // A later bunker can stand in an earlier exit; keep only starts with a clear run out.
        Spawns.RemoveAll(s => !Exits(s));
    }

    bool Exits(SpawnPoint s)
    {
        var p = s.Position;
        for (int i = 0; i < 30; i++) p = Move(p, MathF.Sin(s.Yaw) * 8.8f / 30, -MathF.Cos(s.Yaw) * 8.8f / 30);
        return Vector3.Dot(p - s.Position, s.Inward) >= 6.5f;
    }

    bool TryBunker(Vector2 at, Vector2 inward, Vector2 open, Vector2 along)
    {
        Block Wall(Vector2 centre, float wide, float deep)
        {
            bool level = MathF.Abs(along.X) > .5f;
            float y = Ground(centre.X, centre.Y);
            return new(centre.X, centre.Y, level ? wide : deep, level ? deep : wide, y - 5, y + 4.6f, "bunker");
        }
        Block[] walls = [Wall(at - open * 2 + inward * 4, 7, 1.4f), Wall(at - open * 5 + inward, 1.4f, 6)];
        if (!Clear(at.X, at.Y, .6f) || walls.Any(w => Blocks.Any(o => o.Overlaps(w, .8f))) ||
            Spawns.Any(s => Vector2.DistanceSquared(new(s.Position.X, s.Position.Z), at) < 81))
            return false;
        var facing = MathF.Cos(.69f) * inward + MathF.Sin(.69f) * open;
        var spawn = new SpawnPoint(Feet(at.X, at.Y), MathF.Atan2(facing.X, -facing.Y), new(inward.X, 0, inward.Y));
        Blocks.AddRange(walls);
        if (!Exits(spawn))
        {
            Blocks.RemoveRange(Blocks.Count - 2, 2);
            return false;
        }
        Spawns.Add(spawn);
        return true;
    }

    public bool Inside(float x, float z, float margin = 0) =>
        x >= Left + margin && x <= Right - margin && MathF.Abs(z) <= Depth - margin &&
        (MathF.Abs(z) <= 50 - margin || MathF.Abs(x) <= 36 - margin);

    public bool Clear(float x, float z, float radius = .36f) =>
        Inside(x, z, radius) && !Blocks.Any(b => b.Kind != "roof" && b.Overlaps(x, z, radius));

    public Vector3 Move(Vector3 p, float dx, float dz)
    {
        if (Clear(p.X + dx, p.Z)) p.X += dx;
        if (Clear(p.X, p.Z + dz)) p.Z += dz;
        return Feet(p.X, p.Z);
    }

    public static float BoxHit(Vector3 p, Vector3 d, Vector3 low, Vector3 high, float length)
    {
        float near = 0, far = length;
        for (int i = 0; i < 3; i++)
        {
            if (MathF.Abs(d[i]) < .00001f)
            {
                if (p[i] < low[i] || p[i] > high[i]) return float.PositiveInfinity;
                continue;
            }
            float a = (low[i] - p[i]) / d[i], b = (high[i] - p[i]) / d[i];
            near = Math.Max(near, Math.Min(a, b));
            far = Math.Min(far, Math.Max(a, b));
            if (near > far) return float.PositiveInfinity;
        }
        return near;
    }

    public float Trace(Vector3 p, Vector3 d, float length)
    {
        float nearest = float.PositiveInfinity;
        foreach (var b in Blocks)
            nearest = Math.Min(nearest, b.Hit(p, d, length));
        for (float t = 0; t < Math.Min(length, nearest);)
        {
            t = Math.Min(t + .5f, length);
            var q = p + t * d;
            if (q.Y <= Ground(q.X, q.Z) || !Inside(q.X, q.Z))
                return Math.Min(t, nearest);
        }
        return nearest;
    }

    public bool Sight(Vector3 from, Vector3 to)
    {
        Vector3 delta = to - from;
        float length = delta.Length();
        return length < .01f || Trace(from, delta / length, length) >= length;
    }

    // Static navigation graph shared by all bot patrols on this layout.
    readonly List<Vector3> nodes = [];
    readonly List<List<int>> edges = [];
    void BuildNavigation()
    {
        Dictionary<(int, int), int> grid = [];
        for (int x = Left + 1; x < Right; x += 2)
            for (int z = -Depth + 1; z < Depth; z += 2)
            {
                if (!Clear(x, z, .65f)) continue;
                int i = nodes.Count;
                nodes.Add(Feet(x, z));
                edges.Add([]);
                grid[(x, z)] = i;
                foreach (var key in new[] { (x - 2, z), (x, z - 2) })
                    if (grid.TryGetValue(key, out int j) && Clear((x + key.Item1) / 2f, (z + key.Item2) / 2f, .5f))
                    {
                        edges[i].Add(j);
                        edges[j].Add(i);
                    }
            }
    }

    public Vector3 Patrol(Random random)
    {
        if (Right - Left > 72 && random.Next(3) == 0) return nodes[random.Next(nodes.Count)];
        return Feet((Left + Right) / 2 + random.Next(-18, 19), random.Next(-25, 26));
    }

    // Rate walkable points on a 6 m grid by how much open ground a crouched shooter can watch from them,
    // with a bonus for nearby cover and height, and keep the best ones spread out.
    void BuildVantages()
    {
        float step = Depth > 50 ? 18 : 14;
        var probes = new List<Vector3>();
        for (float x = Left + step / 2; x < Right; x += step)
            for (float z = -Depth + step / 2; z < Depth; z += step)
                if (Clear(x, z, 1)) probes.Add(Feet(x, z) + Vector3.UnitY * 1.2f);
        var candidates = nodes.Where(n => ((int)n.X - Left - 1) % 6 == 0 && ((int)n.Z + Depth - 1) % 6 == 0 &&
            Spawns.All(s => Vector3.DistanceSquared(s.Position, n) > 196)).ToArray();
        var rated = new Vantage?[candidates.Length];
        Parallel.For(0, candidates.Length, i =>
        {
            var spot = candidates[i];
            var eye = spot + Vector3.UnitY * 1.13f;
            float sight = 0;
            var watch = Vector3.Zero;
            foreach (var probe in probes)
            {
                float distance = Vector3.Distance(eye, probe);
                if (distance < 15 || distance > 200 || !Sight(eye, probe)) continue;
                float weight = distance is > 30 and < 150 ? 1 : .5f;
                sight += weight;
                watch += probe * weight;
            }
            if (sight == 0) return;
            bool cover = Blocks.Any(b => b.Kind != "roof" && b.Overlaps(spot.X, spot.Z, 2.5f));
            rated[i] = new(spot, watch / sight, sight * (cover ? 1.25f : 1) + spot.Y * .15f);
        });
        int limit = (Right - Left) / 72 * 8 + (Depth > 50 ? 8 : 0);
        foreach (var v in rated.OfType<Vantage>().OrderByDescending(v => v.Score))
        {
            if (Vantages.Count == limit) break;
            if (Vantages.All(o => Vector3.DistanceSquared(o.Position, v.Position) > 100)) Vantages.Add(v);
        }
    }

    public Queue<Vector3> Route(Vector3 from, Vector3 to)
    {
        int Closest(Vector3 p) => Enumerable.Range(0, nodes.Count).MinBy(i => Vector3.DistanceSquared(nodes[i], p));
        int start = Closest(from), goal = Closest(to);
        int[] parent = new int[nodes.Count];
        Array.Fill(parent, -1);
        parent[start] = start;
        Queue<int> pending = new();
        pending.Enqueue(start);
        while (pending.TryDequeue(out int i) && parent[goal] < 0)
            foreach (int j in edges[i])
                if (parent[j] < 0)
                {
                    parent[j] = i;
                    pending.Enqueue(j);
                }
        Stack<Vector3> path = new();
        for (int i = goal; i != start && parent[i] >= 0; i = parent[i]) path.Push(nodes[i]);
        return new(path);
    }
}
