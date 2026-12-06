# Inaline 博客

简体中文 | [English](README.en.md)

这是 [Inaline](https://inaline.net) 个人博客的 GitHub 备份仓库，保存博客站点的 Hugo 源码，用于备份与版本管理。

## 博客地址

站点部署在三个节点上，内容一致，可就近访问：

| 节点 | 地址 |
| --- | --- |
| 香港轻量云服务器 | <https://inaline.net> |
| Cloudflare Pages | <https://cf.inaline.net> |

## 相关项目

- 主题：[hugo-theme-inaline](https://github.com/Inaline/hugo-theme-inaline)

## 环境要求

| 依赖 | 版本 |
| --- | --- |
| [Hugo](https://gohugo.io/) | v0.171.1 |
| [Dart Sass](https://sass-lang.com/dart-sass) | 1.108.2 |
| [Go](https://go.dev/) | 1.24.4 |

Hugo v0.171.1 起官方不再区分 standard / extended 版本；SCSS 由 Dart Sass 编译，构建时 `sass` 需在 PATH 中。

### Dart Sass 必须是原生二进制

Hugo 0.171 的 dartsass 通过 **embedded 协议**调用 `sass`。npm 的纯 JS 包 `sass` 不实现该协议，构建会报
`Dart Sass not found` 或 `css is nil`，务必用官方原生版：

- **Linux / macOS**：从 [sass/dart-sass releases](https://github.com/sass/dart-sass/releases) 下载对应平台压缩包，
  把解压后的 `sass` 加入 PATH（CI 的做法见 `.github/workflows/deploy.yml`）。
- **Termux / Android**：release 里的 `linux-arm64` 是 glibc 版，在 Android(bionic) 上无法运行。
  改用带原生 android-arm64 二进制的 npm 包：

  ```bash
  npm install -g sass-embedded
  ln -sf "$(npm root -g)/sass-embedded/node_modules/sass-embedded-android-arm64/dart-sass/sass" "$PREFIX/bin/sass"
  sass --version   # 应为 1.108.2
  ```

## 本地预览

```bash
git clone git@github.com:Inaline/inaline-blog-hugo.git
cd inaline-blog-hugo
hugo server
```

启动后访问 <http://localhost:1313/>。

生成静态文件到 `public/`：

```bash
hugo --minify
```

## 许可

本项目基于 [MIT 协议](LICENSE) 开源。
