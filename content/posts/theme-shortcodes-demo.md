---
title: "主题短代码演示"
date: 2026-12-12T17:00:00+08:00
draft: false
categories: ["技术"]
tags: ["演示", "主题", "Bilibili"]
summary: "演示 inaline-theme 的短代码：B 站视频嵌入、标签页、提示块与友链卡片网格。"
cover: "images/cover/cover1.jpg"
---

这是一篇短代码的视觉样本：页面上看到的效果，就是文章正文里直接书写短代码后的实际渲染结果。下面演示 `bilibili`、`tabs`、`notice` 与 `friend-links`，后续新增的短代码会继续补充到这里。

## Bilibili 视频嵌入

先看效果。下面这段是坂本龍一《Merry Christmas Mr. Lawrence》的 4K60p Hi-Res 现场版：

{{< bilibili bvid="BV1oK411q7mp" title="『4K60p·Hi-Res』坂本龍一《圣诞快乐劳伦斯先生/Merry Christmas Mr.Lawrence》" >}}

播放器由 B 站官方 `player.html` iframe 提供，容器锁定 16:9：桌面端随正文列宽放大，手机上等比缩小，不会把正文撑出横向滚动条。iframe 带 `loading="lazy"`，滚动到附近才开始加载。

### 用法

只写 BV 号即可：

```markdown
{{</* bilibili bvid="BV1oK411q7mp" */>}}
```

需要指定分 P、关闭弹幕或尝试自动播放时，追加对应参数：

```markdown
{{</* bilibili bvid="BV1oK411q7mp" page="3" */>}}
{{</* bilibili bvid="BV1oK411q7mp" autoplay="1" danmaku="0" */>}}
{{</* bilibili aid="170001" */>}}
```

### 参数

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `bvid` / `aid` | 必填其一 | 视频的 BV 号或 av 号；同时填写时优先使用 `bvid` |
| `page` | `1` | 合集 / 分 P 视频的集数 |
| `autoplay` | `0` | 填 `1` 时尝试自动播放，是否生效取决于浏览器策略 |
| `danmaku` | `1` | 填 `0` 时默认关闭弹幕 |
| `high_quality` | `1` | 填 `0` 时请求普通画质 |
| `title` | `Bilibili 视频` | iframe 的无障碍名称，可改成具体视频标题 |

两个 ID 都没写时，Hugo 会在构建阶段直接报错，避免正文里留下一个空播放器。

## 标签页

`tabs` 把正文收进一个多面板的标签页：顶部是导航条，点击标签切换面板；每个面板都照常写 Markdown，段落、列表、代码块、表格都会按正文排版渲染。

{{< tabs label="标签页演示" >}}
{{< tab name="简介" icon="fa-solid fa-circle-info" >}}
标签页适合把「同一主题的多个侧面」收进一块：一份配置说明可以拆成安装、参数、示例几页，读者不用滚过无关内容。

- 同一时间只显示一个面板，其余面板用 `hidden` 收起；
- 面板里可以继续嵌套其他短代码，例如 `bilibili`、`friend-links`；
- 导航条可以用方向键（← / →）或 Home / End 切换，焦点与选中项同步。
{{< /tab >}}
{{< tab name="代码" icon="fa-solid fa-code" >}}
面板里的代码块同样会渲染成 macOS 代码窗口：

```js
const tabs = document.querySelectorAll('[data-tabs]');
tabs.forEach((root) => {
  const buttons = root.querySelectorAll('[data-tabs-tab]');
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      console.log('切换面板');
    });
  });
});
```
{{< /tab >}}
{{< tab name="提示" icon="fa-solid fa-lightbulb" >}}
面板里可以放任何正文元素，例如引用块：

> 标签页只是排版容器，不改变内容的语义。

行内代码、**加粗**与列表等样式也都与正文一致。
{{< /tab >}}
{{< /tabs >}}

### 用法

在 `tabs` 里放一至多个 `tab`，每个 `tab` 的内容就是面板正文：

```markdown
{{</* tabs label="标签页演示" */>}}
{{</* tab name="标签一" */>}}
这里照常写 Markdown，也可以继续嵌套短代码。
{{</* /tab */>}}
{{</* tab name="标签二" icon="fa-solid fa-code" */>}}
第二个面板。
{{</* /tab */>}}
{{</* /tabs */>}}
```

### 参数

| 短代码 | 参数 | 必填 | 说明 |
| --- | --- | --- | --- |
| `tabs` | `label` | 否 | 导航区的无障碍名称，默认「标签页」 |
| `tabs` | `id` | 否 | 根元素 id 与面板 id 前缀，默认按短代码序号生成 |
| `tab` | `name` | 是 | 标签文字；也支持写成第一个位置参数 |
| `tab` | `icon` | 否 | Font Awesome 图标类名，例如 `fa-solid fa-code` |

