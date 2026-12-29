# 部分源码

这里是 Lin 启动器的 5 份源码，方便了解几个关键部分是怎么做的。它们依赖没有公开的其他文件，不能单独编译或运行。

| 文件 | 内容 |
| :-- | :-- |
| [`MicrosoftLogin.cs`](MicrosoftLogin.cs) | 微软登录：打开系统浏览器授权，换取 Minecraft 档案，在本机加密保存 |
| [`Net.cs`](Net.cs) | 下载：并行、镜像切换和校验值核对 |
| [`skin.js`](skin.js) | 读取皮肤，用 WebGL 绘制三维小人，没有使用第三方库 |
| [`actor.js`](actor.js) | 小人的动作、拖动和视线跟随 |
| [`eyes.js`](eyes.js) | 在皮肤上找到眼睛，让它转动和眨眼 |

**仅供查看。** 作者保留所有权利，未经许可请不要复制、修改或用于其他项目。

## English

Five source files from Lin Launcher, published so the key parts can be reviewed. They depend on files that are not included and cannot be built on their own.

`MicrosoftLogin.cs` contains the complete sign-in flow: system browser, authorization code with PKCE, a callback that listens only on the local machine, and tokens encrypted with Windows DPAPI.

**For viewing only.** All rights reserved. Please do not copy, modify or reuse this code without permission.
