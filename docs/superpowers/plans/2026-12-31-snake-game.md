# 网页版贪吃蛇 Implementation Plan

> **For agentic workers:** 按任务顺序执行，每完成一个任务提交一次。步骤用 checkbox 跟踪。

**Goal:** 交付一个可用键盘游玩的网页版贪吃蛇，并配齐 CI（lint/typecheck/test/build）、CD（GitHub Pages）和 Release 三条 GitHub Actions 流水线。

**Architecture:** 纯函数游戏逻辑（`src/game.ts`，不可变状态，可单测）与 DOM/Canvas/键盘/存储分离；`src/main.ts` 组装并用 `requestAnimationFrame` 驱动 tick。

**Tech Stack:** Vite + TypeScript + Vitest + ESLint；GitHub Actions。

**Spec:** `docs/superpowers/specs/2026-12-31-snake-game-design.md`

## Global Constraints

- Node 24（CI 与本机一致）；仓库名 `snake-game`；Pages 地址 `https://xuhehao.github.io/snake-game/`。
- 棋盘 20×20，初始长度 3，速度 `200ms` 起每格每食物 `-8ms`，下限 `80ms`。
- 最高分键名 `snake.highScore`。
- 不引入框架与后端依赖。

## Review Focus

- 快速连续按键（一 tick 内按两次）不能反向撞自己 → `turn` 以当前 `dir` 判定。
- 食物无可放置格（蛇占满棋盘）→ 结束而非死循环。
- `localStorage` 不可用/被禁用时不能抛错 → `storage.ts` try/catch。
- 暂停时 tick 不动、方向键不改变状态；`R` 任意状态可重开。
- 方向键/空格不能滚动页面 → `preventDefault`。

---

### Task 1: 工程脚手架

**Files:** 创建 `package.json`、`tsconfig.json`、`vite.config.ts`、`eslint.config.js`、`.gitignore`、`index.html`。

- [ ] 写入配置文件；`vite.config.ts` 设 `base: './'`（适配 Pages 子路径）。
- [ ] `npm install` 安装 vite/typescript/vitest/eslint/@eslint/js/typescript-eslint/globals。
- [ ] 运行 `npm run lint`、`npm run typecheck` 验证脚本可执行。
- [ ] 提交：`chore: scaffold vite + typescript project`。

### Task 2: 游戏逻辑（TDD）

**Files:** 创建 `tests/game.test.ts`、`src/game.ts`。

**Interfaces（Produces）：** `GRID`, `Direction`, `Phase`, `Point`, `GameState`, `createGame`, `start`, `turn`, `tick`, `togglePause`, `reset`, `intervalFor`。

- [ ] 先写 `tests/game.test.ts`：初始状态、移动、吃食物增长计分、食物不重叠、禁止反向（含连续两次按键）、撞墙、撞自己、`intervalFor` 边界、`togglePause` 往返、`reset`、暂停/结束状态 tick 不变、棋盘占满结束。
- [ ] `npm test` 确认失败（模块不存在）。
- [ ] 实现 `src/game.ts`（不可变、接受可注入 `rng`）。
- [ ] `npm test` 全绿。
- [ ] 提交：`feat: add snake game logic with tests`。

### Task 3: 渲染 / 输入 / 存储 / 入口

**Files:** 创建 `src/render.ts`、`src/input.ts`、`src/storage.ts`、`src/main.ts`（`index.html` 已引用 `/src/main.ts`）。

- [ ] `render.ts`：Canvas 400×400，网格、蛇、食物、分数/最高分、状态提示。
- [ ] `input.ts`：方向键/WASD 转向、空格暂停或开始、`R` 重开，`preventDefault`。
- [ ] `storage.ts`：`getHighScore/setHighScore`，异常安全。
- [ ] `main.ts`：rAF 主循环，按 `intervalFor(snake.length)` 推进 tick，分数更新时写入最高分。
- [ ] `npm run build` 成功。
- [ ] 提交：`feat: add canvas renderer, keyboard input and main loop`。

### Task 4: 三条 GitHub Actions 流水线

**Files:** 创建 `.github/workflows/ci.yml`、`deploy.yml`、`release.yml`。

- [ ] `ci.yml`：push 任意分支 + pull_request → npm ci → lint → typecheck → test → build（Node 24，npm 缓存）。
- [ ] `deploy.yml`：push main → build → configure-pages → upload-pages-artifact(dist) → deploy-pages（`pages: write`、`id-token: write`、concurrency pages）。
- [ ] `release.yml`：push tag `v*` → build → Compress-Archive dist → `gh release create --generate-notes` 附 zip（`contents: write`）。
- [ ] 提交：`ci: add ci, pages deploy and release workflows`。

### Task 5: README 与本地验证

**Files:** 创建 `README.md`。

- [ ] 内容：玩法、在线地址、本地命令、GitHub 推送与代理说明、Pages 设置、CI/CD 四步练习（含预期结果）。
- [ ] 全量验证：`npm run lint && npm run typecheck && npm test && npm run build`。
- [ ] 提交：`docs: add readme with ci/cd learning guide`。

### Task 6: 推送与上线（需用户配合）

- [ ] 添加远端 `origin` → `git push -u origin main`（用户完成 GitHub 认证）。
- [ ] 用户开启 Pages：Settings → Pages → Source = GitHub Actions。
- [ ] 验证 Pages 地址、Actions 运行结果、打 tag `v1.0.0` 验证 release.yml。
