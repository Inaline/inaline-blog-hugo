# 服务器自动部署

`.github/workflows/deploy.yml` 在推送到 `main` 时构建静态站点，并用 rsync 同步到自有服务器。服务器地址、账号和密钥通过仓库的 Variables / Secrets 注入，workflow 本身不含任何服务器凭据。

## 生产环境地址

| 用途 | 地址 |
| --- | --- |
| 博客站点 | `https://inaline.net`（443，canonical） |
| Cloudflare 镜像 | `https://cf.inaline.net`（Cloudflare 静态副本，与主站共用 Waline） |
| WWW | 当前 DNS 无 `www` 解析，未做 301；如需启用需补 A/CNAME 和 nginx server 块 |
| Waline | `https://waline.inaline.net`（443） |
| SSH | `root@154.219.117.48:22`（仅管理员，密钥登录） |
| 部署用户 | `hugo@154.219.117.48:22`，只能通过 rrsync 写站点目录 |
| 站点根目录 | `/www/wwwroot/inaline.net`（nginx `root`，属主 `hugo:hugo`） |

## 需要的 Variables / Secrets

在仓库 **Settings → Secrets and variables → Actions** 中配置，或用 `gh` 命令。

| 名称 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `SITE_BASE_URL` | Variable | 否 | 构建用站点地址，默认 `https://inaline.net/` |
| `DEPLOY_HOST` | Variable | 是 | 服务器地址，当前为 `154.219.117.48` |
| `DEPLOY_USER` | Variable | 是 | 部署用户，当前为 `hugo` |
| `DEPLOY_PORT` | Variable | 否 | SSH 端口，默认 22 |
| `DEPLOY_SSH_KEY` | Secret | 是 | 部署专用 SSH 私钥（OpenSSH 格式） |
| `DEPLOY_KNOWN_HOSTS` | Secret | 是 | 服务器 host key，用于校验主机身份 |

`DEPLOY_PATH` 不再是仓库变量：目标目录由服务器上 `authorized_keys` 里的 rrsync 参数固定，客户端只发相对路径。修改目录需同时改该行和 nginx 的 `root`。

## 服务器侧配置（当前状态）

服务器为 Debian 12 + 宝塔 nginx，站点根目录 `/www/wwwroot/inaline.net`，nginx worker 用户为 `www`。

- 已安装 `rsync`（`apt-get install rsync`，3.2.7，自带 `/usr/bin/rrsync`）。
- 已创建部署用户 `hugo`（`/bin/bash`，密码已锁定，只能公钥登录）。
- 站点目录属主为 `hugo:hugo`，目录 755、文件 644；nginx 以 `www` 身份读取不受影响。
- 宝塔的 `.user.ini` 保持 `root:root` 和 `chattr +i` 不可变属性，部署时通过 `--exclude=.user.ini` 跳过。
- `/home/hugo/.ssh/authorized_keys` 中只有一把部署公钥，并被强制限制：

  ```text
  command="/usr/bin/rrsync -wo -munge /www/wwwroot/inaline.net",restrict ssh-ed25519 AAAA... github-actions@inaline-blog
  ```

  `-wo` 只允许写入、禁止从服务器读取；`-munge` 会改写站点内的符号链接目标（`/rsyncd-munged/...`），防止借符号链接写到目录外；`restrict` 关闭 pty、端口转发、agent 转发和 X11 转发。除 rrsync 之外的命令（包括交互 shell）一律拒绝，越界路径也会被拒绝。

### rrsync 的路径语义

rrsync 会 `chdir` 到受限目录再执行 rsync，因此：

- 客户端目标写成 `hugo@主机:`（或 `:` 后的相对路径），**不要写绝对路径**；写绝对路径会被再次拼接受限目录。
- 不能使用 `-s` / `--protect-args`，rrsync 会拒绝该选项。
- `--delete*` 默认为允许，workflow 依赖 `--delete-delay` 清理过期文件。

### host key 指纹

`DEPLOY_KNOWN_HOSTS` 来自 `ssh-keyscan 154.219.117.48`。已核对的指纹：

```text
ED25519  SHA256:46R6ezKae2SXGdtENtq0tVTjNYoGzr0IVPwM+eu3kGE
RSA      SHA256:JUv24BcwtJA8wIl/jm0Zf70pd/6ST+1s6gMJKbyAPmA
ECDSA    SHA256:WrbHHMOGVmz+8s8HF3BhUg76VHtyDxxYrPWmlaT571Q
```

## 配置 GitHub

```bash
gh variable set DEPLOY_HOST --body "154.219.117.48"
gh variable set DEPLOY_USER --body "hugo"
# gh variable set DEPLOY_PORT --body "22"        # 可选，默认 22
# gh variable set SITE_BASE_URL --body "https://inaline.net/"  # 可选

gh secret set DEPLOY_SSH_KEY < deploy_key
gh secret set DEPLOY_KNOWN_HOSTS < known_hosts
```

也可以直接在网页端填表。上传后立即删除本地明文私钥：

```bash
rm deploy_key deploy_key.pub known_hosts
```

## 部署行为

