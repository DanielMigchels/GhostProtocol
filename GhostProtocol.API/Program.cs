using System.Diagnostics;
using System.Net.WebSockets;
using System.Text.Json;
using System.Threading.Channels;

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    WebRootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot")
});
builder.Services.AddSingleton<Game>();
builder.Services.AddHostedService(s => s.GetRequiredService<Game>());
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.IncludeFields = true);
var app = builder.Build();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseWebSockets(new WebSocketOptions { KeepAliveInterval = TimeSpan.FromSeconds(15) });
app.MapGet("/healthz", () => Results.Ok());
app.MapGet("/arenas", () => Arena.All);
app.MapGet("/callsigns", () => Game.Callsigns);
app.MapGet("/ws", async (HttpContext context, Game game) =>
{
    var request = context.Request;
    if (!context.WebSockets.IsWebSocketRequest ||
        (request.Headers.Origin.Count > 0 && (!Uri.TryCreate(request.Headers.Origin, UriKind.Absolute, out var origin)
          || !string.Equals(origin.Authority, request.Host.Value, StringComparison.OrdinalIgnoreCase))))
    {
        context.Response.StatusCode = 400;
        return;
    }
    using var socket = await context.WebSockets.AcceptWebSocketAsync();
    await new Connection(game, socket).Run(context.RequestAborted);
});
app.Run();

record Command(string Type, string? Name, string? Title, string? Password, string? Id, Rules? Rules,
    string? Text, int Difficulty, int Life, float Forward, float Right, float Yaw, float Pitch,
    bool Sprint, bool Aim, bool Hold, int Stance);

sealed class Connection(Game game, WebSocket socket)
{
    static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { IncludeFields = true };
    readonly Channel<byte[]> messages = Channel.CreateBounded<byte[]>(96);
    public Player? Player;
    public Room? Room;
    public void Send(object payload)
    {
        if (!messages.Writer.TryWrite(JsonSerializer.SerializeToUtf8Bytes(payload, Json)))
            socket.Abort(); // Do not accumulate stale frames for a stalled browser.
    }
    public void Error(string text) => Send(new { type = "error", text });

    async Task Write(CancellationToken cancel)
    {
        await foreach (var bytes in messages.Reader.ReadAllAsync(cancel))
            await socket.SendAsync(bytes, WebSocketMessageType.Text, true, cancel);
    }

    async Task Read(CancellationToken cancel)
    {
        byte[] buffer = new byte[4096];
        int used = 0;
        var window = Stopwatch.StartNew();
        int requests = 0;
        while (!cancel.IsCancellationRequested)
        {
            var part = await socket.ReceiveAsync(buffer.AsMemory(used), cancel);
            if (part.MessageType != WebSocketMessageType.Text) return;
            used += part.Count;
            if (!part.EndOfMessage)
            {
                if (used == buffer.Length) return;
                continue;
            }
            if (window.Elapsed.TotalSeconds >= 1) { window.Restart(); requests = 0; }
            if (++requests > 120) return;
            var cmd = JsonSerializer.Deserialize<Command>(buffer.AsSpan(0, used), Json);
            if (cmd == null || !float.IsFinite(cmd.Yaw) || !float.IsFinite(cmd.Pitch) ||
                !float.IsFinite(cmd.Forward) || !float.IsFinite(cmd.Right))
                Error("Invalid input.");
            else game.Handle(this, cmd);
            used = 0;
        }
    }

    public async Task Run(CancellationToken aborted)
    {
        using var stop = CancellationTokenSource.CreateLinkedTokenSource(aborted);
        var reader = Read(stop.Token);
        var writer = Write(stop.Token);
        await Task.WhenAny(reader, writer);
        game.Disconnect(this);
        stop.Cancel();
        try { await Task.WhenAll(reader, writer); }
        catch (OperationCanceledException) when (stop.IsCancellationRequested) { }
        catch (WebSocketException) { socket.Abort(); }
        catch (JsonException) { socket.Abort(); }
        if (socket.State == WebSocketState.CloseReceived)
            await socket.CloseOutputAsync(WebSocketCloseStatus.NormalClosure, "", CancellationToken.None);
    }
}

sealed class Game : BackgroundService
{
    public static readonly string[] Callsigns = ["Viper", "Raptor", "Reaper", "Falcon", "Nomad", "Wolf",
        "Talon", "Mako", "Raven", "Saber", "Havoc", "Cobra", "Lancer", "Outlaw", "Specter", "Razor",
        "Hammer", "Atlas", "Jackal", "Bandit", "Viking", "Ranger", "Kodiak", "Striker"];
    readonly Dictionary<string, Room> rooms = [];
    readonly Lock gate = new();
    static string Clean(string? input, int length) =>
        new((input ?? "").Trim().Where(c => !char.IsControl(c)).Take(length).ToArray());

