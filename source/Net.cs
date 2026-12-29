using System.Net;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Nodes;
using System.Collections.Concurrent;

namespace Lin;

public static class Net
{
    static readonly HttpClient Client=new(new SocketsHttpHandler{
        AutomaticDecompression=DecompressionMethods.None,
        ConnectTimeout=TimeSpan.FromSeconds(9),PooledConnectionLifetime=TimeSpan.FromMinutes(8),
        MaxConnectionsPerServer=32,EnableMultipleHttp2Connections=true
    }){Timeout=Timeout.InfiniteTimeSpan,DefaultRequestVersion=HttpVersion.Version20,DefaultVersionPolicy=HttpVersionPolicy.RequestVersionOrLower};
    // Metadata is text and compresses about eightfold. File downloads stay raw so ranges and sizes remain exact.
    static readonly HttpClient Meta=new(new SocketsHttpHandler{
        AutomaticDecompression=DecompressionMethods.All,ConnectTimeout=TimeSpan.FromSeconds(9),PooledConnectionLifetime=TimeSpan.FromMinutes(8)
    }){Timeout=Timeout.InfiniteTimeSpan,DefaultRequestVersion=HttpVersion.Version20,DefaultVersionPolicy=HttpVersionPolicy.RequestVersionOrLower};
    static Net(){foreach(var c in new[]{Client,Meta})c.DefaultRequestHeaders.UserAgent.ParseAdd("LinLauncher/4.0.0 (Windows; Minecraft Java desktop client)");}
    static readonly ConcurrentDictionary<int,SemaphoreSlim> Pools=new();
    static readonly SemaphoreSlim[] FileLocks=Enumerable.Range(0,127).Select(_=>new SemaphoreSlim(1,1)).ToArray();
    static SemaphoreSlim For(string p)=>FileLocks[(StringComparer.OrdinalIgnoreCase.GetHashCode(p)&int.MaxValue)%FileLocks.Length];
    static string Key(string url)=>Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(url)));
    static string? Mirror(Uri uri)=>uri.Host switch{
        "resources.download.minecraft.net"=>"https://bmclapi2.bangbang93.com/assets"+uri.PathAndQuery,
        "libraries.minecraft.net"=>"https://bmclapi2.bangbang93.com/maven"+uri.PathAndQuery,
        "piston-data.mojang.com" or "launcher.mojang.com"=>"https://bmclapi2.bangbang93.com"+uri.PathAndQuery,
        _=>null
    };
    static Uri Https(string url){
        if(!Uri.TryCreate(url,UriKind.Absolute,out var u)||u.Scheme!="https"||u.IsLoopback||!string.IsNullOrEmpty(u.UserInfo))
            throw new ArgumentException("不受支持的下载地址。");
        return u;
    }
    public static async Task<JsonNode> Json(string url,CancellationToken ct,int cacheSeconds=0)=>
        JsonNode.Parse(await Text(url,ct,cacheSeconds))??throw new IOException("服务器没有返回数据。");
    public static async Task<byte[]> Bytes(string url,int limit,CancellationToken ct)
    {
        var uri=Https(url);
        using var timeout=CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(25));
        try{
            using var response=await Client.GetAsync(uri,HttpCompletionOption.ResponseHeadersRead,timeout.Token);
            response.EnsureSuccessStatusCode();
            using var input=await response.Content.ReadAsStreamAsync(timeout.Token);
            var data=new byte[limit+1];
            int n=await input.ReadAtLeastAsync(data,data.Length,false,timeout.Token);
            return n<=limit?data[..n]:throw new IOException("文件比预期大。");
        }catch(Exception e) when(!ct.IsCancellationRequested&&e is not IOException){throw new IOException($"无法访问 {uri.Host}。{e.Message}",e);}
    }
    public static async Task<JsonNode> Post(string url,JsonNode body,CancellationToken ct)
    {
        var uri=Https(url);
        using var timeout=CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(25));
        try{
            using var content=new StringContent(body.ToJsonString(),Encoding.UTF8,"application/json");
            using var response=await Meta.PostAsync(uri,content,timeout.Token);
            response.EnsureSuccessStatusCode();
            return JsonNode.Parse(await response.Content.ReadAsStringAsync(timeout.Token))??throw new IOException("服务器没有返回数据。");
        }catch(Exception e) when(!ct.IsCancellationRequested&&e is not IOException){throw new IOException($"无法访问 {uri.Host}。{e.Message}",e);}
    }
    public static async Task<string> Text(string url,CancellationToken ct,int cacheSeconds=0)
    {
        var uri=Https(url);
        string path=Path.Combine(Core.Root,"cache","metadata",Key(url)+".txt");
        if(cacheSeconds>0&&File.Exists(path)&&File.GetLastWriteTimeUtc(path).AddSeconds(cacheSeconds)>DateTime.UtcNow)
            return await File.ReadAllTextAsync(path,ct);
        Exception? last=null;
        for(int i=0;i<3;i++){
            ct.ThrowIfCancellationRequested();
            using var timeout=CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromSeconds(18+i*5));
            try{
                using var response=await Meta.GetAsync(uri,timeout.Token);
                if((int)response.StatusCode is 400 or 403 or 404) i=3;
                response.EnsureSuccessStatusCode();
                var data=await response.Content.ReadAsStringAsync(timeout.Token);
                if(cacheSeconds>0 && data.Length!=0 && !data.TrimStart().StartsWith("<!DOCTYPE html",StringComparison.OrdinalIgnoreCase))
                    Core.Write(path,data);
                return data;
            }catch(Exception e) when(!ct.IsCancellationRequested){last=e;if(i<2)await Task.Delay(350*(i+1),ct);}
        }
        ct.ThrowIfCancellationRequested();
        if(cacheSeconds>0&&File.Exists(path)&&File.GetLastWriteTimeUtc(path).AddDays(3)>DateTime.UtcNow)
            return await File.ReadAllTextAsync(path,ct);
        throw new IOException($"无法访问 {uri.Host}。{last?.Message}",last);
    }
    static async Task<bool> Check(string path,string? hash,long size,CancellationToken ct)
    {
        var info=new FileInfo(path);
        if(!info.Exists||info.Length==0||size>0&&size!=info.Length)return false;
        if(string.IsNullOrWhiteSpace(hash))return true;
        await using var s=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read,65536,FileOptions.Asynchronous|FileOptions.SequentialScan);
        byte[] b=hash.Length switch{
            40=>await SHA1.HashDataAsync(s,ct),
            64=>await SHA256.HashDataAsync(s,ct),
            128=>await SHA512.HashDataAsync(s,ct),
            _=>throw new InvalidDataException("不支持的文件校验格式。")
        };
        return hash.Equals(Convert.ToHexString(b),StringComparison.OrdinalIgnoreCase);
    }
    static long slowUntil;
    public static async Task Download(string url,string path,Job job,string? hash=null,long size=0)
    {
        var uri=Https(url);
        var ct=job.Token;
        var gate=For(Path.GetFullPath(path));
        await gate.WaitAsync(ct);
        try{
            var pool=Pools.GetOrAdd(Math.Clamp(Core.Config.Parallel,2,32),n=>new(n,n));
            await pool.WaitAsync(ct);
            try{
                if(await Check(path,hash,size,ct))return;
                Directory.CreateDirectory(Path.GetDirectoryName(path)!);
                string temp=path+"."+Key(url)[..10]+".part";
                string? fallback=Core.Config.Mirror=="official"||string.IsNullOrEmpty(hash)?null:Mirror(uri);
                bool first=fallback!=null&&(Core.Config.Mirror=="bmcl"||Environment.TickCount64<Interlocked.Read(ref slowUntil));
                Exception? last=null;
                for(int i=0;i<4;i++){
                    ct.ThrowIfCancellationRequested();
                    bool mirror=fallback!=null&&(first==(i%2==0));
                    try{
                        long offset=!string.IsNullOrEmpty(hash)&&File.Exists(temp)?new FileInfo(temp).Length:0;
                        if(size>0&&offset>=size)offset=0;
                        using var req=new HttpRequestMessage(HttpMethod.Get,mirror?fallback:url){Version=HttpVersion.Version20,VersionPolicy=HttpVersionPolicy.RequestVersionOrLower};
                        if(offset>0)req.Headers.Range=new RangeHeaderValue(offset,null);
                        using var timeout=CancellationTokenSource.CreateLinkedTokenSource(ct);
                        timeout.CancelAfter(TimeSpan.FromSeconds(i==0&&fallback!=null?8:22));
                        using var response=await Client.SendAsync(req,HttpCompletionOption.ResponseHeadersRead,timeout.Token);
                        if(response.StatusCode==HttpStatusCode.RequestedRangeNotSatisfiable && offset>0)File.Delete(temp);
                        response.EnsureSuccessStatusCode();
                        bool append=offset>0&&response.StatusCode==HttpStatusCode.PartialContent;
                        if(append && response.Content.Headers.ContentRange?.From!=offset)throw new IOException("服务器返回了错误的续传位置。");
                        await using(var input=await response.Content.ReadAsStreamAsync(timeout.Token))
                        await using(var file=new FileStream(temp,append?FileMode.Append:FileMode.Create,FileAccess.Write,FileShare.None,65536,true)){
                            var buf=System.Buffers.ArrayPool<byte>.Shared.Rent(65536);
                            try{
                                while(true){
                                    timeout.CancelAfter(TimeSpan.FromSeconds(25));
                                    int n=await input.ReadAsync(buf.AsMemory(),timeout.Token);
                                    if(n==0)break;
                                    if(size>0&&file.Position+n>size)throw new IOException("文件超过标注长度。");
                                    await file.WriteAsync(buf.AsMemory(0,n),ct);
                                    job.AddBytes(n);
                                }
                            }finally{System.Buffers.ArrayPool<byte>.Shared.Return(buf);}
                        }
                        if(!await Check(temp,hash,size,ct)){File.Delete(temp);throw new InvalidDataException("下载文件校验未通过。");}
                        File.Move(temp,path,true);
                        return;
                    }catch(Exception e) when(!ct.IsCancellationRequested){
                        last=e;
                        if(!mirror&&fallback!=null&&Core.Config.Mirror=="auto")Interlocked.Exchange(ref slowUntil,Environment.TickCount64+60000);
                        if(i<3)await Task.Delay((i+1)*180,ct);
                    }
                }
                ct.ThrowIfCancellationRequested();
                throw new IOException($"下载 {Path.GetFileName(path)} 失败（{uri.Host}）。{last?.Message}",last);
            }finally{pool.Release();}
        }finally{gate.Release();}
    }
}
