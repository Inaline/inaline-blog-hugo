# 文章发布指南

本仓库没有图形后台，发布文章 = 改 Markdown 文件 + `git push` 到 `main`。
这份文档记录当前实际使用的流程，防止时间久了忘记。

相关文档：

- `.github/DEPLOY.md`：服务器、Cloudflare、Waline 的部署与运维细节
- `DESIGN.md`：主题设计、Markdown 渲染、组件规范
- `CLAUDE.md`：本地 Claude Code 工作约定（已被 gitignore，不随仓库提交）

环境：Hugo **v0.171.1**、Dart Sass 1.108.2。发布静态文章不需要 Node；只有本地跑 Waline 评论服务时才需要 Node 26。

> `sass` 必须是原生 Dart Sass（embedded 协议），纯 JS 的 npm `sass` 会让 `hugo server` 构建失败。各平台安装方法见 README 的「Dart Sass 必须是原生二进制」。

## 0. 一句话流程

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

推送后会自动发生两件事：

- GitHub Actions 构建并 rsync 到 `https://inaline.net`
- Cloudflare Pages 构建镜像站 `https://cf.inaline.net`

## 1. 分支与站点

| 分支 / 服务 | 用途 | 是否自动部署 |
| --- | --- | --- |
| `main` | **生产内容 + 生产配置**。文章、关于、友链都写在这里 | 是，push 即部署 |
| `develop` | 主题 / 代码开发，本地 Waline（`localhost:8360`），演示内容 | 否 |
| `waline.inaline.net` | 评论服务，独立 Node 服务 + SQLite | 不随文章部署 |

```text
develop（主题/代码、本地 Waline、演示内容，不部署）
   │ 只把代码相关提交 cherry-pick 到 main
   ▼
main（生产内容 + 生产配置）
   ├─ push → GitHub Actions ──rsync──> https://inaline.net
   └─ push → Cloudflare Pages ───────> https://cf.inaline.net
```

三条铁律：

1. **文章写在 `main`。** 不要写在 `develop`，那边是演示内容，和 `main` 的真实内容已经分叉。
2. **不要把 `develop` 整体合并进 `main`。** 会带进演示文章和 localhost 的 Waline 配置。主题/代码改动仍按 `CLAUDE.md` 的说明 cherry-pick。
3. **不要混用两个分支的 `hugo.yaml`。** `main` 的 Waline 指向 `https://waline.inaline.net`，`develop` 指向 `http://localhost:8360`。

### 1.1 日常脚本（可选）

仓库自带 `scripts/blog.sh`，把常用操作收进一个交互菜单：

```bash
./scripts/blog.sh
```

| 命令 | 作用 |
| --- | --- |
| `./scripts/blog.sh preview` | `hugo server -D`，预览含草稿 |
| `./scripts/blog.sh post` | 交互填写 front matter，新建文章 |
| `./scripts/blog.sh moment` | 按当前时间命名，新建动态 |
| `./scripts/blog.sh check` | `hugo --minify` 构建检查 |
| `./scripts/blog.sh publish [文件]` | 选草稿或改动文件，`draft: false`、构建校验、`git commit` |

`publish` 只提交目标文件，不会带上其他暂存内容；它也**不会 push**，提交后会打印 `git push origin main`。确认无误后再手动推送，推送即部署。也可以直接写 `./scripts/blog.sh publish my-post`。

## 2. 发布新文章

### 2.1 切到 main 并更新

```bash
git switch main
git status          # 确认没有不想一起提交的改动
git pull --rebase
```

工作区不干净时先提交或 stash。发布提交里只应该出现这次要发的文章（以及新建的词条页）。

### 2.2 新建文章

```bash
hugo new content posts/my-first-post.md
```

- 默认文件名就是 URL：`content/posts/my-first-post.md` → `/posts/my-first-post/`。
- 文件名用 **ASCII 小写 + 连字符**（如 `hugo-deploy-notes.md`），不要用中文或空格。
- **发布后不要改文件名。** 评论按 URL 路径存在 Waline 里，改名等于换了一篇文章，旧评论不会跟过来。
- 文件由 `archetypes/default.md` 生成，默认 `draft: true`。

### 2.3 填写 front matter

```yaml
---
title: "文章标题"
date: 2026-12-04T21:30:00+08:00
lastmod: 2026-12-06T10:00:00+08:00 # 可选，修改文章时再写
draft: true
categories: ["技术"]
tags: ["Hugo", "教程"]
summary: "显示在文章卡片和搜索结果里的一句话摘要。"
cover: "images/cover/cover2.jpg"
# pinned: true
---
```

