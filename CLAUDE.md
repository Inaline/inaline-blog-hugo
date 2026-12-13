# CLAUDE.md

本文件为 Claude Code（claude.ai/code）在本仓库中的工作提供指导。

## 项目概览

Inaline 的个人中文 Hugo 博客。`hugo.yaml` 是实际生效的站点配置；自定义主题以内嵌源码的形式放在 `themes/inaline-theme`（受 Git 跟踪，不是子模块）。另有独立主题仓库 `hugo-theme-inaline`，但本仓库构建时使用内嵌副本。`public/` 与 `resources/_gen/` 是生成产物，已被 gitignore。

环境要求：Hugo v0.171.1（官方已不再区分 standard / extended）、Dart Sass 1.108.2、Go 1.24.4（见 README）。Node 26 仅在本地运行 Waline 评论服务时需要。

`DESIGN.md` 是持续维护的设计/工程规范：只记录当前目标状态，不保留历史。源码注释会引用其中的章节（如 `§7.15`、`§8.8`）。修改 UI、布局或行为前先阅读相关章节，并在同一次改动中更新文档。站点文案、代码注释和文档均使用简体中文。

## 常用命令

```bash
hugo server                 # 开发服务器：http://localhost:1313/
hugo --minify               # 生成静态站点到 public/
hugo new content posts/my-post.md
hugo new content moments/my-moment.md
```

没有自动化测试或 lint。用 `hugo --minify` 验证（模板错误会导致构建失败），再检查渲染结果。

本地评论服务：

```bash
cd waline
npm install                 # .npmrc 已将 registry 固定为 npmmirror
npm start                   # @waline/vercel 1.43.8，监听 127.0.0.1:8360
```

Waline 需要 Node `^26`。`waline/.env` 与 `waline/data/` 已被 gitignore，`npm start` 会读取 env 文件。Waline 不会自动创建 SQLite 表：空数据库会报 `no such table: wl_Comment`；请用官方模板库初始化 `https://raw.githubusercontent.com/walinejs/waline/main/assets/waline.sqlite`（或复制一份可用的 `waline/data/waline.sqlite`）。env 里的 `OAUTH_URL` 使用 `data:` URL 是有意为之——默认 OAuth 地址在本机会超时，而 Waline 每次请求都会拉取它。

## 分支与部署

- `main`：实际部署到服务器、GitHub Pages 和 Cloudflare Pages 的分支，只保留生产配置与内容。
- `develop`：本地开发分支，保存本地开发用的配置和内容（例如 localhost 的 Waline 地址、演示文章）。日常改动先提交到这里。
- 两个分支的差异应集中在配置（`hugo.yaml` 等）和 `content/`；主题与站点代码（`themes/`、`assets/`、`layouts/` 等）保持同步。
- 本地专属的配置 / 内容改动尽量单独成提交，并在提交信息里写清楚，方便同步时跳过。
- 发布到 `main` 时不要直接盲目合并整个 `develop`，二选一：
  1. 只把代码相关提交 cherry-pick 到 `main`；
  2. `git merge --no-commit develop` 后，把 `content/`、`hugo.yaml` 等本地专属路径恢复成 `main` 的版本，再提交。
- `CLAUDE.md` 目前只在 `develop` 分支跟踪，发布到 `main` 时不要把它带过去。

## 架构

### 内容模型与路由

