<div align="center">

<img src="images/icon.png" width="104" alt="Lin 启动器图标">

# Lin 启动器

一个界面安静、功能完整的 Minecraft: Java Edition 启动器<br>
装游戏、管模组、看存档、进服务器，都在同一个窗口里完成

[功能](#功能) ｜ [快捷键](#快捷键) ｜ [账号与隐私](#账号与隐私) ｜ [技术实现](#技术实现) ｜ [常见问题](#常见问题) ｜ [更新记录](CHANGELOG.md) ｜ [English](#english)

<br>

<img src="images/home.webp" alt="主页：背景是雪山，左边是开始游戏，右边是穿着当前皮肤的人物">

</div>

<br>

## 功能

### 主页

- **一键继续**：除了“开始游戏”，还能直接回到最近玩的那个存档，省掉在菜单里找世界的几步。
- **每个游戏一张背景**：可以用自己的图片，也可以从游戏截图里选。
- **会动的人物**：穿着你当前的皮肤，拖动可以转身，能走路、奔跑、跳舞、坐下。启动游戏时它会先跑起来，你在玩的时候它就坐着等。
- **外观可调**：浅色、深色或跟随系统。也可以让整个窗口变透明，透明度和模糊程度自己定。

### 游戏库

- **按文件夹分组**：点文件夹展开，再点游戏，不会挤成一长串版本号。
- **自动找到已有的游戏**：PCL 和官方启动器里的游戏会直接出现在列表里。文件留在原处，不移动也不复制，原来的启动器照常能用。
- **一页管完**：模组、光影、资源包、数据包、存档、投影、截图、日志和设置，都在同一页切换。
- **拖进来就能装**：把 jar、zip、mrpack 或存档文件夹拖进窗口，会自动认出是什么并放到对的位置。
- **删错了能找回**：删除的内容都先进回收站。

<img src="images/library.webp" alt="游戏库：左边是文件夹和游戏，右边是当前游戏的设置">

### 安装与下载

- **五种安装方式**：原版、Fabric、Quilt、Forge、NeoForge。需要的 Java 会自动准备。
- **只看能用的**：模组、光影、资源包、数据包和整合包来自 Modrinth，默认只显示适合当前游戏的，中英文都能搜。
- **前置自动带上**：点一次“安装”，会选最新的适配版本，并装好它依赖的模组。
- **成批处理**：可以加入清单一起装，已装的模组能统一检查更新、全部更新。
- **下载有保障**：国内可以走镜像加速，下载的游戏文件会核对校验值，坏了可以一键修复。

<img src="images/download.webp" alt="下载页：列出适合当前游戏的模组，已安装的有标记">

### 存档与图纸

- **备份和恢复**：可以手动备份，也可以设为退出游戏后自动备份，每个存档保留最近三份。恢复时会生成新存档，不覆盖原来的。
- **放到桌面**：把某个游戏、存档或服务器做成桌面图标，双击直接进去。
- **投影图纸**：查看 litematic 和 schem 的尺寸与方块数，也能复制到另一个游戏。

### 联机

- **服务器一目了然**：显示在线人数、延迟和版本，点“进入”直接进服。
- **地址随便粘**：把别人发来的整句话粘进去，会自动挑出地址，并马上试一下能不能连上。
- **发现朋友的房间**：同一个网络里有人“对局域网开放”，房间会自动出现。

### 皮肤

- 支持导入 64×64 的皮肤图片，也可以输入正版玩家的名字来获取。
- 能认出眼睛的皮肤，眼珠会轻轻转动、偶尔眨眼，不喜欢可以关掉。

<img src="images/skins.webp" alt="皮肤页：左边是可以转动的人物和动作按钮，右边是皮肤列表">

### 流畅与排错

- **让游戏更流畅**：检查视距、模拟距离、帧率上限、内存和优化模组，勾选后一次调好，原来的设置会另存一份。
- **内存自动分配**：根据电脑空闲内存和模组数量给出建议值。
- **看得懂的崩溃原因**：游戏异常退出后自动分析日志，用大白话告诉你是内存不够、缺前置，还是模组冲突。

### 音乐

- 能显示网易云音乐正在播放的歌曲、进度和同步歌词，也能暂停和切歌。
- 也可以导入自己的音乐文件，在启动器里直接播放。

<br>

## 快捷键

<img src="images/search.webp" alt="按 Ctrl K 打开的搜索框，可以直接启动游戏或执行功能">

| 按键 | 作用 |
| :-- | :-- |
| `Ctrl` + `K` | 搜索游戏、功能和模组 |
| `Ctrl` + `Enter` | 启动当前游戏 |
| `Ctrl` + `1` 到 `6` | 切换页面 |
| `Ctrl` + `J` | 查看下载和安装进度 |
| `Esc` | 关闭弹窗 |

<br>

## 账号与隐私

| 你可能关心的 | Lin 的做法 |
| :-- | :-- |
| 需要正版吗 | 需要。没有 Minecraft: Java Edition 的账号不能启动游戏 |
| 会不会看到我的密码 | 不会。登录在微软自己的网页上完成 |
| 申请了哪些权限 | 只有 `XboxLive.signin` 和 `offline_access`，用来登录你自己的 Minecraft 账号 |
| 登录信息存在哪里 | 只在你的电脑上，由 Windows 按当前用户加密 |
| 会不会上传数据 | Lin 没有自己的服务器，也不收集使用数据 |

**开始游戏前必须先登录正版账号。** Lin 会用微软账号确认你拥有 Minecraft: Java Edition，确认之前任何方式都不能启动游戏，包括单机、服务器和桌面快捷方式。

登录之后可以另建本地角色玩单机。它每 14 天会重新确认一次账号，退出登录后就不能再用，也不能进入需要正版验证的服务器。

<br>

## 技术实现

| 部分 | 说明 |
| :-- | :-- |
| 程序主体 | C# 与 .NET，WinForms 窗口 |
| 界面 | WebView2 加原生 JavaScript 模块，没有使用前端框架 |
| 人物 | 直接读取皮肤图片，用 WebGL 实时绘制成三维小人 |
| 微软登录 | 授权码流程加 PKCE，通过系统浏览器完成，回调只监听本机 |
| 本地加密 | Windows DPAPI，换一个 Windows 用户就无法读取 |
| 下载 | 多任务并行，官方源和镜像可切换，按校验值确认文件完整 |

登录、下载和三维小人的代码可以在 [`source`](source) 里查看。

**系统要求**：Windows 10（2004 或更高）或 Windows 11，64 位，需要 Microsoft Edge WebView2 运行时。

<br>

## 常见问题

<details>
<summary><b>在哪里下载？</b></summary>
<br>
目前能下载的是 4.3 版，在 <a href="../../releases/latest">Releases</a> 里下载压缩包，解压后双击 <code>Lin启动器.exe</code>。之后有新版，Lin 会自己更新。
</details>

<details>
<summary><b>是开源的吗？</b></summary>
<br>
不是。只公开了 5 份源码供查看，放在 <a href="source">source</a> 文件夹，作者保留所有权利。
</details>

<details>
<summary><b>会不会弄乱我原来的 PCL 或官方启动器？</b></summary>
<br>
不会移动或复制原来的游戏。在 Lin 里移除这类游戏，只是不再显示，文件不会删除。如果在 Lin 里安装或删除模组，改的是同一份游戏，其他启动器里也会看到变化。
</details>

<details>
<summary><b>支持 CurseForge 吗？</b></summary>
<br>
目前没有接入。从 CurseForge 下载好的模组文件，可以直接拖进窗口安装。
</details>

<details>
<summary><b>支持 Mac 或 Linux 吗？</b></summary>
<br>
目前只支持 Windows。
</details>

有想法或遇到问题，欢迎写在 [Issues](../../issues)。

<br>

---

## English

**Lin is a quiet, full-featured launcher for Minecraft: Java Edition on Windows.** It is a personal, non-commercial project by one developer. Install the game, manage mods, look after worlds and join servers from a single window.

### Features

| | |
| :-- | :-- |
| **Home** | Resume the last world in one click, give every game its own background, and see your skin as a small animated 3D figure |
| **Library** | Games grouped by folder. Games installed by PCL or the official launcher appear automatically and stay where they are |
| **Install** | Vanilla, Fabric, Quilt, Forge and NeoForge, with the right Java prepared automatically and game files checked against their hashes |
| **Content** | Mods, shaders, resource packs, data packs and modpacks from Modrinth, filtered to the current game, with dependencies included |
| **Worlds** | Manual and automatic backups, safe restore as a new world, and desktop shortcuts straight into a world |
| **Multiplayer** | Player counts, latency and version for each server, plus automatic LAN discovery |
| **Performance** | Checks view distance, frame limit, memory and optimization mods, and keeps a copy of the previous settings |
| **Troubleshooting** | Reads crash logs and explains the likely cause in plain language |

### Why Lin needs Microsoft sign-in

**The game cannot be started without signing in.** Players use their own Microsoft account, and Lin confirms that it owns Minecraft: Java Edition before any gameplay, including single-player, servers and desktop shortcuts. Lin has no option to skip this check.

- Sign-in happens on Microsoft's own page in the system browser, using the authorization code flow with PKCE. Lin never sees the password.
- Lin requests `XboxLive.signin` and `offline_access`, and uses the tokens only to load the player's own Minecraft profile and start the game.
- Tokens stay on the player's PC, encrypted with Windows DPAPI for the current user. Lin has no server of its own and collects no usage data.

The full sign-in code is available for review in [`source/MicrosoftLogin.cs`](source/MicrosoftLogin.cs).

Once an owner has signed in, local profiles can be used for single-player. Ownership is checked again every 14 days, local profiles stop working after signing out, and they cannot join servers that verify accounts.

### Status

Version 4.3 is available from [Releases](../../releases/latest). Unzip it and run `Lin启动器.exe`; later versions install themselves. Questions are welcome in [Issues](../../issues).

**Requirements:** Windows 10 (2004 or later) or Windows 11, 64-bit, with the Microsoft Edge WebView2 Runtime.

---

<sub>Lin 是独立开发的第三方软件，与 Mojang 和 Microsoft 没有关系，也未获其认可。界面图标使用 <a href="https://lucide.dev">Lucide</a>。<br>NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.</sub>