- 构建：workflow 先从官方 release 安装 Dart Sass 1.108.2 二进制（Hugo v0.171 起不再内置 SCSS 编译器；npm 版为纯 JS，不支持 Hugo dartsass 的 embedded 协议），再执行 `hugo --minify --gc --baseURL "$SITE_BASE_URL"`，校验 `public/index.html` 存在。
- 同步：`rsync -az --delete-delay --chmod=D755,F644`，并排除 `.user.ini` 和 `.well-known/`。
- `--delete-delay` 会删除远端多余文件，因此站点根目录只应放本站产物；需要保留的文件必须在 workflow 中追加 `--exclude`。
- 部署串行执行（`concurrency: deploy-production`），不会出现两次 rsync 交错。

## Cloudflare 镜像

`cf.inaline.net` 上的静态副本从同一份 `main` 构建，但需要额外启用镜像 SEO，避免与主站争抢收录：

| 配置 | 值 |
| --- | --- |
| 构建命令 | `curl -fsSLo /tmp/dart-sass.tar.gz https://github.com/sass/dart-sass/releases/download/1.108.2/dart-sass-1.108.2-linux-x64.tar.gz && tar -xzf /tmp/dart-sass.tar.gz -C /tmp && export PATH="/tmp/dart-sass:$PATH" && hugo --minify --gc --baseURL "https://cf.inaline.net/"` |
| 环境变量 | `SEO_MIRROR_OF=https://inaline.net`、`HUGO_VERSION=0.171.1` |

`SEO_MIRROR_OF` 会让每个页面的 `<head>` 输出指回主站同路径的 `canonical`，并加上 `noindex, follow`。主站的服务器构建不设置该变量，保持可索引。必须在构建期设置：搜索引擎读取的是构建产物，URL 查询参数或前端 JS 注入的 meta 无法可靠生效。

## 首次部署

workflow 文件需要位于 `main` 分支才会被触发。按项目约定先把该提交放在 `develop`，再 cherry-pick 到 `main` 并推送：

1. 确认上方 Variables / Secrets 均已配置。
2. 推送到 `main` 后自动触发；也可在 Actions 页面用 **Run workflow** 手动触发一次。
3. 首次部署会覆盖宝塔生成的占位 `404.html` / `index.html` 并删除 `.htaccess`。

## 密钥轮换

```bash
# 本地生成新密钥
ssh-keygen -t ed25519 -C "github-actions@inaline-blog" -f deploy_key -N ""

# 在服务器上替换 hugo 的 authorized_keys（保留 command=... 前缀）
sudo -u hugo tee /home/hugo/.ssh/authorized_keys < deploy_key.pub

# 更新 GitHub Secret
gh secret set DEPLOY_SSH_KEY < deploy_key
rm deploy_key deploy_key.pub
```

## Waline 服务

工作流只部署静态站点；Waline 是同一台服务器上的独立 Node 服务，不使用 Docker。

### 当前部署

| 项目 | 值 |
| --- | --- |
| 访问地址 | `https://waline.inaline.net`（宝塔站点 + 反向代理，强制 HTTPS） |
| 反代目标 | `http://127.0.0.1:8360`（在宝塔面板配置，不写入手工 vhost） |
| 运行方式 | systemd `waline.service`，已 enable，开机自启 |
| Node | 26.13.1，`/usr/local/bin/node` |
| 程序目录 | `/opt/waline` |
| 配置 | `/opt/waline/.env`（600，`waline:waline`） |
| 数据库 | `/opt/waline/data/waline.sqlite`（SQLite，官方模板初始化） |
| 运行用户 | 系统用户 `waline`，服务启用 `ProtectSystem=strict` 等加固 |
| 端口 | `8360` 仅本机可达，UFW 默认拒绝外网直连（实测超时） |
| 邮件通知 | Zoho Mail 中国：`smtp.zoho.com.cn:465`（SSL），发件人 `inaline@07it.cn`；`AUTHOR_EMAIL` 同为该地址；SMTP 凭据只写在服务器 `.env` |

- `SECURE_DOMAINS` 必须包含所有会调用评论接口的前端来源：`inaline.net`、`www.inaline.net`、`cf.inaline.net`，以及管理后台自身 `waline.inaline.net`。缺少后台域名时，`/ui` 的注册/登录请求会返回 403；缺少镜像域名时，镜像站点的评论请求会 403。
- 多个前端共用同一个 Waline 和同一个 SQLite 数据库，评论按 `path` 共享：同一篇文章在 `inaline.net` 和 `cf.inaline.net` 下显示同一组评论。若需要分站独立评论，需要给镜像站点的评论 path 加前缀，或部署独立实例。
- 首个注册用户自动成为管理员，注册入口为 `https://waline.inaline.net/ui/register`。
- 证书由宝塔面板申请，站点已开启强制 HTTPS。
- Waline 重启后 worker 需要约 10–15 秒完成初始化，期间反向代理会短暂返回 502，属正常现象。

### 配置与运维

1. `main` 分支 `hugo.yaml` 的 `params.waline.server` 为 `https://waline.inaline.net`；`develop` 保持本地 `http://localhost:8360`。
2. Waline 独立运行在 `/opt/waline`，不在 Hugo 站点根目录下，因此不会被 `--delete-delay` 删除。
3. 常用命令：

   ```bash
   systemctl status waline
   systemctl restart waline
   journalctl -u waline -f
   ```

4. 升级 Waline：

   ```bash
   cd /opt/waline
   npm install --omit=dev --no-audit --no-fund @waline/vercel@<版本>
   systemctl restart waline
   ```

5. 备份：复制 `/opt/waline/data/waline.sqlite`；若数据库使用 WAL，建议先停服务或用 `sqlite3 .backup`。
