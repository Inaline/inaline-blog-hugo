# inaline-theme 设计规范

个人技术博客的 Hugo 主题设计文档。本文只记录**当前目标状态**与**后续计划**：
已实现的部分按现状写规范，未实现的部分写方向与待定项；变更过程交给 Git，历史方案不在这里保留。

状态标记：✅ 已实现 · ⏳ 待实现 / 待细化

---

## 1. 项目概述

| 项 | 值 |
| --- | --- |
| 站点语言 | 简体中文 |
| 主题色 | `#FA5D19` |
| 布局基调 | 列表页两栏（文章列表 + 右侧栏）；文章页为顶部大图（标题区叠在图上）+ 两栏正文卡片；首页为整页封面背景 + 通栏 Hero；自定义页按带大图的 hero / 不带大图的 plain 两套模板渲染（§10） |
| 响应式 | ⏳ 分阶段实现；标题栏 / 抽屉（§6.9）、首页 Hero / 轮播（§7.5 / §7.10）、文章页头图 / 正文栏（§8）、带侧栏页面下移（§7.8，文章页目录除外）已完成，其余细节待适配 |
| 技术形态 | Hugo 静态生成（SSR）+ Swup 客户端渐进增强，无前端框架、无打包器 |

---

## 2. 技术栈与约束

| 项 | 决定 | 说明 |
| --- | --- | --- |
| 模板 | Hugo Go Template | v0.171.1，输出静态 HTML |
| 样式 | SCSS（Dart Sass 编译） | 分文件编写，Hugo 资产管道（dartsass）编译为单个 `main.min.<hash>.css` |
| 脚本 | 原生 JavaScript（ES6+） | 无框架、无构建工具链 |
| 图标 | Font Awesome 6 Free 6.7.2 | BootCDN 全量引入；主题自绘 SVG 走 `icon.html` |
| 字体 | 汉仪唐美人 `HYTangMeiRen55W` + JetBrains Mono 系等宽体 | 本地自托管 woff2；正文默认手写体，代码使用等宽体 |
| 公式 | Hugo `transform.ToMath` | 构建时渲染为 MathML，无前端 JS（§9.6） |
| SPA | Swup.js | ✅ 4.10.0 + `@swup/scroll-plugin` 4.0.0 / `@swup/progress-plugin` 3.2.0 / `@swup/preload-plugin` 3.2.12；本地 UMD vendor，`defer` + SRI（§5.5） |

禁止引入 Bootstrap、jQuery 等大型框架。

### 2.1 SCSS 编译器约束

样式由 Dart Sass 编译（Hugo v0.171 起不再内置 LibSass）：`css.Sass` 使用 `transpiler: dartsass`，要求 `sass` 在 PATH 中。

- 用 `@use` 组织模块；`main.scss` 是唯一入口，新增文件在这里登记一次。
- 跨文件复用 mixin 时由使用方显式 `@use '<file>' as *;`（如 `_comments.scss` / `_moments.scss` 复用 `_markdown.scss` 的 `md-divider`）。
- 需要在选择器 / 媒体查询内部加载整份 CSS 时用 `sass:meta` 的 `meta.load-css()`（`_chroma.scss` 暗色配色）。
- 数字开头的模块（`_404.scss`）必须显式取别名，模块命名空间不能以数字开头。
- 可用变量、嵌套、`&`、mixins、`rgba()` / `mix()` 等。

### 2.2 全局样式约束

- 所有颜色、尺寸、阴影、动效参数只从 `_tokens.scss` 的 CSS 自定义属性取值，组件里不写死。
- 全站 `a:hover` 的特异度是 `(0,1,1)`。凡是把 `<a>` 当按钮或装饰用、且不希望它变主题色的地方，必须显式写一条 `:hover` 覆盖（如 `.hero-arrow:hover`）。
- `prefers-reduced-motion` 的覆写块必须放在对应文件末尾，并显式列出 `:hover` 变体：媒体查询不提升特异度，只能靠源顺序压过组件规则。
- 不允许 `<a>` 嵌套 `<a>`；文章卡片整卡可点，用 `data-card-href` + 点击监听实现，不铺覆盖层（见 §7.7）。
- 悬停反馈不使用「`--color-primary-soft` 底 + 主题色文字」的组合。次要操作（回复、表情、排序、刷新等）悬停只把文字 / 图标转成主题色；outline 按钮（预览）默认灰描边灰字，悬停只把边框与文字转成主题色；主操作（发送等）用主题色实心填充 + `--color-on-primary` 文字。

---

## 3. 设计令牌（Design Tokens）

全部以 CSS 自定义属性定义在 `_tokens.scss`。暗色模式通过 `dark-tokens` mixin 覆写同名变量，组件样式不感知主题。

### 3.1 品牌色与固定色

以下令牌以 `:root` 为基准；除下方注明的暗色微调外，不随主题翻色：

```scss
--color-primary:        #FA5D19;                  // 主题色
--color-primary-hover:  #E14E0E;                  // 亮色悬停加深；暗色 #FF7A3D（提亮）
--color-primary-soft:   rgba(250, 93, 25, .10);   // 弱强调底色（Markdown mark 高亮等）；暗色 .12
--color-primary-highlight: rgba(250, 93, 25, .30); // strong 下缘的荧光条（§9.3）
--color-hr-line:          rgba(250, 93, 25, .38); // 分割线虚线（§9.4）；暗色 .42
--color-like:             #FF5A70;                // 评论点赞的明亮饱和红（§8.8），亮暗主题共用

// Markdown 标题前四角星的层级色（§9.2）：亮暗主题共用，纯装饰
--color-heading-mark-1: #FA5D19;  // h1 橙
--color-heading-mark-2: #8F2FDF;  // h2 紫
--color-heading-mark-3: #3B82F6;  // h3 蓝
--color-heading-mark-4: #10B981;  // h4 绿
--color-heading-mark-5: #EC4899;  // h5 粉
--color-heading-mark-6: #94A3B8;  // h6 灰

// Markdown 引用块背景（§9.4）：按嵌套层级由浅到深，竖线始终用主题色
--color-quote-text:     #6A737D;                // 引用正文（引号仍用主题色）；暗色 #B6B1AA
--color-quote-bg-1: rgba(250, 93, 25, .10);  // 一级
--color-quote-bg-2: rgba(250, 93, 25, .12);  // 二级
--color-quote-bg-3: rgba(250, 93, 25, .14);  // 三级及更深

// 提示块（§9.9）：五种 GFM Alert 类型，各一组强调色 + 淡底。
// 亮暗主题共用这一组明亮取值，不随主题翻色
--notice-note-accent:      #60A5FA;  --notice-note-bg:      rgba(96, 165, 250, .10);
--notice-tip-accent:       #34D399;  --notice-tip-bg:       rgba(52, 211, 153, .10);
--notice-important-accent: #A78BFA;  --notice-important-bg: rgba(167, 139, 250, .10);
--notice-warning-accent:   #FBBF24;  --notice-warning-bg:   rgba(251, 191, 36, .10);
--notice-caution-accent:   #F87171;  --notice-caution-bg:   rgba(248, 113, 113, .10);

--color-on-primary:     #FFFFFF;                  // 主题色实心填充上的前景色
--color-over-hero:      #FFFFFF;                  // 封面图之上的前景色
--color-over-hero-soft: rgba(255, 255, 255, .85); // 略灰一档的前景（顶部态 Header、页脚）
--post-hero-scrim-top:   rgba(0, 0, 0, .45);      // 文章页大图顶部压暗（Header 白字兜底）
--post-hero-scrim-bottom: rgba(0, 0, 0, .72);     // 文章页大图底部深底（标题区）
--footer-scrim:         rgba(26, 26, 26, .48);    // 页脚深色毛玻璃底
--footer-blur:          3px;
--menu-overlay:         rgba(0, 0, 0, .45);       // 移动端抽屉遮罩（§6.9），两种主题同值
--menu-overlay-blur:    4px;                      // 抽屉遮罩毛玻璃强度

--lightbox-backdrop:    rgba(8, 10, 14, .92);     // 图片预览遮罩（§5.4）
--lightbox-btn-bg:      rgba(255, 255, 255, .10); // 预览按钮底色
--lightbox-btn-bg-focus: rgba(255, 255, 255, .20); // 关闭按钮键盘焦点底色（不画描边）
--lightbox-fg:          #FFFFFF;                  // 预览按钮 / 缩放比例
--lightbox-fg-muted:    rgba(255, 255, 255, .62); // 预览图注
--lightbox-toolbar-bg:  rgba(255, 255, 255, .14); // 预览工具栏玻璃：亮色叠白偏亮，暗色加深（暗色在 dark-tokens 覆写）
--badge-bg:             #FFFFFF;                  // 置顶角标底色（暗色覆写 #262626）
--badge-fg:             #1F2328;                  // 置顶角标字色（暗色覆写 #E9E6E2）
--code-dot-red:         #FF5F57;                  // 代码窗口交通灯（§9.4）
--code-dot-yellow:      #FEBC2E;
--code-dot-green:       #28C840;

--moments-cover-scrim-top:    rgba(0, 0, 0, .08); // 动态封面顶部压暗（§7.14）
--moments-cover-scrim-bottom: rgba(0, 0, 0, .42); // 动态封面底部压暗（姓名 / 签名）
```

> 暗色微调在 `dark-tokens` 覆写：`--color-primary-hover: #FF7A3D`、
> `--color-primary-soft: rgba(250,93,25,.12)`、`--color-hr-line: rgba(250,93,25,.42)`、
> `--color-quote-text: #B6B1AA`。提示块的 `--notice-*-accent` / `--notice-*-bg` 亮暗共用、
> 不随主题翻色（取明亮一档，避免亮色模式下颜色过深，§9.9）。主题色、标题星色、点赞红、
> 引用底色与代码窗口的 JetBrains 配色同样不翻。

社交图标品牌色（同样只在 `:root` 定义）：

```scss
--brand-rss: #F26522;  --brand-email: #3B82F6;  --brand-wechat: #07C160;
--brand-bilibili: #00AEEC; --brand-github: #181717; --brand-qq: #12B7F5;
```

> `--brand-github` 是唯一例外：近黑色在暗色卡片上会消失，暗色下翻为 `#FFFFFF`。
> 压在照片 / 深色上的色块（`--color-over-hero*`、`--post-hero-*`、`--footer-scrim`、`--glow-name`、`--moments-cover-scrim-*`）
> 不跟主题翻色——它们坐在图片上，与页面底色无关。
> `--lightbox-toolbar-bg` 是图片预览里的例外：按主题翻色，亮色叠白偏亮、暗色加深（§5.4）。
> `--badge-*` 同样按主题翻色：亮色白底深字，暗色深底浅字（§7.7）。

### 3.2 中性色与代码窗口

| 变量 | 亮色 | 暗色 | 用途 |
| --- | --- | --- | --- |
| `--color-bg` | `#F5F5F5` | `#171717` | 页面底色 / 画布兜底 |
| `--color-surface` | `#EBEBEB` | `#1F1F1F` | 贴身底板（行内代码等） |
| `--color-elevated` | `#FFFFFF` | `#262626` | 抬升层（卡片、浮层） |
| `--color-text` | `#1F2328` | `#E9E6E2` | 正文 |
| `--color-text-muted` | `#6B7280` | `#A7A39D` | 次要文字 |
| `--color-border` | `#E5E7EB` | `#343434` | 描边 / 分割 |
| `--header-bg` | `rgba(255,255,255,.6)` | `rgba(23,23,23,.62)` | Header 与下拉面板 |
| `--hero-card-bg` | `transparent` | `rgba(12,12,12,.42)` | Hero 玻璃卡底色 |
| `--page-scrim` | `transparent` | `rgba(0,0,0,.42)` | 整页背景（首页 / 分类 / 标签词条页）压暗 |
| `--search-veil` | `rgba(245,245,245,.40)` | `rgba(10,10,11,.55)` | 全屏搜索遮罩（直接显示，不做淡入；§7.15） |
| `--code-window-bg` | `#FFFFFF` | `#2B2B2B` | 代码窗口代码区底色（须与 Chroma `.chroma` 背景一致） |
| `--code-window-bar` | `#F0F0F0` | `#3C3F41` | 代码窗口条底色 |
| `--code-window-border` | `rgba(0,0,0,.10)` | `rgba(255,255,255,.10)` | 代码窗口描边 |
| `--code-window-fg` | `rgba(0,0,0,.55)` | `rgba(255,255,255,.55)` | 窗口条次要文字 |
| `--code-window-fg-strong` | `rgba(0,0,0,.8)` | `rgba(255,255,255,.85)` | 窗口条悬停文字 |
| `--code-window-line` | `#A8A8A8` | `#606366` | 代码行号 |
| `--code-scrollbar` | `rgba(0,0,0,.25)` | `rgba(255,255,255,.25)` | 代码区滚动条 |

**层级语义**：`--color-surface` 是同级内容里的贴身底板，必须在页面底色与卡片层上都看得见——亮色下比页面底深、比白卡深，暗色下比页面底浅、比卡片层深。`--color-elevated` 是离地的一层：亮色下为纯白，靠底色差与阴影分层；暗色下比页面底和 surface 都浅一档（`#262626` / `#1F1F1F`），卡片直接由明度差浮起来。

### 3.3 字体

```scss
--font-system: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
               "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
--font-handwriting: "HYTangMeiRen", var(--font-system);
--font-mono: "JetBrainsLxgwNerdMono", ui-monospace, SFMono-Regular, "SF Mono",
             Menlo, Consolas, "Liberation Mono", monospace;

--font-body:    var(--font-handwriting);
--font-heading: var(--font-handwriting);
--font-ui:      var(--font-handwriting);
```

- 默认全站启用手写体；代码块 / 行内代码始终使用 `--font-mono`（JetBrains Mono + 霞鹜文楷等宽 + Nerd Font 补丁的合并字体）。
- ⏳ 预留 `:root[data-font="system"]` 切换回系统字体，设置面板后续实现。
- 手写体约 3.6 MB（全字集 CJK），用 `preload` 提前下载。
- 等宽体只分发常用字子集版（约 4.4 MB），**不做 preload**：只有页面出现代码时才由 CSS 触发下载。
- ⏳ 手写体的根本优化是子集化（`pyftsubset`），未做前 3.6 MB 是首屏固定成本。
- 发布路径：`head.html` 用 `resources.Get` 发布（手写体额外输出 preload 链接），`_fonts.scss` 以 `../fonts/...` 相对引用，改一处需同步另一处。

### 3.4 尺寸、层级与动效

```scss
// 间距（4 的倍数）
--space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
--space-5: 24px; --space-6: 32px; --space-7: 40px; --space-8: 48px;

// 圆角
--radius-sm: 6px; --radius-md: 8px; --radius-lg: 12px; --radius-xl: 24px;

// 阴影
--shadow-sm: 0 1px 2px rgba(0,0,0,.03), 0 2px 6px rgba(0,0,0,.04);
--shadow-md: 0 6px 18px rgba(0,0,0,.08);
--shadow-header: 0 2px 8px rgba(0,0,0,.06);
--shadow-dropdown: 0 2px 8px rgba(0,0,0,.06), 0 10px 28px rgba(0,0,0,.10);
// 暗色把 --shadow-sm / --shadow-md 加重，卡片抬起更明显（见 dark-tokens）

// 发光（压在照片上，两种主题同值）
--glow-halo:  0 0 12px rgba(250,93,25,.45);         // 外围光晕（当前无引用，预留）
--glow-name:  0 0 16px rgba(255,255,255,.45), 0 0 42px rgba(255,255,255,.18); // Hero 名称

// Hero / 侧栏
--hero-card-blur: 24px;
--hero-avatar-size: 72px;
--profile-avatar-size: 96px;

// 布局
--container-width: 1200px;  // Header 与两栏页面容器
--content-width: 42rem;     // 单栏内容宽度（文章详情等）
--sidebar-width: 280px;
--carousel-height: 270px;   // 首页轮播图，与侧栏 profile 卡等高
--post-hero-height: clamp(320px, 30vw, 380px); // 文章页顶部大图：按视口宽度伸缩，不随窗口高度变化；320px 下限保证手机高度
--post-wave-height: 56px;  // 文章页大图底部浪花高度；≤768px 收为 44px（§8.1）
--toc-body-max-height: min(500px, 55vh); // 侧栏目录列表滚动区上限（§8.5）
--toc-sub-max-height: 500px;             // 子目录展开动画的 max-height 上限（§8.5）
--header-height: 56px;
--header-blur: 20px;

// 层级
--z-header: 100; --z-dropdown: 110; --z-progress: 120; --z-search: 900;
--z-menu-overlay: 930; --z-menu: 940;
--z-lightbox: 1000;

// 动效
--ease: cubic-bezier(.4, 0, .2, 1);
--ease-out: cubic-bezier(.22, 1, .36, 1); // 慢起快收：轮播缩放 / 文字落位
--duration-fast: 150ms;   // 颜色、图标
--duration-base: 250ms;   // 位移、下拉面板
--duration-slow: 600ms;   // 轮播淡入淡出、指示器
--duration-slower: 900ms; // 轮播图片缩放、文字落位
--duration-reveal: 800ms; // 页面进场 / 滚动进场
--duration-page-out: 180ms; // Swup 旧页离场
--duration-page-in: 300ms;  // Swup 新页入场
```

---

## 4. 工程规范

### 4.1 目录结构

