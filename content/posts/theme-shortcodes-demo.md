---
title: "主题短代码演示"
date: 2026-12-12T17:00:00+08:00
draft: false
categories: ["技术"]
tags: ["演示", "主题", "Bilibili"]
summary: "演示 inaline-theme 的短代码：B 站视频嵌入与友链卡片网格。"
cover: "images/cover/cover1.jpg"
---

这是一篇短代码的视觉样本：页面上看到的效果，就是文章正文里直接书写短代码后的实际渲染结果。下面先演示 `bilibili` 与 `friend-links`，后续新增的短代码会继续补充到这里。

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

两个短代码都很轻：不加载额外脚本，播放器与卡片样式分别由 `_embed.scss` 和 `_links.scss` 提供。正文里也可以直接使用 Hugo 自带短代码（如 `ref`、`relref`）；完整写法见仓库根目录的 `WRITING.md`。
