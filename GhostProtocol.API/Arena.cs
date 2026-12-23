using System.Numerics;

record Block(float X, float Z, float W, float D, float Bottom, float Top, string Kind)
{
    public bool Overlaps(float x, float z, float margin) =>
        MathF.Abs(x - X) < W / 2 + margin && MathF.Abs(z - Z) < D / 2 + margin;

    public float Hit(Vector3 origin, Vector3 direction, float length) =>
        Arena.BoxHit(origin, direction, new(X - W / 2, Bottom, Z - D / 2), new(X + W / 2, Top, Z + D / 2), length);
}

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
    public List<Vector3> Spawns { get; } = [];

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
                int edge = section == 0 ? Depth : 50;
                foreach (int lane in new[] { -31, -20, -9, 2, 13, 24 })
                {
                    int x = lane * s;
                    Spawns.Add(Feet(c + x + 2 * s, s * (edge - 5)));
                    Add(x, s * (edge - 9), 7, 1.4f, 4.6f, "bunker");
                    Add(x - 3 * s, s * (edge - 6), 1.4f, 6, 4.6f, "bunker");
                }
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
        BuildNavigation();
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