```text
themes/inaline-theme/
├── assets/
│   ├── css/
│   │   ├── main.scss              # 入口：@use 汇总
│   │   ├── _tokens.scss           # 设计令牌（§3）
│   │   ├── _fonts.scss            # @font-face
│   │   ├── _chroma.scss           # Chroma 亮 / 暗配色的分发入口（§9.4）
│   │   ├── _chroma-light.scss     # JetBrains Light 代码配色
│   │   ├── _chroma-dark.scss      # JetBrains Dark（Darcula）代码配色
│   │   ├── _base.scss             # reset + 基础排版 + 容器
│   │   ├── _page-bg.scss          # 整页背景：首页 / 分类 / 标签词条页（§7.1 / §7.12）
│   │   ├── _header.scss           # Header（§6）
│   │   ├── _mobile-menu.scss      # 移动端标题栏入口 + 抽屉菜单（§6.9）
│   │   ├── _hero.scss             # Hero（§7.2–§7.6）
│   │   ├── _post.scss             # 文章卡片 / 分页 / 标签（§7.7）
│   │   ├── _markdown.scss         # Markdown 正文排版（§9）
│   │   ├── _embed.scss            # 视频嵌入（§9.7）
│   │   ├── _tabs.scss             # 标签页组件（§9.8）
│   │   ├── _term.scss             # 分类 / 标签词条页标题区 + 索引页标签卡（§7.12）
│   │   ├── _archive.scss          # 归档页：顶部大图 + 卡片内时间线（索引页复用大图，§7.12 / §7.13）
│   │   ├── _heatmap.scss          # 归档页发布热力图：卡片 / 月份行 / 格子与图例（§7.13）
│   │   ├── _moments.scss          # 动态页：封面卡 + 动态流 + 详情评论卡（§7.14）
│   │   ├── _article.scss          # 文章页 / 自定义 hero 页：顶部大图 / 标题区 / 正文两栏 / 信息卡（§8 / §10）
│   │   ├── _custom.scss           # 自定义 plain 页的外层正文卡（§10）
│   │   ├── _links.scss            # 友链站点卡片网格 / 卡片（§10）
│   │   ├── _comments.scss         # 评论区：两级评论 / 表单 / 分页（§8.8 / §10）
│   │   ├── _carousel.scss         # 首页轮播图（§7.10）
│   │   ├── _sidebar.scss          # 两栏骨架 + 侧栏（§7.8 / §8.5）
│   │   ├── _footer.scss           # 页脚（§7.9）
│   │   ├── _search.scss           # 全屏搜索浮层 + 搜索页（§7.15）
│   │   ├── _404.scss              # 404 页面：配图 + 文本卡片 + 去遮罩页脚（§7.16）
│   │   ├── _motion.scss           # 进入 / 滚动进场动效（§5.3）
│   │   ├── _lightbox.scss         # 图片预览（§5.4）
│   │   └── _transition.scss       # Swup 页面切换 / 进度条与进度圈 / Header 重播抑制（§5.5）
│   ├── js/
│   │   ├── main.js                # 全局：主题、封面记忆（§7.1）、Header 滚动态、移动端抽屉菜单（§6.9）、页脚运行时长、整卡跳转、复制、代码窗口、进场动效
│   │   ├── lightbox.js            # 全局：图片预览分组 / 缩放 / 切换（§5.4）
│   │   ├── tabs.js                # 全局：正文标签页切换 / 键盘操作 / 无 JS 降级（§9.8）
│   │   ├── vendor/fuse.min.js     # Fuse.js v7.1.0（Apache-2.0），客户端搜索（§7.15）
│   │   ├── vendor/swup.min.js     # Swup 4.10.0（MIT），SPA 页面切换（§5.5）
│   │   ├── vendor/swup-scroll-plugin.min.js    # @swup/scroll-plugin 4.0.0（MIT），滚动复位 / 历史恢复 / 锚点（§5.5）
│   │   ├── vendor/swup-progress-plugin.min.js  # @swup/progress-plugin 3.2.0（MIT），顶部进度条（§5.5）
│   │   ├── vendor/swup-preload-plugin.min.js   # @swup/preload-plugin 3.2.12（MIT），悬停预取（§5.5）
│   │   ├── swup-init.js           # Swup 实例 / 生命周期 / body / head / 搜索封面同步（§5.5）
│   │   ├── search-core.js         # 搜索索引加载 / Fuse 查询 / 结果卡渲染（§7.15）
│   │   ├── search.js              # 全局：搜索浮层开合 / 焦点 / ⌘ K / 结果（§7.15）
│   │   ├── waline.js              # Waline API 封装：列表 / 发表 / 点赞 / 计数 / 近期评论 / 错误 / 头像（§8.8 / §7.11）
│   │   ├── waline-stats.js        # 全站 Waline 数据回填：阅读量 / 评论数 / 近期评论 / 页脚统计（§7.11）
│   │   ├── emoji.js               # 评论区表情包：预设拉取 / 选择器 / 颜文字（§8.8）
│   │   ├── format.js              # 评论预览的轻量 Markdown（§8.8）
│   │   ├── comment.js             # 评论区：渲染（含点赞 / 用户标签）/ 分页 / 排序 / 表单（§8.8 / §10）
│   │   ├── pages/home.js          # 首页：一言打字机 + 背景切换 + 轮播图（含触屏横向滑动）；全局加载、注册表驱动
│   │   ├── pages/post.js          # 文章页 / 自定义 hero 页：目录高亮 / 折叠 / 阅读进度（§8.5 / §10）；全局加载、注册表驱动
│   │   ├── pages/moments.js       # 动态列表：有评论的动态展示前 5 条预览（§7.14）；Waline 可用时全局加载
│   │   ├── pages/search.js        # 搜索页：q 状态 / 300ms 防抖 / 前端分页（§7.15）；全局加载、注册表驱动
│   │   └── pages/archives.js      # 归档页：窄屏热力图滚到最右（§7.13）；全局加载、注册表驱动
│   ├── images/cover/              # cover1–3.jpg，Hero 背景与卡片兜底同池
│   ├── images/404.svg             # 404 页面配图（§7.16）
│   └── fonts/
│       ├── HYTangMeiRen55W.woff2   # 正文手写体（全字集，preload）
│       └── JetBrainsLxgwNerdMono-Regular.subset.woff2  # 代码等宽体（子集，不 preload）
└── layouts/
    ├── baseof.html
    ├── home.html / page.html / section.html / taxonomy.html / term.html  # taxonomy：分类 / 标签索引页；term：词条页（§7.12）
    ├── 404.html                   # 404 页面：白卡 + 返回首页 / 搜索入口（§7.16）
    ├── index.json                 # 首页 JSON 输出：搜索索引 /index.json（§7.15）
    ├── robots.txt                 # robots.txt 输出：屏蔽 /search/、声明 sitemap（§11）
    ├── _markup/render-codeblock.html  # 代码块 macOS 窗口外壳（§9.4）
    ├── _markup/render-blockquote.html # 引用块开引号（§9.4）
    ├── _markup/render-table.html      # 表格外层滚动容器（§9.4）
    ├── _markup/render-passthrough.html # 数学公式构建时渲染（§9.6）
    ├── posts/page.html            # 文章页（§8，覆盖通用 page.html）
    ├── archives/section.html      # 归档页：顶部大图 + 卡片内时间线（§7.13）
    ├── search/section.html        # 搜索页：大图 + 搜索框 + 两栏结果 / 分页（§7.15）
    ├── moments/section.html       # 动态列表：封面卡 + 动态流（§7.14）
    ├── moments/page.html          # 动态详情：单条动态 + 评论区（§7.14）
    ├── custom/hero.html           # 自定义页 · 带顶部大图（§10）
    ├── custom/plain.html          # 自定义页 · 无顶部大图（§10）
    ├── shortcodes/
    │   ├── bilibili.html          # B 站视频嵌入（§9.7）
    │   ├── tabs.html              # 标签页容器：导航条 + 面板（§9.8）
    │   ├── tab.html               # 标签页面板：Markdown 内容（§9.8）
    │   └── friend-links.html      # 友链站点卡片网格（§10）
    └── partials/
        ├── head.html              # meta、Open Graph / Twitter、主题内联脚本、字体、CSS
        ├── json-ld.html           # JSON-LD 结构化数据（§11）
        ├── header.html            # Header 外壳
        ├── mobile-menu.html       # 移动端抽屉菜单：博主信息 + 页面 / 分类选项卡（§6.9）
        ├── mobile-menu-nav.html   # 抽屉页面树递归渲染（§6.9）
        ├── mobile-menu-categories.html # 抽屉分类列表（§6.9）
        ├── search-overlay.html    # 全屏搜索浮层（§7.15）
        ├── search-hero.html       # 搜索页顶部大图与搜索框（§7.15）
        ├── nav-item.html          # 菜单项递归渲染（§6.5）
        ├── icon.html              # 主题自绘 SVG 图标（引号 + CC + 社交品牌）
        ├── code-window.html       # 代码窗口外壳：窗口条 / 代码区 / 折叠（§9.4）
        ├── markdown-blocks.html   # 面板 Markdown：先抽出围栏代码块再渲染（§9.8）
        ├── page-background.html   # 整页背景：首页 / 分类 / 标签词条页（§7.1 / §7.12）
        ├── term-hero.html         # 分类 / 标签词条页顶部标题区（§7.12）
        ├── taxonomy-hero.html     # 分类 / 标签索引页顶部大图（§7.12）
        ├── archive-hero.html      # 归档页顶部大图与统计（§7.13）
        ├── post-heatmap.html      # 归档页发布热力图：最近 53 周 × 7 天的发布密度（§7.13）
        ├── moments-cover.html     # 动态页封面：封面图 + 博主信息 + 头像（§7.14）
        ├── moment-item.html       # 单条动态：头像 / 正文 / 配图 / 日期与操作（§7.14）
        ├── author-avatar.html     # 博主头像解析：侧栏 / 动态共用（§7.8 / §7.14）
        ├── hero.html              # Hero 内容（§7.2–§7.6）
        ├── carousel.html          # 首页轮播图容器与条目解析（§7.10）
        ├── carousel-body.html     # 轮播卡片文字区（§7.10）
        ├── cover-pool.html        # 封面图池（§7.1 / §7.7）
        ├── post-cover.html        # 单篇文章封面解析（§7.7 / §7.8）
        ├── post-hero.html         # 文章页 / 自定义 hero 页共用的顶部大图（§8.1 / §10）
        ├── link-image.html        # 友链站点缩略图 / 图标解析（§10）
        ├── post-card.html         # 文章卡片（§7.7）
        ├── article-meta.html      # 文章末尾信息卡（§8.6）
        ├── post-nav.html          # 上一篇 / 下一篇（§8.7）
        ├── post-comments.html     # 评论区骨架：分割线 / 标题 / 表单 / 列表 / 分页（§8.8 / §10）
        ├── pager.html             # 分页（§7.7）
        ├── sidebar.html           # 右侧栏容器（§7.8）
        ├── sidebar-toc.html       # 侧栏目录卡片（文章页与自定义 hero 页，§8.5 / §10）
        ├── toc-flat.html          # 标题树压平为 h2–h3 线性列表（§8.5）
        ├── toc-list.html          # 目录嵌套列表递归渲染（§8.5）
        ├── sidebar-profile.html   # 侧栏博主信息卡（§7.8）
        ├── sidebar-latest.html    # 侧栏最新文章（§7.8）
        ├── sidebar-comments.html  # 侧栏近期评论（§7.8）
        ├── sidebar-categories.html # 侧栏分类（§7.8）
        ├── sidebar-tags.html      # 侧栏标签云（§7.8）
        ├── relative-time.html     # 相对时间文案（§7.8）
        ├── format-number.html     # 数字格式：千分位 / 截断两位小数的 k·M（§7.8 / §8.2）
        ├── footer.html            # 页脚六行（§7.9）
        └── footer-link.html       # 页脚链接生成
```

### 4.2 样式构建

```go-html-template
{{ $opts := dict "outputStyle" "compressed" "transpiler" "dartsass" }}
{{ $css := resources.Get "css/main.scss" | css.Sass $opts | minify | fingerprint }}
<link rel="stylesheet" href="{{ $css.RelPermalink }}" integrity="{{ $css.Data.Integrity }}">
```

产物为单文件 `/css/main.min.<hash>.css`；源文件只按模块拆分，不产生多个 CSS 请求。

### 4.3 脚本组织

- `main.js`：全局逻辑，随每个页面加载（主题切换、首页封面记忆与文章页 / 自定义页 / 归档页 / 分类标签索引页 / 搜索页 / 动态页页脚背景（§7.1 / §7.12 / §7.13 / §7.14 / §7.15 / §10）、分类 / 标签词条页背景还原（§7.12）、Header 滚动态、移动端抽屉菜单开合 / 选项卡 / 页面树（§6.9）、页脚运行时长、整卡跳转（点击监听）、剪贴板复制、代码窗口复制 / 折叠、页面进入 / 滚动进场动效）。
- `lightbox.js`：全局图片预览（§5.4），点击监听用事件委托，动态内容无需重新初始化；切换层是三张 slide 的滑动窗口，横向跟手、离场复用；暴露 `window.inalineLightboxInit` 与导航前关闭用的 `window.inalineLightboxClose`。
- `tabs.js`：正文标签页（§9.8）的交互增强——露出导航条、切换面板、轮换 `tabindex`、方向键 / Home / End 切换。以页面模块注册（Swup 换页后对新面板重新增强）；点击与键盘用 `document` 级委托，全站只绑一次；无 JS 时导航条保持隐藏、面板全部展开。
- `vendor/fuse.min.js`：Fuse.js v7.1.0（Apache-2.0），本地 vendor，不依赖 CDN（§7.15）。
- `vendor/swup.min.js` / `swup-scroll-plugin.min.js` / `swup-progress-plugin.min.js` / `swup-preload-plugin.min.js`：Swup 4.10.0 与三个官方插件（均 MIT、UMD、本地 vendor、`defer` + SRI）。分别负责 SPA 切换、滚动复位 / 历史恢复 / 锚点、顶部进度条、悬停预取（§5.5）。
- `swup-init.js`：Swup 实例与生命周期编排（§5.5）。配置五个容器、动画 selector、链接过滤与插件；在 `visit:start` 关闭浮层 / 抽屉 / 图片预览并运行页面 teardown，在 `content:replace` 同步 body 页面态 class、head 元信息与搜索浮层封面，在 `page:view` 依次调用各模块 init，在 `visit:end` 聚焦主内容并播报标题。暴露 `window.inalineSwup` 与整卡跳转用的 `window.inalineNavigate`。
- `search-core.js`：搜索索引加载（`/index.json`，懒加载后缓存）、Fuse 查询（多词 AND 过滤、字段权重）、结果卡渲染（首页 `.post-card`）。浮层与搜索页共用，暴露 `window.inalineSearchCore`。
- `search.js`：全局全屏搜索浮层（§7.15），负责开合 / 焦点锁 / ⌘·Ctrl K；初态只显示居中搜索框，聚焦后上移，输入变化 300ms 防抖后走 `search-core` 搜索，展示最多 5 条结果。浮层常驻于 Swup 容器之外；浮层内部监听只绑一次，Header 触发按钮按新元素重绑。暴露 `window.inalineSearchInit` 与 `window.inalineSearchClose`。
- `waline.js`：Waline API 薄封装（§8.8 / §7.11），只负责拼地址、解析 `{ errno, errmsg, data }`、归一错误与按邮箱生成头像地址；不碰 DOM。覆盖评论列表 / 发表、评论数（单篇 / 全站）、近期评论、阅读量计数器读写。
- `emoji.js`：评论区表情包（§8.8），读取 `params.waline.emoji`，按需拉取 `@waline/emojis` 预设的 `info.json`，渲染选择器，并把 `:key:` / 颜文字转成安全 HTML。`document` 级外部点击 / Esc 监听全站只绑一次，`create()` 返回 `destroy()` 供换文章时销毁旧面板。
- `format.js`：评论预览用的轻量 Markdown（§8.8），先转义再生成 HTML，不参与存储。
- `comment.js`：评论区 UI（§8.8 / §10），Waline 可用时全局加载。`init()` 每次重新解析 `[data-post-comments]` 并重建 client / path / els / state；换页时清掉上一个 interval、销毁旧表情面板，并用 generation 令牌作废旧文章的异步回调（§5.5 / §8.8）。
- `waline-stats.js`：全站 Waline 数据回填（§7.11），`baseof.html` 在 Waline 可用时全局加载；负责访问 / 访客埋点、文章卡片阅读量与评论量、侧栏评论总数与近期评论、页脚统计。埋点按模块级 `lastTrackedPath` 去重，SPA 每次切到新路径各计一次。
- `js/pages/*.js`：页面级逻辑，全局加载、不再由模板的 `page-scripts` 注入（当前有 `home.js`、`post.js`、`moments.js`、`search.js`）。各模块把 `init` / `teardown` 注册进 `window.inalineRegisterPageModule`，由 `window.inalinePageInit` / `window.inalinePageTeardown` 统一调度。搜索页的 `search.js` 负责 `?q=` 回填、300ms 防抖、调用 `search-core` 渲染结果与前端每页 10 篇分页（§7.15）。
- 每个模块写成幂等 `init()`，事件用 `dataset` 标记防重复绑定；Swup 在 `page:view` 再次调用同一组 init，即可指向新 DOM。容器元素被整节点替换时，绑定在容器上的监听按新元素重建，全局监听只绑一次并读取当前引用。
- 入口暴露：`window.inalineInit`（全局）、`window.inalinePageInit` / `inalinePageTeardown`（页面模块注册表）、`window.inalineCommentInit`、`window.inalineWalineStatsInit`、`window.inalineSearchInit` / `inalineSearchClose`、`window.inalineMenuClose`、`window.inalineLightboxInit` / `inalineLightboxClose`、`window.inalineNavigate`。
- 防闪烁的主题初始化脚本单独内联在 `head.html`，不进 `main.js`。

---

## 5. 全局机制

### 5.1 暗色模式 ✅

**策略**：跟随系统 → 用户手动覆盖 → `localStorage` 记忆。

- 存储键：`inaline-theme`（`light` / `dark`）
- 状态载体：`<html data-theme="light|dark">`
- 防闪烁：`<head>` 中、样式表之前内联同步脚本，读取存储或 `prefers-color-scheme` 后立即写 `data-theme`。
- CSS 三级兜底：`:root` 亮色 → `@media (prefers-color-scheme: dark)` 的 `:root:not([data-theme="light"])` → `:root[data-theme="dark"]`。
- `color-scheme` 同步声明，让滚动条与原生控件跟随。
- ⏳ 后续可扩展「自动 / 亮 / 暗」三态；当前为二态切换。

### 5.2 字体开关 ⏳

架构已预留 `data-font="system"`，设置面板后续实现。

### 5.3 页面进入与滚动动效 ✅

动效只是增强，不承担可见性：无 JS、`IntersectionObserver` 不可用或用户开启 `prefers-reduced-motion` 时**不加任何动画类**，内容按原样显示。

**入场（CSS）**

| 组件 | 行为 |
| --- | --- |
| Header | `.header-inner` 从上方 8px 淡入落位，`--duration-reveal`；动内层，避免占用 `.site-header` 的 `transform`（滚动显隐要用） |
| Hero 徽章 | `.hero-profile` 淡入 + 上移 24px，`--duration-reveal`，延迟 60ms |
| Hero 一言卡片 | `.hero-quote` 同款，`--duration-reveal`，延迟 140ms；`home.js` 的打字机顺延到 1100ms 后才开打 |
| Hero 下滚箭头 | 图标淡入 `--duration-reveal`，延迟 260ms；外层跳动动画不变 |

SPA 导航后 `<html>` 带 `is-swup-nav`，`.header-inner` 不再重播 800ms 进场；只有整页加载才播放（§5.5）。

**滚动进场（JS + CSS）**

| 项 | 规格 |
| --- | --- |
| 入口 | `main.js` 的 `initReveal()`，幂等；在 `window.inalineInit` 中一并复用 |
| 目标 | `.page-header`、`.page-content`、`.term-list`、`.carousel`、`.post-list > .post-card`、`.sidebar > .sidebar-card`、`.pager`、`.post-header`、`.term-header`、`.post-content`、`.site-footer` |
| 样式 | `.reveal` → `opacity: 0`；`.is-visible` 播放 `reveal-in`：`--duration-reveal`、`--ease-out`、`opacity 0 → 1`、`translate 24px → 0`，`animation-fill-mode: both` |
| 首屏 | `getBoundingClientRect()` 判断已在视口内的元素，按 DOM 顺序每项 +50ms（上限 300ms）直接进场 |
| 滚动 | 其余元素交给 `IntersectionObserver`：`rootMargin: 0 0 -8% 0`、`threshold: 0`，进场后立即 `unobserve`；同一批进场的元素按 40ms 依次错开（上限 200ms） |
| 冲突规避 | 用 `animation` 而非 `transition`，不覆盖卡片自身的悬停过渡；位移走独立 `translate` 属性，与 `.post-card:hover` 的 `transform` 叠加而非互相覆盖 |
| 兜底 | 观察器创建失败时立即显示全部待进场元素；键盘焦点进入未进场容器时先亮起；打印样式强制显示 |

### 5.4 图片预览 ✅

点击内容图片打开全屏预览，可缩放、拖动、前后切换。原生 JS 实现，单独成文件 `assets/js/lightbox.js`，不依赖第三方库；由 `baseof.html` 全局引入，暴露幂等的 `window.inalineLightboxInit`。预览大图保持直角，不沿用正文图片的 `--radius-md`：全屏查看以画面完整为先，避免圆角裁切边角细节。

切换层是三张图的滑动窗口：DOM 中只保留「上一张 / 当前 / 下一张」三张 `.lightbox-slide`，拖动时整条 `.lightbox-track` 跟手位移；提交后把离场的那张循环复用为新的远端图，不渲染整组图片，也不重建弹层。缩放 / 旋转只作用于当前 `img`，与轨道的横向位移互不干扰。

**分组约定**

脚本不感知页面类型，只认容器上的标记：

| 标记 | 作用 |
| --- | --- |
| `data-lightbox-group` | 最近的带该属性的祖先内的图片归为一组；文章正文不写该属性，自动回退到 `.markdown` |
| `data-lightbox-ignore` | 该元素子树内的图片不参与预览（头像、表情、装饰图） |
| `data-lightbox-src` | 指定大图地址；缺省取 `currentSrc` / `src` |
| `data-lightbox-caption` | 覆盖图注；缺省取 `alt` |

- 点击时现算分组：Waline 等后插入的 DOM 无需重新初始化；`init()` 幂等，Swup 在 `page:view` 重复调用时不会重建弹层（§5.5）。
- 动态页：每条动态（`.moment-item`）加 `data-lightbox-group`，卡内多图即可左右切换；头像放进 `data-lightbox-ignore` 子树（§7.14）。
- 评论：每条评论的正文容器加 `data-lightbox-group`（本条评论的图片成组）；希望所有评论图片共用一组时，把属性加到评论列表容器上。评论里的 `.wl-emoji` 也自动忽略，点表情不会打开大图。
- 图片被链接包着时点击仍打开预览；带 Ctrl / Cmd / Shift / Alt 的点击不接管，保留浏览器打开链接的习惯。
- 点击监听在 `document` 捕获阶段，先于 `data-card-href` 的整卡跳转（§7.7）执行；`preventDefault` 后卡片监听按约定让路。

**交互**

| 项 | 规格 |
| --- | --- |
| 打开 | 点击图片（可预览图片悬停显示放大镜光标）；遮罩淡入 `--duration-base`；加载超过 200ms 才显示 spinner，缓存图片不会闪一下 |
| 切换 | 左右按钮 / 键盘 ← → / 横向拖动（鼠标 / 触摸）；循环切换；单图时隐藏按钮与计数；未放大时横向拖动让轨道跟手位移，松手超过轨道宽度 25%（上限 140px）或快速轻扫即提交，否则弹回；提交后轨道动画约 400ms（`--lightbox-slide-duration`），结束后重排三张 slide 并归零，缩放与旋转平滑归位；动画期间的按钮 / 键盘请求排队执行 |
| 轨道 | 三张 slide 常驻 DOM，只保留相邻图片；离场 slide 循环复用，不渲染整组；每张 slide 独立加载 / spinner，相邻图在打开或切换后即开始加载 |
| 缩放 | 工具栏 + / −（0.5 档）、滚轮、双击（1 ↔ 2 倍）、双指捏合；范围 1–4 倍，以指针位置为锚点 |
| 旋转 | 工具栏左右旋转按钮 / 键盘 R（顺时针）与 Shift + R（逆时针）；90° 步进，每次固定朝点击方向平滑旋转（角度连续不取模，避免 270° → 0° 被补间成反向 270°）；90° / 270° 时按旋转后的外接框缩放到可容纳尺寸；切图、重置平滑回到最近的正立方向 |
| 拖动 | 放大后按住拖动查看细节；平移边界按旋转后的外接框计算，图片不会被拖出舞台 |
| 关闭 | 关闭按钮 / Esc / 点击空白遮罩 / 触摸下滑；关闭按钮不画焦点描边，键盘焦点用底色提亮；关闭后焦点回到打开前的元素 |
| 未放大手势 | 横向拖动跟手切换、下滑关闭（松手判定）；第二根手指落下时取消未提交的横滑并进入捏合 |
| 图注 | 显示在底部工具栏上方；纯白、无文字阴影，提高对比度；无 `alt` / 自定义文案时不渲染 |
| 工具栏 | 计数（`aria-live`）+ 两个旋转按钮 + 缩放比例 + 三个缩放按钮；计数与缩放比例为白色，按钮平铺、不套圆形底，默认灰、悬停 / 键盘选中转白（同 Hero 卡片切换按钮）；胶囊毛玻璃底部居中 |
| 键盘 | Esc 关闭、← → 切换、+ / − 缩放、R / Shift + R 旋转、0 重置缩放与旋转、Tab 在弹层内循环 |
| 可访问性 | `role="dialog"` + `aria-modal="true"`；打开时焦点移到关闭按钮并锁住页面滚动；按钮均有 `aria-label`；非当前 slide 对辅助技术隐藏 |
| 降级 | 无 JS 时图片保持原样；`prefers-reduced-motion` 下取消轨道 / 缩放 / 旋转 / spinner 动画，切换立即完成 |
| 层级 / 配色 | `--z-lightbox: 1000`，压住 Header 与下拉菜单；遮罩与按钮使用固定深色令牌；工具栏玻璃按主题翻色（`--lightbox-toolbar-bg`：亮色叠白偏亮、暗色加深） |

**后续**

- ⏳ 缩略图指示器：多图时在工具栏上方显示可横向滚动的缩略图条，当前项高亮；点击直接跳到对应图片；单图隐藏。只为当前及邻近缩略图生成 / 懒加载，避免大图集一次性渲染。实现时需要给 `lightbox.js` 补一个按任意 index 重建三张 slide 的跳转入口（当前只支持相邻切换）；实现时间待定。

### 5.5 页面切换（Swup）✅

**容器与外壳**

`baseof.html` 固定输出五个 Swup 容器，顺序不可变：

