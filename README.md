# Scripting 脚本

给 iPhone 上的 Scripting App 用的桌面小组件和工具脚本。Scripting 是一个能自己写脚本、做桌面小组件的 App，装好它之后，点下面的导入链接就能把脚本装进去；小组件类再在桌面添加对应尺寸的 Scripting 小组件、编辑选择这个脚本即可，工具类按各自目录里的 README 配置。

| 脚本 | 用途 | 尺寸 | 导入 |
| --- | --- | --- | --- |
| Surge 网络诊断雷达 | 出口 IP、延迟、流媒体与 AI 网页可达性，顶部显示 Surge 累计流量、活跃连接、DNS 缓存与内存 | 大号 | [一键导入](https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fsurge-radar%2FSurge_Radar.scripting%22%5D) |
| Surge 面板 | Surge 模式、累计流量、内存、出口、DNS 缓存、活跃连接、延迟与服务可达性 | 中号 | [一键导入](https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fsurge-panel%2FSurge_Panel.scripting%22%5D) |
| 越南盾人民币汇率 | 1 元换多少盾、1 万盾换多少元，含常用金额对照，数据每日更新 | 中号 | [一键导入](https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fvnd-cny%2FVND_CNY.scripting%22%5D) |
| WorkBuddy 模型倍率 | WorkBuddy 各模型积分倍率一览，倍率越高耗积分越快 | 大号 | [一键导入](https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fworkbuddy-rates%2FWorkBuddy_Rates.scripting%22%5D) |
| 机场用量 | 69云/NiceDuck/FlowerCloud 流量用量、剩余与到期倒计时 | 中号 | [导入](https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fairport-usage%2FAirport_Usage.scripting%22%5D) |
| 日历行程 | 今天剩余行程与未来 7 天安排，读 iOS 日历 | 中号/大号 | [一键导入](https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fcalendar-agenda%2FCalendar_Agenda.scripting%22%5D) |
| WorkBuddy 积分 | WorkBuddy 剩余积分、到期倒计时与每天需消耗量 | 中号/大号 | [一键导入](https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fworkbuddy-credits%2FWorkBuddy_Credits.scripting%22%5D) |
| 复制即译 | 微信等任意 App 里复制文字，运行快捷指令自动中越互译，译文回剪贴板粘贴发送 | 快捷指令 | [一键导入](https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fclip-translate%2FClip_Translate.scripting%22%5D) |

## 怎么用

1. 在 iPhone 上装好 Scripting App。
2. 点表格里的「一键导入」，在 Scripting 里确认导入。
3. 小组件类：长按桌面添加 Scripting 小组件，按表格选尺寸，编辑小组件选择刚导入的脚本。复制即译不是小组件，按 `clip-translate/README.md` 建三动作快捷指令（获取剪贴板 → 运行意图脚本 → 拷贝到剪贴板）。

## 注意事项

- Surge 网络诊断雷达和 Surge 面板要读本机 Surge 的数据：先在 Surge 里开启 HTTP API，再在两个脚本的设置页填入 Surge HTTP API 密钥（默认地址 127.0.0.1:6171）。
- WorkBuddy 模型倍率和 WorkBuddy 积分的数据来自家里飞牛 NAS 每小时导出的文件，手机需要连 Tailscale 才能取到；连不上时显示上次缓存。
- 越南盾人民币汇率不用配置，导入就能用。
- 复制即译要调用自建 Magpie 网关：导入后在配置页填自己的 Gateway Key（只存 iPhone 钥匙串），使用时手机需连 Tailscale / 回家通道。

每个脚本目录里有源码和打包好的 `.scripting` 安装包，目录内的 README 有各自的说明。
