# magpie-teleai

天翼 teleAI (api-maas.teleai.com.cn) 接入 magpie 的供应商插件。

## 功能

- **API Key 登录**：粘贴你的 teleAI API Key（sk- 开头）即可
- **DNS 绕过**：插件内直连 IP，TLS 用 servername 保持域名，绕过 magpie 内部 DNS 解析失败问题
- **模型**：xing4.1-preview（128K context, 8K output, tool call, reasoning）

## 安装

在 magpie 的插件市场添加 GitHub 源：`kkix535/magpie-teleai`

## 配置

1. 安装插件后，在 magpie 里找到「天翼 teleAI」供应商
2. 点登录，粘贴你的 API Key
3. 选择模型 `teleai/xing4.1-preview`
