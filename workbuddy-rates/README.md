# WorkBuddy 模型倍率

在桌面小组件里看 WorkBuddy 每个模型耗积分的倍率，挑模型前瞄一眼。

## 导入

点链接导入到 Scripting：

https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fworkbuddy-rates%2FWorkBuddy_Rates.scripting%22%5D

## 使用

1. 桌面长按空白处，点左上角 +，搜 Scripting。
2. 加**大号**小组件（全部模型两列显示）；中号只显示倍率最高的 8 个和最低的 3 个。
3. 长按小组件 → 编辑小组件 → Script 选「WorkBuddy 模型倍率」。

## 说明

- 倍率数据由飞牛每小时导出，手机要连着 Tailscale（或 Surge 回家通道）才能取到新数据；连不上时显示上次缓存，完全没缓存会提示「连不上飞牛（需 Tailscale）」。
- 倍率越高耗积分越快：红色 ≥1、橙色 0.5–1、蓝色 0.1–0.5、绿色 <0.1，标「免费」的不耗积分。
- 小组件约每小时自动刷新，点右上角刷新图标可手动刷。
