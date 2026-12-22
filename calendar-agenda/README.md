# 日历行程（Scripting 小组件）

桌面一眼看行程，数据直接读 iOS 日历，不用再打开官方日历 App 翻：

- **中号**：今天剩余行程（时间 + 标题 + 地点），全天事件置顶，正在进行的标绿点「进行中」；今天没了就显示下一条
- **大号**：未来 7 天按天分组，每天最多 3 条
- **小号**：下一条行程的时间、标题和倒计时

## 导入

点链接导入 Scripting：

https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fcapbeard%2Fscripting-scripts%2Fmain%2Fcalendar-agenda%2FCalendar_Agenda.scripting%22%5D

## 授权日历

导入后先在 Scripting 里运行一次「日历行程」，系统会弹窗问要不要允许访问日历，点允许。说明页会列出能读到的日历。

如果当时点了拒绝：去 iPhone 设置 → 隐私与安全性 → 日历，允许 Scripting 访问完整日历。

## 添加小组件

1. 桌面长按空白处 → 左上角 + → 搜 Scripting
2. 选中号（看今天）或大号（看一周）添加，小号也可以
3. 长按小组件 → 编辑小组件 → Script 选「日历行程」

## 说明

- 只读日历，不会改你的任何行程
- 已结束的行程自动不显示
- 约 30 分钟自动刷新一次，行程开始/结束时也会提前刷；也可点小组件右上角按钮手动刷
