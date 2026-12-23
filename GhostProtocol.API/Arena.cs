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
    public const int Depth = 50;
    public List<Block> Blocks { get; } = [];
    public List<Vector3> Spawns { get; } = [];

    // Identical height field in the renderer, movement prediction and projectile tests.
    public static float Ground(float x, float z) =>
        1.65f * MathF.Sin(x * .108f) * MathF.Cos(z * .079f) + .65f * MathF.Sin(z * .15f + x * .05f);
    public static Vector3 Feet(float x, float z) => new(x, Ground(x, z), z);

    private Arena(int first, int last)
    {
        Left = first * 72 - 36;
        Right = last * 72 + 36;
        for (int section = first; section <= last; section++)
        {
            int c = section * 72;
            void Add(int x, int z, float w, float d, float height, string kind = "wall")
            {
                float y = Ground(c + x, z);
                Blocks.Add(new(c + x, z, w, d, y - 2.6f, y + height, kind));
            }

            foreach (int s in new[] { -1, 1 })
            {
                foreach (int x in new[] { -30, -18, -6, 6, 18, 30 })
                {
                    Spawns.Add(Feet(c + x, s * 45));
                    Add(x, s * 41, 7, 1.4f, 3.8f);
                    Add(x - 3 * s, s * 44, 1.4f, 6, 3.8f);
                }
                Add(12 * s, 31 * s, 5, 3, 1.35f, "crate");
                Add(-27 * s, 25 * s, 7, 3, 2.9f, "container");
                Add(27 * s, 12 * s, 2, 9, 3.6f);
                Add(21 * s, 17 * s, 10, 1.4f, 2.6f);
                Add(-7 * s, 19 * s, 4, 2.6f, 1.55f, "crate");
                Add(-16 * s, 7 * s, 3, 8, 2.8f, "container");
                Add(6 * s, (7 + section * 4) * s, 6, 1.2f, 1.25f);
                Add(32 * s, -6 * s, 3.2f, 3.2f, 2, "crate");
                Add(-20 * s, 34 * s, 2, 6, 3.4f);
                if (section != 0) Add(20 * s, -8 * s, 4, 2, 1.4f, "crate");
            }
            if (section == -1) Add(-3, 0, 3, 6, 3.3f);
            if (section == 1) Add(0, 0, 9, 2.5f, 2.5f, "container");
        }
        BuildNavigation();
    }

    public bool Clear(float x, float z, float radius = .36f) =>
        x >= Left + radius && x <= Right - radius && MathF.Abs(z) <= Depth - radius &&
        !Blocks.Any(b => b.Overlaps(x, z, radius));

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
            if (q.Y <= Ground(q.X, q.Z) || q.X < Left || q.X > Right || Math.Abs(q.Z) > Depth)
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
