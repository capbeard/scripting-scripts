# 机场用量

在桌面小组件里看 69云、NiceDuck、FlowerCloud 三家机场的流量用量、剩余流量和到期倒计时，续费前瞄一眼。

## 导入

点链接导入到 Scripting：

https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fairport-usage%2FAirport_Usage.scripting%22%5D

## 使用

1. 导入后先在 Scripting 里点开「机场用量」，逐个填三家机场的订阅链接：去机场后台（网页）复制订阅地址，粘贴进来保存。链接只存本机钥匙串，脚本不内置任何链接。
2. 桌面长按空白处，点左上角 +，搜 Scripting，加**中号**小组件。
3. 长按小组件 → 编辑小组件 → Script 选「机场用量」。

## 说明

- 每家一行：已用/总量、用量条、剩余流量、到期还剩几天。用量条超过 80% 变红、超过 50% 变橙；到期不足 30 天变橙、不足 7 天变红。
- FlowerCloud 的订阅开关关闭时可能取不到用量，先去后台打开订阅开关，再点小组件右上角刷新。
- 某家显示「无用量信息」，一般是链接不对，或机场没返回用量数据；显示「缓存」字样是这次没取到、用的上次数据。
- 小组件约每小时自动刷新，点右上角刷新图标可手动刷。用量以机场后台为准，小组件只是方便看个大概。
