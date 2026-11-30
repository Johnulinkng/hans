# Hans

Hans 的个人主页，展示 AI 工程、产品实践、公开项目和持续研究方向。AI 知识库在 [AI 观察室](https://johnulinkng.github.io/-ai-update-/)。

## 开发与发布

使用 Node.js 22.18 或以上。先在 `dev` 或主题分支运行 `npm ci`、`npm run typecheck`、`npm run build`，用 `npm run dev` 或 `npm run preview` 检查桌面和手机。开发阶段请先检查现有流水线，公开发布从与远程一致且干净的 `main` 运行 `npm run publish:pages`。GitHub Pages 读取 `gh-pages` 分支的根目录。

页面内容在 `index.html`，排版在 `src/styles.css`。GSAP 动效在 `src/motion.ts`，触屏保留原生滚动，减少动态效果的设置会关闭滚动动画。项目和职业经历分别来自公开 GitHub 仓库及 Hans 提供的简历摘要。素材目录存放生成后的肖像和城市背景。

## 第三方组件

Archivo Black 和 IBM Plex Mono 使用 SIL Open Font License，发布产物附带授权文本。GSAP 的使用遵循 [GSAP Standard License](https://gsap.com/standard-license/)。
