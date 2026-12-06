#!/usr/bin/env bash
# scripts/blog.sh — Inaline 博客日常操作脚本
#
# 功能：本地预览、新建文章/动态、构建检查、发布（仅提交，不自动推送）。
# 约定：正式文章/动态写在 main；develop 是主题 / 演示内容。
# frontmatter 字段与写作指南、archetypes/default.md 保持同步，改字段时一起改。

set -euo pipefail

SCRIPT_SOURCE=${BASH_SOURCE[0]}
if command -v readlink >/dev/null 2>&1; then
  SCRIPT_SOURCE=$(readlink -f -- "$SCRIPT_SOURCE" 2>/dev/null || printf '%s' "$SCRIPT_SOURCE")
fi
SCRIPT_DIR=$(cd -- "$(dirname -- "$SCRIPT_SOURCE")" && pwd)
ROOT=$(cd -- "$SCRIPT_DIR/.." && pwd)
cd -- "$ROOT"

TZ_CN="Asia/Shanghai"

# 只在终端输出颜色
if [[ -t 1 ]]; then
  BOLD=$'\033[1m'
  RED=$'\033[31m'
  YELLOW=$'\033[33m'
  RESET=$'\033[0m'
else
  BOLD=""
  RED=""
  YELLOW=""
  RESET=""
fi

info() { printf '%s\n' "$*"; }
warn() { printf '%s%s%s\n' "$YELLOW" "$*" "$RESET" >&2; }
err() { printf '%s%s%s\n' "$RED" "$*" "$RESET" >&2; }
die() { err "$*"; exit 1; }

