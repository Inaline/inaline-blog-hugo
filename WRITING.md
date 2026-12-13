# 写作指南

本仓库没有图形后台，所有内容都是 Markdown 文件 + front matter，提交并推送到 `main` 后自动部署。本文覆盖内容类型、front matter、正文能力、短代码与发布流程；主题结构与视觉规范见 `DESIGN.md`。

相关文档：

- `.github/DEPLOY.md`：服务器、Cloudflare、Waline 的部署与运维细节
- `DESIGN.md`：主题设计、Markdown 渲染、组件规范
- `CLAUDE.md`：本地 Claude Code 工作约定（develop 分支跟踪，发布到 main 时不带过去）

环境：Hugo **v0.171.1**、Dart Sass 1.108.2、Go 1.24.4。发布静态内容不需要 Node；只有本地跑 Waline 评论服务时才需要 Node 26。

## 0. 内容类型速查

| 类型 | 源文件 | 新建方式 | URL | 出现在 |
| --- | --- | --- | --- | --- |
| 文章 | `content/posts/<文件名>.md` 或 `content/posts/<文件名>/index.md` | `hugo new content posts/...` | `/posts/<文件名>/` | 首页、归档、分类 / 标签词条页、搜索、RSS |
| 动态 | `content/moments/<文件名>.md` | `hugo new content moments/...` | `/moments/<文件名>/` | `/moments/` 列表、搜索 |
| 分类词条 | `content/categories/<词条>/_index.md` | 手动创建 | `/categories/<slug>/` | 分类索引、词条页、移动端抽屉、桌面侧栏 |
| 标签词条 | `content/tags/<词条>/_index.md` | 手动创建 | `/tags/<slug>/` | 标签索引、词条页、标签云 |
| 自定义页 | `content/<文件名>.md` | 手动创建 | `/<文件名>/` | 仅导航与直接访问；不进列表、归档、搜索 |

动态不进入首页、归档、分类 / 标签列表；自定义页不属于 `posts` 分区，也不进入任何文章列表。搜索索引只收录文章与动态。

## 1. 环境与分支

```bash
git switch main
git pull --rebase
```

| 分支 | 用途 | 是否自动部署 |
| --- | --- | --- |
| `main` | **生产内容 + 生产配置**。文章、动态、词条、页面都写在这里 | 是，push 即部署 |
| `develop` | 主题 / 代码开发、本地 Waline（`localhost:8360`）、演示内容 | 否 |

- 写作与发布在 `main` 上进行；主题、样式、脚本、文档改动在 `develop` 上开发，再按 `CLAUDE.md` 的说明把代码相关提交 cherry-pick 到 `main`。
- **不要**把 `develop` 整体合并进 `main`，会把演示内容和 localhost 的 Waline 配置带进生产。
- 两个分支的 `hugo.yaml` 不要混用：`main` 的 Waline 指向 `https://waline.inaline.net`，`develop` 指向 `http://localhost:8360`。

### 1.1 日常脚本（可选）

仓库自带 `scripts/blog.sh`，把常用操作收进一个交互菜单。直接运行：

```bash
./scripts/blog.sh
```

也可以带子命令：

| 命令 | 作用 |
| --- | --- |
| `./scripts/blog.sh preview` | `hugo server -D`，预览含草稿 |
| `./scripts/blog.sh post` | 交互填写 front matter，新建文章 |
| `./scripts/blog.sh moment` | 按当前时间命名，新建动态 |
| `./scripts/blog.sh check` | `hugo --minify` 构建检查 |
| `./scripts/blog.sh publish [文件]` | 选草稿或改动文件，`draft: false`、构建校验、`git commit` |

`publish` 只提交目标文件，不会带上其他暂存内容；它也**不会 push**，提交后会打印手动 `git push` 命令。也可以直接写 `./scripts/blog.sh publish my-post`。新建文章时脚本会校验 slug、列出已有分类/标签，并对新中文词条提示补 `_index.md`。

## 2. 文章

### 2.1 新建文章

```bash
hugo new content posts/hugo-deploy-notes.md
```