面板里的标题不会进入文章目录；页面禁用 JavaScript 时导航条隐藏，所有面板按顺序展开，内容不会丢。

## 提示块

`notice` 把一段提醒收进带类型色的提示块。正文既可以用短代码，也可以直接写 GFM 的 Alerts 语法；两种写法渲染结果完全一致。

> [!NOTE]
> 默认的 `note` 类型，适合补充说明与背景信息。

> [!TIP]
> 想少写几个字时，直接写 `> [!TIP]` 引用块即可。

> [!IMPORTANT]
> 这里放读者必须知道的关键信息。

> [!WARNING]
> 这里放需要立刻留意的风险。

> [!CAUTION]
> 这里放可能导致数据丢失或破坏性后果的操作提醒。

五种类型也可以带自定义标题，标题支持行内 Markdown：

> [!TIP] 部署前检查
> 先跑一遍 `hugo --minify`，确认模板与样式没有构建错误。

短代码的写法适合需要嵌套其他短代码时，还可以用 `icon` 换成任意 Font Awesome 图标：

{{< notice type="warning" title="本地评论服务" icon="fa-brands fa-node-js" >}}
Waline 需要 Node `^26`；空数据库要先导入官方模板库，否则会报 `no such table: wl_Comment`。
{{< /notice >}}

### 用法

短代码的第一个位置参数就是类型，也可以写成 `type`：

```markdown
{{</* notice */>}}默认是备注类型{{</* /notice */>}}
{{</* notice tip */>}}提示内容{{</* /notice */>}}
{{</* notice type="warning" title="自定义标题" */>}}
内容可以继续写 Markdown，也可以嵌套其他短代码。
{{</* /notice */>}}
{{</* notice type="tip" icon="fa-solid fa-rocket" */>}}
用 icon 换成任意 Font Awesome 图标。
{{</* /notice */>}}
```

GFM Alerts 直接在引用块首行写标记；标记后同一行写标题，下一行开始是正文：

```markdown
> [!NOTE]
> 备注内容。

> [!TIP] 自定义标题
> 提示内容。
```

### 参数

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `type` | 否 | `note` / `tip` / `important` / `warning` / `caution`，默认 `note`；也可以写成第一个位置参数 |
| `title` | 否 | 标题文字，默认取类型的中文名；支持行内 Markdown（GFM 写法同理）；显式写 `title=""` 可隐藏标题行 |
| `icon` | 否 | 自定义图标，填完整的 Font Awesome 类名（如 `fa-solid fa-rocket`、`fa-brands fa-node-js`）；不写则用类型默认图标 |

类型未知时构建会告警并回退为 `note`；提示块不依赖 JavaScript，打印时整体不跨页拆分。

## 友链卡片

`friend-links` 把短代码之间的 YAML 数组渲染成三列站点卡片：

{{< friend-links >}}
- name: 星野的记事本
  url: https://example.com/xingye
  desc: 记录代码与生活里的小事。
  cover: images/links/cover-1.svg
  avatar: images/links/logo-1.svg
- name: 远山技术日志
  url: https://example.com/faraway
  desc: 后端、开源与折腾记录。
  cover: images/links/cover-3.svg
  avatar: images/links/logo-3.svg
- name: 像素花园
  url: https://example.com/pixel
  desc: 独立游戏与像素画。
  cover: images/links/cover-6.svg
  avatar: images/links/logo-6.svg
{{< /friend-links >}}

### 用法

数据直接写在开始与结束标签之间：

```markdown
{{</* friend-links */>}}
- name: 星野的记事本
  url: https://example.com/xingye
  desc: 记录代码与生活里的小事。
  cover: images/links/cover-1.svg
  avatar: images/links/logo-1.svg
{{</* /friend-links */>}}
```

### 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `name` | 是 | 站点名称 |
| `url` | 是 | 站点地址；以 `/` 开头的站内路径会转成相对链接 |
| `desc` | 否 | 一句话简介，兼容 `description` |
| `cover` | 否 | 卡片缩略图：网络地址或 `assets/` 路径 |
| `avatar` | 否 | 站点图标：网络地址或 `assets/` 路径，兼容 `logo` |

缺 `name` / `url` 的条目会跳过并在构建时告警；图片缺失时显示占位封面与链接图标。

## 补充说明

这些短代码都很轻：不加载额外脚本，播放器、标签页、提示块与卡片的样式分别由 `_embed.scss`、`_tabs.scss`、`_notice.scss` 和 `_links.scss` 提供。正文里也可以直接使用 Hugo 自带短代码（如 `ref`、`relref`）；完整写法见仓库根目录的 `WRITING.md`。