    public void Disconnect(Connection peer)
    {
        lock (gate)
        {
            if (peer.Room is not { } room || peer.Player is not { } player) return;
            peer.Room = null;
            peer.Player = null;
            player.Send = null;
            room.Players.Remove(player);
            if (!room.Players.Any(p => p.Difficulty == 0))
            {
                rooms.Remove(room.Id);
                return;
            }
            if (room.Host == player) room.Host = room.Players.First(p => p.Difficulty == 0);
            if (room.Phase == "lobby") room.Lobby();
            else if (room.Players.Count < 2 || room.Teams && room.Players.All(p => p.Team == room.Host.Team))
                room.End("Opponent left");
        }
    }

    public void Handle(Connection peer, Command cmd)
    {
        lock (gate)
        {
            if (cmd.Type == "ping") { peer.Send(new { type = "pong" }); return; }
            if (cmd.Type == "list")
            {
                peer.Send(new
                {
                    type = "rooms",
                    rooms = rooms.Values.Select(r =>
                    new { r.Title, r.Id, r.Rules, r.Locked, r.Phase, count = r.Players.Count }).ToArray()
                });
                return;
            }
            if (cmd.Type == "leave")
            {
                Disconnect(peer);
                peer.Send(new { type = "left" });
                return;
            }
            if (peer.Room is not { } room || peer.Player is not { } player)
            {
                if (cmd.Type is not ("create" or "join")) { peer.Error("Join a room first."); return; }
                string name = Clean(cmd.Name, 18);
                if (name.Length == 0 || cmd.Password?.Length > 64) { peer.Error("Check your name and password."); return; }
                player = new(name) { Send = peer.Send };
                if (cmd.Type == "create")
                {
                    var title = Clean(cmd.Title, 32);
                    room = new(title.Length == 0 ? $"{name}'s room" : title, player, cmd.Password ?? "");
                    rooms.Add(room.Id, room);
                }
                else
                {
                    if (cmd.Id == null || !rooms.TryGetValue(cmd.Id, out room) || room.Phase != "lobby" || room.Players.Count >= 12)
                    { peer.Error("Room unavailable. Refresh the list."); return; }
                    if (!room.Accepts(cmd.Password ?? "")) { peer.Error("Incorrect room password. Try again."); return; }
                    player.Team = SmallerSide(room);
                    room.Players.Add(player);
                }
                peer.Player = player;
                peer.Room = room;
                peer.Send(new { type = "joined", player.Id });
                room.Lobby();
                return;
            }
            if (cmd.Type is "input" or "fire" or "reload" or "switch")
            {
                room.Input(player, cmd);
                return;
            }
            if (room.Phase != "lobby") { peer.Error("Rules are locked during a match."); return; }
            if (cmd.Type == "chat")
            {
                string text = Clean(cmd.Text, 180);
                if (text.Length > 0) room.Broadcast(new { type = "chat", player.Name, text });
                return;
            }
            if (cmd.Type == "ready")
            {
                player.Ready = !player.Ready;
                room.Lobby();
                return;
            }
            if (room.Host != player) { peer.Error("Only the host can do that."); return; }
            var target = room.Players.Find(p => p.Id == cmd.Id);
            switch (cmd.Type)
            {
                case "settings" when cmd.Rules is { Mode: "tdm" or "ffa", Layout: not null } rules && Arena.All.ContainsKey(rules.Layout):
                    room.Rules = rules;
                    break;
                case "team" when room.Teams && target != null:
                    target.Team = 1 - target.Team;
                    break;
                case "bot" when cmd.Difficulty is >= 1 and <= 3 && room.Players.Count < 12:
                    var available = Callsigns.Where(word => !room.Players.Any(p =>
                        p.Name.Split(' ')[0].Equals(word, StringComparison.OrdinalIgnoreCase))).ToArray();
                    var call = $"{available[Random.Shared.Next(available.Length)]} {Random.Shared.Next(1, 7)}-{Random.Shared.Next(1, 10)}";
                    room.Players.Add(new(call, cmd.Difficulty) { Team = SmallerSide(room), Ready = true });
                    break;
                case "remove" when target is { Difficulty: > 0 }:
                    room.Players.Remove(target);
                    break;
                case "start":
                    if (room.Players.Count < 2) { peer.Error("Add a bot or invite another player first."); return; }
                    if (room.Teams && room.Players.All(p => p.Team == player.Team)) { peer.Error("Move a player to the other team."); return; }
                    room.Start();
                    return;
                default: peer.Error("Action unavailable. Check room settings and capacity."); return;
            }
            room.Lobby();
        }
    }
    static int SmallerSide(Room r) => r.Players.Count(p => p.Team == 0) * 2 > r.Players.Count ? 1 : 0;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(1000d / 30));
        var watch = Stopwatch.StartNew();
        bool snapshot = false;
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            lock (gate)
            {
                double elapsed = watch.Elapsed.TotalSeconds;
                watch.Restart();
                snapshot = !snapshot;
                foreach (var room in rooms.Values)
                {
                    for (double remaining = elapsed; remaining > .000001; remaining -= 1d / 30)
                        room.Tick((float)Math.Min(remaining, 1d / 30));
                    if (snapshot) room.Snapshot();
                }
            }
        }
    }
}