| 容器 | 内容 | 说明 |
| --- | --- | --- |
| `#swup-page-bg` | 整页背景（仅首页 / 词条页） | 必须是普通静态 div，不得加 position / transform / filter / opacity / isolation / contain / z-index；Progress 插件运行时会把进度条 prepend 到 body，`.page-bg` 不再要求字面 first child |
| `#swup-header` | `<header class="site-header">` 本身 | 容器就是 header 元素；Swup 整体替换该节点，导航 active 状态随页更新，滚动显隐由重建后的 init 重新计算 |
| `#swup-mobile-menu` | `.mobile-menu-root` 本身 | 容器就是菜单根节点；内部 active 状态随页更新，新 `aside` 默认 `inert` 收起 |
| `#swup-main` | 包住 `<main class="main main--*">` | 避免 `main--*` class 过期，并作为唯一动画目标 |
| `#swup-footer` | 页脚 | 新的 `data-footer-covers` / 封面属性生效 |

搜索浮层 `#search-overlay` 不参与替换：它承载输入、结果与焦点状态，常驻页面；只有 `--search-cover` 在换页时同步。

Swup 的替换方式是**容器元素 clone 后 `replaceWith`**，不是只换 innerHTML。因此绑在容器元素上的监听（Header 滚动、抽屉根节点、页脚）会在每次换页后失效；这些模块在 `page:view` 按新节点重新绑定，模块级全局监听只绑一次并读取当前引用。

**动画**

只动 `#swup-main`；Header、抽屉、搜索浮层、页脚瞬时替换。

| 阶段 | Swup class | 表现 |
| --- | --- | --- |
| 离场 | `html.is-changing.is-animating.is-leaving` | 旧页 `opacity → 0`、`translate: 0 8px`，`--duration-page-out` / `--ease` |
| 替换 | 移除 `is-leaving`，加 `is-rendering` | `is-animating` 仍在，新内容保持隐藏 |
| 入场 | 移除 `is-animating` | 新页从下方 8px 淡入归位，`--duration-page-in` / `--ease-out` |
| 结束 | 清空全部 class | — |

- 隐藏态必须挂在 `is-animating` 上：Swup 在 `animation:in:start` 时移除它，才是入场过渡的起点；挂到 `is-rendering` 会导致过渡永不触发。
- 首次整页加载保留 Header `.header-inner` 的 800ms 进场；第一次 SPA 导航后给 `<html>` 加 `is-swup-nav`，之后不再重播（§5.3）。
- `prefers-reduced-motion` 时 `animationSelector` 设为 `false`，并用文件末尾的媒体查询强制 `#swup-main` 可见、无过渡。
- 页面滚动在导航期间改为 `auto`；Scroll 插件显式传入 `instant` / `smooth`，不依赖全局平滑。

**生命周期**

| 钩子 | 行为 |
| --- | --- |
| `visit:start` | 首次导航加 `is-swup-nav`；执行 `inalinePageTeardown()`；关闭搜索浮层 / 移动抽屉 / 图片预览，并兜底移除 `search-open`、`is-menu-open`、`is-lightbox-open` 三个滚动锁 |
| `content:replace` | 默认处理器已替换容器并写入 `<title>`；先移除容器内的 `<noscript>` 降级节点（Swup 的入站文档由 DOMParser 解析，该文档禁用脚本，`noscript` 内容会被解析成真实节点，其中的 `<style>` 随容器 clone 后生效；整页加载按脚本已启用解析，不受影响），再同步 body 的 `has-hero` / `has-post-hero`、`meta[name=description]`、`meta[name=robots]`、`link[rel=canonical]`、OG / Twitter / article 元信息、`#inaline-jsonld`、搜索浮层 `--search-cover` |
| `page:view` | 依次调用 `inalineInit` → `inalinePageInit` → `inalineCommentInit` → `inalineWalineStatsInit` → `inalineSearchInit`；每个模块独立 try/catch，单个失败不中断导航 |
| `visit:end` | 焦点移到新的 `#swup-main main`（`preventScroll`），并把新标题写入 `[data-swup-announcer]`（`aria-live="polite"`） |

**滚动与锚点**

- `@swup/scroll-plugin` 负责前进复位与跨页 hash；后退 / 前进不强制复位，保留浏览器原生滚动恢复。`betweenPages: false` 让切换后的复位瞬时完成，页内锚点仍平滑。
- 插件 `offset` 回调读取目标元素的 `scroll-margin-top/left`，与 fixed Header 的让位规则共用 CSS 这一处来源。
- `linkSelector` 只接管站内绝对 / 根相对链接，`href="#..."` 留给浏览器原生平滑滚动；`/index.json`、`/index.xml`、`/sitemap.xml`、静态资源、外链、下载、新标签页由 `ignoreVisit` 排除。
- 评论深链接 `#comment-<id>` 在评论异步渲染完成前可能找不到目标；`comment.js` 的初始加载逻辑会在渲染后补一次定位。

**预加载与进度条**

- `@swup/preload-plugin`：悬停 / 触摸 / 键盘聚焦时预取，最多 5 个并发；尊重 `ignoreVisit`，不会预取 RSS / 索引 / 静态资源。
- `@swup/progress-plugin`：`delay: 150`、`transition: 200`；外观由 `_transition.scss` 覆盖为 2px 主题色条，`--z-progress: 120`（高于 Header / 下拉，低于搜索 / 抽屉 / 图片预览）。`prefers-reduced-motion` 下取消进度条过渡。
- 右上角进度圈：body 级常驻元素 `.page-progress-spinner`（`data-swup-spinner`），20px（`space-5 − space-1`）纯圆环，无内部填充 / 阴影，`right: space-4`，用 `top: calc((header-height − size) / 2)` 在标题栏高度内垂直居中；主题色顶弧旋转 0.8s。`visit:start` 延迟 150ms 显示，`page:view` / `visit:end` / `visit:fail` / `visit:abort` 隐藏；连续导航时保持显示不闪烁。`prefers-reduced-motion` 下保留静态圆环、停止旋转。

**兜底**

- vendor 加载失败时 `swup-init.js` 直接退出，站内链接回退为整页导航；页面模块仍然全局加载并自启，功能不受影响。
- 完全禁用 JavaScript 时所有链接按原生方式整页跳转，内容完整可见。

---

## 6. Header 设计规格 ✅

### 6.1 整体布局

- 固定顶部：`position: fixed`，高度 `--header-height`（56px），`z-index: var(--z-header)`。
  用 `fixed` 而非 `sticky`，整页背景（首页 / 分类 / 标签词条页）和首页 Hero 才能从 `y=0` 铺满并钻到 Header 底下。
- 背景 `--header-bg` + `backdrop-filter: blur(--header-blur)`；用 `--shadow-header` 分层，不用分割线。
- 内部三栏 Grid：`grid-template-columns: 1fr auto 1fr`，容器 `--container-width`，左右内边距 `--space-5`（`≤560px` 收为 10px，见 §6.9）。中间导航绝对居中，不因左右宽度不等而偏移。
- 左 / 中 / 右三组显式 `grid-column: 1 / 2 / 3`：移动端中部导航 `display: none` 后，栅格自动排布不会把右操作区挤到第 2 列，两个按钮仍贴最右。
- 进场：`.header-inner` 从上方 8px 淡入落位，`--duration-reveal`（§5.3）；`prefers-reduced-motion` 下直接显示。
- 滚动态：滚动超过 8px 加 `.is-scrolled`，阴影升为 `--shadow-md`。
- 显隐：向下滚动且离开顶部安全区（Header 高度 + 24px）后加 `.is-hidden`（`translateY(-100%)`）收起；向上滚动立即展开；顶部安全区内恒展开；键盘焦点进入 Header 时强制展开。位移小于 8px 不判定方向。

### 6.2 左侧 Logo

- 纯文字 `site.Title`，链接首页，`--font-heading`，`1.5rem`。
- 常驻态无悬停变化（必须写 `.site-logo:hover` 压回 `--header-fg`，理由见 §2.2）。
- 首页顶部态例外：静止 `--color-over-hero-soft`，悬停 `--color-over-hero`。

### 6.3 中部导航

结构：`<ul class="nav-list">` → `.nav-item` → `.nav-link` → `.nav-label`（图标 + 文字 + 可选箭头）。

| 项 | 规格 |
| --- | --- |
| 默认态 | 图标与文字均为 `--header-fg`，无下划线 |
| 悬停 | 图标与文字变 `--color-primary` |
| 下划线 | 3px 圆角胶囊，挂在 `.nav-label` 上，从左向右以 `width` 生长，`--duration-base` |
| 下划线位置 | 文字下方 6px（`bottom: -6px`），宽度恒等于内容宽度（含箭头，不含内边距） |
| 选中态 | 与未选中完全一致，不做高亮 |
| 图标 | 顶级与下拉图标 0.875rem；顶级展开箭头 0.875rem；下拉内箭头 0.5625rem（FA 字形比 MDI 满，整体小一档） |

### 6.4 二级与多级菜单

| 项 | 规格 |
| --- | --- |
| 触发 | 鼠标悬停展开 / 移出收起；`:focus-within` 支持键盘操作 |
| 定位 | 二级相对 `.nav-item` 顶部居中（`top: 100%`）；三级及以下挂父项右侧（`left: 100%`） |
| 面板 | `--header-bg` + `blur(--header-blur)`，`--radius-md`，`--shadow-dropdown`，无描边，最小宽度 112px，内边距 `--space-1` |
| 动画 | 二级：`opacity` + `translateY(8px → 0)`；三级：`translateX(8px → 0)`；`--duration-base` |
| 子项 | 内边距 `--space-2 --space-3`；悬停实心填充 `--color-primary` + `--color-on-primary`，填充由 `::before` 从 `scale(.3)` 生长到 `scale(1)` |
| 子项发光 | 无。不加内高光 / 文字辉光 / 外光晕，避免溢出面板 |
| 展开指示 | 二级箭头旋转 180°，三级箭头旋转 90° |

### 6.5 导航配置

导航全部来自 `hugo.yaml` 的标准菜单 `menu.main`，模板不硬编码：`header.html` 遍历 `site.Menus.main`，`nav-item.html` 递归渲染 `.Children`。

```yaml
menu:
  main:
    - name: "首页"
      pageRef: "/"
      weight: 10
      params:
        icon: "fa-solid fa-house"
    - name: "更多"              # 有子项、无 pageRef → 渲染为 <button>
      identifier: "more"
      weight: 50
      params:
        icon: "fa-solid fa-ellipsis"
    - name: "归档"
      pageRef: "/archives/"
      parent: "more"
      weight: 10
      params:
        icon: "fa-solid fa-box-archive"
```

- 同级按 `weight` 升序，`weight` 相同再按名称；渲染顺序由 Hugo 的标准菜单排序决定。
- 层级用 `parent` 指向父项的 `identifier`；`site.Menus.main` 只返回顶级项，子项通过 `.Children` 递归展开。
- `pageRef` 由 Hugo 解析为真实链接（`MenuEntry.URL`）；外链直接写 `url`。
- 图标放在 `params.icon`，模板通过 `.Params.icon` 读取；填 Font Awesome 类名。
- 有子项且无 URL 的节点渲染为纯触发按钮；有 URL 的渲染为链接。
- 顶级项用 `.nav-item` + `.nav-dropdown`；更深层级用 `.nav-dropdown-item--has-children` + `.nav-submenu`。

### 6.6 右侧操作区

两个纯图标按钮（`.action-btn`，36×36，`--radius-sm`）：

| 按钮 | 图标 | 行为 |
| --- | --- | --- |
| 主题切换 | 亮色 `fa-moon` / 暗色 `fa-sun` | 切换 `data-theme` 并写入 `localStorage` |
| 搜索 | `fa-magnifying-glass` | 打开全屏搜索浮层（§7.15）：初态居中，聚焦上移，输入后 Fuse.js 搜索并展示结果；⌘ / Ctrl K 直接聚焦输入框，Esc 关闭 |

- 按钮内图标 `0.875rem`（FA 字形比 MDI 满，整体收一档）。
- 主题图标纯 CSS 切换：`.icon-when-light` / `.icon-when-dark` 按 `data-theme` 显隐。
- 悬停：`::before` 由中心生长出主题色实心填充，图标转白；不加发光、内高光与外光晕。
- `prefers-reduced-motion` 下取消生长过渡，填充直接显示。

### 6.7 带顶部大图的页面顶部态

首页、带顶部大图的文章页、自定义 hero 页、归档页、分类 / 标签索引页与搜索页未滚动时，Header 完全让位给封面图；滚动后自动恢复常驻样式。

| 属性 | 顶部态（未滚动） | 滚动后 / 无封面内页 |
| --- | --- | --- |
| 背景 | `transparent` | `--header-bg` |
| 毛玻璃 | 关闭 | `blur(--header-blur)` |
| 阴影 | 无 | `--shadow-header`（滚动后 `--shadow-md`） |
| 前景 | `--color-over-hero-soft` | `--color-text` |
| Logo 悬停 | `--color-over-hero` | 无变化 |
| 导航项悬停 | `--color-over-hero`，下划线仍为主题色 | `--color-primary` |
| 图标按钮悬停 | 主题色填充 + 白图标 + 辉光 | 同左 |

由 `body.has-hero`（首页）与 `body.has-post-hero`（文章页 / 自定义 hero 页 / 归档页 / 分类标签索引页 / 搜索页）限定，两者均由 `baseof.html` 添加；滚动后 `.is-scrolled` 生效，`:not()` 失配即还原。

### 6.8 Header JS

`main.js` 中两个模块，均幂等：

1. `initThemeToggle()`：点击 `.theme-toggle` 切换 `data-theme` 并持久化。
2. `initHeaderScroll()`：`scroll > 8px` 时加 `.is-scrolled`；按滚动方向切换 `.is-hidden`；焦点在 Header 内时不收起。

搜索按钮的开合在独立 `search.js` 里（§7.15），不塞进 Header 模块：它还要处理全屏焦点锁、Esc / ⌘K 与 body 滚动锁。

### 6.9 移动端标题栏与抽屉菜单 ✅

`≤768px` 隐藏中部导航与桌面下拉，Logo 左侧出现菜单按钮；`≥769px` 抽屉整棵 DOM `display:none`，桌面 Header 保持 §6.1–§6.6 的规格不变。

| 项 | 规格 |
| --- | --- |
| 断点 | `max-width: 768px`：`.site-nav` 隐藏、`.menu-toggle` 显示；`min-width: 769px`：`.mobile-menu-root` 不渲染 |
| 左右留白 | `≤560px`：`.header-inner` 左右内边距从 `--space-5` 收到 10px，比正文容器（`--space-4`）更贴边，Logo 与右侧按钮随之贴近屏幕边缘 |
| 菜单按钮 | `.action-btn.menu-toggle`（36×36），`fa-bars`；`aria-label`、`aria-controls="mobile-menu"`、`aria-expanded`、`aria-haspopup="dialog"` |
| 遮罩 | 全屏 fixed，`--menu-overlay` + `blur(--menu-overlay-blur)`；`z-index: --z-menu-overlay`；点击关闭，`touch-action: none` 阻止背景橡皮筋滚动 |
| 抽屉 | 左侧 fixed，宽 `80vw`、上限 300px，高 `100dvh`，底色 `--color-elevated`，`--shadow-dropdown`，`z-index: --z-menu`；`translateX(-100%) → 0`，`--duration-base` |
| 关闭 | 右上角 X（36×36）+ 遮罩 + Esc；关闭后焦点回到打开前的元素 |
| 滚动锁 | `body.is-menu-open { overflow: hidden; }`；抽屉头（博主信息 + 选项卡）固定，只有列表区滚动，`overscroll-behavior: contain` |
| 内容 | 博主信息（复用 `sidebar-profile.html`，在抽屉里去掉卡片底色 / 阴影 / 圆角，只留底部分隔线）+「页面 / 分类」选项卡；标签、最新文章、近期评论暂不进入抽屉，留给后续移动端两栏合一方案 |
| 页面 tab | `menu.main` 递归；有子项的节点为可展开按钮，选中分支默认展开；当前项 `.is-active` + `aria-current="page"`，父级同步高亮 |
| 分类 tab | `site.Taxonomies.categories.ByCount` 全量渲染（抽屉可滚动）；当前词条页，或文章 front matter 的 `categories` 命中词条时选中。每条与页面 tab 同款卡片行（顶级列表不缩进）：图标 + 名称 + 文章数；图标取词条 `_index.md` 的 `icon`，缺省 `fa-regular fa-folder` |
| 选项卡 | `role=tablist / tab / tabpanel`，`aria-selected` 与 `tabindex` 同步；左右方向键切换；切换只切 `hidden`，焦点留在 tab 上 |
| 折叠 | 子菜单用 `grid-template-rows: 0fr → 1fr` 展开 / 收起；收起时加 `inert`，展开时撤销，隐藏链接不进入 Tab 与读屏树 |
| 焦点 | 打开后焦点落在关闭按钮；Tab / Shift+Tab 在抽屉内循环；`inert` + `aria-hidden` 随开合同步 |
| 动效降级 | `prefers-reduced-motion` 下抽屉、遮罩、选项卡、链接与折叠动画全部关闭 |
| JS | `main.js` 的 `initMobileMenu()`；`data-mobile-menu` + `dataset.mobileMenuBound` 幂等；`matchMedia('(min-width: 769px)')` 跨断点自动收起，避免遮罩 / 滚动锁残留 |

---

## 7. 首页

首页自上而下：整页固定背景 → Hero（作者徽章 + 一言卡片 + 下滚箭头）→ 两栏内容（文章列表顶部的轮播图 + 文章列表 + 右侧栏）→ 页脚。轮播图只在第一页渲染（§7.10）。
`params.description` 不在页面渲染，只作为 `<meta name="description">` 的来源。

### 7.1 首页 / 词条页整页背景 ✅

整页背景不是某一个 Hero 的背景，而是**整个页面**的固定背景：从首屏一直铺到页脚，滚动时图像不动。首页与分类 / 标签词条页（§7.12）使用同一套图层；文章页不铺整页背景，记得住的封面只在页脚出现（见下表「封面记忆」）。

| 项 | 规格 |
| --- | --- |
| 使用页面 | 首页（`data-page-bg="home"`）与分类 / 标签词条页（§7.12，`data-page-bg="term"`）；后者不参与首页封面记忆 |
| 容器 | `.page-bg`：`position: fixed`，`top/left/right: 0`，`height: 100vh` + `100lvh`，`z-index: -1`，`pointer-events: none`，底色 `--color-bg` |
| 图层 | 每张封面一个 `.page-bg-layer`（`position: absolute; inset: 0`），`background-size: cover`、`center`、`no-repeat`；`opacity: 0`，`.is-active` 时 `1`；每层带 `data-cover`（`RelPermalink`），供记忆 / 还原 |
| 切换 | JS 挪 `.is-active`，`opacity` 600ms 交叉淡入；`prefers-reduced-motion` 下直接换 |
| 遮罩 | `.page-bg::after` 铺满，背景 `--page-scrim`；亮色透明，暗色 42% 黑 |
| 配置 | `params.hero.covers`：assets 路径列表；未配置 / 全部解析失败回退内置 `images/cover/cover1.jpg` |
| 初始图 | `params.hero.initial_cover`：封面路径 → 固定从它开始；`random` → 每次随机；留空 → 第一张 |
| 兜底 | `random` 时模板先做一次构建期随机（无 JS 兜底），`home.js` 在每次载入时重摇 |
| 切换按钮 | 卡片左下角左右箭头，仅当封面多于一张时渲染 |
| 封面记忆 | `main.js` 只在首页把当前激活封面的 `data-cover` 写入 localStorage（键 `inaline-page-bg`，含随机初始图与箭头切换）；分类 / 标签词条页的 `data-page-bg="term"` 只读不写，有记录时还原一次背景，避免覆盖首页选择。文章页 / 自定义页 / 归档页 / 搜索页 / 动态页不渲染 `.page-bg`，`body` 保持 `--color-bg` 灰底；页脚输出 `data-footer-covers`，`main.js` 读回记录、校验其属于封面池后写入 `--footer-cover` 并加 `has-cover-bg`，未记录 / 失效时退回封面池第一张（页脚外观见 §7.9 / §10） |

**硬约束**：

- `.page-bg` 必须位于 body 的第一个内容区域 `#swup-page-bg` 内。它靠负 `z-index` 落在画布之上、内容之下；包装层必须是普通静态 div，不能带 `transform` / `filter` / `opacity` / `isolation` / `contain` / `z-index`，中间也不能隔这类祖先。Progress 进度条运行时会 `body.prepend()`，因此不再要求字面上的 first child（§5.5）。
- 带整页背景的页面（首页 / 分类 / 标签词条页）`body.has-hero` 必须透明，否则常规流背景会把负层级图层整块盖掉。
- 背景图 URL 由模板写进内联 `style`，不写进 SCSS：Hugo 不改写 SCSS 的 `url()`，而样式表会被指纹化。
- `height` 取 `100lvh` 而非 `inset: 0`：避免 iOS 地址栏收放时盒子重排、`cover` 重新取景导致图片跳动。

### 7.2 底部跳动箭头 ✅

| 项 | 规格 |
| --- | --- |
| 位置 | `left: 50%; bottom: --space-6`，48×48，图标 `fa-chevron-down` @ `1.75rem` |
| 颜色 | `--color-over-hero`，静态填充 |
| 动画 | `hero-arrow-bounce` 2s 无限循环，`translateY(0 → 12px)` 与 `opacity` 同步 |
| 进场 | 图标 `hero-arrow-in` 淡入 `--duration-reveal`，延迟 260ms；不打断跳动 |
| 缓动 | 逐帧声明：下行 `cubic-bezier(.55,.55,.75,1)`，回程 `cubic-bezier(.25,0,.45,.45)`（下行的镜像） |
| 透明度 | 最高点 `1`，最低点 `.7` |
| 层级 | `z-index: 1`，在压暗遮罩之上 |
| 可读性 | `filter: drop-shadow(0 2px 6px rgba(0,0,0,.35))` |
| 悬停 | 无反馈，`:hover` / `:focus` 显式锁回白色 |
| 行为 | `<a href="#home-content">`，CSS 平滑滚动到文章列表 |

- `@keyframes` 每帧都必须带 `translateX(-50%)`，否则动画接管 `transform` 后箭头会丢掉居中。
- 页面锚点统一由 `html { scroll-behavior: smooth }` 接管，`reduced-motion` 下回退 `auto`。
- `#home-content` 设 `scroll-margin-top: calc(--header-height + --space-4)`，避免落点被 fixed Header 盖住。

### 7.3 Header 顶部态 ✅

见 §6.7。

### 7.4 首页布局 ✅