| 字段 | 说明 |
| --- | --- |
| `title` | 标题。卡片、浏览器标签、搜索都用它。`hugo new` 会按文件名生成英文标题，记得改掉。 |
| `date` | 发布时间，带时区，建议统一 `+08:00`。列表排序和文章页日期都用它。**未来时间不会被构建**（见第 6 节）。 |
| `lastmod` | 可选。文章末尾信息卡的「更新于」。不写时回退到 `date`。 |
| `draft` | 写作中 `true`，发布时必须是 `false`。生产构建不包含草稿。 |
| `categories` / `tags` | 分类 / 标签数组，只对文章有效。值必须和 `content/categories/<词条>/`、`content/tags/<词条>/` 的目录名一致；中文词条还要建词条页（见第 4 节）。 |
| `summary` | 卡片摘要和 `<meta name="description">`。不写时由正文自动截取。 |
| `cover` | 封面。网络 URL，或 `assets/` 下的路径（如 `images/cover/cover2.jpg`）。不写时从 `params.hero.covers` 封面池轮换取一张。自定义封面放根目录 `assets/images/cover/`，路径写 `images/cover/xxx.jpg`。 |
| `pinned` | `true` 时卡片封面角显示「置顶」角标，并在首页、分类 / 标签词条页排到列表最前（置顶组内仍按日期倒序）。归档、侧栏「最新文章」与动态页不受影响。 |
| `author` | 可选，覆盖站点默认作者。 |

关于评论：

- 文章页的评论区由全局 Waline 开关控制，**front matter 里的 `comments` 对文章无效**。
- 只有 `type: custom` 的自定义页（关于、友链）才用 `comments: true` 打开评论区。

### 2.4 写正文

- Markdown。一级标题留给文章标题，正文从 `##` 开始。
- 代码块标注语言（如 `js`、`go`），主题会渲染成 macOS 窗口样式并做语法高亮。
- 数学公式只支持 `$...$` 和 `$$...$$`，构建时转成 MathML；不要用 `\[...\]`。
- 正文内图片：把文件放进 `static/images/`，引用 `/images/xxx.jpg`；或直接用网络图片。
  `assets/` 里的图片只有被模板（如封面）引用时才会发布，正文直接写 `assets` 路径会 404。
- 页面 bundle 也可以放正文图片：`content/posts/my-post/index.md` + 同目录图片，正文写 `![](photo.jpg)`。注意 `cover` 不支持页面 bundle 里的图片，封面仍要放 `assets/` 或用网络地址。
- 更细的语法和渲染样式见 `DESIGN.md` §9。

### 2.5 本地预览

```bash
hugo server -D
```

打开 `http://localhost:1313/posts/my-first-post/`。

- 草稿默认不构建，必须加 `-D`；日期在未来时再加 `-F`。
- `main` 上的预览使用**生产 Waline**。按当前 `SECURE_DOMAINS` 配置，`localhost` 不在允许列表里，评论区可能返回 403，正文不受影响；要调评论功能请到 `develop` 用本地 Waline。
- 预览会热更新，改文件后不用重启。

### 2.6 发布前检查

- [ ] `draft: false`
- [ ] `date` 带 `+08:00`，且不是未来时间
- [ ] `title` / `summary` / `cover` 已填
- [ ] `categories` / `tags` 是否正确；中文词条页是否已建
- [ ] 文件名是否最终确定（发布后不要改）
- [ ] `hugo --minify` 能通过

```bash
hugo --minify
```

> `hugo.yaml` 里的 `baseURL` 是占位值 `https://example.org/`，正式构建由部署流程覆盖。本地想看带正确绝对链接的产物，可以加 `--baseURL http://localhost:1313/`。

### 2.7 提交并推送

```bash
git add content/posts/my-first-post.md
# 如果新建了词条页，一起提交：
# git add content/tags/教程/_index.md

git commit -m "Add post: 文章标题"
git push origin main
```

仓库历史里的提交信息用英文祈使句，保持一致即可。提交前用 `git status` 确认没有 `public/`、`resources/_gen/`、`waline/.env` 等生成物或密钥（这些也已被 gitignore）。

### 2.8 确认线上

```bash
gh run list --limit 1     # 看 GitHub Actions 是否在跑
gh run watch              # 按提示选择最新一次运行，实时跟进度
```

Actions 通常十几秒完成。然后检查：

1. `https://inaline.net/posts/my-first-post/`
2. `https://cf.inaline.net/posts/my-first-post/`（Cloudflare Pages 可能比 Actions 慢几分钟）
3. 站内搜索能否搜到（搜索索引 `/index.json` 在构建时重新生成）
4. 评论区能否正常加载
5. 手机宽度下排版是否正常

## 3. 发布动态（moments）

```bash
hugo new content moments/2026-12-04-morning.md
```

```yaml
---
title: "2026-12-04 09:00 的动态" # 仅用于浏览器标签 / RSS，不显示在动态卡里
date: 2026-12-04T09:00:00+08:00
draft: true
images:
  - "https://example.com/photo.jpg"
  - src: "images/cover/cover1.jpg" # assets 路径
    alt: "照片说明"
---
```

- 不要加 `categories` / `tags`。
- 配图支持网络 URL、`assets/` 路径或页面资源（page bundle）；需要图注时写成 `{ src, alt }`。
- 草稿预览、发布流程与文章相同，预览地址是 `/moments/<文件名>/`。
- 动态只出现在 `/moments/` 和搜索里，不进首页、归档、分类 / 标签列表。
- 评论同样按路径存在 Waline；发布后不要改文件名。