- `content/posts/`——文章；首页、归档页和分类/标签页只展示这个分区。
- `content/moments/`——动态（短内容）。由 `layouts/moments/section.html` 和 `moments/page.html` 渲染；动态有独立分区，不会出现在首页、归档或分类/标签列表中。
- `content/archives/_index.md` 与 `content/search/_index.md`——带专用模板的分区索引页。
- `content/about.md`、`content/links.md`——使用 `type: custom` + `layout: hero` 或 `plain` 的常规页（模板为 `layouts/custom/hero.html` / `plain.html`）。自定义页不是文章，不进入任何文章列表。front matter 写 `comments: true` 才会渲染 Waline 评论区。
- `bilibili` 短代码用 B 站官方 `player.html` iframe 嵌入视频（`bvid` / `aid` 二选一），输出 `.bilibili-embed` 16:9 容器；样式在 `_embed.scss`（DESIGN.md §9.7）。
- `friend-links` 短代码解析 `{{< friend-links >}}` 标签之间的 YAML 数组；必须用 `{{< >}}` 形式，避免 Markdown 二次处理内容。
- `tabs` / `tab` 短代码生成标签页：子短代码把面板数据登记到父短代码的 Store，父模板生成导航条，面板内容用 `markdownify` 渲染；交互在 `assets/js/tabs.js`（DESIGN.md §9.8）。
- `notice` 短代码输出提示块（`note` / `tip` / `important` / `warning` / `caution`，支持 `type` / `title` / `icon`）；`layouts/_markup/render-blockquote.html` 同时把 Hugo 内置解析出的 GFM Alerts（`> [!NOTE]`）交给同一个 `partials/notice.html`，两种写法共用 `_notice.scss`（DESIGN.md §9.9）。
- 分类/标签词条 URL 使用 `:slug`（`hugo.yaml` 的 `permalinks.term`）。每个 `content/tags/<词条>/_index.md` 和 `content/categories/<词条>/_index.md` 都必须设置 ASCII `slug`，并为中文路径加 `aliases`；否则 URL 会回退成中文路径。
- `archetypes/default.md` 用于文章；`archetypes/moments.md` 是动态分区的 archetype。
- 搜索只覆盖文章 + 动态：`outputs.home` 增加 JSON 输出，`layouts/index.json` 生成 `/index.json`；`assets/js/search-core.js`（本地 vendor 的 Fuse.js）同时驱动全屏浮层和 `/search/` 页。

### 模板与页面外壳

- `baseof.html` 负责页面外壳：`has-hero`（首页和分类/标签词条页的整页背景）、`has-post-hero`（文章页、自定义 hero 页、归档页、分类/标签索引页、搜索页）、五个 Swup 容器（`#swup-page-bg` / `#swup-header` / `#swup-mobile-menu` / `#swup-main` / `#swup-footer`）、读屏播报区 `[data-swup-announcer]`、全局脚本集合，以及 `data-waline-server`。搜索浮层 `#search-overlay` 常驻，不参与 Swup 替换。
- 布局按 section/type/layout 分派：文章 → `posts/page.html`，动态 → `moments/*.html`，归档/搜索 → 各自的分区模板，自定义页 → `custom/hero.html` 或 `custom/plain.html`。其余交给默认的 `page.html`、`section.html`、`taxonomy.html`、`term.html`。
- 页面区块由 partial 组成；修改共享组件（文章卡片、侧栏、Hero、评论区）时，要同时检查首页/列表页和文章页/自定义页的调用点。
- Hugo 的查找顺序会先找项目根的 `layouts/`，再找主题；因此站点级覆盖模板放在仓库根目录。目前该目录为空，所有布局都在主题里。
- `hugo.yaml` 控制导航、Hero/轮播、侧栏、页脚、自定义页和 Waline；模板读取这些参数，不硬编码站点内容。`hugo.example.yaml` / `hugo.example.toml` 是主题示例配置，构建不会加载。
- `hugo.yaml` 的 `baseURL` 目前是占位值 `https://example.org/`；正式部署（inaline.net、GitHub Pages、Cloudflare Pages）会覆盖它。

### 样式

- 所有 SCSS 位于 `themes/inaline-theme/assets/css/`；`main.scss` 是唯一入口，新增 partial 必须在这里登记。`partials/head.html` 中的管线用 `css.Sass`（`transpiler: dartsass`，compressed）编译，再 minify、fingerprint、加 SRI，最终产出单个 `/css/main.min.<hash>.css`。
- Dart Sass 约束：用 `@use` 组织模块（`@import` 已弃用）；跨文件 mixin 由使用方显式 `@use '<file>' as *;`，选择器内加载整份 CSS 用 `meta.load-css()`，数字开头的模块须取别名。细节见 DESIGN.md §2.1。
- 颜色、间距、阴影、圆角、z-index 和动效参数都来自 `_tokens.scss` 的 CSS 自定义属性。暗色模式通过 `dark-tokens` mixin 覆写；组件里不得硬编码主题色。遵循 DESIGN.md §2.2 的全局特异度和悬停规则。
- 站点级 `assets/` 会覆盖同名主题资源（目前是友链演示图）。根目录的 `layouts/`、`assets/css/`、`assets/js/` 目前为空；主题代码放主题目录，站点专属资源放根目录。

