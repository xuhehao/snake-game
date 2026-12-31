# 网页版贪吃蛇 + CI/CD 学习项目 — 设计文档

日期：2026-12-31
作者：xuhehao（与 AI 协作）

## 1. 目标与成功标准

**学习目标（主）**：在一个真实的小项目上完整跑通 GitHub Actions 的三类工作流：

1. `ci.yml` — 任意 push / PR 自动执行 lint → typecheck → test → build，在 PR 上给出红/绿反馈。
2. `deploy.yml` — 推送到 `main` 后自动构建并部署到 GitHub Pages。
3. `release.yml` — 推送 `v*` 标签后自动打包并创建 GitHub Release。

**产品目标（次）**：一个可在浏览器直接游玩的经典贪吃蛇，纯键盘操作。

**验收标准**：

- 在线地址 `https://xuhehao.github.io/snake-game/` 可打开并正常游玩。
- 在 PR 上能观察到 CI 自动执行；故意引入错误时变红，修复后变绿。
- 合并进 `main` 后 Pages 自动更新，无需手工部署。
- 打 `v1.0.0` 标签后，Releases 页面出现版本与下载包。
- 本地 `npm run dev` 可开发，`npm test` 可跑通全部单测。

## 2. 已确认的决策

| 项 | 决定 | 备注 |
|---|---|---|
| 技术栈 | Vite + TypeScript + Vitest | 用户不会编程，但希望有完整 CI 环节；配置文件为模板，不要求逐行理解 |
| 代码托管 | GitHub，仓库名 `snake-game`，public | 用户名 `xuhehao` |
| 仓库页 | https://github.com/xuhehao/snake-game | |
| 在线地址 | https://xuhehao.github.io/snake-game/ | Pages 域名固定为 `<用户名>.github.io`，不是 github.com 前缀 |
| 推送方式 | 由 AI 在本机执行 git 命令，用户在浏览器创建空仓库 | |
| 文档详细度 | 每一步都给出命令与"你应该看到什么" | 需包含 git 代理 / 翻墙说明 |

## 3. 游戏设计（经典版）

- **棋盘**：20×20 网格，画布 400×400（每格 20px）。
- **状态机**：`idle → running ⇄ paused → gameover`；`R` 从任意状态重开。
- **操作**：方向键或 WASD 转向，禁止 180° 掉头；空格切换暂停；`R` 重开。
- **速度**：每格 200ms 起，每吃到一个食物减少 8ms，下限 80ms。
- **食物**：只生成在空格；若无可生成空格（通关）则结束。
- **计分**：分数 = 蛇长 − 3（初始长度 3）；最高分存 `localStorage`，键名 `snake.highScore`。
- **碰撞**：撞墙或撞自己（不含即将移走的尾格）→ `gameover`。
- **渲染**：Canvas 2D 绘制背景网格、蛇（头部颜色区分）、食物、分数与最高分、开始/暂停/结束提示文字。
- **键盘事件**：仅监听游戏相关按键，方向键与空格调用 `preventDefault()` 防止页面滚动。

## 4. 模块划分

| 文件 | 职责 | 是否依赖 DOM |
|---|---|---|
| `src/game.ts` | 纯逻辑：状态、蛇、食物、移动、碰撞、计分、速度曲线、随机食物生成 | 否（可单测） |
| `src/render.ts` | Canvas 绘制 | 是 |
| `src/input.ts` | 键盘事件 → 动作（转向/暂停/重开） | 是 |
| `src/storage.ts` | 最高分读写 `localStorage`，异常安全 | 是（可 mock） |
| `src/main.ts` | 组装模块，`requestAnimationFrame` 主循环 | 是 |
| `tests/game.test.ts` | Vitest 单测：增长、撞墙、撞自己、禁止反向、速度曲线、食物不重叠 | 否 |

关键接口（`game.ts` 导出）：

```ts
type Direction = 'up' | 'down' | 'left' | 'right';
type Phase = 'idle' | 'running' | 'paused' | 'gameover';
interface GameState { snake: Point[]; food: Point; dir: Direction; nextDir: Direction; score: number; phase: Phase; }
function createGame(rng?: () => number): GameState
function tick(state: GameState, rng?: () => number): GameState
function turn(state: GameState, dir: Direction): GameState
function togglePause(state: GameState): GameState
function reset(state: GameState, rng?: () => number): GameState
function intervalFor(length: number): number
```

