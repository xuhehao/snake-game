# 贪吃蛇 · Snake Game

一个用键盘操作的网页版经典贪吃蛇，纯前端实现（Vite + TypeScript + Canvas），
同时作为学习 **GitHub Actions CI/CD** 的示例项目：每次提交自动检查、合并后自动上线、打标签自动发版。

- 仓库地址：<https://github.com/xuhehao/snake-game>
- 在线试玩（GitHub Pages）：<https://xuhehao.github.io/snake-game/>

## 玩法

| 按键 | 作用 |
|---|---|
| `↑` `↓` `←` `→` 或 `W` `A` `S` `D` | 改变方向（不能 180° 掉头） |
| `空格` | 开始 / 暂停 / 继续 |
| `R` | 重新开始 |

规则：20×20 棋盘，初始长度 3；吃到红色食物加 1 分并变长，每吃一个提速 8ms（最快 80ms/格）；
吃掉食物后有 15% 概率出现紫色毒药，吃到毒药会缩短 1 节并扣 1 分（蛇长不低于 3，分数不低于 0）；
撞墙或撞到自己则游戏结束。最高分保存在浏览器 `localStorage`（键名 `snake.highScore`）。

## 本地开发

需要 [Node.js](https://nodejs.org/) 24 或更高版本。

```bash
npm install        # 首次安装依赖
npm run dev        # 启动开发服务器，浏览器打开提示的地址（默认 http://localhost:5173）
npm test           # 运行单元测试（Vitest）
npm run lint       # 代码规范检查（ESLint）
npm run typecheck  # TypeScript 类型/语法检查
npm run build      # 生产构建，产物在 dist/
npm run preview    # 预览构建产物
```

一条命令跑完全部检查（CI 里也是这个顺序）：

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## 目录结构

```
.
├─ .github/workflows/
│  ├─ ci.yml          # CI：push main / PR 时跑 lint → typecheck → test → build
│  ├─ deploy.yml      # CD：push 到 main 时构建并部署到 GitHub Pages
│  └─ release.yml     # 发布：push v* 标签时打包 dist 并创建 GitHub Release
├─ docs/superpowers/  # 设计文档与实施计划（学习记录）
├─ src/
│  ├─ game.ts         # 纯游戏逻辑（无 DOM，可单测）：状态机、移动、食物、碰撞、计分、速度
│  ├─ render.ts       # Canvas 绘制
│  ├─ input.ts        # 键盘事件 → 转向/暂停/重开
│  ├─ storage.ts      # 最高分读写 localStorage（异常安全）
│  ├─ main.ts         # 组装模块 + requestAnimationFrame 主循环
│  └─ style.css       # 页面样式
├─ tests/game.test.ts # 单元测试（20 个用例）
├─ index.html
├─ package.json / tsconfig.json / vite.config.ts / eslint.config.js
```

## 第一次把代码推到 GitHub

本地仓库已经初始化好并有若干提交，只需要关联远端并推送：

```bash
git remote add origin https://github.com/xuhehao/snake-game.git
git push -u origin main
```

> 如果远端已经配置过（`git remote -v` 能看到 origin），只需执行 `git push -u origin main`。

推送时 git 会让你登录 GitHub（浏览器弹窗或输入 Personal Access Token），按提示完成即可。

### 如果无法访问 GitHub（需要代理）

三选一：

1. **给 git 单独配置代理**（把 `7890` 换成你代理软件的本地端口）：

   ```bash
   git config --global http.proxy http://127.0.0.1:7890
   git config --global https.proxy http://127.0.0.1:7890
   ```

   取消代理：

   ```bash
   git config --global --unset http.proxy
   git config --global --unset https.proxy
   ```

2. **打开代理软件的「系统代理 / TUN 模式」**，git 会自动走系统代理。
3. **改用 SSH**：`git remote set-url origin git@github.com:xuhehao/snake-game.git`，
   然后按 GitHub 文档配置 SSH key（SSH 也可走 `~/.ssh/config` 配置代理）。

## 开启 GitHub Pages（只需做一次）

1. 打开仓库 <https://github.com/xuhehao/snake-game>
2. **Settings** → 左侧 **Pages**
3. **Build and deployment** → **Source** 选择 **GitHub Actions**
4. 回到 **Actions** 页面，找到最新一次 **Deploy to GitHub Pages**，等它变绿
5. 打开 <https://xuhehao.github.io/snake-game/>

> 第一次推送 `main` 时，如果还没开启 Pages，`deploy.yml` 的 deploy 步骤可能失败或 404；
> 开启 Pages 后重新运行该 workflow（Actions → Deploy to GitHub Pages → Re-run jobs）即可。

## CI/CD 学习路线（建议按顺序练）

### 第 1 步：看 CI 自动跑起来

Push 任意分支或在网页上编辑文件后，打开仓库 **Actions** 页：

- 应看到名为 **CI** 的运行记录，展开后依次是
  Checkout → Setup Node → Install → Lint → Typecheck → Test → Build，全部 ✔。
- 运行结果约 30–60 秒。

### 第 2 步：故意让 CI 失败，再修好

在本地新建分支、改坏代码：

```bash
git checkout -b learn-ci
```

用编辑器把 `src/game.ts` 里的 `export const GRID = 20;` 改成 `export const GRID = '20';`，保存后：

```bash
git add src/game.ts
git commit -m "learn: break types on purpose"
git push -u origin learn-ci
```

打开 **Actions** → 最新 **CI** → 应该看到 **Typecheck** 一步 ❌ 红色（`npm run typecheck` 报错）。
然后修复并把分支推送上去，看它变绿。

### 第 3 步：体验 Pull Request 检查

在 GitHub 打开 **Pull requests** → **New pull request**，选择 `learn-ci` → `main`：

- 新建 PR 后，页面下方会出现 **CI** 检查运行中 → 变绿后才适合合并。
- 点 **Merge pull request** 合并进 `main`。
- 合并后回到 **Actions**：应自动触发 **Deploy to GitHub Pages**（因为 push 了 `main`），
  变绿后刷新 <https://xuhehao.github.io/snake-game/> 即可看到最新版本。

### 第 4 步：打标签自动发版

```bash
git checkout main
git pull
git tag v1.0.0
git push origin v1.0.0
```

打开 **Actions** → 应触发 **Release** workflow；完成后打开仓库 **Releases** 页：

- 应出现 `v1.0.0` 版本，附带自动生成的更新说明和 `snake-game-v1.0.0.zip` 下载包。
- 之后想发新版本，只需把标签改成 `v1.0.1`。

## 三条流水线速查

| 文件 | 触发条件 | 做什么 | 你会在哪看到结果 |
|---|---|---|---|
| `ci.yml` | `push` 到 `main`、所有 `pull_request` | lint → typecheck → test → build | PR 底部检查、Actions 页 |
| `deploy.yml` | `push` 到 `main` | 构建 `dist/` 并部署到 GitHub Pages | 在线地址更新、Actions 页 |
| `release.yml` | 推送 `v*` 标签 | 构建、打包 zip、创建 Release | Releases 页 |

## 常见问题

- **`git push` 卡住或超时**：检查代理设置（见上文），或换 SSH。
- **Pages 打开 404**：确认 Settings → Pages → Source 已选 GitHub Actions，并等 deploy 成功。
- **游戏页面空白**：`vite.config.ts` 的 `base: './'` 保证子路径部署资源路径正确，确认不要改掉。
- **本地没有弹窗要求登录**：执行 `git config --global credential.helper manager`（Windows 默认已开启）。