- 文件名就是 URL：`content/posts/hugo-deploy-notes.md` → `/posts/hugo-deploy-notes/`。
- 文件名用 **ASCII 小写 + 连字符**，不要用中文或空格。
- **发布后不要改文件名。** Waline 的评论按页面路径存储，改名等于换了一篇文章，旧评论不会跟过来。
- 文章需要本地图片时用 page bundle：`hugo new content posts/my-post/index.md`，图片放同一目录，正文写 `![](photo.jpg)`。
- 文件由 `archetypes/default.md` 生成，默认 `draft: true`。

### 2.2 Front matter

```yaml
---
title: "文章标题"
date: 2026-12-04T21:30:00+08:00
lastmod: 2026-12-06T10:00:00+08:00 # 可选，修改文章时再写
draft: true
categories: ["技术"]
tags: ["Hugo", "教程"]
summary: "显示在文章卡片和搜索结果里的一句话摘要。"
# description: "可选；优先级高于 summary，用于 meta / 卡片 / 搜索。"
cover: "images/cover/cover2.jpg"
# pinned: true
# author: "Inaline"
---
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 标题。卡片、浏览器标签、搜索都用它。`hugo new` 会按文件名生成英文标题，记得改掉。 |
| `date` | 建议 | 发布时间，带时区，统一 `+08:00`。列表排序和文章页日期都用它；**未来时间不会被生产构建**。 |
| `lastmod` | 否 | 文章末尾信息卡的「更新于」。不写时回退到 `date`。 |
| `draft` | 是 | 写作中 `true`，发布时改为 `false`。生产构建不包含草稿。 |
| `categories` | 否 | 分类数组，只对文章有效。值必须与 `content/categories/<词条>/` 的目录名完全一致。 |
| `tags` | 否 | 标签数组，规则同上，目录在 `content/tags/` 下。 |
| `summary` | 否 | 卡片摘要；不写时由正文自动截取。搜索索引也用它。 |
| `description` | 否 | 可选覆盖项：`<meta name="description">`、卡片摘要、搜索摘要都优先用它。 |
| `cover` | 否 | 封面：网络 URL，或 `assets/` 下的路径（如 `images/cover/cover2.jpg`）。不写时从 `params.hero.covers` 封面池轮换取一张。**不支持 page bundle 里的图片。** |
| `pinned` | 否 | `true` 时卡片封面角显示「置顶」角标，并在首页、分类 / 标签词条页排到列表最前（置顶组内仍按日期倒序）。归档、侧栏「最新文章」与动态页不受影响。 |
| `author` | 否 | 覆盖文章信息卡里的作者，默认取站点 `params.author`。 |
| `aliases` | 否 | 文章改 URL 时填旧路径，如 `["/posts/old-name/"]`。 |

关于评论：

- 文章页的评论区由全局 Waline 开关控制，**文章 front matter 里的 `comments` 无效**。
- 只有 `type: custom` 的自定义页才用 `comments: true` 打开评论区（见第 5 节）。

自定义封面放在根目录 `assets/images/cover/`，`cover` 写 `images/cover/xxx.jpg`。`assets/` 里的文件只有被模板引用时才会发布，正文里直接写 `assets` 路径会 404。

### 2.3 正文写法

- 一级标题留给文章标题，正文从 `##` 开始；文章页侧栏目录取 `##` / `###`（`h2` / `h3`），至少两个标题才渲染目录。
- 代码块标注语言（如 `js`、`go`），主题会渲染成 macOS 窗口样式并做语法高亮。
- 数学公式只支持 `$...$` 和 `$$...$$`，构建时转成 MathML；不要用 `\[...\]`。
- 表格、引用、任务列表、脚注、定义列表、折叠块等语法都有专门样式，见第 6 节。
- 卡片上的阅读时长是估算值：正文去空白后的字符数 ÷ 400 字/分钟。

### 2.4 本地预览

```bash
hugo server -D
```

打开 `http://localhost:1313/posts/my-first-post/`。

- 草稿默认不构建，必须加 `-D`；日期在未来时再加 `-F`。
- 预览会热更新，改文件后不用重启。
- `main` 上的预览使用**生产 Waline**；按当前 `SECURE_DOMAINS` 配置，`localhost` 不在允许列表里，评论区可能返回 403，正文不受影响。要调评论功能请到 `develop` 用本地 Waline。

