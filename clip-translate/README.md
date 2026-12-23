# 复制即译 Clip Translate

在微信等任意 App 里：复制文字 → 运行快捷指令 → 粘贴译文。
中文自动译越南语，越南语（或其他语言）自动译简体中文；保留数字、日期、数量、料号。

## 原理

Scripting 脚本调用自建 Magpie 网关的 OpenAI 兼容接口（WorkBuddy 模型）。
默认模型 DeepSeek V4.1 Flash，实测约 2 秒；可在配置页切 Balanced / Deep。
Gateway Key 只存 iPhone 本机钥匙串，脚本不内置任何 Key。

## 安装与配置

1. 导入本脚本到 Scripting，打开「复制即译」填 Magpie Gateway Key，点「测试翻译」验证。
2. iPhone 设置 → Scripting → 从其他 App 粘贴 → 允许。
3. 快捷指令 App 新建快捷指令，命名「复制即译」，只加一个动作：Scripting 的「运行脚本」，脚本选「复制即译」。
4. 把快捷指令放到主屏幕、控制中心、操作按钮或背面轻点，任选顺手的入口。
5. 使用时手机需连着 Tailscale / Surge 回家通道（网关只绑 Tailscale 地址）。

## 用法

- 发消息：微信输入框写好中文 → 全选复制 → 运行快捷指令 → 回微信全选粘贴 → 发送。
- 看消息：长按对方越南语消息复制 → 运行快捷指令 → 粘贴到任意输入框看中文（或在配置页点「翻译当前剪贴板」）。