### JavaScript

- 原生 ES6，无打包器、无框架。`baseof.html` 加载全局脚本：`main.js`、`lightbox.js`、Fuse.js + `search-core.js` + `search.js`、页面模块（`pages/home.js` / `post.js` / `moments.js` / `search.js`），启用 Waline 时的 `waline.js` / `waline-stats.js` / `emoji.js` / `format.js` / `comment.js`，最后是 Swup 核心与三个插件（`assets/js/vendor/swup*.js`）和 `js/swup-init.js`。不再有 `page-scripts` block。
- 页面级逻辑仍在 `assets/js/pages/*.js`，但改为全局加载并注册进 `window.inalinePageModules`；`window.inalinePageInit` / `inalinePageTeardown` 由 `main.js` 统一调度，Swup 在 `page:view` / `visit:start` 调用。
- 每个模块都暴露幂等的 `init()`（`window.inalineInit`、`inalinePageInit`、`inalineCommentInit`、`inalineSearchInit`、`inalineWalineStatsInit`、`inalineLightboxInit`），并用 `dataset` 标记防止重复绑定。Swup 会整体替换容器节点（clone 后 replaceWith），因此绑在容器元素上的监听必须在 `page:view` 按新节点重建；全局监听只绑一次并读取当前引用。
- `swup-init.js` 负责生命周期：`visit:start` 关闭浮层 / 抽屉 / 图片预览并 teardown 页面模块；`content:replace` 同步 body 页面态 class、head 元信息与搜索浮层封面；`page:view` 依次调用各模块 init；`visit:end` 聚焦主内容并播报标题。整卡跳转通过 `window.inalineNavigate` 走 Swup。
- 评论、搜索、移动菜单、ToC 等模块内部有跨页状态（interval、监听器、异步请求），改动时要保持 generation / token / teardown 逻辑，防止旧页面回调写进新 DOM。
- `waline.js` 是薄 HTTP/API 层（不碰 DOM）；`comment.js` 负责评论 UI；`emoji.js` 和 `format.js` 为其提供支持；`waline-stats.js` 回填卡片阅读量/评论数、侧栏近期评论和页脚访客统计。
- 评论与统计完全由 `params.waline` 控制：只有配置了 `server` 且 `enable` 不为 `false` 时，`baseof.html` 才输出 `data-waline-server` 并加载脚本。必须保证未启用 Waline 时仍正常（占位符保留，不加载脚本）。

### Markdown 渲染

- Goldmark 开启 `unsafe: true`；自定义 render hook 处理代码块（macOS 窗口外壳）、引用块（普通引用 + GFM Alerts 提示块）、表格和 passthrough 数学公式。
- 数学公式只支持 `$...$` / `$$...$$`，由 `render-passthrough.html` 在构建时通过 `transform.ToMath` 渲染为 MathML——不使用前端 KaTeX/MathJax。不要使用 `\[...\]` 定界符（会与正文里的转义方括号冲突）。
- Chroma 使用 class 高亮（`noClasses: false`、`lineNos: true`），亮/暗配色来自 `_chroma-*.scss`。
- 字体自托管在 `themes/inaline-theme/assets/fonts`；Font Awesome 6 Free 从 BootCDN 加载。

## 约定

- 保持 `DESIGN.md` 为最新状态：行为或视觉变化时更新对应章节；不要写变更日志或历史叙述。
- 模板、SCSS、JS 中的注释使用中文，并经常引用 DESIGN.md 章节号。修改时保留这些引用。
- 不要提交 `public/`、`resources/_gen/`、`.hugo_build.lock`、`waline/.env` 或 `waline/data/`。