### 2.5 发布前检查

- [ ] `draft: false`
- [ ] `date` 带 `+08:00`，且不是未来时间
- [ ] `title` / `summary` / `cover` 已填
- [ ] `categories` / `tags` 正确；中文词条页是否已建（见第 4 节）
- [ ] 文件名已最终确定（发布后不要改）
- [ ] `hugo --minify` 通过，预览过桌面和手机宽度

发布步骤见第 7 节。

## 3. 动态（moments）

### 3.1 新建动态

```bash
hugo new content moments/2026-12-04-morning.md
```

URL 为 `/moments/2026-12-04-morning/`，发布后同样不要改文件名。

### 3.2 Front matter

```yaml
---
title: "2026-12-04 09:00 的动态" # 仅用于浏览器标签 / RSS，不显示在动态卡里
date: 2026-12-04T09:00:00+08:00
draft: true
images:
  - "https://example.com/photo.jpg"
  - src: "images/cover/cover1.jpg"
    alt: "照片说明"
---
```

| 字段 | 说明 |
| --- | --- |
| `title` | 只用于浏览器标签和 RSS；`archetypes/moments.md` 会按当前时间自动生成。 |
| `date` | 发布时间，列表倒序与卡片底部时间都用它。 |
| `draft` | 发布时必须为 `false`。 |
| `images` | 配图数组。字符串写法只有地址；需要图注时写 `{ src, alt }`。 |
| `categories` / `tags` | **不要加**，动态不参与分类 / 标签。 |

### 3.3 配图

`images` 里的 `src` 按以下顺序解析：

1. 网络 URL（`http://` / `https://`）；
2. 页面资源（page bundle 同目录文件，如 `content/moments/2026-12-04-morning/photo.jpg`）；
3. `assets/` 路径（如 `images/cover/cover1.jpg`）。

点开配图会进入全站灯箱，同一条动态里的图片归为同一组；`alt` 会作为图注显示。图片找不到时构建会告警并跳过。

动态页顶部封面与签名不写在单条动态里，而在 `hugo.yaml` 的 `params.moments` 配置（`cover` / `bio`），留空时分别回退封面池第一张与站点简介。

### 3.4 展示与评论

- 动态只出现在 `/moments/` 列表与全站搜索里，不进首页、归档、分类 / 标签列表。
- 列表页每条显示评论数，详情页 `/moments/<文件名>/` 下方才有评论区；评论同样由全局 Waline 开关控制。

## 4. 分类与标签

分类 / 标签只作用于 `posts` 下的文章。文章 front matter 里的值会生成词条页，词条页 URL 取 `_index.md` 的 `slug`。

### 4.1 词条页格式

`content/tags/教程/_index.md`：

```yaml
---
title: "教程"
slug: "tutorial"
aliases: ["/tags/教程/"] # 可选；旧中文路径会 301 到这里
---
```

分类同理，目录换成 `content/categories/教程/_index.md`。

规则：

- 目录名必须和文章 front matter 里的值**完全一致**（含大小写）。
- **中文词条必须建词条页并配 ASCII `slug`**，否则 URL 会回退成中文路径（`/tags/%E6%95%99%E7%A8%8B/`）。
- 纯 ASCII 词条（`Hugo`、`Rust`）可以不建词条页，URL 会回退成小写标题。
- `aliases` 用于把旧的中文路径重定向到 `slug` URL；新词条可以不写。
- 词条页的正文内容不会渲染，`_index.md` 只承担元数据。
- 词条页与引用它的文章放在同一个提交里。

### 4.2 新增分类

```bash
mkdir -p content/categories/教程
```

创建 `_index.md`：

```yaml
---
title: "教程"
slug: "tutorial"
aliases: ["/categories/教程/"]
icon: "fa-solid fa-code"
---
```

- `icon` 可选，填 Font Awesome 6 Free 类名；会显示在移动端抽屉的「分类」tab 和桌面侧栏分类卡里。
- 不配 `icon` 时用 `fa-regular fa-folder` 兜底。
- 最终 URL：`/categories/tutorial/`。

### 4.3 新增标签

```bash
mkdir -p content/tags/教程
```