- `.main` 补 `padding-top: calc(--header-height + --space-6)`，因为 Header 是 fixed。
- 首页 `<main>` 加 `.main--home`，`padding-top: 0`，Hero 铺满首屏。
- Hero 之后的内容由 `.hero + .container` 补回 `--space-6` 间距。
- 首屏内容锚点 `#home-content` 指向文章列表容器。

### 7.5 Hero 中央一言卡片 ✅

结构：`.hero-stage`（`position: absolute; inset: 0` 的 flex 列）同时承载作者徽章与一言卡片，整组垂直居中。

| 项 | 规格 |
| --- | --- |
| 配置 | `params.hero.hitokoto`：字符串列表；不配置则整张卡片不渲染 |
| 进场 | 淡入 + 上移 24px，`--duration-reveal`，延迟 140ms；打字机顺延到 1100ms 后开打（§5.3） |
| 尺寸 | 桌面：`width: max-content`，`min-width: 680px`，`max-width: 75vw`；`min-height: 140px`；内边距 `--space-8` 上下、`--space-8 + --space-4` 左右。`≤768px`：固定 `90vw`、上限 420px、`min-width: 0`、`min-height: 150px`，内边距上 48 / 左右 40 / 下 32 |
| 外观 | `background: --hero-card-bg` + `backdrop-filter: blur(--hero-card-blur)`；`--radius-xl`；无描边、无投影 |
| 引号 | 桌面：左上 / 右下各一个，同一 SVG 旋转 180°，`2rem`，`--color-over-hero` @ `opacity: .35`，内缩 `--space-5`。`≤768px`：缩为 `1.5rem`，内缩 12px |
| 移动端 | `≤768px` 卡片不再随打字伸缩；正文 `1.125rem / 1.8`；背景切换按钮从左下移到卡片右上角，32×32 |
| 文字 | `--color-over-hero`，`1.25rem / 1.9`，居中，带暗色投影兜底 |
| 光标 | 2px 竖条，`1.1em` 高，`steps(2, jump-none)` 方波闪烁；打字 / 删除期间常亮 |
| 时序 | 打字 110ms/字（中文标点后 +260ms）→ 停留 2800ms → 删除 45ms/字 → 500ms 后下一条 |
| 随机 | 首条固定为配置第一条；之后随机且不与当前条重复；只有一条时打完停住 |
| 暂停 | 鼠标悬停或键盘焦点（`:focus-visible`）在卡片内时暂停；移开 / 失焦按剩余时间续上 |
| 降级 | 无 JS：静态渲染第一条；`reduced-motion`：静态展示随机一条，光标隐藏 |
| 切换按钮 | 卡片左下角左右箭头（24×24，`opacity: .55` → 悬停 1），仅多于一张封面时渲染 |

- 桌面端卡片尺寸完全跟随可见文字，不预留整句宽高：打字时宽度增长，到 `75vw` 封顶后折行，高度由内容撑高；`≤768px` 改为固定 `90vw` 卡片，避免窄屏上一边打字一边裁切。
- 卡片内的角落引号、切换按钮均为绝对定位，不进 flex 流，不参与卡片尺寸计算。

### 7.6 博主头像与名称 ✅

| 项 | 规格 |
| --- | --- |
| 位置 | `.hero-profile` 是 `.hero-stage` 的第一个子项，与卡片间距 `--space-5`；整组（徽章 + 卡片）垂直居中 |
| 进场 | 淡入 + 上移 24px，`--duration-reveal`，延迟 60ms，比卡片早半步落位（§5.3） |
| 块高 | `height: --hero-avatar-size`（72px），钉住外接框，避免名称行盒的留白把整组压低 |
| 配置 | `params.hero.avatar`：网络 URL 原样引用；本地 assets 路径走 `resources.Get`；留空则整块不渲染（名称也不渲染） |
| 头像 | `--hero-avatar-size` 圆形，`object-fit: cover`，2px 半透明白圈；悬停顺时针转一圈，移出逆时针转回（`transition` 500ms，`reduced-motion` 下不转） |
| 名称 | `params.author`，`3.5rem`，字重 500，字距 `.02em`，`--color-over-hero` |
| 名称发光 | 暗色投影兜底 + `--glow-name` 双层白色辉光（近层收边、远层弥散） |
| 移动端 | `≤768px`：`--hero-avatar-size` 覆写为 56px，名称 `clamp(1.625rem, 8vw, 2rem)`，徽章内间距 `--space-3`，徽章与卡片间距 `--space-4` |

### 7.7 文章卡片与分页 ✅

首页、分区页、分类 / 标签词条页共用一套卡片；动态页使用自己的动态卡（§7.14）。

| 项 | 规格 |
| --- | --- |
| 模板 | `post-card.html`（`page` + `index`）、`pager.html`（`paginator`）、`cover-pool.html` |
| 布局 | 左图右文；奇数条图在左、偶数条图在右（`.post-card--flip` → `row-reverse`）；图文间距 `--space-5` |
| 窄屏布局 | `≤768px`：卡片改上下排（封面在上、文字在下），封面宽 100%、`aspect-ratio: 3 / 2`，取消斜切与交替方向；卡片 `gap` 归零，图文间距只由文字列的上内边距 `--space-4` 承担。首页 / 分区页 / 词条页与搜索结果共用这一套 |
| 列表外边距 | `≤560px`：`.container.layout--sidebar-flow`（首页 / 分区 / 词条 / 索引 / 搜索 / 归档 / 动态 / 自定义 plain）左右留白从 `--space-5` 收到 `--space-4`，文章卡、轮播图与下方侧栏卡一起变宽；卡片之间的纵向间距仍为 `--space-5` |
| 卡面 | `--color-elevated` + `--shadow-sm` + `--radius-lg`，`overflow: hidden`，无整卡内边距 |
| 悬停 | 卡片 `--shadow-md` + `translateY(-2px) scale(1.01)`；封面只在封面自身悬停时 `scale(1.04)`；`reduced-motion` 下撤掉位移 / 缩放，保留颜色与阴影 |
| 封面 | 宽 300px，`aspect-ratio: 3 / 2` 作为下限，`align-self: stretch` 撑满卡片全高，`object-fit: cover`；外层 `clip-path` 斜切一角 |
| 斜切 | 非交替卡切右上（`polygon(0 0, 92% 0, 100% 100%, 0 100%)`），交替卡镜像切左上；斜切挂在封面层而非 `<img>`，悬停放大时斜边不动 |
| 元信息 | 四项一排、排在标题上方：发布时间 / 阅读时长 / 阅读量 / 评论量；文字 `0.875rem`、图标 `0.8125rem`，`--color-text-muted`，项间距 `--space-4` |
| 阅读时长 | `countrunes(replaceRE "\s+" "" (plainify .Content)) ÷ 400`，向上取整，下限 1 分钟；不用 Hugo 的 `.ReadingTime`（按空格切词，中文失真） |
| 统计数据 | 阅读量 / 评论量由 `waline-stats.js` 按卡片的 `data-post-path` 批量回填（Waline Counter 阅读量 + 评论数接口，§7.11）；Waline 未配置或无 JS 时保持 `—`。卡片属文章列表，数字只加千分位逗号，不折成 k / M |
| 标题 | `1.5rem`；悬停变 `--color-primary` |
| 摘要 | `or .Description .Summary` → `plainify` + `truncate 120`，CSS `line-clamp: 2` |
| 封面配置 | front matter `cover`：网络 URL 或 assets 路径；未配置则从封面池按 `index` 轮换 |
| 可点区 | 整卡可点：标题与封面仍是真链接（封面链接 `tabindex="-1"` + `aria-hidden="true"`，标题链接的视觉重复）；卡片其余区域由 `data-card-href` + 点击监听跳转 |
| 整卡点击 | 不铺覆盖层：覆盖层会接走全部指针事件，标题与摘要无法选中 / 复制。点击监听放过拖选文字后的那次 click，卡片文字保持可选中；带修饰键的点击不接管，新标签页走标题链接 |
| 置顶角标 | `pinned: true` → 圆角标签 + `fa-thumbs-up` + "置顶"；贴封面外侧上角（交替卡镜像），`pointer-events: none`；`--badge-*` 亮色白底深字、暗色深底浅字 |
| 置顶排序 | 首页与分类 / 标签词条页：`pinned: true` 的文章整体排到最前，置顶组内与其余文章都按日期倒序；由 `sort-posts.html` 统一组装。归档页、分区页、侧栏「最新文章」、动态页与搜索不置顶 |
| 分页 | 按 `pagination.pagerSize`（10）；左右箭头 + `1 2 3` 页码；页数多时只显示首尾页与当前页前后各一页，中间用 `…` 收拢；总数不超过一页时不渲染 |
| 分页边界 | 首页不渲染上一页箭头，末页不渲染下一页箭头（不做置灰态） |
| 分页悬停 | 仅可点链接改变文字颜色，不改变背景色；当前页无悬停反馈 |

### 7.8 两栏布局与右侧栏 ✅

| 项 | 规格 |
| --- | --- |
| 骨架 | `.container.container--wide.layout`：容器定宽居中，`.layout` 提供栅格；主栏 `.layout-main`，侧栏 `.sidebar` 平级 |
| 栅格 | `grid-template-columns: minmax(0, 1fr) var(--sidebar-width)`，间距 `--space-5`，`align-items: start` |
| 宽度 | 容器 1200（含左右内边距各 24）→ 内容 1152；侧栏 280，主栏 848 |
| 断点 | `max-width: 1080px`：转单列并 `display: none` 侧栏，不做"侧栏变窄"的中间态 |
| 移动端 | `≤768px`：带侧栏的页面（`.layout--sidebar-flow`：首页 / 分区 / 词条 / 索引 / 搜索 / 归档 / 动态 / 自定义 plain）把侧栏接到主内容后面作为单列第二段；博主卡与分类卡改由 §6.9 抽屉承接并在此隐藏，只保留最新文章 / 近期评论 / 标签。文章页与自定义 hero 页的目录吸顶组暂不参与；769–1080px 仍撤掉侧栏，是后续断点调整的范围 |
| 侧栏 | 纵向 flex，间距 `--space-5`；占位卡 `.sidebar-card` 与文章卡片同语言（`--color-elevated` + `--shadow-sm` + `--radius-lg`，`min-height: 120px`） |
| 已实现组件 | 博主信息卡 `sidebar-profile.html`、目录 `sidebar-toc.html`（文章页与自定义 hero 页，与最新文章同组，排在博主卡之后，见 §8.5 / §10）、最新文章 `sidebar-latest.html`、近期评论 `sidebar-comments.html`、分类 `sidebar-categories.html`、标签 `sidebar-tags.html`；文章页 / 自定义 hero 页侧栏为「博主卡 +（目录 + 最新文章）吸顶组」，自定义 plain 页、词条 / 索引页与列表页用通用侧栏 |
| 待实现组件 | 公告（占一张 `.sidebar-card`，带独立 `enable` 开关） |

**博主信息卡**：

- 配置 `params.sidebar.profile`：`enable`、`avatar`（留空沿用 `hero.avatar`）、`name`（留空取 `params.author`）、`socials`。
- 头像 96px 圆形居中；名称 `1.125rem`、字重 500；整卡文字居中。
- 三项数据等宽排列：文章数（`posts` 分区常规页数量）、字数（各篇 `.WordCount` 求和）、评论数（全站已通过评论总数，由 `waline-stats.js` 回填 `data-sidebar-stat="comments"`；无 Waline 时保持 `--`）。
- 三项数字共用一套汇总格式（`format-number.html`；JS 侧 `formatCompact` 同规则）：小于 10000 按千分位逗号显示（123 / 1,451 / 9,998），10000–999999 折成截断两位小数的 `k`（15,340–15,349 都是 `15.34k`，不四舍五入），1,000,000 起折成 `M`（1.23M）。
- 联系方式按配置顺序渲染：`rss / email / wechat / bilibili / github / qq`，32px 圆形按钮，默认品牌色图标，悬停品牌色铺满 + 图标转白 + 上浮 2px，按下回压。
- 有 `url` 的生成链接（站内路径过 `relURL`，外链新标签页）；有 `copy` 的生成复制按钮，复制成功弹"已复制"气泡；两者都没有的条目跳过。
- GitHub 品牌色在暗色下翻白，图标前景取 `--color-elevated` 保证可见。

**最新文章卡**：

- 配置 `params.sidebar.latest`：`enable`、`title`（默认"最新文章"）、`count`（默认 5）。
- 数据取 `posts` 分区常规页，按发布日期倒序取前 `count` 篇；无文章时整卡不渲染。
- 标题行：`fa-regular fa-clock` 图标（与标题同色，`1.0625rem`）+ 文案，`1rem / 500`。
- 列表每条整行一个链接：左侧 60×60（1:1 居中裁切）缩略图，右侧标题（最多两行）与日期；图与文字块在行内垂直居中，列表项间距 `--space-4`。
- 缩略图与文章卡片共用 `post-cover.html`：优先 front matter 的 `cover`，未配置则从封面池按序号轮换。
- 悬停：整行标题转主题色，缩略图 `scale(1.04)`（外层圆角裁切）；`reduced-motion` 下取消缩放。
- 文章页 / 自定义 hero 页：与目录同处一个吸顶组、排在目录之后；整组吸顶到本卡底部与左侧正文卡片底部平齐后，随页面滚走（§8.5 / §10）。

**近期评论卡**：

- 配置 `params.sidebar.comments`：`enable`、`title`（默认"近期评论"）、`count`（默认 5）。
- 数据来自 Waline 的 `type=recent` 接口，由 `waline-stats.js` 请求后渲染（§7.11）；模板只输出卡片骨架与 `data-sidebar-comments` / `data-sidebar-comments-count`，Waline 未配置 server 或 `enable: false` 时整卡不渲染。
- 标题行：`fa-regular fa-comment` 图标（与标题同色，`1.0625rem`）+ 文案，规格同最新文章卡。
- 列表每条间距 `--space-4`。每条为整行链接（没有可用文章地址时退化为静态条目）：左侧 32px 圆形头像，图片 `object-fit: cover` 裁圆，缺省以名字首字作占位；链接指向评论所在文章并带 `#comment-<顶层评论 id>` 锚点（回复挂到其顶层评论）。
- 右侧上排：用户名（`0.8125rem / 500`，靠左，超长省略）与相对时间（`0.75rem`，`--color-text-muted`，靠右）；下排正文 `0.75rem`、最多两行。正文从 Waline 返回的 HTML 取纯文本，只有图片时显示 `[表情]`。
- 相对时间由 `waline-stats.js` 按 Waline 的 `time` 现算，规则同 `relative-time.html`：1 分钟内"刚刚"，之后依次"N 分钟前 / N 小时前 / N 天前"，超过 7 天显示 `2006年1月2日`；`<time datetime>` 输出绝对时间，页面停留时每分钟重算一次。
- 加载中显示"评论加载中…"；无评论显示空态文案；请求失败显示"评论加载失败"。无 JS 时显示 `<noscript>` 提示。
- 悬停整行链接时用户名转主题色，时间与正文保持弱化。

**分类卡**：

- 配置 `params.sidebar.categories`：`enable`、`title`（默认"分类"）、`count`（默认 8）。
- 数据取 `site.Taxonomies.categories`，按文章数降序取前 `count` 项；没有分类时整卡不渲染。
- 标题行：`fa-regular fa-folder-open` 图标 + 文案，规格同最新文章卡。
- 列表每条为整行链接：分类图标（取词条 `_index.md` 的 `icon`，缺省 `fa-regular fa-folder`，`0.8125rem`）作行首，分类名（`0.875rem`，`flex: 1`，超长省略）跟随其后，文章数（`0.75rem`，`--color-text-muted`，等宽数字）贴行尾。
- 行内边距 `--space-1 --space-2`、圆角 `--radius-sm`；列表左右各外扩 `--space-2`，悬停的 `--color-bg` 浅底能贴到卡片内边距边缘，文字仍与标题对齐。
- 悬停：行底铺 `--color-bg`，分类名与图标转主题色；`reduced-motion` 下取消过渡。

**标签卡**：

- 配置 `params.sidebar.tags`：`enable`、`title`（默认"标签"）、`count`（默认 20）。
- 数据取 `site.Taxonomies.tags`，按文章数降序取前 `count` 项；没有标签时整卡不渲染。
- 标题行：`fa-solid fa-tags` 图标 + 文案，规格同最新文章卡。
- 标签为可换行的胶囊：`flex-wrap`、间距 `--space-2`，圆角 `999px`，底色 `--color-bg`，标签名 `0.75rem` `--color-text-muted`，文章数 `0.6875rem`、`opacity: .7`。
- 悬停：整颗胶囊铺主题色 `--color-primary`，文字转 `--color-on-primary`；`reduced-motion` 下取消过渡。
- 超长标签名在胶囊内省略，不撑破卡片。

### 7.9 页脚 ✅

深色毛玻璃条：`--footer-scrim` + `backdrop-filter: blur(--footer-blur) saturate(1.08)`，白字 `--color-over-hero-soft`，`0.875rem / 1.6`，居中，上下 `--space-6`。它是全站唯一不随主题翻色的深色块。404 页面例外：页脚加 `.site-footer--plain`，不铺遮罩 / 毛玻璃，回到页面底色与正文配色（§7.16）。

首页页脚压在整页背景图上。文章页、自定义页（hero / plain）、归档页、分类 / 标签索引页、搜索页与动态页（列表 / 详情）页脚由 `main.js` 把首页上次展示的封面写进 `--footer-cover`：`.has-cover-bg` 状态用 `linear-gradient(var(--footer-scrim), var(--footer-scrim))` 盖在图上（`background-size: cover`、居中、不重复），并取消无意义的毛玻璃；没有记录 / JS 不可用时退回普通深色玻璃。其余内页的页脚压在页面底色上（§7.1）。

六行自上而下全部可选，任一行留空 / 关闭即不渲染：

1. **备案号**：`footer.filings[]`，`text` 为空跳过；有 `url` 自动生成链接。
2. **Powered by**：`footer.powered_by` 开关，链接 Hugo 与主题仓库。
3. **访客统计**：`footer.stats` 开关，今日访客 / 今日访问 / 累计访客 / 累计访问，由 `waline-stats.js` 回填 `data-footer-stat`；Waline 未配置或无 JS 时保持 `--`。四个数字都存在 Waline 的 Counter 表里（只有 `time` 列可靠持久化），用特殊路径区分站点累计 / 今日与访问 / 访客；访客数按 localStorage 标记近似去重，详见 §7.11。
4. **运行时长**：`footer.since`（RFC 3339），模板构建时先算初值，`main.js` 之后每秒按 `Date.now()` 重算（后台节流也不会走慢）。
5. **底部链接**：`footer.links[]`，默认 RSS 与 Sitemap；站内路径过 `relURL`，外链新标签页 + `rel="noopener"`。
6. **版权**：`Copyright {copyright_since}-{今年} {site.Title}. All Rights Reserved.`；起始年与今年相同或未配置时只显示今年。

分隔符 `|` 使用 `.footer-sep`（`opacity: .45`），链接与数字取主题色，悬停转纯白。

### 7.10 首页轮播图 ✅

位于首页文章列表顶部，仅 `Paginator.PageNumber == 1` 渲染；分区页 / 标签页不出现。

| 项 | 规格 |
| --- | --- |
| 配置 | `params.carousel`：`enable`、`autoplay`、`interval`、`items` |
| 条目引用 | `slug`：查找 `posts` 下文章，自动取标题 / 摘要 / 日期 / 封面 / 链接 |
| 条目手动 | `title` / `summary` / `date` / `image` / `url`，可与 `slug` 混排 |
| 图片 | `image` 支持网络 URL 与 assets 路径；未配 / 解析失败回退封面池（与文章卡片同池） |
| 卡片 | 统一为整图背景：图片铺满，底部线性渐变压暗，日期 / 标题 / 摘要压在底部；标题为链接时悬停加下划线 |
| 点击 | 有 `url` 的条目整卡可点（`data-card-href` + 点击监听）；指示器与标题链接保留原生行为，拖选文字不跳转 |
| 尺寸 | 与主栏同宽，显式 `width: 100%`（避免 `aspect-ratio` + `max-height` 在部分浏览器反推宽度撑出容器）；桌面高度取 `--carousel-height`（270px，与侧栏 profile 卡等高，首行底边对齐）；`≤1080px` 侧栏隐藏后恢复 `aspect-ratio: 3 / 1` + `min-height: 220px`；`≤768px` 改 `aspect-ratio: 16 / 9`，高度 220–280px；`--radius-lg` + `--shadow-sm` |
| 切换 | 桌面 / 移动端均为右侧竖向圆形指示器；未选中 12px 白色圆点（无阴影 / 描边），选中拉长为 32px（两个圆点 + 间距），高度 / 颜色过渡 `--duration-slow`。`≤768px`：按钮触控区 24×24、视觉圆点 8px、选中纵向拉长到 20px，按钮间距收到 `--space-1` |
| 移动端 | `≤768px`：标题 `1.125rem`、两行截断，摘要 `0.8125rem`、保留两行；文字区内边距上 16 / 右 40 / 下 24 / 左 16，右侧给竖向指示器让位 |
| 手势 | 触屏横向滑动超过 40px 且横向位移大于纵向时切换上一张 / 下一张；手指按住暂停自动轮播，松手重新计时；滑动后的合成 click 在捕获阶段拦掉，避免误跳文章 |
| 过渡 | 幻灯片交叉淡入淡出 `--duration-slow`；图片从 `scale(1.1)` 缓落到 1（`--duration-slower`），文字延迟 100ms 向上落位 |
| 悬停 | 鼠标移入 / 键盘焦点进入（`:focus-visible`）时，当前图片放大到 `1.04` 并加 `blur(2px)`，`--duration-base`；与文章封面同一档缩放。鼠标点击指示器留下的焦点不算，移开鼠标即复原 |
| 悬停分层 | 缩放 / 模糊挂在外层 `.carousel-bg-wrap`，换片的 `scale(1.1 → 1)` 挂在 `.carousel-bg`，两段 `transform` 互不覆盖 |
| 自动轮播 | `autoplay: true` 时按 `interval`（默认 6000ms）切换；悬停 / 键盘焦点进入 / 页面隐藏时暂停（鼠标点击指示器留下的焦点不算） |
| 降级 | `prefers-reduced-motion` 下不自动播放，取消淡入 / 缩放 / 位移 / 悬停反馈与指示器过渡 |
| 可访问性 | 非当前幻灯片 `inert` + `aria-hidden="true"`；指示器为 `button`，当前项 `aria-current="true"` |

