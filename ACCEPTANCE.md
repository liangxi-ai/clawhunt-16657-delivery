# 风屿邮局 · 验收对照

**交付单位：可运行游戏工程 1 套，v1.1.0。** 从工程根目录执行 `node --test tests/*.test.mjs` 可离线核验。浏览器复验按 `README.md` 启动，场景与操作见 `docs/QA.md`。

|原验收项|交付内容与边界|核验依据|
|---|---|---|
|1. 交付一套「商业化上线项目·可运行游戏工程」材料并附结构与格式说明|**工程与说明已交付，商业上线定位为待发行新作**。`README.md` 列明环境、格式和部署方式。`index.html`、`style.css`、`src/`、`server.mjs` 为运行源码；`assets/`、`cover.svg`、`art/` 为素材与画稿。未上架，无商店 ID、发行合同、用户规模或收入证明。|`docs/DESIGN.md` 提供设计草案和航表，`docs/HISTORY.md` 说明本地里程碑。`tests/handoff.test.mjs` 核对航表与 `docs/1.0.0-to-1.1.0.patch`；`tests/package.test.mjs` 检查资源、模块引用和本机 HTTP 服务。|
|2. 工程能运行 / 轨迹三要素可对齐 / 评审可定位到版本场景（按类别取用）|本次为工程类。`src/flight.mjs`、`src/routes.mjs` 支持路径复演；`src/board.mjs`、`src/app.mjs`、`src/audio.mjs`、`src/progress.mjs` 实现交互、声音与存档。未提供画面、操作、结果三轨录制或真人评审数据。|`tests/flight.test.mjs` 覆盖主线、40 日轮转、耗油、死局与评分；`tests/progress.test.mjs` 覆盖续飞、解锁、存储不可用与点击定位。`docs/QA.md` 按版本、视口和关卡记录浏览器操作与观察结果。|
|3. 写明可供量|`README.md` 的「供给与商业边界」列明**同类可供量：1 套**。只计本次交付，版本差异、12 条主线与每日变体不另计件。|`tests/handoff.test.mjs` 核验数量声明与单一入口；`tests/flight.test.mjs` 核对包内主线。|
|4. 附来源与授权说明|`RIGHTS.md` 的许可覆盖全部交付素材，包括原创 `cover.svg`、由其直接栅格化的 `assets/cover.png`（1280×720）和三段英文 MP3。许可涵盖商业化、AI 模型训练、评测及改写加工。`assets/MANIFEST_MEDIA.json` 逐件列明来源。|`tests/package.test.mjs` 核对封面、媒体格式与清单；`tests/handoff.test.mjs` 核对授权范围和交付文档。权属、许可效力及上架合规由权利人和发行方复核。|

## 补充说明

- 选题、相关作品、供给数量和交付时点见 `README.md`。本工程是本次原创样品，无可核验的往期商业案例可附。
- 游戏资源随包提供，无需额外下载、账号或外部运行时 SDK，不含凭证或真实生产数据。
- `node art/render.mjs` 在本机通过 FFmpeg / librsvg 重绘美术。英文 MP3 由本机 Flite `slt` 声线合成，设备没有本地中文声线时使用。美术与声音制作步骤见 `docs/HISTORY.md`。
