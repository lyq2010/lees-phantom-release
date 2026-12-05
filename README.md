<div align="center">

<img src="docs/app-icon.png" width="104" height="104" alt="Phantom 应用图标" />

# Phantom

### 静默穿梭，掌控每一条连接。

原生 macOS 网络代理与流量观测工具。
使用自建 Rust Phantom Engine，以原生界面管理节点策略、分流规则与实时连接。

![Apple Silicon](https://img.shields.io/badge/macOS-Apple_Silicon-333333?logo=apple&logoColor=white)
![macOS 14.0+](https://img.shields.io/badge/macOS-14.0%2B-0071E3)
![Swift Native](https://img.shields.io/badge/Swift-Native_AppKit_%2B_SwiftUI-635BFF)

[下载 Mac 版](https://github.com/lyq2010/lees-phantom-release/releases/latest) · [更新日志](CHANGELOG.md) · [所有版本](https://github.com/lyq2010/lees-phantom-release/releases) · [反馈问题](https://github.com/lyq2010/lees-phantom-release/issues)

</div>

---

## 为 macOS 打造的原生网络代理

- **实时活动与流量观测** — 按进程、域名、规则与策略多维度统计流量，配合独立仪表盘（`⌘D`）与悬浮速度窗（`⇧⌘M`），异常连接一目了然。
- **高密度原生状态栏** — Phantom 面具图标、R / G / D 出站模式角标、双行等宽实时速率，以及支持一键测速与切换的全宽策略组子菜单。
- **双模式流量接管** — 一键开启系统代理或增强模式（TUN），按住 `Option` 点击菜单即可复制局域网终端代理导出命令。
- **配置与模块覆写** — Phantom Engine 原生加载 YAML 与 Surge `.conf`，支持局部编辑、语法校验、覆写模块及自定义规则。添加配置后可手动切换。
- **解密与重写** — 支持 URL/Header 重写、MITM 主机名与 CA 生成、导入、导出及信任管理。

当前版本 **1.2.6** 面向 Apple Silicon（macOS 14.0+）提供 `.dmg` 安装包，内含 `phantom-engine`、网络辅助程序、国别库和 ASN 库。使用系统代理、增强模式或 PF 重定向前，需要[首次安装网络辅助程序](#首次安装网络辅助程序)。

## 常用能力

| 功能 | 体验 |
| --- | --- |
| 状态栏控制 | Phantom 面具、R/G/D 模式角标、双行实时速率与全宽策略切换 |
| 系统代理与 TUN | 一键接管系统代理与增强模式，支持复制本机/局域网终端代理命令 |
| 策略与测速 | 批量延迟基准测试、Smart 智能优选避让与可视化节点编辑 |
| 配置与规则 | YAML 与 Surge `.conf`、覆写模块、自定义规则及配置切换 |
| HTTP 处理 | Phantom Engine 下的解密、URL/Header 重写及证书管理 |
| 仪表盘与诊断 | 连接详情快捷规则、物理网关延迟、脱敏诊断包复制与导出 |
| 流量历史 | 自动保存统计，重启后恢复；强制终止可能损失最近约 30 秒数据 |
| 后台运行 | 关闭主窗口即转入后台，代理继续运行，可从菜单栏重新打开主窗口 |
| 数据库更新 | 「更多」中手动更新国别库和 ASN 库，支持自定义下载地址与每周自动更新 |

## 选择你的版本

| 平台 | 适用设备 | 安装文件 | 更新记录 |
| --- | --- | --- | --- |
| Mac | Apple Silicon，macOS 14.0+ | `lees-phantom-1.2.6-macos-aarch64.dmg` | [发行版](https://github.com/lyq2010/lees-phantom-release/releases) |

### Mac 安装与自动更新

1. 下载最新 `.dmg` 并通过发行页附带的 `SHA256SUMS` 校验完整性：
   ```sh
   shasum -a 256 -c SHA256SUMS
   ```
2. 打开 `.dmg`，将 **Phantom** 拖入「应用程序」。首次从正式安装位置启动后，可精确确认来源的本次 DMG 会自动推出并移至废纸篓。
3. 首次打开若被系统拦截，请在「系统设置 → 隐私与安全性」中点击「仍要打开」。
4. 后续新版本会在主窗口左下角提示。当前用户拥有且可写的安装会从主源（COS）或备源（R2）下载更新包，经 Ed25519、Minisign 与 SHA-256 校验后自动替换重启。新版健康启动后会清理更新缓存和旧版备份。需要管理员权限的安装请使用官方 DMG，在 Finder 中替换 Phantom。

Mac 版采用 ad-hoc 签名并启用 Hardened Runtime。应用通过 DMG 安装，首次网络辅助程序安装需要同版本的 `.app.tar.gz` 与对应的 `.minisig`。

### 首次安装网络辅助程序

1. 关闭目标账号的系统代理和增强模式，再退出 Phantom。在目标账号终端执行 `id -u`，记下数字 UID。
2. 管理员从同一 [GitHub Release](https://github.com/lyq2010/lees-phantom-release/releases) 下载与已安装应用同版本的归档和签名，在自己控制的目录操作。先用 Minisign 和确认可信的发布公钥验证归档。
3. 在该目录运行下列命令。先将 `target_uid` 改成上一步记下的数字。

   ```sh
   (
     set -e
     target_uid=501
     archive="$PWD/lees-phantom-1.2.6-macos-aarch64.app.tar.gz"
     public_key='RWRMbB+dEjehHTfOZLZ/2azX9ME7yHX1qNW2hmiNuB5p5G0saABXnk/1'
     work=$(mktemp -d)
     cp "$archive" "$work/Phantom.app.tar.gz"
     cp "$archive.minisig" "$work/Phantom.app.tar.gz.minisig"
     archive="$work/Phantom.app.tar.gz"
     minisign -V -P "$public_key" -m "$archive" -x "$archive.minisig"
     trusted_sha=$(shasum -a 256 < "$archive")
     tar -xOzf "$archive" Phantom.app/Contents/Resources/install-network-helpers.sh > "$work/install-network-helpers.sh"
     sudo /bin/bash "$work/install-network-helpers.sh" "$target_uid" "$archive" "${trusted_sha%% *}"
   )
   ```

4. 重新打开 Phantom，在「概览」检查状态。完成首次安装后，应用内更新会用发布签名独立核验新的辅助程序。

## 隐私与发版透明

所有配置文件、代理规则、节点信息与流量观测记录均保存在本机，不自动上传，不绑定账号。

原始源码在私有仓库 `lyq2010/lees-phantom` 维护；本仓库仅承载公开发版工作流、产品说明、更新日志与经过校验的公开白名单资产（`.dmg`、`.app.tar.gz`、`.minisig`、`darwin-aarch64.json`、`release-manifest.json` 与 `SHA256SUMS`），不公开源码或构建日志。COS／R2 运维核对仅使用元数据，具体边界见[镜像核对约束](release-tools/lees-phantom/mirror-policy.md)。

## 反馈问题

欢迎通过 [Issues](https://github.com/lyq2010/lees-phantom-release/issues) 反馈问题，请附带应用版本、macOS 版本及复现步骤。提交日志或配置示例前请务必脱敏，**切勿上传私人订阅链接、节点密码或含隐私信息的原始日志**。

[发版流程与清理规则](docs/release-process.md)
