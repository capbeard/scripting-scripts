# Surge 网络诊断雷达（Scripting 小组件）

一个桌面小组件，一眼看清当前网络状态：

- 顶部五格：累计下载、累计上传、活跃连接、DNS 缓存、内存（Surge 引擎数据）
- 本地网络、当前出口节点、出口 IP 纯净评分、延迟
- 流媒体（Netflix / Disney+ / Spotify / TikTok / YouTube / Prime）与 AI（ChatGPT / Claude / Gemini / DeepSeek / Grok / Perplexity）网页可达性，名字后标出实际走的节点

## 安装

1. 先装 Scripting App（App Store 搜「Scripting」）。
2. 点导入链接：`https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fsurge-radar%2FSurge_Radar.scripting%22%5D`
3. 在 Scripting 里运行一次「Surge 网络诊断雷达」，按下面步骤填好密钥，点「立即诊断」。
4. 回桌面长按添加 Scripting 小组件（推荐大号），编辑小组件选这个脚本。

## 开启 Surge HTTP API（顶部五格和节点信息靠它）

在 Surge 配置的 `[General]` 段加一行，密钥自己定一个：

```
http-api = 你的密钥@127.0.0.1:6171
```

只绑 `127.0.0.1` 表示只有本机能访问，最安全。然后打开脚本设置页：

- 打开「启用只读 API」
- 「X-Key 密钥」填上面那把密钥
- 地址 `127.0.0.1`、端口 `6171` 一般不用改
- 「观察策略组」留空即可，自动显示活跃连接里真实承载流量的出口；想盯某个组就填组名

不开启 API 也能用，只是顶部五格和出口节点显示为空，其余自测照常。

## 数据说明与限制

- 只读：只发 GET 请求读状态，不修改任何 Surge 配置。
- 累计下载/上传是 Surge 引擎本次启动以来的累计，重启引擎会清零。
- Surge 没有「请求总数」接口，顶部用 DNS 缓存数替代并已标注，不造假。
- 流媒体/AI 是网页可达性探测（有没有 HTTP 响应），不是解锁检测；403/429 可能是风控，不能据此断定地区解锁。探测请求经 Surge 分流规则出站，所以标出的节点就是规则实际命中的出口。
- 服务可达性结果缓存 60 分钟，避免每次刷新都重测拖慢小组件。
- 刷新由 iOS 调度，不保证准时；默认间隔 15 分钟，可在设置里改。
- 密钥只存在本机脚本 Storage（非钥匙串），不要把填了密钥的配置截图分享出去。

## 来源与署名

- 基于 your98k 的 [Stash-Panel](https://github.com/your98k/Stash-Panel) 中 network-radar 面板移植：UI 排版、出口 IP/评分/延迟/可达性探测逻辑来自原作，数据源由 Stash Clash API 换成 Surge HTTP API。
- 顶部统计行布局、配色与 Disney/Spotify/YouTube/AI 图标参考群内 Loon Panel 小组件。

出口为累计流量主导策略，直连占主导时显示 DIRECT 直连。