trim() {
  local s=$1
  s=${s#"${s%%[![:space:]]*}"}
  s=${s%"${s##*[![:space:]]}"}
  printf '%s' "$s"
}

# YAML 单引号标量：把内部的 ' 写成 ''，并去掉换行
yaml_quote() {
  local s=$1 q="'"
  s=${s//$'\r'/}
  s=${s//$'\n'/ }
  s=${s//$q/$q$q}
  printf "'%s'" "$s"
}

yaml_list() {
  local out="" item
  for item in "$@"; do
    if [[ -z $item ]]; then
      continue
    fi
    if [[ -n $out ]]; then
      out+=", "
    fi
    out+=$(yaml_quote "$item")
  done
  printf '[%s]' "$out"
}

contains() {
  local needle=$1 item
  shift
  for item in "$@"; do
    if [[ $item == "$needle" ]]; then
      return 0
    fi
  done
  return 1
}

current_branch() {
  git rev-parse --abbrev-ref HEAD 2>/dev/null || printf 'unknown'
}

now_rfc3339() {
  TZ=$TZ_CN date +%Y-%m-%dT%H:%M:%S%:z
}

now_epoch() {
  TZ=$TZ_CN date +%s
}

to_epoch() {
  TZ=$TZ_CN date -d "$1" +%s 2>/dev/null
}

valid_slug() {
  [[ $1 =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]]
}

ask() {
  local prompt=$1 default=${2-}
  if [[ -n $default ]]; then
    read -r -p "$prompt [$default]: " REPLY || die "输入已结束。"
    REPLY=${REPLY:-$default}
  else
    read -r -p "$prompt: " REPLY || die "输入已结束。"
  fi
}

confirm() {
  local prompt=$1 default=${2:-n} answer hint
  hint="[y/N]"
  if [[ $default == y ]]; then
    hint="[Y/n]"
  fi
  read -r -p "$prompt $hint " answer || die "输入已结束。"
  answer=${answer:-$default}
  [[ $answer =~ ^[Yy]$ ]]
}

ensure_content_branch() {
  local branch
  branch=$(current_branch)
  if [[ $branch == main ]]; then
    return 0
  fi
  warn "当前分支：$branch。按写作指南，正式文章/动态写在 main。"
  warn "develop 上是演示内容，hugo.yaml 里的 Waline 也指向 localhost。"
  confirm "仍要在这里创建吗？" n
}

# ---------- 词条 ----------

list_terms() {
  local dir="content/$1" path name
  if [[ ! -d $dir ]]; then
    return 0
  fi
  for path in "$dir"/*/; do
    if [[ -d $path ]]; then
      name=${path%/}
      printf '%s\n' "${name##*/}"
    fi
  done
}

show_terms() {
  local label=$1 dir=$2
  local -a terms=()
  mapfile -t terms < <(list_terms "$dir")
  if ((${#terms[@]} == 0)); then
    printf '  暂无%s词条。\n' "$label"
    return 0
  fi
  printf '  现有%s：' "$label"
  local i=1 t
  for t in "${terms[@]}"; do
    printf '%s) %s  ' "$i" "$t"
    i=$((i + 1))
  done
  printf '\n'
}

# $1 显示名（分类/标签），$2 目录名（categories/tags），$3 接收结果的数组名
ask_terms() {
  local label=$1 dir=$2
  local -n out=$3
  out=()

  local -a terms=()
  mapfile -t terms < <(list_terms "$dir")
  show_terms "$label" "$dir"

  ask "$label（填序号或名称，逗号分隔；留空表示不填）" ""
  local raw=${REPLY//，/,}
  if [[ -z $raw ]]; then
    return 0
  fi

  local -a parts=()
  IFS=',' read -ra parts <<< "$raw"

  local -a chosen=()
  local part term
  for part in "${parts[@]}"; do
    part=$(trim "$part")
    if [[ -z $part ]]; then
      continue
    fi
    term=$part
    if [[ $part =~ ^[0-9]+$ ]] && ((part >= 1 && part <= ${#terms[@]})); then
      term=${terms[part - 1]}
    fi
    if contains "$term" "${chosen[@]}"; then
      continue
    fi
    if ! contains "$term" "${terms[@]}"; then
      warn "「$term」不是现有的${label}词条。"
      warn "  继续使用会生成中文路径；建议之后补 content/$dir/$term/_index.md（含 slug 与 aliases）。"
      confirm "仍要使用「$term」吗？" n || continue
    fi
    chosen+=("$term")
  done

  out=("${chosen[@]}")
}

# ---------- 新建内容 ----------

ask_slug() {
  local fallback slug
  fallback="post-$(TZ=$TZ_CN date +%Y-%m-%d-%H%M%S)"
  while true; do
    ask "文件名 slug（小写 ASCII + 连字符）" "$fallback"
    slug=$(trim "$REPLY")
    if ! valid_slug "$slug"; then
      warn "slug 只能包含小写字母、数字和连字符，例如 hugo-deploy-notes。"
      continue
    fi
    if [[ -e "content/posts/$slug.md" || -e "content/posts/$slug" ]]; then
      warn "content/posts/$slug.md 已存在，请换一个 slug。"
      continue
    fi
    printf '%s' "$slug"
    return 0
  done
}

ask_datetime() {
  local default epoch now out
  default=$(now_rfc3339)
  while true; do
    ask "发布时间（回车用当前时间）" "$default"
    out=$(trim "$REPLY")
    if [[ -z $out || $out == now ]]; then
      out=$default
    fi
    if epoch=$(to_epoch "$out"); then
      now=$(now_epoch)
      if ((epoch > now + 60)); then
        warn "这是未来时间，Hugo 生产构建默认不会生成未来文章。"
        confirm "仍要使用这个时间吗？" n || continue
      fi
      TZ=$TZ_CN date -d "@$epoch" +%Y-%m-%dT%H:%M:%S%:z
      return 0
    fi
    warn "无法解析时间，请用 2026-12-06 19:30 或 2026-12-06T19:30:00+08:00 这类格式。"
  done
}

find_editor() {
  local editor=${EDITOR:-${VISUAL:-}} candidate
  if [[ -n $editor ]]; then
    printf '%s' "$editor"
    return 0
  fi
  for candidate in nano vim vi; do
    if command -v "$candidate" >/dev/null 2>&1; then
      printf '%s' "$candidate"
      return 0
    fi
  done
  return 1
}

maybe_open_editor() {
  local file=$1 editor
  if ! editor=$(find_editor); then
    info "未找到编辑器（\$EDITOR / nano / vim / vi），请手动打开：$file"
    return 0
  fi
  confirm "现在打开编辑器写内容吗？" y || return 0
  local -a cmd=()
  read -ra cmd <<< "$editor"
  if ! command -v "${cmd[0]}" >/dev/null 2>&1; then
    warn "编辑器不可用：$editor"
    info "请手动打开：$file"
    return 0
  fi
  if ! "${cmd[@]}" "$file"; then
    warn "编辑器返回非零退出码。"
  fi
}

create_post() {
  local title slug date categories_yaml tags_yaml summary cover
  local pinned_value=0

  while true; do
    ask "文章标题" ""
    title=$(trim "$REPLY")
    if [[ -n $title ]]; then
      break
    fi
    warn "标题不能为空。"
  done

  slug=$(ask_slug)
  date=$(ask_datetime)

  local -a categories=() tags=()
  ask_terms "分类" "categories" categories
  ask_terms "标签" "tags" tags

  ask "摘要（可留空，留空由正文自动截取）" ""
  summary=$(trim "$REPLY")

  ask "封面（可留空，留空从封面池取；网络 URL 或 assets 路径）" ""
  cover=$(trim "$REPLY")

  if confirm "置顶（只加角标，不改变排序）？" n; then
    pinned_value=1
  fi

  mkdir -p content/posts
  local file="content/posts/$slug.md"
  if [[ -e $file ]]; then
    die "文件已存在：$file"
  fi

  categories_yaml=$(yaml_list "${categories[@]}")
  tags_yaml=$(yaml_list "${tags[@]}")

  {
    printf -- '---\n'
    printf 'title: %s\n' "$(yaml_quote "$title")"
    printf 'date: %s\n' "$date"
    printf 'draft: true\n'
    printf 'categories: %s\n' "$categories_yaml"
    printf 'tags: %s\n' "$tags_yaml"
    if [[ -n $summary ]]; then
      printf 'summary: %s\n' "$(yaml_quote "$summary")"
    fi
    if [[ -n $cover ]]; then
      printf 'cover: %s\n' "$(yaml_quote "$cover")"
    fi
    if ((pinned_value)); then
      printf 'pinned: true\n'
    else
      printf '# pinned: true\n'
    fi
    printf -- '---\n\n'
  } > "$file"

  info "已创建：$file"
  info "  预览：scripts/blog.sh preview"
  info "  发布：scripts/blog.sh publish $file"
  maybe_open_editor "$file"
}

create_moment() {
  local ts name file n=1
  ts=$(TZ=$TZ_CN date +%Y-%m-%d-%H%M%S)
  name="$ts.md"
  file="content/moments/$name"
  while [[ -e $file ]]; do
    n=$((n + 1))
    name="$ts-$n.md"
    file="content/moments/$name"
  done

  mkdir -p content/moments
  TZ=$TZ_CN hugo new content "moments/$name"
  if [[ ! -f $file ]]; then
    die "hugo new 没有创建文件：$file"
  fi

  info "已创建动态：$file"
  info "  预览：scripts/blog.sh preview"
  info "  发布：scripts/blog.sh publish $file"
  maybe_open_editor "$file"
}

# ---------- 预览 / 构建 ----------

do_preview() {
  local branch rc=0
  branch=$(current_branch)
  info "当前分支：$branch"

  if grep -q 'server: "http://localhost' hugo.yaml 2>/dev/null; then
    if command -v curl >/dev/null 2>&1 && ! curl -s --max-time 1 -o /dev/null http://127.0.0.1:8360/; then
      warn "本地 Waline（127.0.0.1:8360）没有响应，评论区会报错。"
      warn "需要时另开终端运行：cd waline && npm start"
    fi
  fi

  info "启动 hugo server -D（Ctrl-C 停止），实际地址见下方输出。"
  hugo server -D || rc=$?
  return "$rc"
}

check_build() {
  local log
  log=$(mktemp)
  info "运行 hugo --minify ..."
  if hugo --minify >"$log" 2>&1; then
    rm -f "$log"
    if [[ ! -f public/index.html ]]; then
      err "构建通过但 public/index.html 不存在。"
      return 1
    fi
    info "构建通过。"
    return 0
  fi
  err "构建失败，最近输出："
  tail -n 40 "$log" >&2
  rm -f "$log"
  return 1
}

# ---------- 发布（只提交，不推送） ----------

resolve_target() {
  local arg=$1 candidate
  if [[ -f $arg ]]; then
    printf '%s' "$arg"
    return 0
  fi
  for candidate in \
    "content/posts/$arg" \
    "content/posts/$arg.md" \
    "content/moments/$arg" \
    "content/moments/$arg.md"; do
    if [[ -f $candidate ]]; then
      printf '%s' "$candidate"
      return 0
    fi
  done
  return 1
}

pick_publish_target() {
  local -a candidates=()
  local f
  while IFS= read -r f; do
    candidates+=("$f")
  done < <(
    {
      grep -rl --include='*.md' '^draft: true$' content/posts content/moments 2>/dev/null || true
      git status --short --untracked-files=all -- content 2>/dev/null \
        | sed -E 's/^.. //' \
        | sed -E 's/.* -> //' \
        | grep -E '^content/(posts|moments)/.*\.md$' || true
    } | sort -u
  )

  if ((${#candidates[@]} == 0)); then
    ask "要发布的文件路径（content/posts 或 content/moments 下的 .md）" ""
    local path resolved
    path=$(trim "$REPLY")
    if [[ -z $path ]]; then
      return 1
    fi
    if resolved=$(resolve_target "$path"); then
      printf '%s' "$resolved"
      return 0
    fi
    return 1
  fi

  printf '可发布的文件：\n' >&2
  local i=1
  for f in "${candidates[@]}"; do
    printf '  %2d) %s\n' "$i" "$f" >&2
    i=$((i + 1))
  done
  ask "选择序号，或直接输入路径（留空取消）" ""
  local choice resolved
  choice=$(trim "$REPLY")
  if [[ -z $choice ]]; then
    return 1
  fi
  if [[ $choice =~ ^[0-9]+$ ]] && ((choice >= 1 && choice <= ${#candidates[@]})); then
    printf '%s' "${candidates[choice - 1]}"
    return 0
  fi
  if resolved=$(resolve_target "$choice"); then
    printf '%s' "$resolved"
    return 0
  fi
  return 1
}

extract_title() {
  local file=$1 line fallback
  line=$(sed -n 's/^title:[[:space:]]*//p' "$file" | head -n 1)
  line=${line%\"}
  line=${line#\"}
  line=${line%\'}
  line=${line#\'}
  line=$(trim "$line")
  fallback=${file##*/}
  fallback=${fallback%.md}
  printf '%s' "${line:-$fallback}"
}

# 只改 frontmatter 里的 draft；没有 draft 行就补在结束的 --- 之前。
set_draft_false() {
  local file=$1 tmp rc=0
  tmp=$(mktemp)
  awk '
    BEGIN { front = 0; found = 0 }
    /^---[[:space:]]*$/ {
      if (front == 0) { front = 1; print; next }
      if (front == 1) {
        if (!found) { print "draft: false"; found = 1 }
        front = 2
        print
        next
      }
    }
    front == 1 && /^draft:/ {
      print "draft: false"
      found = 1
      next
    }
    { print }
    END { if (front != 2) exit 2 }
  ' "$file" > "$tmp" || rc=$?
  if ((rc != 0)); then
    rm -f "$tmp"
    return "$rc"
  fi
  cat -- "$tmp" > "$file"
  rm -f "$tmp"
  return 0
}

publish() {
  local arg=${1-}
  local target branch kind title date_line epoch now
  local backup log rel dir page

  branch=$(current_branch)
  if [[ -n $arg ]]; then
    if ! target=$(resolve_target "$arg"); then
      die "找不到要发布的文件：$arg"
    fi
  else
    if ! target=$(pick_publish_target); then
      info "已取消。"
      return 0
    fi
  fi

  if [[ ! -f $target ]]; then
    die "文件不存在：$target"
  fi

  case $target in
    content/posts/_index.md | content/moments/_index.md)
      die "这是分区索引页，不是文章/动态：$target"
      ;;
    content/posts/*.md) kind="post" ;;
    content/moments/*.md) kind="moment" ;;
    *) die "只能发布 content/posts 或 content/moments 下的 Markdown 文件：$target" ;;
  esac

  title=$(extract_title "$target")
  if [[ $kind == moment ]]; then
    title=${title% 的动态}
  fi

  info "准备发布：$target"
  info "  标题：$title"
  info "  分支：$branch"
  info "  只提交这个文件，不会自动 push。"
  if [[ $branch != main ]]; then
    warn "当前不是 main 分支；提交后 push 不会触发生产部署。"
  fi

  date_line=$(sed -n 's/^date:[[:space:]]*//p' "$target" | head -n 1)
  date_line=${date_line%%#*}
  date_line=${date_line%\"}
  date_line=${date_line#\"}
  date_line=${date_line%\'}
  date_line=${date_line#\'}
  date_line=$(trim "$date_line")
  if [[ -n $date_line ]] && epoch=$(to_epoch "$date_line"); then
    now=$(now_epoch)
    if ((epoch > now + 60)); then
      warn "date 是未来时间（$date_line），Hugo 生产构建不会生成这篇文章。"
      confirm "仍要继续吗？" n || { info "已取消。"; return 0; }
    fi
  fi

  confirm "确认发布（draft → false、构建、提交）？" y || { info "已取消。"; return 0; }

  local was_tracked=0
  if git cat-file -e "HEAD:$target" 2>/dev/null; then
    was_tracked=1
  fi

  backup=$(mktemp)
  cp -- "$target" "$backup"

  if ! set_draft_false "$target"; then
    cp -- "$backup" "$target"
    rm -f "$backup"
    err "无法修改 frontmatter 里的 draft（缺少 frontmatter？）。"
    return 1
  fi

  log=$(mktemp)
  info "构建校验：hugo --minify --cleanDestinationDir ..."
  if ! hugo --minify --cleanDestinationDir >"$log" 2>&1; then
    err "构建失败，已恢复 draft 状态。最近输出："
    tail -n 40 "$log" >&2
    cp -- "$backup" "$target"
    rm -f "$log" "$backup"
    return 1
  fi
  rm -f "$log"

  rel=${target#content/}
  if [[ $rel == */index.md ]]; then
    dir=${rel%/index.md}
  else
    dir=${rel%.md}
  fi
  page="public/$dir/index.html"
  if [[ -f $page ]]; then
    info "构建产物：$page"
  else
    warn "没有找到构建产物：$page"
    warn "可能使用了自定义 url/slug，或日期仍在未来。"
    if ! confirm "仍要提交吗？" n; then
      cp -- "$backup" "$target"
      rm -f "$backup"
      info "已恢复 draft 并取消发布。"
      return 0
    fi
  fi

  git add -- "$target"
  if git diff --cached --quiet -- "$target"; then
    info "文件内容没有变化，无需提交。"
    rm -f "$backup"
    if [[ $branch == main ]]; then
      info "如需推送，请手动执行：git push origin main"
    else
      warn "当前分支 $branch，push 不会触发生产部署。"
    fi
    return 0
  fi

  local msg_prefix="Add"
  if ((was_tracked)); then
    msg_prefix="Update"
  fi
  local msg="$msg_prefix $kind: $title"
  if ! git commit -m "$msg" -- "$target"; then
    err "git commit 失败。文件保持 draft: false，请检查后手动提交。"
    rm -f "$backup"
    return 1
  fi
  rm -f "$backup"

  info "已提交：$msg"
  if [[ $branch == main ]]; then
    info "尚未推送。确认无误后手动发布（push 后会自动部署到 inaline.net）："
    printf '  git push origin main\n'
  else
    warn "已提交到 $branch，尚未推送；该分支不会触发生产部署。"
    printf '  git push origin %s\n' "$branch"
  fi
}

# ---------- 菜单 ----------

usage() {
  cat <<'EOF'
用法：scripts/blog.sh [命令]

  preview          本地预览（hugo server -D）
  post             交互式新建文章
  moment           新建动态（按当前时间命名）
  check            构建检查（hugo --minify）
  publish [文件]   发布：draft → false、构建校验、git commit（不推送）
  menu             交互菜单（默认）
  help             显示本帮助

示例：
  scripts/blog.sh post
  scripts/blog.sh publish content/posts/my-post.md
  scripts/blog.sh publish my-post

正式文章/动态写在 main；develop 是主题 / 演示内容。
EOF
}

menu() {
  local choice
  while true; do
    printf '\n%s博客操作%s\n' "$BOLD" "$RESET"
    printf '  1) 本地预览（含草稿）\n'
    printf '  2) 新建文章\n'
    printf '  3) 新建动态\n'
    printf '  4) 构建检查\n'
    printf '  5) 发布（仅提交，不推送）\n'
    printf '  0) 退出\n'
    read -r -p "选择: " choice || return 0
    case $choice in
      1) do_preview || true ;;
      2) if ensure_content_branch; then create_post || true; fi ;;
      3) if ensure_content_branch; then create_moment || true; fi ;;
      4) check_build || true ;;
      5) publish "" || true ;;
      0 | q | Q) return 0 ;;
      *) warn "无效选择。" ;;
    esac
  done
}

main() {
  local cmd=${1:-menu}
  case $cmd in
    preview) do_preview ;;
    post)
      if ensure_content_branch; then
        create_post
      fi
      ;;
    moment)
      if ensure_content_branch; then
        create_moment
      fi
      ;;
    check) check_build ;;
    publish)
      shift || true
      publish "${1-}"
      ;;
    menu | "") menu ;;
    help | -h | --help) usage ;;
    *)
      err "未知命令：$cmd"
      usage >&2
      exit 2
      ;;
  esac
}

command -v hugo >/dev/null 2>&1 || die "未找到 hugo，请先安装 Hugo 0.171.1。"
command -v git >/dev/null 2>&1 || die "未找到 git。"
if [[ ! -f hugo.yaml ]]; then
  die "当前目录不像 Hugo 站点根目录（缺少 hugo.yaml）：$ROOT"
fi

main "$@"
