# 风屿邮局 v2.0 · 验收对照

交付单位：可运行游戏工程 1 套。在工程根目录执行 `node --test tests/*.test.mjs` 可离线核验。

|验收项|交付内容|核验方式|
|---|---|---|
|1. 可运行游戏工程，附结构与格式说明|完整单机游戏：24 条主线、40 日每日特快、无尽巡航、航海图、工坊、图鉴与成就。[README.md](README.md) 说明启动、部署和目录|`node server.mjs` 启动。`tests/package.test.mjs` 核对文件、引用与本机服务|
|2. 工程能运行，场景可定位、可复演|规则与渲染分离，每条航线可用落点序列复演。[docs/DESIGN.md](docs/DESIGN.md) 给出 24 条三星参考解|`tests/flight.test.mjs`、`tests/solver.test.mjs`。浏览器全流程见 [docs/QA.md](docs/QA.md)|
|3. 写明可供量|同类可供量：1 套|[README.md](README.md) 的「供给说明」|
|4. 附来源与授权说明|[RIGHTS.md](RIGHTS.md) 与 `assets/MANIFEST_MEDIA.json` 逐件列明来源、用途和许可|`tests/package.test.mjs` 核对清单、目录与源码引用三方一致|

## 旗舰版要求

|要求|实现|核验|
|---|---|---|
|素材整合，无孤儿文件|`assets/` 共 21 件素材，全部被引用并登记|`tests/package.test.mjs`|
|4 章 24 关、72 星|四种航域，逐章引入顺风、特急、雷暴与风桥、风涡|`tests/solver.test.mjs`、`tests/progress.test.mjs`|
|全部航线可三星通关|独立 Dijkstra 求解器覆盖 24 条主线和 40 条每日航线，目标航程等于最优三星航程|`tests/dijkstra.mjs`、`tests/solver.test.mjs`|
|无尽巡航|每个海域生成后先求解，再交给玩家|`tests/solver.test.mjs`|
|工坊、12 张明信片、10 项成就|邮戳经济、改装开关、奖励与存档|`tests/progress.test.mjs`|
|四首配乐、九条中文语音|按航域交叉淡化，语音按优先级排队，静音与切后台统一处理|`tests/audio.test.mjs`|
|桌面与竖屏界面|1280×720 与 390×844 全流程通过，另检查横屏手机、窄屏与平板|`tests/geometry.test.mjs`、[docs/QA.md](docs/QA.md)|
