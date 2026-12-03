<div align="center">

# 🚌 Cloud Shell 短信验证直通车

**一键走 Cloud Shell 原生短信验证路线，解锁 Google 账号验证，让 Antigravity / Gemini Code Assist 顺畅登录**

[![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest_V3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop)
[![Version](https://img.shields.io/badge/Version-1.0.0-34a853?style=flat-square)](#-安装)
[![Platform](https://img.shields.io/badge/Platform-Chrome_/_Edge_/_Brave-ea4335?style=flat-square)](#-安装)
[![License](https://img.shields.io/badge/License-MIT-fbbc04?style=flat-square)](#-license)

*Switch Google's account-level verification to native SMS flow via Cloud Shell — no QR scanning needed.*

</div>

---

## 📖 背景：为什么需要它

使用 Google Antigravity / Gemini Code Assist / Gemini CLI 等工具登录时，Google 会对部分账号强制弹出**跨设备扫码验证（QR Challenge）**——桌面浏览器根本没有摄像头，扫码路线几乎不可用。

社区常见的做法是向验证页注入 `[3,null,4]` 降级状态，试图把二维码挑战原地换成短信验证。但**实测证明**（本插件开发过程中的双模式对照实验）：

> ⚠️ **第三方授权流程（`GlifWebSignIn`）的二维码挑战是服务端强制的**。
> 无论怎么改写 `continue` 参数（剥嵌套 / 补 `idv_xdevice`），配合 `[3,null,4]` 注入跳转到选择页后，Google 都会立刻弹回一个新的二维码挑战页——原地降级这条路走不通。

而 **Cloud Shell 的原生 Verify 流程**是一条完全不同的路径：

- 它直接渲染原生的「选择一种方法进行验证」页面，**自带「验证您的电话号码」（短信）选项**，无需任何注入；
- 验证状态是**账号级**的——完成一次，Antigravity / Gemini Code Assist 再登录时直接通过。

本插件就是把这条实测有效的路线完全自动化。

## ✨ 功能

| 步骤 | 人工操作 | 本插件 |
|---|---|---|
| 打开 Cloud Console 并定位 Cloud Shell 入口 | 手动找右上角终端图标 | 🔲 点图标后自动打开并触发 |
| 激活 Cloud Shell（穿透 Shadow DOM 查找按钮） | 手动点击 | ✅ 自动点击（45s 重试） |
| 点击「验证您的账户」弹窗的 Verify | 手动点击 | ✅ 自动点击（60s 等待） |
| 在验证方式选择页选择短信 | 手动点击 | ✅ 自动选择「验证您的电话号码」 |
| 输入手机号、接收并填写短信验证码 | **必须人工完成** | ⏸ 停在这里等你 |
| 回 Antigravity / Gemini CLI 点 Sign in again | 手动 | ✅ 验证为账号级，直接通过 |

其他特性：

- 🍎 全程 **iPad Mini UA 伪装**（declarativeNetRequest 请求头 + 主世界 navigator 注入）——桌面 UA 下验证选择页不会出现短信选项
- 🧭 若被导航到二维码挑战页（`/challenge/iap/qrcode`），面板会明确提示「该流程服务端强制扫码」并提供一键跳转 Cloud Shell 路线的按钮，避免无效尝试
- 📍 状态面板固定在页面**左下角**（绿色），不与其他验证类扩展的右下角面板重叠
- 🔍 Cloud Shell 按钮查找**穿透 Shadow DOM**，带 45 秒重试，适配控制台头部懒加载

## 📦 安装

1. `git clone` 本仓库（或下载 ZIP 解压）
2. 打开 `chrome://extensions/`，开启右上角 **开发者模式**
3. 点击 **加载已解压的扩展程序**，选择本目录
4. 建议点击拼图图标，把本插件 **📌 固定到工具栏**

## 🚀 使用

```mermaid
sequenceDiagram
    participant U as 用户
    participant E as 本插件
    participant G as Google

    U->>E: 点击工具栏图标 🚌
    E->>G: 打开 console.cloud.google.com
    E->>G: 自动点击 Cloud Shell 终端图标 [>_]
    G-->>E: 弹出「验证您的账户」
    E->>G: 自动点击 验证 / Verify
    G-->>E: 渲染验证方式选择页（iPad Mini UA）
    E->>G: 自动选择「验证您的电话号码」
    U->>G: 输入手机号 → 填写短信验证码
    Note over G: ✅ 账号级验证完成
    U->>G: 回 Antigravity / Gemini CLI → Sign in again
    G-->>U: 登录成功，不再要求扫码
```

**手机号输入页出现后动作要快**（验证会话有时效）；推荐搭配接码平台或实体卡号。

## ❓ FAQ

**Q1: 为什么不做二维码页面的原地降级？**
实测结论：第三方授权流程的挑战由服务端决定，URL 参数改写 + `[3,null,4]` 注入后跳转到选择页，Google 会立刻重新弹出一个新二维码挑战（TL 轮换）。与其做无用功，不如直接走验证一次全局解锁的路线。

**Q2: Cloud Shell 直接连接了，没有弹出验证框？**
说明当前会话已被判定为可信。此时若 Antigravity 仍提示需要验证，回到 Antigravity 点一次 **Verify / Sign in again** 重新触发登录即可。

**Q3: 选择页里没有「验证您的电话号码」选项？**
确认本插件处于启用状态（iPad Mini UA 生效），并刷新页面。若确实没有，说明该流程未开放短信，等待 Google 侧策略变化。

**Q4: 需要搭配接码平台吗？**
任何能接收 Google 短信的号码都可以：实体卡、接码平台均可，插件不限制号段。

## 🧩 与姊妹项目的关系

| 项目 | 定位 |
|---|---|
| **本插件（cloudshell-sms-verify）** | 主力：Cloud Shell 原生短信路线，一键完成账号级验证 |
| [google-qr-sms-helper](https://github.com/havenicec/google-qr-sms-helper)（原作者：havenicec） | 备手：二维码页 `[3,null,4]` 注入降级（对 Cloud Shell 自身入口的二维码页有效；对第三方授权页无效，本项目实测已验证其边界） |

## ⚠️ 免责声明

本项目仅供个人学习与自身账号的登录辅助使用。使用第三方短信平台产生的费用与风险由使用者自行承担。请遵守 Google 服务条款，不要将其用于任何滥用场景。

## 📄 License

MIT
