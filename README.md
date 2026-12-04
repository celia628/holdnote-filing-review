# 持仓手记
     
**[在线使用持仓手记](https://holdnote-celia-review.nettedibex33.chatgpt.site)　·　[备用体验入口](https://celia628.github.io/holdnote-filing-review/)　·　[GitHub 源码仓库](https://github.com/celia628/holdnote-filing-review)**
     
同花顺 AI Native 投资产品创新｜个人持仓逻辑复核
     
面向有明确持有理由的 A 股个人投资者。公司公布新财报后，用户可以把经营观点拆成可检查的指标，对照本期与上年同期的披露，查看支持或挑战观点的证据，并保存自己的修订。
     
## 两分钟体验
     
1. 选择 **2026 年半年报** 和 **业务增速对比**，点击 **拆解观点**。
2. 检查“软件销售及维护收入”的同比增速是否高于“广告及互联网推广服务收入”，点击 **确认条件并核验证据**。
3. 展开 **核对原始字段**。两项业务披露的增速为 17.18% 和 65.77%，结果为“出现反证”。可以直接打开原报告第 17 页。
4. 填写自己的修订并确认保存，刷新后可恢复。切到 2025 年再用相同条件复核，观察缺少字段时的“证据不足”状态。
     
在线版默认使用快速检索。需要真实大模型时，展开 **启用浏览器大模型**，下载并启用 Qwen 或选择已有的官方 Q4_K_M 权重。首次下载约 491 MB。模型在设备上运行，已缓存的权重可重复使用。建议桌面 Chrome 或 Edge。两个公开入口的数据保存在各自来源的浏览器存储中。
     
## 交付内容
     
| 文件 | 用途 |
| --- | --- |
| [产品说明](产品说明.md) | 目标用户、持有阶段、场景与痛点、AI 的作用、数据工具、评价规则和产品价值 |
| [操作指南](操作指南.md) | 快速体验、大模型加载、证据核对、修订保存与持仓测算 |
| [AI 使用与测试说明](AI使用与测试记录.md) | 模型分工、错误修正、测试方法、验证结果与边界 |
| dist/ | 公开网页、浏览器端推理、数据快照、核验逻辑与第三方运行库 |
| server.mjs、llm.mjs | Node 服务端入口、本地 CPU 推理与兼容模型接口 |
| test.mjs、api-test.mjs、browser-check.mjs、hosted-check.mjs | 规则、服务异常、浏览器操作和公开站点验收 |
| 持仓手记-离线体验.html | 可双击体验快速检索与财务核验，适用于网络不稳定时 |
     
## 本地运行
     
需要 Node.js 22 或更高版本。解压后在源码根目录执行：
     
```sh
npm start
```
     
打开 **http://127.0.0.1:4821**。Windows 也可双击“启动工具.cmd”。该地址供本机开发，评审请使用本文顶部的在线入口。基础网页和快速检索无需安装第三方 npm 依赖。
     
**模型选择**
     
- 浏览器推理使用随网页提供的 wllama 和单线程 WebAssembly。权重由 Qwen 官方分发，加载时验证 SHA-256。机器内存、下载源和浏览器存储配额会影响首次启动。
- Windows x64 服务端可运行“安装本地模型.ps1”，将 Qwen2.5-0.5B-Instruct Q4_K_M 及 node-llama-cpp 安装到 .runtime 后重启服务。
- 自选推理服务需设置 MODEL_ENDPOINT（完整的 chat/completions 请求地址）与 MODEL_NAME。服务需要鉴权时设置 MODEL_API_KEY。此模式会把待拆解观点发送给配置的提供方。密钥仅保存在服务端。PORT、HOST 控制监听地址，默认 4821 和 127.0.0.1。
     
**验证命令**
     
```sh
npm test
node build-offline.mjs
```
     
浏览器测试额外使用 playwright-core 与系统 Edge。在 Windows 项目目录执行 `npm install --prefix .runtime --ignore-scripts --no-audit --no-fund playwright-core`，本地服务运行时执行 `node browser-check.mjs`。公开站点可执行 `node hosted-check.mjs https://celia628.github.io/holdnote-filing-review/`。如已在 .runtime/model.gguf 准备指定权重，可追加 `--model` 实测网页推理。Dockerfile 提供 Linux x64 服务端构建配置。
     
## 数据与边界
     
使用同花顺（300033.SZ）2025 年及 2026 年半年度公开披露快照。2026 年取第 7、16、17 页，2025 年取第 7 页三项财务字段。程序按同期间计算同比并引用原始页码。持仓使用自填快照。当前未调用实时金融 API，未实现券商账户同步、全市场扫描或跨设备笔记同步。单个公司的财报不能独立验证行业排名，也无法确定未来股价。产品仅供研究依据复核。[2025 年半年报](https://static.cninfo.com.cn/finalpage/2025-08-23/1224560447.PDF) · [2026 年半年报](https://disc.static.szse.cn/disc/disk03/finalpage/2026-08-22/4d4745be-20ff-469b-b52e-f842e801471b.PDF)
     
浏览器运行库使用 wllama 2.3.7，许可随 dist/vendor/LICENCE-wllama.txt 分发。模型权重独立下载，不包含在提交包中。[wllama 项目](https://github.com/ngxson/wllama) · [Qwen 权重](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF)
