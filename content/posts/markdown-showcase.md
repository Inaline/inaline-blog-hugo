---
title: "Markdown 元素渲染演示"
date: 2026-02-10T05:20:00+08:00
draft: false
categories: ["技术"]
tags: ["演示", "排版", "主题"]
summary: "从标题、列表到长代码和宽表格，用一篇杂货铺风格的样本，把主题的文章排版元素摆一遍。"
cover: "images/cover/cover1.jpg"
---

## 写在前面

货架上的东西多了，总得按类别归置一下。这篇就当是杂货铺的标签册：把 Markdown 常用的元素挨个摆出来，看看它们在文章页里长什么样，也方便以后照着抄。

正文从二级标题开始，一级标题留给文章标题本身。(๑•̀ㅂ•́)و✧

## 标题与段落

### 三级标题

#### 四级标题

段落之间用空行分隔。这一段用来观察中文正文的行高、字距与段间距；连续读下来，应该不觉得挤。

这是另一段。行尾加两个空格可以强制换行，  
这一行会从新的一行开始。

行尾加反斜杠也可以达到同样的效果。\
这是反斜杠换行后的内容。

## 行内元素

**粗体**、*斜体*、***粗斜体***、~~删除线~~、`行内代码`。

链接写法：[行内链接](https://gohugo.io/ "Hugo 官网")、[站内链接](/about/)、<https://commonmark.org/>。进货前查资料，开 [Hugo 文档](https://gohugo.io/documentation/ "Hugo 文档") 比翻聊天记录靠谱。

键盘按键：<kbd>Ctrl</kbd> + <kbd>C</kbd>；高亮：<mark>本周补货</mark>；上下标：H<sub>2</sub>O、x<sup>2</sup>。

需要补充说明时可以加脚注[^1]。

## 列表

### 无序列表

- 咖啡豆，深烘，两袋
- 滤纸，01 号
  - 加厚款
  - 普通款
- 马克杯，不要带字的

### 有序列表

1. 把门口的地垫摆正
2. 给收银机插上电
3. 翻开账本，等第一位客人

### 任务列表

- [x] 挂招牌
- [ ] 补货
- [ ] 把货架擦一遍

### 定义列表

Hugo
: 用 Go 写的静态站点生成器，构建速度很快。

Goldmark
: Hugo 默认的 Markdown 渲染器。
: 支持表格、脚注、任务列表这些扩展，省得再装一堆插件。

## 引用

> 此情可待成追忆，只是当时已惘然。
>
> ——李商隐《锦瑟》

有些句子放在引用块里，比放在正文里更合适。不用解释，让它自己待着。

> 营业时间：**7×24 小时**，全年无休；遇到 `停电`、`断网` 或 [老板跑路](/about/) 除外。

> 今天的进货单：
>
> ```text
> 咖啡豆（深烘）× 2
> 挂耳滤纸 × 1
> 马克杯 × 0（仓库还有）
> ```

## 表格

先来一张普通的进货价目表：

| 品名 | 进价 | 售价 | 备注 |
| :--- | ---: | ---: | :---: |
| 咖啡豆（深烘） | 68 | 98 | 常备 |
| 挂耳滤纸 | 12 | 20 | `01` 号 |
| 马克杯 | 25 | 45 | ~~滞销~~ |
| 手写标签 | 3 | 5 | 买十送一 |

### 长表格

下面这张表故意多列几列，窗口窄的时候可以在表格区域里左右滑动：

| 货号 | 品名 | 分类 | 库存 | 进价 | 售价 | 供应商 | 最近补货 | 备注 |
| :--- | :--- | :--- | ---: | ---: | ---: | :--- | :--- | :--- |
| A-001 | 咖啡豆（深烘） | 饮品 | 12 | 68 | 98 | 城南烘焙 | 2026-02-10 | 常备 |
| A-002 | 挂耳滤纸 | 耗材 | 40 | 12 | 20 | 城南烘焙 | 2026-02-10 | 01 号 |
| B-007 | 马克杯 | 周边 | 3 | 25 | 45 | 窑厂直供 | 2026-01-28 | 带字款滞销 |
| C-013 | 手写标签 | 文具 | 100 | 3 | 5 | 楼下文具店 | 2026-02-09 | 买十送一 |
| D-021 | 牛皮纸袋 | 包装 | 58 | 1.5 | 2 | 楼下文具店 | 2026-02-09 | 中号 |
| E-033 | 明信片 | 周边 | 21 | 2 | 5 | 自己印的 | 2026-02-01 | 风景款 |

## 代码

行内代码：`const answer = 42;`。

```js
function greet(name) {
  return `欢迎光临，${name}！`;
}

console.log(greet('第一位客人'));
```

```bash
hugo --minify
hugo server -D
```

没有语法高亮的纯文本代码块长这样：

```text
2026-02-10  开张
2026-12-01  补记
```

下面这行订单数据很长，默认横向滚动；点窗口条右侧的换行按钮，可以切换自动折行：

```json
{"order_id":"A-20260210-001","customer":"第一位客人","items":[{"sku":"A-001","name":"咖啡豆（深烘）","qty":2,"price":98},{"sku":"A-002","name":"挂耳滤纸","qty":1,"price":20},{"sku":"B-007","name":"马克杯","qty":0,"price":45}],"total":216,"paid":true,"note":"糖不要，奶也不要，谢谢。"}
```

下面这段 Go 代码超过 12 行，默认会折叠；点窗口条右侧的展开按钮就能看全：

```go
package main

import (
	"encoding/json"
	"log"
	"net/http"
	"sync"
	"time"
)

type Item struct {
	SKU   string  `json:"sku"`
	Name  string  `json:"name"`
	Price float64 `json:"price"`
	Stock int     `json:"stock"`
}

type Shop struct {
	mu    sync.RWMutex
	items map[string]Item
}

func NewShop() *Shop {
	return &Shop{items: make(map[string]Item)}
}

func (s *Shop) Add(item Item) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.items[item.SKU] = item
}

func (s *Shop) List(w http.ResponseWriter, r *http.Request) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(s.items); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
	}
}

func main() {
	shop := NewShop()
	shop.Add(Item{SKU: "A-001", Name: "咖啡豆（深烘）", Price: 98, Stock: 12})
	shop.Add(Item{SKU: "A-002", Name: "挂耳滤纸", Price: 20, Stock: 40})

	mux := http.NewServeMux()
	mux.HandleFunc("/items", shop.List)

	srv := &http.Server{
		Addr:              ":8080",
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}

	log.Println("listening on :8080")
	log.Fatal(srv.ListenAndServe())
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

先挂一张山间公路：

![山间公路](/images/cover/cover1.jpg "山间公路")

换一种写法，把图片地址放到文末的引用定义里：

![另一张封面][cover]

[cover]: /images/cover/cover2.jpg "另一张封面"

## 转义与实体

转义字符：\*不是斜体\*，\_不是强调\_，\# 不是标题。

实体引用：&copy; &amp; &lt; &gt; &quot;。

## 分隔线

上面是一段文字。

---

下面是一条分隔线。

[^1]: 脚注内容可以放**强调**、`行内代码`和[链接](https://gohugo.io/)。
