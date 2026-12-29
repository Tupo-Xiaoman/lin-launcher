using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Web;

namespace Lin;

/// <summary>Native public client. Only the game process receives the Minecraft access token.</summary>
public static class MicrosoftLogin
{
    const string OAuth = "https://login.microsoftonline.com/consumers/oauth2/v2.0/";
    const string Scope = "XboxLive.signin offline_access";
    const string Minecraft = "https://api.minecraftservices.com/";
    static readonly HttpClient Http = new(new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })
    {
        Timeout = TimeSpan.FromSeconds(35),
        MaxResponseContentBufferSize = 1024 * 1024
    };
    static readonly SemaphoreSlim Flow = new(1, 1);
    static readonly object Gate = new();
    static int generation;
    static string FileName => Path.Combine(Core.Root, "microsoft.dpapi");
    sealed record Session(string Client, string RefreshToken, Identity Player, DateTimeOffset ValidUntil, DateTimeOffset Verified = default);

    /// <summary>The ID Lin is registered under. It is public by design and stays empty until the registration exists.</summary>
    const string BuiltIn = "";
    /// <summary>How long a proven owner may play a local role before ownership is checked again.</summary>
    static readonly TimeSpan Grace = TimeSpan.FromDays(14);
    public static bool Ready => BuiltIn.Length > 0;
    public static string Client => Ready ? BuiltIn : Core.Config.ClientId;

    /// <summary>
    /// Every start of the game passes here. Without an account that was shown to own Minecraft nothing starts.
    /// </summary>
    public static async Task<Identity> Owner(Job job, bool online)
    {
        Session? known;
        lock (Gate)
        {
            try { known = Load(); }
            catch (Exception ex) when (ex is IOException or CryptographicException or JsonException or UnauthorizedAccessException or InvalidDataException) { known = null; }
        }
        if (known is null) throw new InvalidOperationException("请先登录正版账号，再开始游戏。");
        if (known.Client != Client) throw new InvalidOperationException("微软登录已失效，请重新登录。");
        var age = DateTimeOffset.UtcNow - known.Verified;
        if (!online && age > -TimeSpan.FromHours(1) && age < Grace) return known.Player;
        return await Refresh(Client, job).ConfigureAwait(false);
    }

    static Session? Load()
    {
        if (!File.Exists(FileName)) return null;
        if (new FileInfo(FileName).Length > 128 * 1024) throw new InvalidDataException("账号缓存异常，请重新登录。");
        var plain = ProtectedData.Unprotect(File.ReadAllBytes(FileName), null, DataProtectionScope.CurrentUser);
        try { return JsonSerializer.Deserialize<Session>(plain); }
        finally { CryptographicOperations.ZeroMemory(plain); }
    }

    static void Save(Session session, int ticket)
    {
        lock (Gate)
        {
            if (ticket != generation) throw new OperationCanceledException("已退出账号。");
            Directory.CreateDirectory(Core.Root);
            byte[] plain = JsonSerializer.SerializeToUtf8Bytes(session);
            var temp = FileName + "." + Guid.NewGuid().ToString("N");
            try
            {
                File.WriteAllBytes(temp, ProtectedData.Protect(plain, null, DataProtectionScope.CurrentUser));
                File.Move(temp, FileName, true);
            }
            finally
            {
                CryptographicOperations.ZeroMemory(plain);
                if (File.Exists(temp)) File.Delete(temp);
            }
        }
    }

    public static string? PlayerName
    {
        get
        {
            lock (Gate)
            {
                try { return Load()?.Player.Name; }
                catch (Exception ex) when (ex is IOException or CryptographicException or JsonException or UnauthorizedAccessException or InvalidDataException) { return null; }
            }
        }
    }

    public static void SignOut()
    {
        lock (Gate)
        {
            ++generation;
            if (File.Exists(FileName)) File.Delete(FileName);
        }
    }

    public static Task<Identity> SignIn(string clientId, Job job) => Authenticate(clientId, job, true);
    public static Task<Identity> Refresh(string clientId, Job job) => Authenticate(clientId, job, false);

    static async Task<Identity> Authenticate(string clientId, Job job, bool interactive)
    {
        if (!Guid.TryParseExact(clientId?.Trim(), "D", out var app) || app == Guid.Empty)
            throw new ArgumentException("客户端 ID 不完整，请重新复制。");
        clientId = app.ToString("D");
        var ct = job.Token;
        int ticket;
        lock (Gate) ticket = generation;
        await Flow.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            Session? previous = null;
            if (!interactive)
            {
                lock (Gate)
                {
                    if (generation != ticket) throw new OperationCanceledException();
                    try { previous = Load(); }
                    catch (Exception ex) when (ex is IOException or CryptographicException or JsonException or InvalidDataException)
                    {
                        throw new InvalidOperationException("无法读取此 Windows 用户的登录信息，请重新登录。");
                    }
                    if (previous?.Client != clientId) throw new InvalidOperationException("微软登录已失效，请重新登录。");
                    if (previous.ValidUntil > DateTimeOffset.UtcNow.AddMinutes(5)) return previous.Player;
                }
            }
            var fields = new Dictionary<string, string> { ["client_id"] = clientId, ["scope"] = Scope };
            if (previous is null)
            {
                job.Report("请在系统浏览器中完成 Microsoft 登录");
                var (code, redirect, verifier) = await GetCode(clientId, ct).ConfigureAwait(false);
                fields["grant_type"] = "authorization_code";
                fields["code"] = code;
                fields["redirect_uri"] = redirect;
                fields["code_verifier"] = verifier;
            }
            else
            {
                fields["grant_type"] = "refresh_token";
                fields["refresh_token"] = previous.RefreshToken;
            }
            job.Report("正在验证 Microsoft 账号");
            var msa = await Request("Microsoft", OAuth + "token", ct, new FormUrlEncodedContent(fields)).ConfigureAwait(false);
            var refresh = msa["refresh_token"]?.ToString() ?? previous?.RefreshToken;
            if (string.IsNullOrEmpty(refresh)) throw new InvalidOperationException("未获得离线刷新权限，请重新授权。");
            // Persist a rotated refresh token even if the following Xbox call is interrupted.
            if (previous is not null && previous.RefreshToken != refresh)
                Save(previous with { RefreshToken = refresh }, ticket);
            job.Report("正在验证 Xbox 个人资料");
            var xbl = await Request("Xbox", "https://user.auth.xboxlive.com/user/authenticate", ct, Body(new
            {
                Properties = new { AuthMethod = "RPS", SiteName = "user.auth.xboxlive.com", RpsTicket = "d=" + Required(msa, "access_token") },
                RelyingParty = "http://auth.xboxlive.com", TokenType = "JWT"
            })).ConfigureAwait(false);
            var xsts = await Request("Xbox", "https://xsts.auth.xboxlive.com/xsts/authorize", ct, Body(new
            {
                Properties = new { SandboxId = "RETAIL", UserTokens = new[] { Required(xbl, "Token") } },
                RelyingParty = "rp://api.minecraftservices.com/", TokenType = "JWT"
            })).ConfigureAwait(false);
            var claim = (xsts["DisplayClaims"]?["xui"] as JsonArray)?.FirstOrDefault();
            string uhs = Required(claim, "uhs");
            string xuid = claim?["xid"]?.ToString() ?? "";
            job.Report("正在读取 Minecraft Java 版档案");
            var issued = DateTimeOffset.UtcNow;
            var minecraft = await Request("Minecraft", Minecraft + "authentication/login_with_xbox", ct,
                Body(new { identityToken = $"XBL3.0 x={uhs};{Required(xsts, "Token")}" })).ConfigureAwait(false);
            var token = Required(minecraft, "access_token");
            var profile = await Request("Minecraft 档案", Minecraft + "minecraft/profile", ct, bearer: token).ConfigureAwait(false);
            if (!Guid.TryParse(Required(profile, "id"), out var uuid) || uuid == Guid.Empty)
                throw new InvalidDataException("Minecraft 返回的玩家档案不完整。");
            var identity = new Identity(Required(profile, "name"), uuid.ToString("N"), token, "msa", xuid);
            int.TryParse(minecraft["expires_in"]?.ToString(), out var seconds);
            ct.ThrowIfCancellationRequested();
            Save(new(clientId, refresh, identity, issued.AddSeconds(Math.Clamp(seconds, 0, 86400)), issued), ticket);
            return identity;
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested && ticket == Volatile.Read(ref generation))
        {
            throw new TimeoutException("登录超时，请检查网络后重试。");
        }
        catch (HttpRequestException) { throw new InvalidOperationException("登录服务连接失败，请检查网络后重试。"); }
        finally { Flow.Release(); }
    }

    static string Required(JsonNode? obj, string key) =>
        obj?[key]?.ToString() is { Length: > 0 } value ? value : throw new InvalidDataException("登录服务返回的信息不完整。");

    static StringContent Body(object value) => new(JsonSerializer.Serialize(value), Encoding.UTF8, "application/json");

    static async Task<JsonNode> Request(string service, string url, CancellationToken ct, HttpContent? body = null, string? bearer = null)
    {
        using var request = new HttpRequestMessage(body == null ? HttpMethod.Get : HttpMethod.Post, url) { Content = body };
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        if (bearer != null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearer);
        using var response = await Http.SendAsync(request, ct).ConfigureAwait(false);
        JsonNode? result = null;
        try { result = JsonNode.Parse(await response.Content.ReadAsByteArrayAsync(ct).ConfigureAwait(false)) as JsonObject; }
        catch (JsonException) { /* Never echo a remote payload, even on errors. */ }
        if (!response.IsSuccessStatusCode)
        {
            string message = (service, (int)response.StatusCode, result?["XErr"]?.ToString()) switch
            {
                ("Xbox", _, "2148916233") => "该账号尚未创建 Xbox 个人资料，请在 Xbox 官网创建。",
                ("Xbox", _, "2148916235") => "所在地区无法使用 Xbox 服务。",
                ("Xbox", _, "2148916238") => "此账号需要先由家庭组织者设置 Xbox 权限。",
                ("Minecraft", 403, _) => "微软还没有通过 Lin 的审核，通过后再登录。",
                ("Minecraft 档案", 404, _) => "未找到 Java 版档案，请确认账号拥有游戏并已在官网创建角色。",
                (_, 429, _) => "请求太频繁，请稍后再试。",
                ("Microsoft", 400, _) when result?["error"]?.ToString() == "invalid_grant" => "Microsoft 授权已失效，请重新登录。",
                _ => $"{service} 登录失败（HTTP {(int)response.StatusCode}），请稍后重试。"
            };
            throw new InvalidOperationException(message);
        }
        return result ?? throw new InvalidDataException($"{service} 未返回有效的登录信息。");
    }

    static string B64(byte[] bytes) => Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    static async Task<(string code, string redirect, string verifier)> GetCode(string clientId, CancellationToken ct)
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.ExclusiveAddressUse = true;
        listener.Start(8);
        var host = "localhost:" + ((IPEndPoint)listener.LocalEndpoint).Port;
        var redirect = "http://" + host + "/";
        string state = B64(RandomNumberGenerator.GetBytes(32)), verifier = B64(RandomNumberGenerator.GetBytes(64));
        using var query = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["client_id"] = clientId, ["response_type"] = "code", ["scope"] = Scope, ["redirect_uri"] = redirect,
            ["response_mode"] = "query", ["prompt"] = "select_account", ["state"] = state,
            ["code_challenge"] = B64(SHA256.HashData(Encoding.ASCII.GetBytes(verifier))), ["code_challenge_method"] = "S256"
        });
        string link = OAuth + "authorize?" + await query.ReadAsStringAsync(ct).ConfigureAwait(false);
        try { Process.Start(new ProcessStartInfo(link) { UseShellExecute = true })?.Dispose(); }
        catch { throw new InvalidOperationException("无法打开系统浏览器，请检查默认浏览器设置。"); }
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromMinutes(5));
        while (true)
        {
            using var connection = await listener.AcceptTcpClientAsync(timeout.Token).ConfigureAwait(false);
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(timeout.Token);
            deadline.CancelAfter(TimeSpan.FromSeconds(3));
            using var stream = connection.GetStream();
            string? code;
            try
            {
                var buffer = new byte[16384];
                int used = 0;
                while (used < buffer.Length && buffer.AsSpan(0, used).IndexOf("\r\n\r\n"u8) < 0)
                {
                    int count = await stream.ReadAsync(buffer.AsMemory(used), deadline.Token).ConfigureAwait(false);
                    if (count == 0) break;
                    used += count;
                }
                int end = buffer.AsSpan(0, used).IndexOf("\r\n\r\n"u8);
                if (end < 0) continue;
                var lines = Encoding.ASCII.GetString(buffer, 0, end).Split("\r\n");
                var parts = lines[0].Split(' ');
                if (parts.Length != 3 || parts[0] != "GET" || !parts[1].StartsWith("/?", StringComparison.Ordinal)
                    || !lines.Contains("Host: " + host, StringComparer.OrdinalIgnoreCase)) continue;
                var args = HttpUtility.ParseQueryString(parts[1][2..]);
                if (args["state"] != state) continue;
                code = args["code"];
                if (string.IsNullOrWhiteSpace(code) && args["error"] == null) continue;
            }
            catch (IOException) { continue; }
            catch (OperationCanceledException) when (!timeout.IsCancellationRequested) { continue; }
            string result = string.IsNullOrWhiteSpace(code) ? "登录未完成，请返回 Lin 启动器重试。" : "已收到授权，请关闭此页并返回 Lin 启动器查看登录结果。";
            byte[] answer = Encoding.UTF8.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nContent-Security-Policy: default-src 'none'\r\nConnection: close\r\n\r\n<!doctype html><html lang='zh-CN'><title>Lin 启动器</title><h2>" + result + "</h2></html>");
            try { await stream.WriteAsync(answer, timeout.Token).ConfigureAwait(false); }
            catch (IOException) { /* The callback has already been validated. */ }
            if (string.IsNullOrWhiteSpace(code)) throw new InvalidOperationException("Microsoft 登录已取消或应用未获授权。");
            return (code, redirect, verifier);
        }
    }
}
