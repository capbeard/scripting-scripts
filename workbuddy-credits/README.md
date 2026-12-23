# WorkBuddy 积分

在桌面小组件里看 WorkBuddy 积分还剩多少、几天后到期、每天要消耗多少才不会浪费。

## 导入

点链接导入到 Scripting：

https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fworkbuddy-credits%2FWorkBuddy_Credits.scripting%22%5D

## 使用

1. 桌面长按空白处，点左上角 +，搜 Scripting。
2. 加**中号**小组件；大号带分项进度条和建议模型，小号只看剩余和倒计时。
3. 长按小组件 → 编辑小组件 → Script 选「WorkBuddy 积分」。

## 说明

- 积分数据由飞牛每小时导出，手机要连着 Tailscale（或 Surge 回家通道）才能取到新数据；连不上时显示上次缓存并标明缓存时间，完全没缓存会提示「连不上飞牛（需 Tailscale）」。
- 剩余越多颜色越警示：剩余过半橙色、过八成红色，怕的是到期浪费。
- 「每天需消耗」= 剩余积分 ÷ 剩余天数，照这个速度用才能在到期前用完。
- 小组件约每小时自动刷新，点右上角刷新图标可手动刷。