所有函数**不可变**（返回新对象），便于测试与推理。

## 5. 仓库结构

```
snake-game/
├─ .github/workflows/
│  ├─ ci.yml
│  ├─ deploy.yml
│  └─ release.yml
├─ src/
│  ├─ game.ts
│  ├─ render.ts
│  ├─ input.ts
│  ├─ storage.ts
│  └─ main.ts
├─ tests/game.test.ts
├─ docs/superpowers/specs/2026-12-31-snake-game-design.md
├─ index.html
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
├─ eslint.config.js
├─ .gitignore
└─ README.md
```

## 6. CI/CD 设计

**Node 版本**：24（本机为 v24.12.0），使用 `actions/setup-node` 缓存 npm。

### 6.1 `ci.yml`

- 触发：`push` 到任意分支、`pull_request`。
- 单 job `check`，Ubuntu：
  1. `actions/checkout`
  2. `actions/setup-node` (node 24, cache npm)
  3. `npm ci`
  4. `npm run lint`
  5. `npm run typecheck`
  6. `npm test -- --run`
  7. `npm run build`

### 6.2 `deploy.yml`

- 触发：`push` 到 `main`。
- 权限：`contents: read`、`pages: write`、`id-token: write`；`concurrency: group: pages, cancel-in-progress: true`。
- job `build`：`npm ci` → `npm run build` → `actions/configure-pages` → `actions/upload-pages-artifact`（`path: dist`）。
- job `deploy`：环境 `github-pages`，`actions/deploy-pages`。
- 仓库需在 Settings → Pages → Source 选择 **GitHub Actions**（README 中写明）。

### 6.3 `release.yml`

- 触发：`push` 标签 `v*`。
- 权限：`contents: write`。
- 步骤：checkout → setup-node → `npm ci` → `npm run build` → 打包 `dist` 为 zip → `gh release create`（`--generate-notes`，上传 zip）。

## 7. README 内容大纲

1. 项目简介与在线地址
2. 玩法与操作键位
3. 本地运行步骤（`npm install`、`npm run dev`、`npm run build`、`npm run preview`、`npm test`）
4. GitHub 首次发布步骤（浏览器建空仓库 → `git remote add` → `git push -u origin main`），含**代理/翻墙**说明：
   - 代理命令示例：`git config --global http.proxy http://127.0.0.1:<端口>`、`git config --global https.proxy ...`；取消用 `git config --global --unset http.proxy`
   - 或 SSH 方式 / 打开系统代理
5. CI/CD 学习路径：四步练习（开 PR 看 CI → 故意弄错 → 修好 → 打 tag 发版），每步写出预期结果
6. Pages 设置说明（Settings → Pages → Source: GitHub Actions）
7. 目录结构说明

## 8. 测试策略

- `tests/game.test.ts` 覆盖：初始状态、移动一步、吃食物增长且计分 +1、食物不与蛇重叠、禁止反向（含暂停/结束状态不变）、撞墙 gameover、撞自己 gameover、`intervalFor` 单调递减有下限、`togglePause` 往返、`reset` 复位。
- 脚本：`npm test` = `vitest run`；`typecheck` = `tsc --noEmit`；`lint` = `eslint .`；`build` = `tsc --noEmit && vite build`（或 `vite build`）。

## 9. 风险与说明

- 用户不编程：所有命令均由 AI 执行或写入 README；用户只需在浏览器创建空仓库、在 Settings 中开启 Pages。
- 网络：推到 GitHub 可能需要代理；README 提供三种方案（git 代理、系统代理、SSH）。
- Pages 首次部署需在仓库设置中把 Source 切到 GitHub Actions，否则 `deploy.yml` 可能失败或 404（README 第一步说明）。
- 不引入后端、数据库、框架；不做移动端触控（用户选择了经典版）。

## 10. 后续可扩展（不在本次范围）

- 触控滑动、音效、关卡/障碍、排行榜、Playwright E2E 冒烟测试、依赖自动更新（Dependabot）。