```yaml
---
title: "教程"
slug: "tutorial"
aliases: ["/tags/教程/"]
---
```

标签没有图标配置，最终 URL：`/tags/tutorial/`。

建之前先看看有没有可复用的旧词条：

```bash
find content/tags content/categories -mindepth 1 -maxdepth 1 -type d
```

## 5. 自定义页面

自定义页用于「关于」「友链」这类不属于文章列表的独立页面。它们有专用布局，不出现在首页、归档、分类 / 标签列表和搜索结果里。

### 5.1 两种布局

| `layout` | 外观 | 标题 | 右侧栏 |
| --- | --- | --- | --- |
| `hero` | 顶部大图，标题叠在图上 | 自动显示 front matter 的 `title` | 博主卡 + 目录 + 最新文章（与文章页同一套） |
| `plain` | 无顶部大图，内容直接落在白色卡片里 | **不会自动显示**，需要在正文开头写 `# 标题` | 通用侧栏（博主卡 + 最新文章 + 近期评论 + 分类 + 标签） |

两者都必须设置 `type: custom`。

### 5.2 新建页面

新建 `content/guestbook.md`（文件名即 URL，`/guestbook/`）。

`hero` 布局示例：

```markdown
---
title: "关于"
date: 2026-10-03T21:00:00+08:00
draft: false
type: custom
layout: hero
comments: true
description: "关于我和这个博客。"
---

正文从普通段落开始，标题已经由顶部大图渲染，不需要再写 `#`。
```

`plain` 布局示例：

```markdown
---
title: "友链"
date: 2026-10-04T00:00:00+08:00
draft: false
type: custom
layout: plain
comments: true
description: "一路同行，感谢遇见。"
---

# 友链

标题写在正文里，否则页面上看不到标题。
```

| 字段 | 说明 |
| --- | --- |
| `type` | 固定 `custom`。 |
| `layout` | `hero` 或 `plain`。 |
| `comments` | `true` 时在正文下方渲染 Waline 评论区；不写 / `false` 则整块不渲染。 |
| `description` | 页面 `<meta name="description">`。 |
| `date` / `lastmod` | 与文章一致，`date` 参与发布时间。 |

### 5.3 加入导航

自定义页建好后只能通过 URL 或站内链接访问。要出现在标题栏导航和移动端抽屉的「页面」tab，在 `hugo.yaml` 的 `menu.main` 里加一项：

```yaml
menu:
  main:
    - name: "留言板"
      pageRef: "/guestbook/"
      weight: 60
      params:
        icon: "fa-solid fa-comment"
```

- `pageRef` 指向页面路径；外链改用 `url`。
- `weight` 控制同级排序，数字小的在前。
- `params.icon` 填 Font Awesome 类名；不填则该菜单项没有图标。
- 二级菜单用 `parent` 指向父项的 `identifier`，例如「更多」下的归档、标签。

### 5.4 现有页面

- `content/about.md`：`layout: hero`，带顶部大图、目录与文章侧栏。
- `content/links.md`：`layout: plain`，正文标题写 `# 友链`，友链网格由短代码生成（见 §6.5）。

## 6. Markdown、代码块与短代码

### 6.1 Markdown 能力

正文统一用 Markdown（Goldmark），支持：

| 能力 | 写法 / 说明 |
| --- | --- |
| 标题 | `##` 到 `######`；文章页目录只取 `h2` / `h3` |
| 列表 | 有序 / 无序 / 任务列表 `- [ ]`；标记颜色与序号由主题接管 |
| 表格 | 标准 Markdown 表格；超宽时横向滚动，不会撑破正文列 |
| 引用 | `>`；左侧主题色竖线 + 淡底，支持嵌套 |
| 提示块 | GFM Alerts：引用块首行写 `> [!NOTE]` 等；也可以用 `notice` 短代码（见 §6.5） |
| 代码 | 行内 `` `code` ``；代码块用围栏并标注语言 |
| 行内样式 | `**加粗**`、`*斜体*`、`~~删除线~~`；高亮与按键用 HTML：`<mark>高亮</mark>`、`<kbd>Ctrl</kbd>` |
| 脚注 | `[^1]` 与 `[^1]: 内容` |
| 定义列表 | Goldmark 扩展：术语单独一行，下一行以 `: ` 开头写定义 |
| 折叠块 | `<details><summary>标题</summary>内容</details>` |
| 原始 HTML | 已开启 `unsafe: true`，可写 `<figure>`、`<abbr>` 等 |
| 外部链接 | 自动加外链图标；无需手写 `target` |
| 数学公式 | 见 §6.3 |

