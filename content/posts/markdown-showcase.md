---
title: "主题 Markdown 渲染演示"
date: 2026-02-10T05:20:00+08:00
draft: false
categories: ["技术"]
tags: ["演示", "排版", "主题"]
summary: "演示主题对 Markdown（GFM）语法与 bilibili、tabs、notice 短代码的渲染效果，并作为写作时的语法查询文档。"
cover: "images/cover/cover1.jpg"
---

本文档用于展示 inaline 主题的 Markdown 渲染效果，并作为写作时的语法参考。全文分为两部分：第 1 部分介绍 Markdown 自带语法（遵循 GFM 标准），第 2 部分介绍主题提供的短代码。各部分先给出源码，再展示实际渲染结果，便于对照查阅。

## 1. Markdown 自带语法

### 1.1 标题与段落

先看标题层级与段落的写法：

````markdown
# 一级标题
## 二级标题
### 三级标题
#### 四级标题
##### 五级标题
###### 六级标题

段落之间以空行分隔。行尾加两个空格可以强制换行，  
这一行从新行开始；行尾加反斜杠也可以达到同样效果。\
这一行同样另起一行。
````

一级至三级标题分别对应文章标题、章标题与节标题，本文自身的层级即为示例。下面展示四级至六级标题与段落换行：

#### 四级标题

##### 五级标题

###### 六级标题

段落之间以空行分隔。行尾加两个空格可以强制换行，  
这一行从新行开始；行尾加反斜杠也可以达到同样效果。\
这一行同样另起一行。

### 1.2 行内样式

行内样式用于强调局部内容：

```markdown
**加粗**、*斜体*、***粗斜体***、~~删除线~~、`行内代码`。

[行内链接](https://gohugo.io/ "Hugo 官网")、[站内链接](/about/)、<https://commonmark.org/>。

行内 HTML：<kbd>Ctrl</kbd> + <kbd>C</kbd>、H<sub>2</sub>O、x<sup>2</sup>、<mark>高亮文本</mark>。
```

**加粗**、*斜体*、***粗斜体***、~~删除线~~、`行内代码`。