### 7.11 Waline 数据回填 ✅

首页 / 分区页 / 词条页 / 索引页与页脚里依赖评论系统的数据，统一由 `assets/js/waline-stats.js` 在浏览器端回填。`baseof.html` 在 `params.waline` 有 `server` 且未关闭时给 `<body>` 挂 `data-waline-server`，并全局加载 `waline.js`、`waline-stats.js` 与评论 UI（`emoji.js` / `format.js` / `comment.js`）；Waline 未配置时脚本不加载，模板占位符（`—` / `--`）保持原样。评论区由 `comment.js` 在每次 `page:view` 重新接管（§8.8 / §5.5）。

| 项 | 规格 |
| --- | --- |
| 埋点 | 每次进入新路径（整页载入或 SPA 导航）向 Waline Counter +1：当前路径（供文章卡片显示阅读量）、站点累计访问、今日访问；访客数另算 |
| 访客去重 | localStorage 无 `inaline-visitor` 且可写时，累计访客 +1；`inaline-visitor-day` 不是当天时，今日访客 +1。只能近似唯一访客：清缓存 / 换浏览器会重复计；存储不可用时只统计访问量，不写访客数 |
| 存储路径 | `__site__` 累计访问、`__site__/visitors` 累计访客、`__site__/<YYYY-MM-DD>` 今日访问、`__site__/<YYYY-MM-DD>/visitors` 今日访客；计数类型统一 `time`（Waline 的 SQLite 模型只持久化 `time` / `reactionN`，自定义类型不会落库） |
| 卡片统计 | 按 `[data-post-card]` 的 `data-post-path` 收集同页路径，`type=count` 批量取评论数、`/api/article` 批量取阅读量，回填 `[data-post-stat]`；同页只发一次请求。动态列表的动态卡同样走这套标记（§7.14） |
| 侧栏 | `[data-sidebar-stat="comments"]` 取全站已通过评论总数；`[data-sidebar-comments]` 请求 `type=recent`，渲染头像 / 昵称 / 相对时间 / 两行正文，链接到文章 `#comment-<顶层评论 id>` 锚点 |
| 页脚 | 一次批量读四个站点计数器，回填 `data-footer-stat`；数字按 `zh-CN` 分组 |
| 失败降级 | 请求失败只输出 `console.warn`，占位符保持不动；无 JS 时不做静态降级 |
| 幂等 / 换页 | `init` 可重复调用，`window.inalineWalineStatsInit` 在 Swup `page:view` 复用：卡片统计、博主卡、页脚每次按当前 DOM 现查节点回填；近期评论每次 `init` 都重新请求并重渲染，不再用一次性 `dataset` 门闩。请求按列表上的递增序号校验，只有最后一次请求且节点仍在文档里时才落地，慢响应不会写回已换掉的页面。埋点按模块级 `lastTrackedPath` 去重，同一路径只计一次，A → B → A 各计一次 |

### 7.12 分类 / 标签词条页与索引页 ✅

分类 / 标签有两个入口：

- **词条页**（`/categories/<term>/`、`/tags/<term>/`）：某个分类 / 标签下的文章列表；
- **索引页**（`/categories/`、`/tags/`）：全部分类 / 标签的入口。

两类页面都不套文章页的正文卡：词条页与首页共用整页固定背景（§7.1）；索引页参考归档页（§7.13），顶部用一张封面大图，下方回到灰色页面底。

| 项 | 规格 |
| --- | --- |
| 模板 | 词条页：`layouts/term.html` 渲染 `partials/term-hero.html`，下方复用文章卡片 + 侧栏 + 分页；索引页：`layouts/taxonomy.html` 渲染 `partials/taxonomy-hero.html`，下方一张 `.taxonomy-card` + 通用侧栏 |
| URL | 词条页由 `hugo.yaml` 的 `permalinks.term` 把 `:slug` 映射到 `/tags/:slug/` 与 `/categories/:slug/`；中文词条在 `content/<taxonomy>/<中文词条>/_index.md` 写 `slug`，`title` 保留中文；旧中文地址写 `aliases` 生成跳转。ASCII 词条没有词条页时回退为小写标题（如 `/tags/hugo/`）。索引页固定为 `/tags/` 与 `/categories/`，标题 / description 由 `content/tags/_index.md`、`content/categories/_index.md` 提供 |
| 词条页整页背景 | `baseof.html` 给 term 页加 `body.has-hero` 并渲染 `page-background.html`；`data-page-bg="term"`，不参与首页封面记忆；`main.js` 读取首页记住的封面做一次性还原，没有记录 / 记录失效时用构建期那张；`<main>` 加 `.main--term`（`padding-top: 0`） |
| 索引页顶部 | 参考归档页：`.post-hero.archive-hero` 封面（封面池第一张）+ 居中标题区；`body.has-post-hero`，`<main>` 加 `.main--taxonomy`（`padding-top: 0`）；不渲染 `.page-bg`，页脚输出封面背景（§7.9） |
| 标题区 | 词条页 `.term-hero` 与索引页 `.archive-hero` 都采用居中标题 + 一行统计，都没有波浪；索引页大图下方直接接灰底；`.term-hero + .container` / `.taxonomy-layout` 分别补 `--space-6` 上边距 |
| 标题 | 词条页 `.term-title` / 索引页 `.archive-hero .post-title`：`clamp(1.75rem, 4vw, 2.5rem)`、白色、居中；`display: flex` 让图标与文字同排，文字列 `text-wrap: balance`；背景图亮度不可控，加一档文字投影兜底（与首页 Hero 文案一致） |
| 类型图标 | 标题文字前的图标（词条页 `.term-title-icon`、索引页 `.archive-title-icon`，`aria-hidden`，`0.8em`，`--color-over-hero-soft`）：分类词条页用该分类自己的 `icon`（词条 `_index.md`，缺省 `fa-regular fa-folder`），与文章页分类图标、侧栏 / 抽屉分类列表一致；标签词条页与分类 / 标签索引页用类型图标（分类 `fa-regular fa-folder-open`、标签 `fa-solid fa-tags`） |
| 词条页统计 | 复用 `.post-meta` / `.post-meta-item` / `.post-meta-sep`，居中排一行：文章数（`fa-folder-open`）、总字数（`fa-file-lines`，正文去空白字符数求和，`format-number.html` 只加千分位、不折 k / M）、最近更新（`fa-calendar`，取各篇 `.Lastmod` 最大值；无有效日期时该项不渲染） |
| 索引页统计 | 同一套 `.post-meta` 排版，三项为：词条数（`len .Data.Terms`）、文章数（posts 分区里至少带一个该词条的文章数，同一篇多次引用只算一次）、最近更新（这些文章 `.Lastmod` 最大值；无有效日期时该项不渲染） |
| 词条页列表 | 标题区下方复用首页两栏布局（`container--wide` + `.layout`）：文章卡片 + 右侧栏 + 分页；列表与统计只取 `posts` 分区，动态等内容不进入词条页（§7.14）；置顶文章排最前（§7.7） |
| 索引页卡片 | `.taxonomy-card`：`--color-elevated` + `--shadow-sm` + `--radius-lg`，内边距 `--space-6`（≤560px 收为 `--space-5`）；头部标题用 `h2.taxonomy-title.md-h1` 复用 §9.2 的 h1 视觉（四角星 + 2px 实线 + 雪花），标题下方一行 muted 的「按文章数排序」提示 |
| 索引页胶囊 | `.taxonomy-cloud` 可换行；`.taxonomy-chip` 为灰底 `--color-bg` 胶囊，标签名带主题色 `#` 前缀，名称后跟文章数（`0.8125rem` muted、等宽数字）；按 `.Data.Terms.ByCount` 排序；悬停整颗铺 `--color-primary`、文字转白；`:focus-visible` 主题色描边 |
| 索引页侧栏 | 通用侧栏；索引页已经展示全部标签 / 分类，侧栏跳过同类卡片（标签索引不渲染标签卡，分类索引不渲染分类卡），另一类保留 |
| 空态 / 分页 | 索引页无词条时显示 `.empty-hint`；词条页复用 §7.7 的 `pager.html`，索引页不分页 |
| 动效降级 | 索引胶囊的悬停过渡在 `prefers-reduced-motion` 下取消 |

### 7.13 归档页 ✅（demo）

归档页（`/archives/`）不铺整页背景：顶部是文章页同款大图（无波浪），下方回到灰色页面底。左侧自上而下是发布热力图卡与一张与文章正文卡同语言的大卡片，按年份分组的时间线铺在大卡片内；右侧沿用侧栏卡片；页脚像文章页一样显示封面背景。

| 项 | 规格 |
| --- | --- |
| 模板 | `layouts/archives/section.html` 渲染 `partials/archive-hero.html`，下方左侧 `.heatmap-card` + `.archive-card` 内时间线 + `partials/sidebar.html` |
| 顶部大图 | 复用 `.post-hero` 结构与 `.post-hero-image` / 压暗遮罩；封面取封面池第一张（`post-cover.html`，归档页无 front matter cover）；标题区在图上垂直居中（与词条页视觉一致），没有浪花，大图底部直接接灰底 |
| 标题区 | `.archive-hero .post-header`：标题 `clamp(1.75rem, 4vw, 2.5rem)`、白色居中，标题前放 `fa-solid fa-box-archive` 归档图标（与导航一致）；统计复用文章页 `.post-meta`：文章数 / 总字数 / 最近更新 |
| 页面状态 | `body.has-post-hero`（Header 顶部透明）+ `.main--archive`（`padding-top: 0`）；不渲染 `.page-bg`，正文落在 `--color-bg` 灰底 |
| 两栏 | `.container--wide` + `.layout`：左侧 `.layout-main` 依次放 `.heatmap-card` 与 `.archive-card`，右侧 `.sidebar` 卡片；≤1080px 时按全局规则撤掉侧栏 |
| 发布热力图 | `partials/post-heatmap.html` 在构建期生成：只取 `posts` 分区，按 `.Date` 归日、同日多篇累计；窗口为最近 12 个月（本周周一往前推 52 周，共 53 列 × 7 行，周一为第一行）；当前周里晚于构建时间的格子留空；档位 0 / 1 / 2 / 3 / 4+ 篇 |
| 热力图卡片 | `.heatmap-card` 与 `.archive-card` 同一套白面 / 阴影 / 圆角，内边距随断点同步收紧；顶部标题（`fa-regular fa-calendar-check`）+ 统计（近一年发布数 / 活跃天数 / 最长连续天数），底部图例；下方与时间线卡片间距 `--space-5`；≥1081px 时与右侧博主卡共用 `min-height: 272px`，顶行两张卡底边对齐（图例 `margin-top: auto` 吸底） |
| 热力图配色 | `--heatmap-0` ~ `--heatmap-4` 定义在 `_tokens.scss`：亮色空格为边框灰、1–4 档由浅到深铺主题橙；暗色低档用深橙棕、高档回到品牌橙 |
| 热力图交互 | 无发布的格子用原生 `title` 悬停提示「日期 · 无发布」；有发布的格子是真链接（`href="#archive-YYYY-MM-DD"`），点击平滑滚到时间线当天第一条，`tabindex="-1"` 不占用 Tab 序（键盘用户直接走时间线）；网格 `role="group"` + `aria-label` 概括统计，空档格子 `aria-hidden` |
| 热力图窄屏 | 网格横向滚动；`pages/archives.js` 在 `page:view` 把滚动容器推到最右（最近一周），桌面放得下时不移动 |
| 外层卡片 | `.archive-card`：`--color-elevated` + `--shadow-sm` + `--radius-lg`，内边距 `--space-6`（≤768px `--space-5`，≤560px `--space-4`，与文章正文卡 `.post-content` 同步收紧）；时间线不再直接铺在页面灰底上 |
| 时间线 | `site.RegularPages` 中 `Section == "posts"` 的文章按日期倒序，`GroupByDate "2006"` 分年；年份标题（`2.25rem`）+ 篇数，年份之间 `--space-8`；条目为「日期（`01-02`）/ 轴点 / 标题 + 分类与标签」三列网格，分类图标取词条 `_index.md` 的 `icon`、缺省文件夹，标签带 `#` 前缀，两类信息分组排列（组间 `--space-4`）；左侧竖轴贯穿本年列表，轴点用主题色描边、底色取 `--color-elevated`（挖空轴线）；每天第一条挂 `id="archive-YYYY-MM-DD"` 作为热力图锚点，`scroll-margin-top` 让开 fixed Header，`:target` 时标题转主题色；无分页，全部文章一次铺开 |
| 页脚 | `footer.html` 对归档页输出 `data-footer-covers`，`main.js` 按首页记忆封面写入 `--footer-cover`（§7.9） |

### 7.14 动态页 ✅

动态页（`/moments/`）聚合 `content/moments/` 下的常规页：一条动态就是一篇文章，列表只显示这个分区；首页、归档、分类 / 标签词条页仍只取 `posts`（§7.7 / §7.12 / §7.13）。页面不铺整页背景，也不套文章页的大图：Header 保持常驻，顶部是一张横跨主栏的封面卡，下方同一张卡里接动态列表；右侧沿用通用侧栏。

| 项 | 规格 |
| --- | --- |
| 模板 | `layouts/moments/section.html`（列表）与 `layouts/moments/page.html`（详情）；封面 `partials/moments-cover.html`，条目 `partials/moment-item.html` |
| 数据 | `content/moments/` 下的常规页，按 `.Date` 倒序，复用 `pagination.pagerSize` 分页；只有一页时不渲染分页条 |
| 封面 | `.moments-card` 顶部 5:3 封面（高度封顶 520px，避免侧栏撤掉后单栏大屏把封面拉成海报）：图片取 `params.moments.cover`（网络 URL / assets 路径），未配置回退分区 front matter 的 cover，再回退封面池第一张（`post-cover.html` 的 `cover` 入参）；底部 `--moments-cover-scrim-*` 渐变压暗 |
| 封面信息 | 内容块整体下探 32px：姓名（`params.author`）留在封面上（白字 + 投影），签名（`params.moments.bio`，缺省分区 `bio`，再缺省 `params.description`）落到图片下方的白色区域、取 `--color-text-muted`；博主头像 64px 再向下压一截，与列表留白咬合。无签名时整块文字额外上提，姓名不会掉到白卡上 |
| 卡片 | 封面与列表同在一张 `.moments-card`（`--color-elevated` + `--shadow-sm` + `--radius-lg`）；列表左右内边距 `--space-5`。条目之间改为 Markdown 分割线：`section.html` 在两条动态之间输出 `.moment-divider`（`<hr>` + `md-divider`：2px 虚线 + 雪花图标，悬停滑动），列表内把 mixin 的 40px 外边距归零、宽度吃满，上下间距交给条目自己的 padding；最后一条后面不画 |
| 条目 | `.moment-item`：左侧 48px 方形头像（`author-avatar.html`，与侧栏博主卡同源），右侧作者名（Markdown strong 样式：正文色 + 字重 600 + 30% `--color-primary-highlight` 荧光条，§9.3）→ 正文（复用 `.markdown`，字号收一档）→ 可选配图网格 → 底部日期 / 评论 / 详情 |
| 配图 | front matter `images`：网络 URL、assets 路径或页面资源；正方形缩略图自适应网格；支持 `{ src, alt }` 写法。每条动态的图片归一个 `data-lightbox-group`，头像在 `data-lightbox-ignore` 子树（§5.4） |
| 操作 | 评论链接指向详情页 `#comments`，评论数由 `waline-stats.js` 按 `data-post-card` / `data-post-path` 回填（§7.11）；进入详情页只走「详情」链接。整卡不跳转：不设 `data-card-href` / `cursor: pointer`，避免与正文选字、看图冲突（与旧站一致）。Waline 未配置 / 关闭时评论操作与详情评论区整块不渲染 |
| 评论预览 | 列表页由 `js/pages/moments.js` 接管：先 `count` 批量判断哪些动态有评论，没有评论的容器保持 `hidden`；有评论的动态各请求一页评论（顶层 + 一层回复），按时间倒序取最新 5 条，以「昵称：纯文本」装进浅灰圆角框（昵称与完整评论区一致：正文色 + 30% 主题色荧光条）（`--color-bg`，`0.875rem / 1.6`）显示在日期 / 操作行下方。正文只用 `textContent` 输出，避免把评论 HTML 注入列表；请求失败保持隐藏，不影响卡片 |
| 详情 | `/moments/<slug>/` 复用同款封面与单条动态，下方追加独立评论卡：复用 `post-comments.html`，隐藏与上方内容重复的雪花分割线；评论区 path 与列表统计共用同一条 `RelPermalink` |
| 标题 | 动态卡不展示 title；标题只用于浏览器标签 / RSS（archetype 默认生成日期时间），缺失时 `head.html` 用日期兜底；页面用 `.visually-hidden` 的 h1 保留语义 |
| 空态 | 无动态时在卡内显示图标与"还没有动态"提示 |
| 页脚 | 像文章页 / 归档页一样由 `footer.html` 输出 `data-footer-covers`、`main.js` 写入封面背景（§7.9）；列表页与详情页都生效 |
| 可访问性 | 列表页无可见标题，用 `.visually-hidden` 的 h1 提供页面名称；详情页同样输出隐藏 h1；作者名与日期均为文本，评论 / 详情操作保留可见文字 |

### 7.15 全屏搜索浮层与搜索页 ✅（Fuse.js 客户端搜索）

Header 右侧搜索按钮打开全屏浮层；**初态只有一块居中的胶囊搜索框**，聚焦后搜索框上移到顶部，输入变化 **300ms 防抖**后，用 Fuse.js 搜索构建时生成的 `/index.json`。浮层展示最多 5 条首页同款结果卡，底部「查看全部文章」→ `/search/?q=…`；搜索页**默认不展示文章**，输入 / 带 `?q=` 进入后展开两栏结果：左侧结果列表，右侧通用侧栏，前端每页 10 篇分页。

> **选型**：选 Fuse.js 而不是 Lunr.js。Lunr 是倒排索引，中文要额外接分词器 / 预构建索引；Fuse 直接对 JSON 文档做模糊匹配，配合字段权重、`ignoreLocation` 与多词 AND 过滤，已经够当前静态站规模，集成成本也低。内容量到几千篇或需要更强相关度时再考虑 Pagefind。

| 项 | 规格 |
| --- | --- |
| 入口 | `.search-toggle` 打开 `#search-overlay`；点击入口时搜索框保持居中且不自动聚焦；⌘ / Ctrl K 直接打开并聚焦输入框；Esc / 胶囊内关闭按钮 / 点浮层空白收起；打开时锁 body 滚动、Tab 锁在浮层内，关闭后焦点回到触发元素 |
| 初态 | 只有搜索框 + 关闭按钮：无品牌、无标签、无键位提示、无文章列表；背景取当前页面封面 → `filter: blur(26px)` → `--search-veil`（亮色浅雾 / 暗色深雾）。**遮罩直接显示、不做淡入**，避免屏幕闪一下；封面淡入与搜索框入场仍为 `--duration-slower`（900ms） |
| 搜索框 | 胶囊形（`border-radius: 999px`）、`--color-elevated` 底、1px `--color-border` 描边；**不加阴影**，只用边框与底色区分层级；聚焦转主题色；内高 64px（≤768px 为 56px）；关闭按钮在同一胶囊右端 |
| 聚焦 | 输入框聚焦后浮层加 `.is-active`：搜索框从视口中央过渡到顶部（`--duration-slow` / `--ease-out`），并 sticky 在顶部，结果在下方滚动；空输入时结果区保持隐藏 |
| 索引 | `hugo.yaml` 为首页追加 JSON 输出，`layouts/index.json` 生成 `/index.json`：posts + moments，字段 title / url / type / date / dateText / minutes / summary / content（完整纯文本）/ tags / categories / tagsText / categoriesText / categoryIcon / cover；首页各页 `<link rel="search">` 指向它。`search-core.js` 首次搜索时 fetch，之后缓存 |
| 搜索 | 本地 vendor 的 Fuse.js v7.1.0（Apache-2.0，`assets/js/vendor/fuse.min.js`）；`ignoreLocation: true`、`threshold: .3`、`minMatchCharLength: 1`，字段权重 title .45 / tags .2 / categories .15 / summary .1 / content .1；Fuse 多词默认不保证 AND，再按“每个词都出现在合并文本里”过滤。中文不依赖分词器，直接子串匹配 |
| 结果 | 浮层取最多 5 条（`search-core.js` 渲染 `.post-card`，首页同款封面 / 元信息 / 标题 / 摘要）；文章与动态统一用卡片，meta 标出「文章 / 动态」和分类，分类图标取首个分类词条 `_index.md` 的 `icon`（缺省文件夹，与文章页 / 侧栏一致）；Fuse `matches` 用于标题 / 摘要高亮。底部「查看全部文章」→ `/search/?q=…`；加载中 / 无结果 / 索引失败都有状态提示 |
| 搜索页 | `/search/`：`content/search/_index.md` + `layouts/search/section.html`；归档式大图里只留标题 + 大搜索框（无统计 / 标签）。**默认只显示空态提示**，输入 / 带 `?q=` 进入后展开结果；结果区沿用站点两栏骨架：左侧结果卡列表，右侧 `partials/sidebar.html` 通用侧栏 |
| 分页 | 搜索结果前端分页，每页 10 篇；翻页复用站点 `.pager` / `.pager-link` / `.pager-link.is-current` / `.pager-link--step` 视觉，页内切换并滚回结果顶部，URL 只保留 `?q=` |
| URL | 浮层 `data-search-more` 链接随输入写成 `/search/?q=<关键词>`；搜索页 `pages/search.js` 读取 `?q=` 回填输入框并展开结果，输入 / 清空时用 `history.replaceState(window.history.state, …)` 同步 `?q=` 并保留 Swup 的历史状态；分页不写 URL |
| 页面状态 | `body.has-post-hero`（Header 顶部透明）+ `.main--search`（`padding-top: 0`）；`footer.html` 对搜索页输出 `data-footer-covers`；搜索页复用同一浮层 |
| SPA 适配 | 浮层常驻于 Swup 容器之外：导航前 `swup-init.js` 调 `window.inalineSearchClose({ restoreFocus: false })` 关闭并清除 `body.search-open`；Header 触发按钮每次按新元素重绑；`--search-cover` 在 `content:replace` 从入站文档同步（§5.5） |
| 令牌 | 新增 `--search-veil`（§3.2）与 `--z-search`（§3.4）；其余复用现有字体 / 色板 / 圆角 / 阴影 / 动效 |
| 后续 | ⏳ 中文相关度 / 同义词 / 分词可继续调；内容量变大时再评估 Pagefind 或预构建倒排索引 |