已发布文章的样式细节见 `DESIGN.md` §9。

### 6.2 代码块

用围栏代码块并标注语言：

````markdown
```go
func main() {
    fmt.Println("hello")
}
```
````

主题会把它渲染成 macOS 窗口：左侧交通灯与语言名，右侧复制按钮；横向溢出时出现换行开关；超过 12 行时出现折叠开关。行号、两套亮暗配色（JetBrains Light / Darcula）由构建时 Chroma 生成，无需额外配置。

### 6.3 数学公式

- 行内：`$E = mc^2$`
- 块级：`$$\int_0^1 x^2 dx$$`
- **不要使用 `\[...\]`**，会与正文里的转义方括号冲突。
- 公式在构建时由 Hugo 的 `transform.ToMath` 转为 MathML，不需要前端 KaTeX / MathJax，也不依赖 CDN。

### 6.4 图片

- **page bundle**：图片与 `index.md` 同目录，正文写 `![](photo.jpg)`；发布后路径为 `/posts/<文件名>/photo.jpg`。
- **`static/images/`**：正文写 `/images/xxx.jpg`。
- **网络图片**：直接写完整 `https://` 地址。
- **`assets/`**：只用于模板读取的资源（封面、友链图、动态图），正文里直接写 `assets` 路径不会发布。
- 图片会自动进入灯箱预览，同一内容容器内的图片为一组；`alt` 会作为图注。
- 原始 HTML 可给图片加 `data-lightbox-src`（指定大图）、`data-lightbox-caption`（覆盖图注）、`data-lightbox-ignore`（不参与预览）。
- Linux 文件系统区分大小写，路径与实际文件名必须一致。

### 6.5 短代码

主题目前提供四个自定义短代码：**`bilibili`**（B 站视频嵌入）、**`tabs`**（标签页）、**`notice`**（提示块）与 **`friend-links`**（友链页的站点卡片网格）。

#### Bilibili 视频

用 `bvid`（BV 号）或 `aid`（av 号）嵌入 B 站官方播放器，二选一：

```markdown
{{< bilibili bvid="BV1oK411q7mp" >}}
{{< bilibili bvid="BV1oK411q7mp" page="2" danmaku="0" >}}
{{< bilibili aid="170001" >}}
```

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `bvid` / `aid` | 必填其一 | 视频 ID；同时填写时优先 `bvid`。 |
| `page` | `1` | 合集 / 分 P 的集数。 |
| `autoplay` | `0` | 填 `1` 尝试自动播放，受浏览器策略限制。 |
| `danmaku` | `1` | 填 `0` 默认关闭弹幕。 |
| `high_quality` | `1` | 填 `0` 请求普通画质。 |
| `title` | `Bilibili 视频` | iframe 的无障碍名称。 |

两个 ID 都没写时构建会直接报错。播放器容器锁定 16:9，窄屏自动等比缩小。

#### 标签页

`tabs` 把正文拆成顶部导航 + 多个面板，每个面板都照常写 Markdown。外层用 `tabs`，每个面板用 `tab` 包裹：

```markdown
{{< tabs label="标签页演示" >}}
{{< tab name="标签一" >}}
这里照常写 Markdown，也可以继续嵌套短代码。
{{< /tab >}}
{{< tab name="标签二" icon="fa-solid fa-code" >}}
第二个面板。
{{< /tab >}}
{{< /tabs >}}
```

| 短代码 | 参数 | 必填 | 说明 |
| --- | --- | --- | --- |
| `tabs` | `label` | 否 | 导航区的无障碍名称，默认「标签页」。 |
| `tabs` | `id` | 否 | 根元素 id 与面板 id 前缀，默认按短代码序号生成。 |
| `tab` | `name` | 是 | 标签文字；也支持写成第一个位置参数。 |
| `tab` | `icon` | 否 | Font Awesome 图标类名，例如 `fa-solid fa-code`。 |

