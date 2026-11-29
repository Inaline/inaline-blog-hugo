---
title: "Markdown 元素渲染演示"
date: 2026-02-10T05:20:00+08:00
draft: false
categories: ["技术"]
tags: ["演示", "排版", "主题"]
summary: "一篇文章覆盖标题、段落、行内样式、列表、引用、表格、代码、数学公式、图片与原始 HTML，作为主题正文排版的完整渲染样本。"
cover: "images/cover/cover1.jpg"
---

这是本站的 Markdown 渲染样本。下面按元素类型分组，展示主题在文章页中的实际排版效果，也可以当作写作时的语法速查。

## 标题与段落

正文从二级标题开始，一级标题留给文章标题本身。

### 三级标题

#### 四级标题

段落之间用空行分隔。这一段用来观察中文正文的行高、字距与段间距；连续阅读多行时，正文应当保持舒适、不拥挤。

这是另一段。行尾加两个空格可以强制换行，  
这一行会从新的一行开始。

行尾加反斜杠也可以达到同样的效果。\
这是反斜杠换行后的内容。

## 行内元素

**粗体**、*斜体*、***粗斜体***、~~删除线~~、`行内代码`。

链接写法：[行内链接](https://gohugo.io/ "Hugo 官网")、[站内链接](/about/)、<https://commonmark.org/>。

键盘按键：<kbd>Ctrl</kbd> + <kbd>C</kbd>；高亮：<mark>重点内容</mark>；上下标：H<sub>2</sub>O、x<sup>2</sup>。

需要补充说明时可以加脚注[^1]。

## 列表

### 无序列表

- 第一项
- 第二项
  - 嵌套项 A
  - 嵌套项 B
- 第三项

### 有序列表

1. 第一步
2. 第二步
3. 第三步

### 任务列表

- [x] 已完成的任务
- [ ] 待完成的任务

### 定义列表

Hugo
: 用 Go 编写的静态站点生成器。

Goldmark
: Hugo 默认的 Markdown 渲染器。
: 支持表格、脚注、任务列表等扩展。

## 引用

> 引用块适合放补充说明或摘录。
> 引用里同样可以使用**强调**、`行内代码`和[链接](/about/)。

> 一级引用
>
> > 二级引用
> >
> > > 三级引用

> 引用里的代码：
>
> ```bash
> hugo server
> ```

## 表格

| 左对齐 | 居中 | 右对齐 |
| :--- | :---: | ---: |
| 普通文本 | `行内代码` | 128 |
| **粗体** | [链接](/about/) | 1024 |
| ~~删除线~~ | 图片 | 42 |

## 代码

行内代码：`const answer = 42;`。

```js
function greet(name) {
  return `Hello, ${name}!`;
}

console.log(greet('Markdown'));
```

```bash
hugo --minify
hugo server
```

纯文本代码块：

```text
这是一个没有语法高亮的代码块，
用来观察代码窗口的基础样式。
```

超过 12 行的代码块默认折叠，点击窗口条右侧的展开按钮查看：

```js
function buildToc(root) {
  const headings = root.querySelectorAll('h2, h3');
  const toc = document.createElement('ol');

  headings.forEach((heading) => {
    const item = document.createElement('li');
    const link = document.createElement('a');

    link.href = `#${heading.id}`;
    link.textContent = heading.textContent;
    item.appendChild(link);
    toc.appendChild(item);
  });

  return toc;
}
```

## 数学公式

行内公式：$E = mc^2$。

块级公式：

$$
x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

## 图片

单张图片：

![山间公路](/images/cover/cover1.jpg "山间公路")

引用式图片：

![另一张封面][cover]

[cover]: /images/cover/cover2.jpg "另一张封面"

## 原始 HTML

站点开启了 `goldmark.renderer.unsafe`，可以直接写 HTML：

<details>
  <summary>点击展开</summary>
  <p>折叠内容，包含 <strong>粗体</strong>与<a href="https://gohugo.io/">链接</a>。</p>
</details>

<figure>
  <img src="/images/cover/cover3.jpg" alt="封面图">
  <figcaption>图注：用原始 HTML 包的图文块。</figcaption>
</figure>

## 转义与实体

转义字符：\*不是斜体\*，\_不是强调\_，\# 不是标题。

实体引用：&copy; &amp; &lt; &gt; &quot;。

## 分隔线

上面是一段文字。

---

下面是一条分隔线。

[^1]: 脚注内容可以放**强调**、`行内代码`和[链接](https://gohugo.io/)。