### 7.16 404 页面 ✅

任意不存在的地址由静态服务器回退到构建产物 `/404.html`（模板 `layouts/404.html`，样式 `_404.scss`）。页面不铺整页背景，Header / 页脚保持默认不透明形态。≥769px 为左右两栏：左侧 404 配图、右侧文本左对齐；≤768px 回到居中单栏卡片（不显示配图，与两栏之前的版本一致）。视觉沿用正文卡与 Markdown h1 的装饰语言，让「空页面」也有站点签名。

| 项 | 规格 |
| --- | --- |
| 状态 / 模板 | Hugo 404 是合成页面（`.Kind = "404"`，无内容文件）；`hugo server` 对不存在的路径返回该页并带 404 状态码，GitHub Pages / Cloudflare Pages 也自动回退到 `/404.html` |
| 布局 | `.container--wide` 内居中一张白卡（桌面 `max-width: 880px` / ≤768px `560px`）；上下补 `--space-6`（`.main` 已为 fixed Header 让位）；不铺整页背景，`body` 无 `has-hero` / `has-post-hero` |
| 两栏 | ≥769px：`.not-found-card` 用 Grid `minmax(0, .9fr) minmax(0, 1.1fr)`，列间距 `--space-7`，`align-items: center`；文本、按钮左对齐。≤768px：恢复居中单栏，配图 `display: none`，内容居中 |
| 配图 | `assets/images/404.svg`（404 沙漠插画，已去掉 iconfont 的尺寸内联样式）：桌面左栏、最大宽 340px 居中，`<img alt="">` + 外层 `aria-hidden` 纯装饰；≤768px 不渲染 |
| 卡片 | `--color-elevated` 底 + `--radius-lg` + `--shadow-sm`；内边距桌面 `--space-8 / --space-7`、≤768px `--space-8 / --space-6`、≤560px `--space-7 / --space-5` |
| 编号 | 装饰性 `.not-found-code`（`aria-hidden`）：系统无衬线体 `--font-system`、字重 600、`clamp(3.5rem, 12vw, 5rem)`、`--color-primary`、`line-height: 1` |
| 标题 | `h1.md-h1`「页面未找到」：复用 §9.2 的 h1 视觉（四角星 + 2px 实线 + 雪花），是页面唯一 h1；悬停位移 / 雪花滑动与 reduced-motion 降级沿用 `.md-h1` 规则 |
| 说明 | 一行 `--color-text-muted` 文案，`max-width: 26em`，`text-wrap: pretty`；桌面左对齐、移动端居中 |
| 出口 | 两枚 40px 按钮：主操作「返回首页」实心主题色（悬停 `--color-primary-hover`，文字恒为 `--color-on-primary`）；次操作「搜索文章」灰底（悬停铺 `--color-primary-soft`、文字转主题色），点击打开页内全屏搜索浮层并直接聚焦输入框（`data-search-open`，不跳转 `/search/`）；`:focus-visible` 出 2px 主题色描边；桌面靠左、移动端居中 |
| 页脚 | `footer.html` 在 `.Kind = "404"` 时加 `.site-footer--plain`：去掉 `--footer-scrim` 深色底与 `backdrop-filter`，文字用 `--color-text-muted`，链接 / 数字用主题色，悬停 `--color-primary-hover`（其余页面仍是 §7.9 的深色毛玻璃条） |
| head | `head.html` 对 `.Kind = "404"` 输出标题「页面未找到」与固定 description（与页面文案一致），不走空 `.Title` / 站点描述兜底 |
| 动效降级 | `prefers-reduced-motion` 下按钮过渡取消；标题动效由 §9.2 的全局规则关闭 |

---

## 8. 文章页 ✅

文章页模板为 `layouts/posts/page.html`，覆盖通用 `page.html`；顶部大图抽到 `partials/post-hero.html`，与自定义 hero 页共用（§10）。关于页使用 §10 的 hero 模板，不再走通用 `page.html`。

自上而下：顶部通栏大图（居中标题区叠在图上，底部浪花）→ 两栏正文（左侧正文卡片 + 右侧栏）；正文卡片末尾附文章信息卡（§8.6）、上一篇 / 下一篇（§8.7）与评论区（§8.8）。文章页侧栏自上而下为博主信息卡与「目录 + 最新文章」吸顶组：整组滚到 Header 下沿后吸顶并一直保持，直到最新文章卡的底部与左侧正文卡片底部平齐，再随页面滚走（§8.5）。

文章页不铺整页背景，`body` 保持 `--color-bg` 灰底；首页上次展示的封面只在页脚出现（`data-footer-covers` + `main.js`，见 §7.1 / §7.9）。

### 8.1 顶部大图

| 项 | 规格 |
| --- | --- |
| 容器 | `.post-hero`：`position: relative`，flex 列、`justify-content: flex-end`；`min-height: --post-hero-height`（`clamp(320px, 30vw, 380px)`），按视口宽度伸缩、不随窗口高度变化；320px 下限保证手机上首图有足够高度，窄屏标题区变高时允许大图一起撑高 |
| 图片 | 复用 `post-cover.html`：front matter 的 `cover` 优先，未配置 / 解析失败回退封面池；绝对定位铺满，`object-fit: cover`，`fetchpriority="high"` |
| 压暗 | `::after` 双层渐变：顶部 `--post-hero-scrim-top` → 28% 处透明（Header 白字兜底）；底部 `--post-hero-scrim-bottom` → 58% 处过渡到 `--post-hero-scrim-top` → 顶部透明，为标题区铺深底 |
| 浪花 | `.post-hero-wave` 绝对定位在大图底部，高 `--post-wave-height`（56px，`≤768px` 收为 44px），`z-index: 2`（压暗遮罩 1 与标题区 3 之间），`overflow: hidden`、`pointer-events: none`；SVG `viewBox="0 24 150 28"` 在 `<defs>` 里定义 `#post-hero-wave-path`，四层 `<use>` 复用同一条曲线，以 9 / 13 / 17 / 24s 横向漂移（`cubic-bezier(.36,.45,.63,.53)`、负延迟形成视差）；`fill: var(--color-bg)`，透明度依次 .7 / .5 / .3 / 1，最底一层与正文灰底衔接；窄屏隐藏中间两层，`prefers-reduced-motion` 下停止 |
| 起点 | 大图从 y=0 起铺。`baseof.html` 给文章页 `<main>` 加 `.main--post`（`padding-top: 0`） |

### 8.2 标题区（叠在大图上）

- `.post-header` 仍用 `.container`（`--content-width`）居中；顶部内边距 `calc(--header-height + --space-2)` 给 fixed Header 让位，底部 `calc(--space-8 + --space-4 + --space-4)`（其中一档 `--space-4` 给浪花让位），整体比贴底时上提一档。
- 标题 `clamp(1.75rem, 4vw, 2.5rem)`，白色、`text-wrap: balance`；不再加文字投影，靠大图遮罩保证可读。
- 基本信息：图标 + 文案「发布于：…」「阅读时长：…」「字数：…」，横排、居中换行，颜色 `--color-over-hero-soft`；相邻信息之间用独立的 `.post-meta-sep` 竖线元素（1px 宽，颜色 / 高度与文字一致，左右间距由 `.post-meta` 的 `--space-2` gap 提供，`aria-hidden`）。阅读时长沿用文章卡片算法（正文去空白字符数 ÷ 400，向上取整、下限 1 分钟），字数取同一字符数；字数只加千分位逗号（`format-number.html` 传 `unit=false`），单篇不折成 k / M。
- 分类与标签同排居中，均为纯文字链接：每个分类链接前放该分类自己的图标（词条 `_index.md` 的 `icon`，缺省 `fa-regular fa-folder`，`aria-hidden`），标签组前放一枚 `fa-tags` 组图标，不写文字标签；链接颜色 `--color-over-hero-soft`，标签保留 `#` 前缀，悬停提亮并加下划线；无对应术语时整组不渲染。

### 8.3 正文两栏

- 容器复用 `.container--wide` + `.layout.layout--post`（与首页文章列表同一套宽度），上方留 `--space-6`（32px，给底部 44px 高的浪花留出视觉缓冲，移动端沿用）；主栏桌面宽度与首页文章列表一致（1200 − 48 内边距 − 24 栏间距 − 280 侧栏 = 848）。
- 正文 `.post-content` 本身就是一张卡片：`--color-elevated` + `--shadow-sm` + `--radius-lg`，内边距 `--space-6`，视觉语言与侧栏 `.sidebar-card` 一致；卡片宽度对齐首页文章列表的 848px，窄屏时居中收窄。卡片内部由 `.markdown` 承载正文，末尾追加 `.article-meta` 信息卡（§8.6）、`.post-nav` 上一篇 / 下一篇（§8.7）与 `.post-comments` 评论区（§8.8）。
- 移动端（`≤768px`）：大图与正文之间的上间距保持 `--space-6`（32px，避开底部浪花），卡片内边距从 `--space-6` 收到 `--space-5`；`≤560px` 时卡片内边距与容器左右留白再一起收到 `--space-4`，正文列更宽。卡片自身的白面、圆角与阴影不变。
- 复用 `.layout` / `.layout-main` / `partial "sidebar.html"`；`.layout--post` 把侧栏拉满主栏高度（给目录 sticky 留行程，§8.5）；`≤1080px` 时随 `.layout` 一起撤掉侧栏，正文卡片居中。
- 正文元素的基础排版统一在 `_markdown.scss`，容器加 `.markdown` 类；图片统一 `max-width: 100%`，避免原图撑破内容列。

### 8.4 Header 顶部态

文章页与自定义 hero 页（以及归档 / 索引 / 搜索页）带 `body.has-post-hero`，顶部 Header 与首页一致：透明、无毛玻璃、无阴影、白字；滚动超过 8px 加 `.is-scrolled` 后恢复常驻样式（§6.7 / §10）。

### 8.5 侧栏目录 ✅

文章页与自定义 hero 页侧栏自上而下为博主信息卡与「目录 + 最新文章」吸顶组（最新文章卡规格见 §7.8）。目录是组内第一张卡：正文的 h2 / h3 两级，标题 id 由 Hugo 构建时生成。整组吸顶后一直保持到最新文章卡的底部与左侧正文卡片（`.post-content`）底部平齐，再随页面滚走。

| 项 | 规格 |
| --- | --- |
| 模板 | `sidebar-toc.html` 组装卡片；`toc-flat.html` 把 `.Fragments.Headings` 递归压平并过滤为 h2–h3；`toc-list.html` 把线性列表递归渲染成嵌套 `<ul>`。`sidebar.html` 在 `.IsPage` 且 `.Type == "posts"`，或 `type: custom` + `layout: hero` 时渲染博主卡，并把目录与最新文章包进 `.sidebar-sticky` 吸顶组，其他页面不渲染目录 |
| 数据 | `.Fragments.Headings`（页面全部标题树，id 由 Hugo 生成）；只取 Level 2–3，不依赖 `markup.tableOfContents` 配置 |
| 配置 | `params.sidebar.toc`：`enable`、`title`（默认"文章目录"）、`min_headings`（默认 2） |
| 渲染门槛 | 压平后的标题少于 `min_headings` 时整卡不渲染 |
| 卡片 | 标题行沿用 `.sidebar-title`，右侧 `.toc-progress` 显示阅读进度（`0.875rem / 600`、主题色、等宽数字）；卡片本身不做 sticky，整组吸顶见下一行 |
| 吸顶组 | `.layout--post .sidebar-sticky:has(.sidebar-toc)`：`position: sticky`，`top: calc(--header-height + --space-4)`，`z-index: 1`；组内纵向 flex、间距 `--space-5`。左右两栏同处一个栅格行，`.layout--post .sidebar` 拉满主栏高度，组的 sticky 行程以侧栏（= 左侧正文卡片）底部为界：整组滚到 Header 下沿后一直吸顶，直到最新文章卡底部与 `.post-content` 底部平齐，再随页面滚走，纯 CSS 无需 JS。没有目录（标题不足 `min_headings`）时组内只剩最新文章，`:has` 使吸顶不生效 |
| Header 联动 | Header 向下滚动收起（`.site-header.is-hidden`）时，`body:has(...) .sidebar-sticky` 把 `top` 改为 `--space-4`，整组同步上移一个 `--header-height`；Header 展开即回到原位。`top` 过渡 `--duration-base`，与 Header 的位移同拍；`prefers-reduced-motion` 下取消过渡。 |
| 列表 | `.article-toc` 独立滚动：`max-height: --toc-body-max-height`（`min(500px, 55vh)`）、`overscroll-behavior: contain`，标题与进度不随列表滚走；滚动条隐藏（`scrollbar-width: none` / `::-webkit-scrollbar`），仍可滚轮 / 触控滚动 |
| 条目 | 内边距 `--space-1 --space-2`、`--radius-sm`，`0.875rem / 500`，默认 `--color-text`；长标题任意位置折行；悬停浅底 `--color-bg` + 主题色 |
| 当前项 | 主题色实心块 + `--color-on-primary` 文字；由 `post.js` 维护 `.is-active` 与 `aria-current="location"` |
| 折叠 | 有子项的条目在链接之后、行尾最右侧渲染 `<button class="toc-item-toggle">`（chevron 0.625rem，按钮外框 24px）；条目用 flex 排布，链接 `flex: 1`，子列表 `flex-basis: 100%` 独占下一行。子列表默认 `.expanded`，折叠时移除该类并加 `inert`，`max-height: 0 → --toc-sub-max-height`、`opacity: 0 → 1`，`--duration-base`；按钮同步 `.collapsed` 旋转 -90°，并更新 `aria-expanded` / `aria-label` |
| 自动折叠 | 滚动时只展开当前项所在分支（含祖先），其余父项自动收起；点击目录项会先展开目标分支再跳转 |
| 目录内滚动 | 列表溢出时把当前项滚到列表中线；`prefers-reduced-motion` 下改为瞬时定位 |
| 落点 | `.markdown` 的 h1–h6 统一 `scroll-margin-top: calc(--header-height + --space-4)`，跳转后标题不被 fixed Header 盖住 |
| 高亮算法 | 自上而下找最后一个 `top <= Header 高度 + 24px` 的标题；滚到页面底部时强制点亮最后一项；滚动用 `requestAnimationFrame` 节流 |
| 阅读进度 | 视口中线走过的 `.post-content .markdown` 高度占比，四舍五入为整数百分比；与滚动高亮共用同一 rAF 节流 |
| 脚本入口 | `assets/js/pages/post.js`，全局加载并注册进 `window.inalinePageModules`；`page:view` 时重建 ToC 状态与 scroll / resize 监听，`visit:start` 时 teardown（§4.3 / §5.5） |
| 降级 | 无 JS 时目录仍可点击跳转、子列表默认全部展开，只是没有高亮、进度与自动折叠；`prefers-reduced-motion` 下取消折叠 / 颜色 / 目录内滚动的过渡 |

### 8.6 文章末尾信息卡 ✅

正文卡片末尾的内嵌浅色面板，参考 inaline.net 的 `.article-meta-info`。由 `partials/article-meta.html` 渲染，只在文章页出现；外层仍是 `.post-content` 卡片，面板自身不套阴影。

| 项 | 规格 |
| --- | --- |
| 结构 | `.post-content` 内：`.markdown` 正文 → `aside.article-meta` |
| 标题 | 文章标题，`1rem / 600` |
| 固定链接 | `.Permalink`，14px / 1.6；长 URL 任意位置折行 |
| 链接样式 | 固定链接与许可协议链接复用 Markdown 链接样式（§9.3）：点状下划线、行尾外链图标、悬停主题色胶囊；仅固定链接前另渲染一枚独立的 `fa-link` 图标（`.article-meta-link-icon`，不随链接悬停变色） |
| 统计项 | `<dl>` 四列：作者 / 发布于 / 更新于 / 许可协议；`dt` 12px muted，`dd` 14px 正文色，`gap: --space-4`（16px） |
| 作者 | front matter `author` → `params.author` → `—` |
| 日期 | 发布于 `.Date`、更新于 `.Lastmod`，格式 `2006-01-02`；零值显示 `—` |
| 许可 | `params.article_meta.license.name/url`；有 url 时新标签打开，只有 name 时纯文本，均未配置时显示"保留所有权利" |
| 水印 | 配置了许可协议时，右上角铺一枚 CC 徽标（`icon.html` 的 `cc`）：`12rem` 见方，`top/right: 0` 后再 `translate(15%, -15%)` 移出，颜色 `--color-border`（比卡片底色更灰一档），`aria-hidden` + `pointer-events: none`，绝对定位压在文字下方（正文层 `z-index: 1`）；卡片 `overflow: hidden` 收住溢出部分 |
| 面板 | `--color-bg` 底 + `--radius-md`；仅上外边距 `--space-4`（16px），左右 / 底部为 0、内边距 `calc(--space-4 + --space-1)`（20px）；URL 行下留 `--space-3`（12px）；无分割线 |
| 响应式 | 统计四列；`≤768px` 折为两列 |
| 动效 | 链接颜色 `--duration-fast`；`prefers-reduced-motion` 下取消 |

### 8.7 上一篇 / 下一篇 ✅

文章信息卡之后的快速切换导航。视觉语言沿用首页轮播图（§7.10）：整图背景 + 底部渐变压暗 + 白字压底，悬停也是同一档的「照片在框里呼吸」。

| 项 | 规格 |
| --- | --- |
| 模板 | `post-nav.html`，由 `posts/page.html` 在 `.article-meta` 之后引入，只在文章页渲染 |
| 数据 | `.PrevInSection` / `.NextInSection` 取 `posts` 分区内的相邻文章；有哪边就渲染哪张卡，两边都没有时整块不渲染 |
| 布局 | `.post-nav` 两列 grid，间距 `--space-4`，上外边距 `--space-5`；上一篇在左、下一篇在右；只有一张时加 `.post-nav--single` 铺满整行；`≤768px` 改为单列上下排列 |
| 卡片 | 整卡是一条 `<a>`；`min-height: 140px`，内边距 `--space-5`，`--radius-lg`，`overflow: hidden`，图片解码前以 `--color-surface` 兜底 |
| 封面 | 复用 `post-cover.html`（与文章卡片 / 顶部大图同池）；相邻两卡的兜底轮换序号取 1 / 2，与顶部大图的 0 错开；`<img>` 绝对定位铺满，`object-fit: cover`，`loading="lazy"` |
| 压暗 | `::after` 整卡统一铺 `--post-nav-scrim`（亮色 `rgba(0, 0, 0, .25)`，照片更亮；暗色 `rgba(0, 0, 0, .45)`），不用渐变；标题不加文字投影 |
| 文案 | 标签「上一篇 / 下一篇」+ 方向箭头（`fa-arrow-left` / `fa-arrow-right`，`aria-hidden`）与标题；标题最多两行，下一篇整组靠右对齐 |
| 文字色 | 白色（`--color-over-hero` / `--color-over-hero-soft`），悬停显式锁回白色，避免全局 `a:hover` 把照片上的文字染成主题色（§2.2） |
| 悬停 | 与轮播图当前页一致：封面 `scale(1.04)` + `blur(2px)`，`--duration-base`；键盘 `:focus-visible` 同效，另加 2px 主题色描边 |
| 降级 | 无 JS 不受影响（原生链接）；`prefers-reduced-motion` 下取消过渡与悬停缩放 / 模糊 |

### 8.8 评论区 ✅（Waline）

上一篇 / 下一篇之后的评论区，仍在 `.post-content` 卡片内，用一条 Markdown 雪花分割线（§9.4，与正文 `hr` 共用 `md-divider` mixin）与上方内容分开。动态详情页复用同一套评论区，放在动态卡下方的独立白卡里，并隐藏这条分割线（§7.14）；自定义页在 front matter 写 `comments: true` 时，也在正文卡末尾复用同一套评论区（§10）。模板只输出结构骨架、`data-*` 配置与表情包 JSON；Waline 可用时 `baseof.html` 全局加载 `emoji.js` / `format.js` / `comment.js`。`comment.js` 每次 `init()` 重新解析当前 `[data-post-comments]`，请求 Waline、渲染评论树并接管分页 / 排序 / 刷新 / 发布表单；换页时清掉旧 interval、销毁旧表情面板，并用 generation 令牌作废旧文章的异步回调。表情由 `emoji.js` 管理（document 级监听全站只绑一次），发布前的 Markdown 预览由 `format.js` 渲染，HTTP 细节集中在 `waline.js`（`window.InalineWaline`）。

**配置与文件**

- `hugo.yaml` 的 `params.waline`：`enable`（总开关）、`server`（服务地址）、`page_size`（每页顶层评论数）、`avatar_prefix`（表单头像 hash 前缀）、`avatar_params`（原样拼在 hash 后的查询串，如 `?d=monsterid`）、`emoji`（表情选项卡）。缺少 `server` 或 `enable: false` 时，评论区与相关脚本都不渲染 / 不加载。
- `waline.js`：`create({ server })` 返回 `list()` / `add()` / `like()`。`list()` 把 `sort: 'newest' | 'oldest'` 映射到 Waline 的 `insertedAt_desc` / `insertedAt_asc`，统一返回 `{ comments, page, pageSize, totalPages, count }`；`add()` 透传评论字段；`like(id, on)` 向 `/api/comment/<id>` 发送 `{ like: true | false }`（无需登录），返回更新后的评论，`like` 为服务端最新计数；`avatarUrl(mail, prefix, nick, params)` 复刻服务端头像规则：纯数字昵称或 `<数字>@qq.com` 取 QQ 头像，其余走 `avatar_prefix + MD5(trim + lowercase mail) + avatar_params`。
- `emoji.js`：读取 `params.waline.emoji`。图片包支持 `preset`（`@waline/emojis@1.4.0/<name>` 简写或完整目录 URL，运行时读取 `<preset>/info.json`）与 `folder + items` 自定义包；文本包用 `type: "text"` + `items`。对外暴露 `load()` / `toHtml()` / `protect()` / `restore()`；某个图片包加载失败只跳过该包，颜文字仍可用。
- `format.js`：预览用轻量 Markdown。先转义再生成 HTML，支持段落 / 换行、标题、引用、有序 / 无序列表、分隔线、围栏代码、行内代码、粗体、斜体、删除线、链接与图片；链接只放行 http(s) / 相对路径 / mailto / 锚点。预览是近似效果，最终以服务端渲染为准。
- `comment.js`：幂等 `init()`，暴露 `window.inalineCommentInit`；每次 `init()` 重新解析当前 `[data-post-comments]`，从 section 的 `data-waline-server` / `data-comment-path` / `data-comment-page-size` / `data-comment-avatar-prefix` / `data-comment-avatar-params` 与 `[data-comment-emoji-config]` 读配置，并清掉上一篇文章的 interval / 表情面板 / 异步回调（generation 令牌）。发布成功后把昵称 / 邮箱 / 网址写进 `localStorage` 的 `inaline-comment-user`，下次自动回填；点赞状态按「服务地址#评论 id」写进 `localStorage` 的 `inaline-comment-likes`。
- 无 JS 时列表停在「评论加载中…」并显示 `<noscript>` 提示：评论依赖服务端数据，不做静态降级。