面板里的标题不会进入文章目录；页面禁用 JavaScript 时导航条隐藏，所有面板按顺序展开，内容不会丢。

#### 提示块

`notice` 渲染带类型色的提示块，支持 `note`、`tip`、`important`、`warning`、`caution` 五种类型。可以直接写 GFM Alerts（GitHub / Obsidian / Typora 通用），也可以用短代码：

```markdown
> [!NOTE]
> 备注内容。

> [!TIP] 自定义标题
> 提示内容。

{{</* notice type="warning" title="部署前检查" */>}}
内容可以继续写 Markdown，也可以嵌套其他短代码。
{{</* /notice */>}}
{{</* notice type="tip" icon="fa-solid fa-rocket" */>}}
用 icon 换成任意 Font Awesome 图标。
{{</* /notice */>}}
```

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `type` | 否 | `note` / `tip` / `important` / `warning` / `caution`，默认 `note`；短代码也可以把类型写成第一个位置参数。 |
| `title` | 否 | 标题文字；短代码默认取类型中文名，`title=""` 隐藏标题行；GFM 写法把标题写在标记后同一行，支持行内 Markdown。 |
| `icon` | 否 | 自定义图标，填完整的 Font Awesome 类名（如 `fa-solid fa-rocket`、`fa-brands fa-node-js`）；不写则用类型默认图标。 |

短代码的位置参数不能再与命名参数混用（Hugo 限制）：要写 `title` 时请用 `type="…"` 的写法。类型未知时构建会告警并回退为 `note`；提示块不依赖 JavaScript。

#### 友链卡片

`friend-links` 用于友链页的站点卡片网格。友链数据直接写成 YAML 数组，必须使用 `{{< friend-links >}}` … `{{< /friend-links >}}` 形式（`{{< >}}` 不会被 Markdown 二次处理）：

```markdown
{{< friend-links >}}
- name: 星野的记事本
  url: https://example.com/xingye
  desc: 记录代码与生活里的小事。
  cover: images/links/cover-1.svg
  avatar: images/links/logo-1.svg
{{< /friend-links >}}
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `name` | 是 | 站点名称。 |
| `url` | 是 | 站点地址；站内路径以 `/` 开头时会转成相对链接。 |
| `desc` | 否 | 一句话简介；兼容 `description`。 |
| `cover` | 否 | 卡片缩略图：网络 URL 或 `assets/` 路径；缺失时显示通用封面。 |
| `avatar` | 否 | 站点图标：网络 URL 或 `assets/` 路径；兼容 `logo`；缺失时显示链接图标。 |

短代码内容为空、不是数组、或某项缺少 `name` / `url` 时，构建会给出警告并跳过该项。

除此之外可以直接使用 Hugo 自带的短代码（如 `{{< ref "posts/foo.md" >}}`、`{{< relref >}}`）；主题没有额外内置其他自定义短代码。

## 7. 发布

### 7.1 一句话流程

```bash
git switch main && git pull --rebase
hugo new content posts/my-post.md
# 写作、预览
hugo server -D
# 完成后把 draft 改成 false
hugo --minify
git add content/posts/my-post.md
git commit -m "Add post: 文章标题"
git push origin main
```

推送后自动发生两件事：

- GitHub Actions 构建并 rsync 到 `https://inaline.net`
- Cloudflare Pages 构建镜像站 `https://cf.inaline.net`

Waline 评论服务是独立的 Node 服务（`https://waline.inaline.net`），不随文章部署。

### 7.2 构建检查

```bash
hugo --minify
```

模板或 SCSS 错误会让构建失败，先修再提交。`hugo.yaml` 里的 `baseURL` 是占位值 `https://example.org/`，正式构建由部署流程用 `SITE_BASE_URL` 覆盖；本地想看带正确绝对链接的产物，可以加 `--baseURL http://localhost:1313/`。

### 7.3 提交并推送

```bash
git add content/posts/my-post.md
# 如果新建了词条页，一起提交：
# git add content/tags/教程/_index.md

git commit -m "Add post: 文章标题"
git push origin main
```