[行内链接](https://gohugo.io/ "Hugo 官网")、[站内链接](/about/)、<https://commonmark.org/>。

行内 HTML：<kbd>Ctrl</kbd> + <kbd>C</kbd>、H<sub>2</sub>O、x<sup>2</sup>、<mark>高亮文本</mark>。

### 1.3 列表

列表支持无序、有序、嵌套与任务清单：

```markdown
- 无序列表项
- 无序列表项
  - 嵌套列表项

1. 有序列表项
2. 有序列表项

- [x] 已完成的任务
- [ ] 未完成的任务
```

- 无序列表项
- 无序列表项
  - 嵌套列表项

1. 有序列表项
2. 有序列表项

- [x] 已完成的任务
- [ ] 未完成的任务

### 1.4 引用块

引用块用于摘录或补充说明：

```markdown
> 一级引用。
>
> > 嵌套引用。
```

> 一级引用。
>
> > 嵌套引用。

### 1.5 表格

表格支持列对齐与行内 Markdown：

```markdown
| 语法 | 说明 | 示例 |
| --- | :---: | ---: |
| 加粗 | 强调重点 | `**文本**` |
| 斜体 | 表示术语 | `*文本*` |
| 删除线 | 表示废止 | `~~文本~~` |
```

| 语法 | 说明 | 示例 |
| --- | :---: | ---: |
| 加粗 | 强调重点 | `**文本**` |
| 斜体 | 表示术语 | `*文本*` |
| 删除线 | 表示废止 | `~~文本~~` |

### 1.6 代码块

围栏代码块标注语言后由 Chroma 高亮，并渲染为带行号与复制按钮的窗口：

````markdown
```js
function greet(name) {
  console.log(`Hello, ${name}!`);
}
```
````

```js
function greet(name) {
  console.log(`Hello, ${name}!`);
}
```

代码块超过 12 行时默认收起，窗口条与代码区底部会出现折叠开关：

```js
function debounce(fn, delay = 300) {
  let timer = null;

  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      fn.apply(this, args);
    }, delay);
  };
}

const onResize = debounce(() => {
  const width = window.innerWidth;
  console.log(`viewport: ${width}px`);
}, 200);

window.addEventListener('resize', onResize);
```

单行内容超出正文列宽时，窗口条右侧会出现自动换行开关；开启后隐藏行号并折行显示：

```json
{"name":"inaline-theme","version":"1.0.0","description":"A Hugo theme for personal blogs, featuring Markdown rendering, GFM alerts, tabs, Bilibili embeds, search, Swup transitions, and Waline comments.","author":{"name":"Inaline","url":"https://inaline.net"},"license":"MIT","keywords":["hugo","theme","blog","markdown","gfm","search","swup","waline"],"repository":{"type":"git","url":"https://github.com/Inaline/inaline-blog-hugo.git"}}
```

### 1.7 链接与图片

链接与图片都使用行内语法；图片可点击放大：

```markdown
![山间公路](/images/cover/cover1.jpg "山间公路")

[站内链接](/about/) 与 [外部链接](https://gohugo.io/)。
```

![山间公路](/images/cover/cover1.jpg "山间公路")

[站内链接](/about/) 与 [外部链接](https://gohugo.io/)。

### 1.8 分隔线

分隔线用于切分内容跨度较大的段落：

```markdown
---
```

---

### 1.9 数学公式

主题在构建阶段把 `$...$` 与 `$$...$$` 渲染为 MathML，不依赖前端脚本：

```markdown
行内公式：$E = mc^2$

$$
\int_{-\infty}^{+\infty} e^{-x^2} \, dx = \sqrt{\pi}
$$
```

行内公式：$E = mc^2$

$$
\int_{-\infty}^{+\infty} e^{-x^2} \, dx = \sqrt{\pi}
$$

### 1.10 GFM Alerts（提示块）

GFM Alerts 在引用块首行写类型标记，支持五种类型与自定义标题：

```markdown
> [!NOTE]
> 备注：补充说明与背景信息。

> [!TIP]
> 提示：更省事的做法或经验。

> [!IMPORTANT]
> 重要：读者必须知道的关键信息。

> [!WARNING]
> 警告：需要立刻留意的风险。

> [!CAUTION]
> 危险：可能导致数据丢失或破坏性后果的操作。

> [!TIP] 自定义标题
> 标记后同一行可以写自定义标题。
```

> [!NOTE]
> 备注：补充说明与背景信息。

> [!TIP]
> 提示：更省事的做法或经验。

> [!IMPORTANT]
> 重要：读者必须知道的关键信息。

> [!WARNING]
> 警告：需要立刻留意的风险。

> [!CAUTION]
> 危险：可能导致数据丢失或破坏性后果的操作。

> [!TIP] 自定义标题
> 标记后同一行可以写自定义标题。

GFM Alerts 与第 2.3 节的 `notice` 短代码共用同一套样式，可按写作场景任选其一。

## 2. 主题短代码

主题提供 `bilibili`、`tabs`、`notice` 三个内容短代码。每节以四个标签页组织：标签语法、配置参数、示例代码与渲染演示；渲染演示与示例代码一一对应。

### 2.1 Bilibili 视频嵌入

{{< tabs label="Bilibili 视频嵌入用法" >}}
{{< tab name="标签语法" icon="fa-solid fa-code" >}}
#### 2.1.1 标签语法

`bilibili` 是自闭合短代码，参数使用命名形式。`bvid` 与 `aid` 必须提供其中一个；同时提供时以 `bvid` 为准。

```markdown
{{</* bilibili bvid="BV1oK411q7mp" */>}}
{{</* bilibili aid="170001" */>}}
```
{{< /tab >}}
{{< tab name="配置参数" icon="fa-solid fa-sliders" >}}
#### 2.1.2 配置参数

| 参数 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `bvid` | 二选一 | — | B 站 BV 号，例如 `BV1oK411q7mp` |
| `aid` | 二选一 | — | B 站 av 号；与 `bvid` 同时填写时以 `bvid` 为准 |
| `page` | 否 | `1` | 合集或分 P 视频的集数 |
| `autoplay` | 否 | `0` | 填 `1` 时尝试自动播放，是否生效取决于浏览器策略 |
| `danmaku` | 否 | `1` | 填 `0` 时默认关闭弹幕 |
| `high_quality` | 否 | `1` | 填 `0` 时请求普通画质 |
| `title` | 否 | `Bilibili 视频` | iframe 的无障碍名称，建议填写具体视频标题 |

`bvid` 与 `aid` 都未填写时，构建会直接报错并终止，避免正文中出现空播放器。
{{< /tab >}}
{{< tab name="示例代码" icon="fa-solid fa-file-code" >}}
#### 2.1.3 示例代码

```markdown
{{</* bilibili bvid="BV1oK411q7mp" title="坂本龍一《Merry Christmas Mr. Lawrence》现场版" */>}}
```
{{< /tab >}}
{{< tab name="渲染演示" icon="fa-solid fa-play" >}}
#### 2.1.4 渲染演示

{{< bilibili bvid="BV1oK411q7mp" title="坂本龍一《Merry Christmas Mr. Lawrence》现场版" >}}
{{< /tab >}}
{{< /tabs >}}

### 2.2 Tabs 标签页

{{< tabs label="标签页用法" >}}
{{< tab name="标签语法" icon="fa-solid fa-code" >}}
#### 2.2.1 标签语法

`tabs` 是容器短代码，内部放置一个或多个 `tab` 子短代码；`tab` 为成对标签，`name` 必填。面板内容按 Markdown 渲染，也可以继续嵌套其他短代码。

```markdown
{{</* tabs */>}}
{{</* tab name="标签一" */>}}
面板内容。
{{</* /tab */>}}
{{</* /tabs */>}}
```

嵌套使用时，请为内层 `tabs` 显式设置唯一的 `id`，避免自动序号在面板渲染中重复。
{{< /tab >}}
{{< tab name="配置参数" icon="fa-solid fa-sliders" >}}
#### 2.2.2 配置参数

| 短代码 | 参数 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `tabs` | `label` | 否 | `标签页` | 导航区的无障碍名称 |
| `tabs` | `id` | 否 | `tabs-<序号>` | 根元素 id 与面板 id 前缀；嵌套使用时请显式设置唯一值 |
| `tab` | `name` | 是 | — | 标签文字；也支持写成第一个位置参数 |
| `tab` | `icon` | 否 | — | Font Awesome 图标类名，例如 `fa-solid fa-code` |

面板内的标题不进入文章目录；禁用 JavaScript 时导航条隐藏，所有面板按顺序展开。
{{< /tab >}}
{{< tab name="示例代码" icon="fa-solid fa-file-code" >}}
#### 2.2.3 示例代码

```markdown
{{</* tabs id="tabs-syntax-demo" label="渲染示例" */>}}
{{</* tab name="基本用法" */>}}
标签页用于在同一区域切换多份内容，适合拆分配置说明、示例与演示。
{{</* /tab */>}}
{{</* tab name="图标" icon="fa-solid fa-code" */>}}
`icon` 参数为标签文字添加 Font Awesome 图标。
{{</* /tab */>}}
{{</* /tabs */>}}
```
{{< /tab >}}
{{< tab name="渲染演示" icon="fa-solid fa-play" >}}
#### 2.2.4 渲染演示

{{< tabs id="tabs-syntax-demo" label="渲染示例" >}}
{{< tab name="基本用法" >}}
标签页用于在同一区域切换多份内容，适合拆分配置说明、示例与演示。
{{< /tab >}}
{{< tab name="图标" icon="fa-solid fa-code" >}}
`icon` 参数为标签文字添加 Font Awesome 图标。
{{< /tab >}}
{{< /tabs >}}
{{< /tab >}}
{{< /tabs >}}

### 2.3 Notice 提示块

{{< tabs label="提示块用法" >}}
{{< tab name="标签语法" icon="fa-solid fa-code" >}}
#### 2.3.1 标签语法

`notice` 为成对短代码，类型既可以写成第一个位置参数，也可以写成 `type`。正文按 Markdown 渲染，可以嵌套列表、代码块与其他短代码。

```markdown
{{</* notice tip */>}}
提示内容。
{{</* /notice */>}}
```

同一外观也可以由 GFM Alerts 触发，语法见第 1.10 节。
{{< /tab >}}
{{< tab name="配置参数" icon="fa-solid fa-sliders" >}}
#### 2.3.2 配置参数

| 参数 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `type` | 否 | `note` | `note` / `tip` / `important` / `warning` / `caution`；也可以写成第一个位置参数 |
| `title` | 否 | 类型中文名 | 标题文字，支持行内 Markdown；显式写 `title=""` 可隐藏标题行 |
| `icon` | 否 | 类型默认图标 | 自定义图标，填写完整的 Font Awesome 类名，例如 `fa-solid fa-rocket` |

类型未知时构建会告警并回退为 `note`；提示块不依赖 JavaScript。
{{< /tab >}}
{{< tab name="示例代码" icon="fa-solid fa-file-code" >}}
#### 2.3.3 示例代码

```markdown
{{</* notice type="tip" title="写作提示" icon="fa-solid fa-pen-nib" */>}}
短代码正文按 Markdown 渲染，可以包含列表、代码块与其他短代码。
{{</* /notice */>}}
```
{{< /tab >}}
{{< tab name="渲染演示" icon="fa-solid fa-play" >}}
#### 2.3.4 渲染演示

{{< notice type="tip" title="写作提示" icon="fa-solid fa-pen-nib" >}}
短代码正文按 Markdown 渲染，可以包含列表、代码块与其他短代码。
{{< /notice >}}
{{< /tab >}}
{{< /tabs >}}

---

本文档会随主题新增的 Markdown 扩展与短代码持续补充。写作时可直接复制本文中的语法片段，并按需替换参数与内容。