| 项 | 规格 |
| --- | --- |
| 模板 | `post-comments.html` 负责分割线 / 标题 / 发布表单 / 列表容器 / 分页容器、`data-*` 配置与表情包 JSON；单条评论由 `comment.js` 按 Waline 数据生成，不再有单独的评论 partial |
| 结构 | 顶层评论分页；回复最多一层（二级），挂在所属顶层评论下方；每条评论的头像 / 昵称 / 时间在卡片外，正文、设备信息与回复按钮收进灰色气泡卡片；评论之间不画分割线，靠间距区分；二级评论的 `children` 不再向下渲染，保证嵌套只有两级 |
| 标题 | `fa-regular fa-comments` + "评论"，不显示总数 |
| 发布表单 | 标题与列表之间；左侧 40px 头像，右侧邮箱 / 昵称 / 网址三个字段（每个由左侧标签插槽 + 右侧输入框组成），下方正文 textarea，底部表情按钮与预览 / 发送按钮。发送为 `type="submit"`，由 `comment.js` 提交到 Waline；表情与预览均已接入 |
| 表单头像 | 复用 `.post-comment-avatar` 外框：`--color-bg` 底 + `fa-user`；昵称 / 邮箱输入（共用 250ms 防抖）后按 `avatarUrl` 换成头像。规则与服务端一致：纯数字昵称或 `<数字>@qq.com` 取 `https://q1.qlogo.cn/g?b=qq&nk=<数字>&s=100`，其余走 WeAvatar（`avatar_prefix` + MD5 + `avatar_params`，本仓库配 `?d=monsterid`）；服务端 `waline/.env` 的 `GRAVATAR_STR` 需返回同样的规则；图片加载失败退回 `fa-user` |
| 表单字段 | 三列 grid（`≤768px` 单列），`name` 取 `mail` / `nick` / `link`，`autocomplete` 对应 email / nickname / url；每个字段是 `label` 包裹的外框：左侧 `.post-comment-field-label` 标签插槽（邮箱 / 昵称 / 网址，muted、`--color-bg` 灰底、左右 `--space-2` 内边距、右侧 1px `--color-border` 竖线），右侧透明底输入框铺满剩余宽度；外框高 40px、输入区 `--color-elevated` 白底（暗色为抬升层）+ 1px `--color-border` + `--radius-md`；`:focus-within` 只把外框边框转主题色，不改文字颜色；输入框自身无描边、不加光圈 / 阴影；占位提示只显示「必填」/「可选」 |
| 回复上下文 | 点评论的「回复」后，字段与正文之间出现 `.post-comment-reply-hint`，显示 `回复 @昵称` 与取消按钮；textarea 占位变成 `回复 @昵称…`，焦点移到表单。提交时带 `pid`（直接回复对象）与 `rid`（顶层评论），服务端把回复挂到顶层评论下；回复成功后留在当前页并滚回父评论 |
| 表单正文 | textarea 最小高 104px、纵向可拉伸，内边距 `--space-3`（底部多留一档放字数提示）；与字段同底色、同描边，聚焦反馈一致；不设 `maxlength`，客户端不做长度截断 |
| 字数提示 | `.post-comment-editor` 包住 textarea，右下角绝对定位当前字数（如 `42 字`，muted、0.75rem），不挡输入；由 `comment.js` 随输入按码点更新，只展示数量、不设上限 |
| 表单操作栏 | 左侧表情按钮只有 `fa-face-smile` 图标（32px 点击区、图标 1.125rem），点击打开表情面板；右侧依次为 Markdown 指南图标、预览与发送：Markdown 指南复用表情按钮的尺寸与样式（`fa-brands fa-markdown`，外链到 `https://guides.github.com/features/mastering-markdown/`）；预览与发送同高，预览宽度随内容自适应、只有文字无图标，outline 默认 `--color-border` 描边 + muted 文字，悬停只把边框与文字转主题色，预览中切换为「编辑」并加 `.is-active`（主题色描边 / 文字）；发送为实心主题色带 `fa-paper-plane`，保留 `min-width: 72px`，悬停 `--color-primary-hover`；提交中禁用并把文字换成「发送中」；窄屏换行时操作组靠右 |
| 表情选择器 | 表情按钮外包一层 `.post-comment-emoji`（`position: relative`），面板向上弹出：`--color-elevated` 底 + 1px `--color-border` + `--radius-md` + `--shadow-dropdown`，宽 360px、`max-width: calc(100vw - 48px)`，`z-index: var(--z-dropdown)`。面板顶部是选项卡（文字胶囊，当前项主题色实心 + 白字），下方是表情区：图片包 8 列网格（≤480px 收为 7 列，32px 按钮 / 24px 图片，最高 240px 滚动），颜文字用 flex 换行、按钮宽度随文本。点击选项卡只切换分类、面板保持打开；点击某枚表情插入光标处（图片包插 `:key:`，颜文字插原文）后收起面板并把焦点交回 textarea；点击外部或 Esc 关闭，Esc 后焦点回到按钮。外部关闭监听用 `pointerdown`（回退 `mousedown`），避免选项卡重绘后 click 冒泡把面板误关。`≤560px`：底栏用负外边距跨到表单左边缘、再用等量左内边距推回按钮 / 操作组；表情包裹层改为 `position: static`，弹窗以底栏为定位基准 `left/right: 0`、`width: auto`，宽度等于表单宽度，不再从按钮右移出视口 |
| 表情配置 | `params.waline.emoji` 是选项卡数组：`preset`（`qq` / `alus` / `bilibili` 等 `@waline/emojis` 预设名，或完整目录 URL）+ 可选 `name`；或 `folder` / `prefix` / `type` / `items` 自定义图片包；或 `type: "text"` + `items` 的颜文字包。图片包的 `info.json` 运行时拉取并缓存；某个包失败只跳过该包，面板底部提示「部分表情包加载失败」。删除整个 `emoji` 项时表情按钮自动隐藏 |
| 表情提交 | `emoji.js` 在提交 / 预览前把 `:key:` 换成 `<img class="wl-emoji" src="..." alt="key" loading="lazy">`，把颜文字包成 `<span class="wl-kaomoji">...（已转义）...</span>`；服务端 markdown-it（`html: true`）+ DOMPurify 保留两种标签。`.wl-emoji` 也被 lightbox 忽略，点表情不会打开大图 |
| Markdown 预览 | 预览按钮在 textarea 与 `.post-comment-preview` 之间切换：编辑区隐藏、预览区显示；切换时由 JS 量取 textarea 当前高度写进预览区 inline height，外层高度保持一致，内容更长时在预览区内部滚动。预览区沿用 `.post-comment-content` 排版，外框与输入框同底色 / 描边 / 圆角。`format.js` 先整体转义再渲染，支持常见 Markdown；`emoji.js` 先把表情 / 颜文字换成占位符，渲染完再还原，避免 `*` / `_` 被当成强调符。预览只用于发布前确认，最终以服务端渲染为准 |
| 提交反馈 | 表单下方 `.post-comment-status`（`role="status"` / `aria-live="polite"`）：成功后显示「评论已发布」或审核提示，校验 / 网络 / 限频错误显示对应中文文案；空内容时加 `hidden`，不占高度 |
| 列表头 | 表单下方一行：左侧「XX 条评论」总数（Waline 的 `count`，含回复；千分位逗号，不折 k / M）；右侧文字卡片（`--color-bg` 胶囊）内放「最新 / 最早」排序与刷新。当前排序 `is-active` 为主题色实心 + 白字，另一项默认 muted、悬停只转文字色；排序切换后回到第 1 页；刷新保持当前页，请求中图标旋转并禁用，悬停不改变禁用色 |
| 顶层条目 | 40px 圆形头像 + 内容列；头像取 Waline 返回的 `avatar`，缺省 / 加载失败用名字首字兜底 |
| 评论信息行 | 昵称（0.9375rem / 500，下缘 30% 高主题色荧光条，与 Markdown `strong` 一致）+ 相对时间 |
| 用户标签 | Waline 评论关联到注册用户时返回 `label`，渲染在昵称右侧的 `.post-comment-label` 胶囊（主题色 30% 底 + 主题色文字、0.6875rem、最长 8em 省略）；匿名评论不带标签，标签值在 Waline 后台的用户管理中设置 |
| 气泡卡片 | `--color-bg` 底 + `--radius-md`，内边距 `--space-3 --space-4`，装正文与底部行；底部行左侧设备信息、右侧点赞 / 回复操作组；二级评论内边距收为 `--space-2 --space-3` |
| 二级评论 | 容器只负责纵向节奏：与父评论正文同列（不再额外缩进），回复之间间距 `--space-4`；每条回复各自带头像、信息行与气泡卡片，不共用整块面板；回复按时间正序渲染，`reply_user` 提供被回复者，正文首段前插入 `.post-comment-mention` 的 `@昵称` |
| 二级条目 | 32px 头像、昵称与正文 0.875rem，与顶层拉开层级 |
| 时间 | `comment.js` 按 Waline 的 `time` 现算，规则同 `relative-time.html`：1 分钟内"刚刚"，之后 N 分钟 / 小时前，7 天内 N 天前，超过 7 天显示 `2006年1月2日`；`<time datetime>` 输出绝对时间，`title` 提供完整时间；页面停留时每分钟重算一次 |
| 设备信息 | IP 归属地取 `addr`，为空时不渲染；系统 / 浏览器按 `os` / `browser` 映射图标（Windows / Apple / Android / Linux；Chrome / Edge / Firefox / Safari），浏览器名与版本间补空格（Waline 输出 `Chrome140.0`），未知平台用通用图标兜底；三项均带 `title` |
| 回复按钮 | `button` + `fa-reply`，位于气泡右下角；默认 muted，悬停只转主题色、不铺底，`:focus-visible` 主题色描边；点击进入回复上下文 |
| 点赞 | 每条评论操作组左侧的心形按钮：未点赞为空心 `fa-regular fa-heart` + muted，悬停与已点赞都用 `--color-like` 明亮饱和红（§3.1）；已点赞为实心 + 该色；计数始终显示（0 也保留），用千分位并写进 `aria-label`。点击在点赞 / 取消之间切换：先乐观 ±1，`PUT /api/comment/<objectId>` 的 `{ like: true \| false }` 返回后以服务端 `like` 为准，请求期间禁用，失败回滚计数与点赞态；本机点赞状态按「服务地址#id」记在 `localStorage` 的 `inaline-comment-likes`，刷新 / 翻页后保持，取消时删除记录 |
| 正文链接 | 保留下划线（`text-underline-offset: 2px`）；正文不是 `.markdown` 作用域，不复用点状线链接样式 |
| 分页 | 复用列表页分页语言：36px 方形按钮、当前页实心主题色、悬停只换文字色；按 Waline 的 `totalPages`（顶层评论数）由 JS 生成首尾页 + 当前页左右各一页，跳过的页码用省略号收拢；总数不超过一页时整块 `hidden`；用 `button` 承载，不改变 URL；当前页 `aria-current="page"` |
| 空 / 加载 / 失败 | 首次加载显示「评论加载中…」；无评论显示「还没有评论，来抢沙发吧。」；请求失败显示「评论加载失败，点击右上角刷新重试。」，保留刷新按钮 |
| 正文 | `.post-comment-content` 带 `data-lightbox-group`，评论内图片按条成组预览（§5.4）；补了粗体（30% 主题色荧光条）、斜体、删除线、标题（压到正文级）、有序 / 无序列表、引用、行内代码、代码块、分隔线、表格的基础样式；`.wl-emoji` 按 1.5em 缩放并与文字基线对齐，`.wl-kaomoji` 整枚不折行；长链接 / 长英文串任意位置折行 |
| 可访问性 | `section` + `aria-labelledby`、`nav` + `aria-label`、表单 `aria-label`；头像纯装饰 `aria-hidden`；三个字段用 `label` 包裹输入框，左侧标签即可访问名称（不再重复 `aria-label`）；回复按钮带 `aria-label="回复 {昵称}"`；排序按钮用 `aria-pressed` 标记当前项；刷新按钮用 `aria-label`；列表区用 `aria-busy` 标记请求中；提交反馈用 `role="status"`；表情按钮用 `aria-haspopup="dialog"` / `aria-expanded` / `aria-controls` 指向面板，面板 `role="dialog"` 并接收焦点，选项卡用 `aria-pressed`，颜文字项带 `aria-label`；预览按钮用 `aria-pressed` 标记当前态；点赞按钮用 `aria-pressed` 标记是否已点赞，`aria-label` 带计数 |
| 锚点 | 评论区 `#comments` 与单条评论 `#comment-<id>` 均设 `scroll-margin-top`，落点让开 fixed Header；从侧栏近期评论等外部链接带 `#comment-<id>` 进入时（整页加载或 Swup 跨页导航），`comment.js` 在首次渲染后补一次定位（评论是异步插入的，浏览器不会自己滚） |
| 动效降级 | 评论 / 表单 / 排序 / 刷新按钮、表情选项卡 / 表情项、字段外框、输入框、分页与分割线雪花在 `prefers-reduced-motion` 下取消过渡 / 位移；刷新中的旋转图标也停住 |

### 8.9 待补充 ⏳

- 移动端目录入口：`≤1080px` 侧栏隐藏后文章页没有目录，待移动端两栏合一方案补齐。
- 评论图片上传、GIF 搜索等 Waline 客户端能力尚未接入；预览的轻量 Markdown 暂不支持表格、脚注与嵌套列表。

---

## 9. Markdown 正文排版 ✅

所有 Markdown 内容的排版集中在 `assets/css/_markdown.scss`，由内容容器上的 `.markdown` 类启用：
文章正文（`layouts/posts/page.html`）、自定义页（`layouts/custom/hero.html` / `plain.html`）、普通页面（`layouts/page.html`）、分区页内容（`layouts/section.html`）。
容器自身的卡片、宽度与栅格仍归 `_article.scss` / `_post.scss`，本文件只处理内容元素。
代码高亮配色单独放在 `_chroma.scss`（亮 / 暗分发）、`_chroma-light.scss`、`_chroma-dark.scss`；视频嵌入单独放在 `_embed.scss`（§9.7），标签页组件单独放在 `_tabs.scss`（§9.8），提示块单独放在 `_notice.scss`（§9.9）。

### 9.1 作用域与基础

| 项 | 规格 |
| --- | --- |
| 作用域 | `.markdown`；首尾直接子元素的外边距归零，容器内边距负责留白 |
| 基础字号 | `1rem / 1.9`；`overflow-wrap: break-word` |
| 段落 | `margin: 0 0 1.1em`，`text-wrap: pretty` |
| 过渡 | 链接与 `summary` 的颜色 `--duration-fast`；`prefers-reduced-motion` 下取消 |
| 选中 | 鼠标选中正文时，文字取 `--color-primary`，底色取 `--color-primary-soft` |

### 9.2 标题

| 层级 | 规格 |
| --- | --- |
| h1–h6 公共 | 字重 500、`line-height: 1.35`、`text-wrap: balance`、`scroll-margin-top: calc(--header-height + --space-4)`；标题前的四角星（`::before`，mask 取形）以 6s 逆时针匀速旋转；悬停标题右移 `--space-2`（h1 的文字与四角星移动，下划线留在原位，见下行）；标题内的链接跟随标题色、无下划线 |
| 四角星 | 颜色按层级取 `--color-heading-mark-1` … `--color-heading-mark-6`（h1 橙 / h2 紫 / h3 蓝 / h4 绿 / h5 粉 / h6 灰） |
| h1 | `1.875rem`；上间距 `--space-8`；`padding-bottom: var(--space-3)`，给下划线上的雪花留净空 |
| h1 下划线 | `::after` 伪元素绘制：2px 实线 `--color-hr-line`（与 §9.4 分割线同色同宽，但为实线），线上左端 5% 骑一枚主题色雪花（`\f2dc`）；悬停时 h1 文字 / 四角星右移 `--space-2`，伪元素反向平移让线留在原位，雪花用 `padding-left` 以 1s `ease-in-out` 滑到 `calc(95% - 20px)` |
| 复用 | `.md-h1` 类输出同一套 h1 视觉（四角星 / 2px 实线 + 雪花 / 悬停位移），供 Markdown 之外的 h2 使用；元素语义仍是 h2（分类 / 标签索引卡标题，§7.12） |
| h2 | `1.5rem`，上间距 `--space-8` |
| h3 | `1.25rem`，上间距 `--space-6` |
| h4 / h5 / h6 | `1.125rem` / `1rem` / `.9375rem`；h6 用 `--color-text-muted` |
| 动效降级 | `prefers-reduced-motion` 下四角星停转、悬停位移取消，h1 / `.md-h1` 下划线不再反向补偿、雪花也不滑动；打印时四角星停转 |

### 9.3 行内元素

| 元素 | 规格 |
| --- | --- |
| 链接 | `inline-block` + `max-width: 100%`；文字色 + 点状下划线（链接背景图：1px 圆点 / 4px 间距）+ 行尾外链图标（FA `arrow-up-right-from-square`，`::after`）；悬停整颗铺主题色、文字与图标转白、点状线被实心背景覆盖；标题内链接、图片链接、脚注引用不套用该样式；文章信息卡内的链接复用同一 mixin（§8.6），并在 `<a>` 外另加一枚 `fa-link` 图标；长链接允许跨行；`:focus-visible` 主题色描边 |
| strong / em | strong 字重 600，下缘叠 30% 高的主题色荧光条（`--color-primary-highlight`）；em 斜体 |
| del | `--color-text-muted` |
| mark | `--color-primary-soft` 底 + 小圆角 |
| kbd | `--color-surface` 底、1px 描边（下边 2px）、等宽字体、`--radius-sm`；`.8125em / 1.4` |
| sup / sub | `.75em`，`line-height: 0`，相对定位 |
| abbr | 虚线下划线 + `cursor: help` |

### 9.4 块级元素

| 元素 | 规格 |
| --- | --- |
| 列表 | `padding-left: 1.6em`；条目间 `.25em`；`::marker` 主题色，序号等宽 |
| 任务列表 | `li:has(> input[type="checkbox"])` 去圆点；checkbox `accent-color: --color-primary` |
| 引用 | 左侧 3px 主题色竖线（各层级同色）、`--color-quote-bg-1` 淡底、右侧两角 `--radius-md`（竖线所在的左上 / 左下保持直角，竖线不会被圆角吃掉），文字用 `--color-quote-text`（亮色 `#6A737D`，暗色 `#B6B1AA`）；嵌套引用竖线不变，底色按层级换 `--color-quote-bg-2` / `--color-quote-bg-3`，由浅到深；`render-blockquote.html` 在内容前铺一枚开引号（复用 `icon.html` 的 `quote` SVG，`1.5rem`，主题色 @ `opacity: .35`，绝对定位在左上角，上内边距为它留位）。Hugo 把首行 `[!NOTE]` 等识别为 alert 时（`.Type` 为 `alert`），改由提示块渲染（§9.9），不再输出开引号 |
| 行内代码 | `--font-mono`、`--color-surface` 底、1px 描边、`--radius-sm` |
| 代码块 | 由 `render-codeblock.html` 包成 macOS 代码窗口（见下节）；Chroma 只输出类名（`noClasses: false`、`lineNos: true`），配色见 `_chroma.scss` |
| 表格 | 渲染钩子 `render-table.html` 包一层 `.table-scroll`：表格 `width: 100%` 与父级同宽，内容超宽时由包装层横向滚动；包装层 1px `--color-border` 描边 + `--radius-md` 圆角，表头 / 行底色与滚动内容一起被圆角裁切；`.9375rem / 1.6`；单元格下边框、表头 `--color-bg` 底 + 加粗 + 不换行（与正文行区分；用 `--color-bg`，亮暗两套主题下都与 elevated 保持明度差）；默认不做斑马纹，鼠标移入行铺原来斑马纹那一档 `--color-bg` 浅底；`caption` 左对齐 muted 小字 |
| 图片 / 图注 | 图片 `max-width: 100%` + `--radius-md`；独占段落的图片居中成块，与文字同段时保持行内；`figure` 居中，`figcaption` muted 小字；点击图片打开预览（§5.4），`data-lightbox-*` 可指定大图、图注或跳过 |
| 分隔线 | 参考 Fomal：`2px` 虚线（`--color-hr-line`）+ 雪花图标（FA `\f2dc`，`--color-primary`）；图标默认在左 5%，悬停 1s 移到右 5%，`prefers-reduced-motion` 下不移动。样式抽成 `md-divider` mixin，评论区（§8.8）共用 |
| 脚注 | `.footnotes` 顶部细线 + muted 小字；隐藏 Goldmark 自带 `<hr>`；`.footnote-ref` 主题色、无下划线；序号 marker 弱化 |
| 定义列表 | `dt` 加粗，`dd` 左缩进 `--space-5`、muted |
| 折叠块 | `details` 描边 + `--color-surface` 底 + `--radius-md`；`summary` 悬停转主题色，展开时下方补分割线 |

**代码窗口**

由 `layouts/_markup/render-codeblock.html` 调用 `partials/code-window.html` 把 `.highlight` 包进 `.code-window`：窗口条 → 代码区 → 折叠开关；面板内抽出的代码块复用同一外壳（§9.8）。