## 4. 分类与标签词条页（最容易忘）

文章 front matter 里的 `categories` / `tags` 会生成词条页。词条页 URL 取 `content/tags/<词条>/_index.md` 的 `slug`：

- 中文词条必须建词条页并配 ASCII `slug`，否则 URL 会回退成中文路径（`/tags/%E6%95%99%E7%A8%8B/`）。
- 纯 ASCII 词条（`Hugo`、`Rust`）可以不建，URL 会回退成小写标题。
- 目录名必须和 front matter 里的值**完全一致**（含大小写）。

新建一个中文标签「教程」：

```bash
mkdir -p content/tags/教程
```

`content/tags/教程/_index.md`：

```yaml
---
title: "教程"
slug: "tutorial"
aliases: ["/tags/教程/"]
---
```

最终 URL 是 `/tags/tutorial/`，旧的中文路径通过 `aliases` 重定向过来。

分类同理，放到 `content/categories/<词条>/_index.md`，URL 前缀是 `/categories/`。

建之前先看看有没有可复用的旧词条：

```bash
find content/tags content/categories -mindepth 1 -maxdepth 1 -type d
```

词条页和文章放在同一个提交里。

## 5. 修改 / 下线已发布内容

### 修改文章

直接在 `main` 上编辑，提交并推送即可。正文有实质更新时，建议在 front matter 里补 `lastmod`，文章末尾的「更新于」才会变化；不写时显示的是 `date`。

### 修改关于 / 友链

- `content/about.md`：`type: custom` + `layout: hero`
- `content/links.md`：`type: custom` + `layout: plain`
- 需要评论区就保留 `comments: true`，去掉则整块评论区不渲染。
- 友链列表写在短代码之间，必须是 `{{< friend-links >}}` … `{{< /friend-links >}}` 形式，内部是 YAML 数组；`cover` / `avatar` 支持 `assets/` 路径或网络 URL。

### 改文件名 / 改 URL

能不改就不改。确实要改时，在新文件 front matter 里加旧路径：

```yaml
aliases: ["/posts/old-name/"]
```

旧链接会重定向，但 Waline 里的旧评论仍挂在旧路径下，不会自动迁移。

### 下线文章

把 `draft` 改回 `true`（或直接删除文件），提交推送。部署时的 `--delete-delay` 会清掉服务器上的旧文件，Cloudflare Pages 也会重新构建。

### 回滚

```bash
git revert <提交哈希>
git push origin main
```

不要用 `git reset` 改写已经推送的 `main` 历史。

### 首页轮播

想让新文章出现在首页轮播，在 `main` 的 `hugo.yaml` 的 `params.carousel.items` 里加一条：

```yaml
items:
  - slug: "my-first-post"   # content/posts/my-first-post.md 的文件名，不带 .md
```

也可以手动写 `title` / `summary` / `date` / `image` / `url`。轮播配置属于生产配置，改完一起提交推送。

## 6. 常见问题

| 现象 | 原因 / 处理 |
| --- | --- |
| 文章没出现 | `draft` 还是 `true`；`date` 在未来；文件不在 `content/posts/`；或者 Actions 构建失败 |
| 本地能看，线上没有 | 还没 push；Actions 失败（`gh run list` 看日志）；Cloudflare Pages 还在构建 |
| 改了没生效 | Actions / Cloudflare 还在跑；浏览器缓存，`Ctrl+F5` 强制刷新 |
| 中文标签 URL 变成 `/tags/%E6...` | 缺 `_index.md` 或没配 `slug`，见第 4 节 |
| 封面 / 图片 404 | 封面要放 `assets/` 或网络地址；正文图片要放 `static/images/` 或页面 bundle；Linux 区分大小写 |
| 评论区 403 / 加载失败 | Waline 服务异常；域名不在服务端 `SECURE_DOMAINS`；https 页面用了 http 的 Waline 地址；localhost 预览属预期 |
| Waline 重启后 502 | worker 初始化需要 10–15 秒，稍等再刷新 |
| 本地构建失败 | Hugo 不是 extended 或版本不对；SCSS / 模板报错，按日志修 |
| `git push` 被拒绝 | 远端有新提交：`git pull --rebase`，解决冲突后再 push |
| 想定时发布 | 部署只由 push / 手动触发，未来日期的文章不会到点自动上线；到期后再 push 一次，或到 Actions 页面手动 Run workflow |
| 搜索不到新文章 | `/index.json` 在部署构建时重新生成；确认部署成功后再强刷搜索页 |

## 7. 发布检查清单

```text
[ ] git switch main && git pull --rebase
[ ] hugo new content posts/<文件名>.md
[ ] title / date(+08:00) / summary / cover
[ ] categories / tags 正确，中文词条已建 _index.md
[ ] draft: false
[ ] hugo server -D 预览过桌面和手机宽度
[ ] hugo --minify 构建通过
[ ] git status 只有预期文件
[ ] git commit && git push origin main
[ ] gh run list 显示 Deploy to server 成功
[ ] inaline.net 和 cf.inaline.net 都能打开新文章
[ ] 搜索、评论正常
```