- 提交信息沿用仓库历史的英文祈使句，如 `Add post: ...`、`Update ...`、`Fix ...`。
- 提交前用 `git status` 确认只有预期文件。`public/`、`resources/_gen/`、`.hugo_build.lock`、`waline/.env`、`waline/data/` 都已被 gitignore。
- 发布提交里只放这次要发的内容（以及新建的词条页），不要把无关改动混进来。

### 7.4 确认线上

```bash
gh run list --limit 1
gh run watch
```

Actions 通常十几秒完成。然后检查：

1. `https://inaline.net/posts/my-post/`
2. `https://cf.inaline.net/posts/my-post/`（Cloudflare Pages 可能比 Actions 慢几分钟）
3. 站内搜索能否搜到（`/index.json` 在构建时重新生成）
4. 评论区能否正常加载
5. 手机宽度下排版是否正常

### 7.5 修改与下线

| 操作 | 做法 |
| --- | --- |
| 修改文章 | 直接在 `main` 上编辑、提交、推送。正文有实质更新时补 `lastmod`，文章末尾的「更新于」才会变化。 |
| 修改关于 / 友链 | 编辑 `content/about.md` / `content/links.md`；友链数据在短代码之间。 |
| 改文件名 / URL | 能不改就不改。确实要改时在新文件 front matter 加 `aliases: ["/posts/old-name/"]`；Waline 旧评论仍挂在旧路径，不会自动迁移。 |
| 下线文章 | 把 `draft` 改回 `true`（或删除文件）并推送；部署会清理服务器上的旧文件。 |
| 回滚 | `git revert <提交哈希>` 后推送，不要用 `git reset` 改写已推送的 `main`。 |

首页轮播只在配置里显式引用文章。要让新文章出现在轮播，在 `main` 的 `hugo.yaml` 的 `params.carousel.items` 里加一条：

```yaml
items:
  - slug: "my-post" # content/posts/my-post.md 的文件名，不带 .md
```

也可以手动写 `title` / `summary` / `date` / `image` / `url`。轮播配置属于生产配置，改完一起提交推送。

### 7.6 常见问题

| 现象 | 原因 / 处理 |
| --- | --- |
| 文章没出现 | `draft` 还是 `true`；`date` 在未来；文件不在 `content/posts/`；或 Actions 构建失败 |
| 本地能看，线上没有 | 还没 push；Actions 失败（`gh run list` 看日志）；Cloudflare Pages 还在构建 |
| 改了没生效 | 部署还在跑；浏览器缓存，`Ctrl+F5` 强刷 |
| 中文标签 URL 变成 `/tags/%E6...` | 缺 `_index.md` 或没配 `slug`，见第 4 节 |
| 封面 / 图片 404 | 封面放 `assets/` 或网络地址；正文图片放 `static/images/` 或 page bundle；Linux 区分大小写 |
| 自定义页搜不到 | 正常：搜索只收录文章与动态 |
| 新菜单项没出现 | 没在 `hugo.yaml` 的 `menu.main` 里配置；配置后需要重新构建 |
| 评论区 403 / 加载失败 | Waline 服务异常；域名不在服务端 `SECURE_DOMAINS`；https 页面用了 http 的 Waline 地址；localhost 预览属预期 |
| 想定时发布 | 部署只由 push / 手动触发，未来日期文章不会到点自动上线；到期后再 push 或到 Actions 页面手动 Run workflow |
| `git push` 被拒绝 | 远端有新提交：`git pull --rebase`，解决冲突后再 push |

### 7.7 发布检查清单

```text
[ ] git switch main && git pull --rebase
[ ] 新内容已创建（posts / moments / 自定义页 / 词条页）
[ ] front matter 完整：title / date(+08:00) / draft / categories / tags / summary / cover
[ ] 中文分类、标签已建 _index.md，slug 为 ASCII
[ ] draft: false
[ ] hugo server -D 预览过桌面和手机宽度
[ ] hugo --minify 构建通过
[ ] git status 只有预期文件
[ ] git commit && git push origin main
[ ] gh run list 显示 Deploy to server 成功
[ ] inaline.net 和 cf.inaline.net 都能打开新内容
[ ] 搜索、评论正常
```