| 项 | 规格 |
| --- | --- |
| 外壳 | `--code-window-border` 描边 + `--radius-md`，底色 `--code-window-bg`，`overflow: hidden` |
| 窗口条 | 高 `2.25rem`，底色 `--code-window-bar` + 底边 1px 描边；左侧依次为三枚 12px 交通灯（`--code-dot-*`，两种主题同色）与语言名（`--font-mono`、`.75rem`、`--code-window-fg`）；右侧依次为换行开关（`fa-level-down`，仅横向溢出时出现）、图标复制按钮与折叠开关（仅长代码出现） |
| 复制 | 按钮默认 `hidden`，`main.js` 找到代码列后露出并绑定；点击把代码文本写入剪贴板，成功时图标由 `fa-copy` 切为 `fa-check`、`aria-label` 改为"已复制"，1.6s 后复原。按钮 `1.75rem` 见方、无边框，悬停只提亮图标；无 JS 时按钮不出现 |
| 高亮 | `markup.highlight.noClasses: false` + `lineNos: true`：Chroma 只输出类名；`_chroma-light.scss`（JetBrains Light）与 `_chroma-dark.scss`（Darcula）提供两套配色，`_chroma.scss` 负责亮色默认与暗色覆盖；`--code-window-bg` 必须与 `.chroma` 背景一致 |
| 行号 | 表格布局：数字列 `width: 1%`、右对齐、右侧留 `--space-3`、`aria-hidden` 且移出 Tab 顺序；代码列左内边距为 0，间距只由数字列右侧留白提供；横向滚动由 `.code-window-body` 承担，数字列 `position: sticky; left: 0` 吸在左侧并铺代码区底色；行号色 `--code-window-line` |
| 换行 | `main.js` 检测 `.code-window-body` 是否横向溢出（`scrollWidth > clientWidth`，等宽字体就绪后重测一次），溢出时露出标题栏换行开关。点击切换 `.is-wrapped`：隐藏表格里的数字列，改用 CSS counter 在每个 `.line` 开头画行号（伪元素不进复制文本，续行与代码列左边缘对齐）；行号槽宽度按最大行号位数写入 `--code-line-digits`，用 `calc(位数 * 1ch)` 精确贴合数字，不预留固定宽度；`.cl` 改为 flex 项（`flex: 1; min-width: 0`）并 `white-space: pre-wrap` + `overflow-wrap: anywhere`，取消横向滚动。关闭后恢复表格行号与横向滚动。按钮 `aria-pressed` 与 `aria-label` 同步，激活时图标转主题色 |
| 折叠 | `main.js` 数 `.chroma .line`（取不到时按换行数兜底）；超过 12 行才露出底部折叠条与标题栏折叠开关，默认 `.is-collapsed`：代码区 `max-height: 18rem` + 4rem 底部渐隐，横向滚动在收起 / 展开状态都保留；≤12 行保持隐藏（模板 `hidden` + CSS `[hidden]` 兜底）。两个开关共用同一状态，点击任意一个都会同步另一处；箭头旋转、`aria-expanded` / `aria-label` 同步 |
| 降级 | 无 JS 时换行与折叠开关保持隐藏、代码完整显示；打印时展开折叠内容并隐藏换行 / 复制 / 折叠开关；`prefers-reduced-motion` 下按钮过渡取消 |

### 9.5 打印与降级

- 打印时链接保留下划线、隐藏链接图标；代码块 / 引用 / 表格 / 图 / details `break-inside: avoid`，h1–h3 `break-after: avoid`。
- 打印时代码窗口展开被折叠的内容，并隐藏换行 / 复制 / 折叠开关；标题四角星停止旋转。
- `prefers-reduced-motion` 下取消链接、`summary` 与表格行悬停的颜色过渡；标题四角星停转、标题悬停位移取消；代码窗口按钮过渡取消。

### 9.6 数学公式 ✅

| 项 | 规格 |
| --- | --- |
| 解析 | `markup.goldmark.extensions.passthrough`：行内 `$...$`，块级 `$$...$$`；公式在 Markdown 阶段原样保留，`_`、`*` 等不会被当作强调。只启用 `$` 系分隔符，避免 `\[...\]` 与正文里的转义方括号冲突 |
| 渲染 | `layouts/_markup/render-passthrough.html` 在构建时调用 `transform.ToMath`（Hugo 内置 KaTeX WASM）：`output: mathml`，`displayMode` 按 `.Type` 区分行内 / 块级；页面输出即最终公式，不加载前端 KaTeX / MathJax，也不依赖 CDN |
| 启用 | 所有页面自动生效，无需 front matter 开关 |
| 样式 | 行内 `<math>` 跟随正文；块级输出外层还有一层 `<span class="katex">`，用 `:has(> math[display="block"])` 把它转成块容器；`math[display="block"]` 以 `fit-content` 收缩后居中，上下 `1.5em`，过宽时自身横向滚动，不撑破正文列 |
| 降级 | 渲染失败时 `warnf` 并在原位置输出原始 LaTeX；页面无 JS 依赖，显示依赖浏览器原生 MathML（Chrome 109+ / Firefox / Safari） |

### 9.7 视频嵌入（bilibili 短代码）✅

由 `layouts/shortcodes/bilibili.html` 输出 `.bilibili-embed`，样式见 `_embed.scss`；播放器使用 B 站官方 `player.html` iframe，不加载主题脚本。

| 项 | 规格 |
| --- | --- |
| 用法 | `{{< bilibili bvid="BV…" >}}` 或 `{{< bilibili aid="…" >}}`；`bvid` / `aid` 必填其一，同时出现时优先 `bvid` 并构建告警，都缺失时 `errorf` 终止构建 |
| 参数 | `page`（默认 `1`）、`autoplay`（`0`）、`danmaku`（`1`）、`high_quality`（`1`）取 `0` / `1`；`title` 覆盖 iframe 的无障碍名称（默认「Bilibili 视频」） |
| 来源 | iframe 指向 `https://player.bilibili.com/player.html`，协议固定为 https；`loading="lazy"`、`allowfullscreen`、`allow="autoplay; fullscreen; picture-in-picture"` |
| 容器 | `.markdown .bilibili-embed`：`aspect-ratio: 16 / 9` + `overflow: hidden`，1px `--color-border` 描边 + `--radius-md` 圆角，上下 `1.5em`；iframe `position: absolute; inset: 0` 填满，窄屏等比缩小，不给正文列添横向滚动 |
| 降级 | 不依赖 JS；B 站不可达时只留空容器与描边，不影响正文其余内容；`autoplay=1` 是否生效取决于浏览器自动播放策略 |

### 9.8 标签页（tabs 短代码）✅

由 `layouts/shortcodes/tabs.html` / `tab.html` 输出导航条与面板，样式见 `_tabs.scss`，交互见 `assets/js/tabs.js`。

| 项 | 规格 |
| --- | --- |
| 用法 | `{{< tabs >}}` 内放一至多个 `{{< tab name="…" >}}…{{< /tab >}}`；面板内容按 Markdown 渲染（`markdownify`），可继续嵌套其他短代码 |
| 参数 | `tabs`：`label`（导航区无障碍名称，默认「标签页」）、`id`（根元素 id 与面板 id 前缀，默认 `tabs-<序号>`）；`tab`：`name`（必填，也接受第一个位置参数）、`icon`（可选 Font Awesome 类名） |
| 生成 | 子短代码先把面板数据登记到父短代码的 `.Store`；父模板在全部子模板渲染完后按序号排序，生成单一的 `role="tablist"` 与 `.Inner` 面板 |
| 结构 | 根 `.tabs[data-tabs]` → `.tabs-nav[role="tablist"]`（按钮 `role="tab"` + `aria-selected` + 轮换 `tabindex`）+ `.tabs-panels`（`.tabs-panel[role="tabpanel"]`，首项 `is-active`） |
| 交互 | `tabs.js` 以页面模块注册；JS 就绪后给根元素加 `data-tabs-ready`、露出导航条，并用 `hidden` 收起非当前面板，默认激活第一个；点击与 ← / → / Home / End 由 `document` 级委托处理，`tabindex` 与 `aria-selected` 同步 |
| 嵌套 | 面板内可再嵌套 `tabs`；内层必须显式设置唯一的 `id`（`markdownify` 内短代码序号会从 0 重算，自动 id 可能重复）。`tabs.js` 按最近的 `[data-tabs]` 根元素划分按钮与面板，外层切换不会影响内层状态 |
| 代码块 | 面板内的围栏代码块由 `partials/markdown-blocks.html` 在 `markdownify` 前抽出，单独高亮后套用与正文相同的代码窗口；代码示例里的短代码保持字面量，不会被二次解析执行。仅处理三反引号及以上的围栏，面板内不要再嵌套围栏 |
| 样式 | 导航条铺 `--color-surface` + 底边描边，标签为 `--font-ui`；选中 / 悬停项转主题色，下划线为 2px 圆角条、宽度过渡（与 §6.3 导航同款）；面板内边距 `--space-5`，首尾块外边距归零；窄屏导航横向滚动、面板收到 `--space-4` |
| 降级 | 无 JS 时导航条保持 `hidden`，所有面板连同小标题按顺序展开（虚线分隔），内容不丢；打印隐藏导航条并展开全部面板；`prefers-reduced-motion` 下取消下划线过渡 |
| 目录 | 面板内的标题由 `markdownify` 渲染，不进入文章目录；面板首尾块的上下外边距由面板内边距接管 |

### 9.9 提示块（notice 短代码与 GFM Alerts）✅

由 `partials/notice.html` 统一输出，`layouts/shortcodes/notice.html` 与 `layouts/_markup/render-blockquote.html` 只是两条入口；样式见 `_notice.scss`。

| 项 | 规格 |
| --- | --- |
| 入口 | 短代码 `{{< notice >}}…{{< /notice >}}`；或 Markdown 引用块首行写 `> [!NOTE]` 等 GFM Alerts（Hugo 内置 alert 解析，兼容 GitHub / Obsidian / Typora），扩展语法可在标记后加 `+` / `-`，当前不处理折叠 |
| 类型 | `note` / `tip` / `important` / `warning` / `caution`；默认 `note`，未知类型构建告警并回退 `note`；短代码可用 `type` 参数或第一个位置参数 |
| 标题 | 短代码 `title` 参数；GFM 写法在标记后同一行写标题（`> [!TIP] 自定义标题`），支持行内 Markdown。缺省用类型中文名（备注 / 提示 / 重要 / 警告 / 危险）；短代码 `title=""` 隐藏标题行 |
| 图标 | 短代码 `icon` 参数，填完整的 Font Awesome 类名（如 `fa-solid fa-rocket`、`fa-brands fa-node-js`）；缺省按类型取 `fa-solid` 的 info / bulb / circle-exclamation / triangle-exclamation / circle-xmark |
| 结构 | `.md-notice.md-notice--<type>`（`role="note"`）→ 可选 `.md-notice-title`（图标 + 标题）+ `.md-notice-body` |
| 样式 | 与引用块同骨架：左侧 3px 类型强调色竖线、右侧 `--radius-md` 圆角、类型淡底；标题与图标取强调色，正文仍用 `--color-text`；强调色 / 淡底由 `--notice-<type>-accent` / `--notice-<type>-bg` 提供，亮暗共用一套（§3.1） |
| 内容 | 短代码正文走 `markdownify`，可嵌套其他短代码；GFM 写法直接输出 Hugo 剥离标记行后的 `.Text`；首尾块外边距归零，块级元素沿用 `.markdown` 排版 |
| 降级 | 不依赖 JavaScript；打印时 `break-inside: avoid`；扩展语法的折叠标记不生效，内容始终展开 |

---

## 10. 自定义页面 ✅

站内自定义页面（关于、友链等）统一使用 `type: custom` + front matter `layout` 选择模板：`hero`（带顶部大图，文章式）与 `plain`（无大图，正文卡 + 通用侧栏）。评论区由 front matter 的 `comments` 控制。关于页（`/about/`）与友链页（`/links/`）分别是两套模板的实例。

### 10.1 模板约定

| 项 | hero | plain |
| --- | --- | --- |
| 模板 | `layouts/custom/hero.html` | `layouts/custom/plain.html` |
| front matter | `type: custom` + `layout: hero` | `type: custom` + `layout: plain` |
| 标题 | front matter 的 `title`，叠在顶部大图上 | 正文 Markdown 的 `# 标题`；模板不输出标题 |
| 顶部 | `partials/post-hero.html`（与文章页共用）：封面 / 标题 / 日期 / 阅读时长 / 字数 / 浪花 | 无大图；`.main` 保持普通内页上边距 |
| 正文卡 | `.post-content`（`_article.scss`），`--space-6` 内边距 | `.custom-content`（`_custom.scss`），`--space-6`（≤560px 收为 `--space-5`） |
| 侧栏 | 文章侧栏：博主卡 +（目录 + 最新文章）吸顶组 | 通用侧栏：博主卡 + 最新文章 + 近期评论 + 分类 + 标签 |
| 信息卡 | `article-meta.html` | 无 |
| 上一篇 / 下一篇 | 不渲染（自定义页不属于 posts，没有相邻页） | 不渲染 |
| 评论区 | `comments: true` 时渲染 `post-comments.html`；评论脚本 Waline 可用时全局加载，由 `page:view` 按当前 section 接管 | 同左 |
| 页面状态 | `body.has-post-hero` + `.main--post`；页脚封面背景 | 普通 Header / main；页脚封面背景 |
| 页脚 | 同文章页，`main.js` 写 `--footer-cover` | 同左 |

**Front matter 约定**

```yaml
---
title: "页面标题"
type: custom
layout: hero       # 或 plain
comments: true     # 可选；仅 true 渲染评论区
---
```

- `comments` 缺省 / false：不输出评论区骨架，也不加载 emoji / format / comment 脚本；Waline 总开关仍由 `params.waline` 控制。
- `type: custom` 的页面是常规页（kind page），URL 由文件路径决定；不属于 posts 分区，因此不会进入首页 / 归档 / 分类 / 标签列表，也不计入侧栏文章数。
- 两种模板都输出页脚封面，走 `footer.html` 的封面池逻辑（§7.9）。
- hero 模板的封面：front matter `cover` 优先，未配置由 `post-cover.html` 回退封面池；plain 模板没有大图，封面池也用于页脚。
- CSS 分层：hero 复用 `_article.scss`；plain 的外层正文卡在 `_custom.scss`，页内的友链组件在 `_links.scss`，两者不互相依赖。

### 10.2 关于页（hero 示例）

`content/about.md`：

| 项 | 规格 |
| --- | --- |
| front matter | `type: custom`、`layout: hero`、`comments: true`；`title` 关于 |
| 结构 | 与文章页一致：顶部大图 → 正文卡 + 文章侧栏 → 信息卡 → 评论区；没有上一篇 / 下一篇 |
| 侧栏 | 正文有 3 个 h2，目录达到 `min_headings`，显示「博主卡 +（目录 + 最新文章）吸顶组」 |
| 页脚 | 文章页同款封面背景 |
| 内容 | 自我介绍 / 关于我 / 这里有什么 / 联系；标题与正文排版沿用 §9 |

### 10.3 友链页（plain 示例）

`content/links.md`（常规页，URL `/links/`）：

| 项 | 规格 |
| --- | --- |
| front matter | `type: custom`、`layout: plain`、`comments: true`；`title` 友链 |
| 结构 | 无顶部大图；单个 `.custom-content` 正文卡 + 通用侧栏；正文卡末尾接评论区 |
| 标题 | 正文 Markdown 的 `# 友链`（模板不输出标题） |
| 内容 | Markdown 简介 → `friend-links` 站点网格 → 「申请友链」小节（YAML 代码块，代码窗口自带复制按钮）→ 评论区 |
| 页脚 | 封面背景（custom 类型统一） |
| 评论区 | `comments: true`；评论路径 `/links/`，用于接收友链申请留言 |

### 10.4 友链站点卡片

站点由短代码 `friend-links` 生成，短代码内容是一段 YAML 站点数组；正文其余部分仍是普通 Markdown。

| 项 | 规格 |
| --- | --- |
| 用法 | `{{< friend-links >}}` … `{{< /friend-links >}}`，中间写 YAML 数组；`{{< … >}}` 形式（而非 `{{% … %}}`）保证内容不被 Markdown 二次处理 |
| 字段 | `name`（站点名）、`url`（站点地址，必填）；`desc`（一句话简介，兼容 `description`）、`cover`（站点缩略图）、`avatar`（站点图标，兼容 `logo`）可选 |
| 图片 | `cover` / `avatar` 支持网络地址（http/https/协议相对）与 assets 路径，走 `link-image.html` 解析（与 `post-cover.html` / `author-avatar.html` 同一套规则）；缺图时分别渲染渐变地球占位与通用链接图标，构建告警 |
| 网格 | `.friend-links`：三列等宽（`repeat(3, minmax(0, 1fr))`），间距 `--space-4`；≤768px 两列，≤560px 单列 |
| 卡片 | 整卡一条 `<a>`；`--color-elevated` 底 + 1px `--color-border` 描边 + `--radius-lg`；**不用阴影**——外层正文卡已有 `--shadow-sm`，内层再叠阴影会糊成一片，层级靠描边区分 |
| 缩略图 | 卡片上方，`aspect-ratio: 16 / 10`，`object-fit: cover`；上两角跟随卡片圆角，下两角与信息区相接保持直角；只在指针落在缩略图上时 `scale(1.04)` |
| 信息区 | 缩略图下方的 `--color-elevated` 面：40px 圆形图标（`border-radius: 50%` + 1px 描边）、名称（`1rem / 600`、单行省略）、简介（`0.875rem` muted、`line-clamp: 2`）；右上角外链箭头默认隐藏 |
| 悬停 | 描边转 `--color-primary`，卡片 `translateY(-2px)`，名称转主题色，外链箭头淡入；`:focus-visible` 同样亮起并加主题色描边；不改变整卡背景 |
| 链接 | 外链 `target="_blank"` + `rel="noopener"`；站内路径（`/` 开头）过 `relURL`，当前页打开 |
| 语义 | `<ul>` / `<li>` / `<a>`；缩略图与图标 `alt=""`（名称已提供文字），箭头 `aria-hidden`；图标带 `data-lightbox-ignore`，不参与图片预览，光标保持手型 |
| 数据与缩略图 | 友链写在 `content/links.md`；缩略图由 `scripts/screenshot-friend-links.py` 批量生成（1920×1080 视口截图后压成 1280×720 JPEG），存放在 `assets/images/links/`，文件名由域名生成 |

### 10.5 维护约定

- 新增自定义页：新建 `content/<slug>.md`，按 §10.1 的 front matter 选择 hero / plain；hero 页标题写 front matter，plain 页标题写正文 `#`。
- 友链数据与页面文案同在 `content/links.md`；新增站点只加一条 YAML 条目，图片既可以是网络 URL，也可以放进 `assets/` 后用相对路径引用。
- 新增站点后运行 `python3 scripts/screenshot-friend-links.py --only <slug>` 生成缩略图，再把 `cover: images/links/<slug>.jpg` 写进条目；站点暂时不可访问时，把整条 YAML 注释掉并注明原因。
- 自定义页不属于 posts 分区，不会进入文章列表 / 归档；需要作为文章发布的内容请放进 `content/posts/`。

---

## 11. SEO 与镜像站点 ✅

站点图标（favicon）由 `params.favicon` 配置：网络地址（http / https / 协议相对）原样引用，本地图片写 assets 路径并在构建时指纹化（换图后 URL 自动更新，绕过浏览器对 favicon 的强缓存）。留空 / 删除则不输出 `<link rel="icon">`；资源找不到时构建告警，同样不输出。示例站点使用 `assets/images/favicon.png`（网络头像转存为本地 PNG）。

**Open Graph / Twitter Card**：每页输出 `og:type`、`og:title`、`og:description`、`og:url`、`og:site_name`、`og:locale` 与 `twitter:card` / `twitter:title` / `twitter:description`；posts / moments 的页面额外输出 `article:published_time` / `article:modified_time` / `article:tag`，`og:type` 为 `article`。`og:image` 取页面封面，缺省回退封面池第一张，统一转成绝对 URL，并同步输出 `og:image:alt` / `twitter:image`。

**JSON-LD**：首页输出 `WebSite`（含指向 `/search/?q=` 的 `SearchAction`）与 `Person`；posts / moments 的页面输出 `BlogPosting`（headline、description、image、datePublished、dateModified、author、publisher、articleSection、keywords）；section / taxonomy / term 输出 `CollectionPage`，搜索页 `SearchResultsPage`，其余页面 `WebPage`。脚本固定 `id="inaline-jsonld"`，Swup 导航时整块同步。

**robots.txt**：`enableRobotsTXT: true` 配合 `layouts/robots.txt`，主站输出 `Allow: /`、`Disallow: /search/` 与 `Sitemap` 声明；镜像构建省略 Sitemap 行。`/search/` 同时在 `content/search/_index.md` 设置 `sitemap.disable: true`，避免 sitemap 提交被 robots 拦截。

站点默认保持可索引；只有在“镜像构建”时，`head.html` 才输出镜像声明。

| 项 | 规格 |
| --- | --- |
| 开关 | 构建环境变量 `SEO_MIRROR_OF=<主站根地址>`；也可用 `params.seo.mirror_of`，环境变量优先 |
| 安全策略 | `hugo.yaml` 的 `security.funcs.getenv` 已放行 `SEO_MIRROR_OF`，否则 Hugo 会拒绝模板读取该变量 |
| 输出 | `<link rel="canonical" href="主站根地址 + 当前页 .RelPermalink">` 与 `<meta name="robots" content="noindex, follow">` |
| 主站构建 | 不设置变量，不输出 canonical / noindex，搜索引擎正常收录 |
| 适用范围 | 路径结构与主站一致的镜像站（例如 `cf.inaline.net`）；若镜像部署在子路径，需同步调整 canonical 拼接 |
| 多语言 | 真实翻译站点应使用自指 canonical + `hreflang` 互链，而不是 `noindex`；当前实现针对同内容镜像 |
| 构建期 vs 请求期 | 搜索引擎读取构建产物；URL 查询参数或前端 JS 注入的 meta 不会被可靠识别，因此使用构建期环境变量 |
| SPA 导航 | Swup 在 `content:replace` 同步 `<title>`、`meta[name=description]`、`meta[name=robots]`、`link[rel=canonical]`、OG / Twitter / article 元信息与 `#inaline-jsonld`，与整页加载的结果保持一致（§5.5） |
| 配置示例 | `SEO_MIRROR_OF=https://inaline.net hugo --minify --baseURL https://cf.inaline.net/` |
