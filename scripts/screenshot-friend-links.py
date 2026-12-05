#!/usr/bin/env python3
"""批量抓取友链站点首页缩略图（DESIGN.md §10.4）。

从 content/links.md 的 friend-links 短代码里读取站点列表，用 Playwright 以
1920×1080（16:9）的视口打开首页截图，再用 Pillow 缩到 1280×720（720p）
并压成 JPEG，输出到 assets/images/links/<slug>.jpg。slug 由域名生成
（去掉 www.，点号换成连字符），例如 blog.snowy.moe → blog-snowy-moe。

依赖：
    pip install playwright pyyaml pillow
    python -m playwright install chromium

用法：
    python3 scripts/screenshot-friend-links.py              # 跳过已存在的图
    python3 scripts/screenshot-friend-links.py --force      # 全部重抓
    python3 scripts/screenshot-friend-links.py --only snowy # 只抓名称/slug 含 snowy 的
    python3 scripts/screenshot-friend-links.py --strict     # 有站点失败时退出码非 0

注意：站点自身可能弹 Cookie 横幅、Cloudflare 校验或直接拒绝抓取，脚本
无法通用处理，失败项会打印出来并以占位封面兜底；给对应的 YAML 条目补上
cover 字段即可（路径 images/links/<slug>.jpg）。
"""

from __future__ import annotations

import argparse
import io
import re
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

import yaml
from PIL import Image
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = REPO_ROOT / "content" / "links.md"
DEFAULT_OUT_DIR = REPO_ROOT / "assets" / "images" / "links"

SHORTCODE_RE = re.compile(
    r"\{\{<\s*friend-links\s*>\}\}(.*?)\{\{<\s*/friend-links\s*>\}\}", re.S
)

# 伪装成普通桌面 Chrome，降低被 CDN / WAF 直接拒绝的概率
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


def parse_size(value: str) -> tuple[int, int]:
    """解析 1920x1080 这样的尺寸参数。"""
    match = re.fullmatch(r"(\d+)x(\d+)", value.strip(), re.I)
    if not match:
        raise argparse.ArgumentTypeError(f"尺寸格式应为 宽x高，例如 1920x1080：{value}")
    width, height = int(match.group(1)), int(match.group(2))
    if width <= 0 or height <= 0:
        raise argparse.ArgumentTypeError("宽高必须为正整数")
    return width, height


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="抓取友链首页截图并压缩为 720p 缩略图",
    )
    parser.add_argument(
        "--source", type=Path, default=DEFAULT_SOURCE,
        help=f"友链页 Markdown（默认：{DEFAULT_SOURCE.relative_to(REPO_ROOT)}）",
    )
    parser.add_argument(
        "--out-dir", type=Path, default=DEFAULT_OUT_DIR,
        help=f"输出目录（默认：{DEFAULT_OUT_DIR.relative_to(REPO_ROOT)}）",
    )
    parser.add_argument(
        "--viewport", type=parse_size, default=(1920, 1080),
        help="截图视口尺寸（默认：1920x1080）",
    )
    parser.add_argument(
        "--thumbnail", type=parse_size, default=(1280, 720),
        help="输出缩略图尺寸（默认：1280x720）",
    )
    parser.add_argument(
        "--quality", type=int, default=80,
        help="JPEG 质量 1-95（默认：80）",
    )
    parser.add_argument(
        "--timeout", type=float, default=45,
        help="单个站点加载超时秒数（默认：45）",
    )
    parser.add_argument(
        "--settle", type=float, default=2,
        help="页面加载完再等待的秒数，给动画/懒加载留时间（默认：2）",
    )
    parser.add_argument(
        "--retries", type=int, default=1,
        help="单个站点失败后的重试次数（默认：1）",
    )
    parser.add_argument(
        "--only", default="",
        help="只处理名称或 slug 包含指定关键词的站点，多个关键词用逗号分隔",
    )
    parser.add_argument(
        "--force", action="store_true",
        help="覆盖已存在的缩略图（默认跳过）",
    )
    parser.add_argument(
        "--ignore-https-errors", action="store_true",
        help="忽略 HTTPS 证书错误（部分友链证书配置不完整时有用）",
    )
    parser.add_argument(
        "--strict", action="store_true",
        help="只要有站点抓取失败，退出码就为 1",
    )
    args = parser.parse_args()
    if not 1 <= args.quality <= 95:
        parser.error("--quality 必须在 1-95 之间")
    return args


def normalize_url(url: str) -> str:
    """用于去重的归一化：忽略协议、www 前缀与末尾斜杠。"""
    parts = urlsplit(url.strip())
    host = (parts.hostname or "").lower()
    if host.startswith("www."):
        host = host[4:]
    path = parts.path.rstrip("/") or "/"
    return urlunsplit(("", host, path, parts.query, ""))


def make_slug(url: str) -> str:
    """由域名生成 ASCII 文件名：blog.snowy.moe → blog-snowy-moe。"""
    host = (urlsplit(url.strip()).hostname or "").lower()
    if host.startswith("www."):
        host = host[4:]
    slug = re.sub(r"[^a-z0-9]+", "-", host).strip("-")
    return slug or "site"


def load_sites(source: Path) -> list[dict]:
    """读取并去重 shortcode 里的 YAML 站点数组。"""
    text = source.read_text(encoding="utf-8")
    match = SHORTCODE_RE.search(text)
    if not match:
        raise SystemExit(f"在 {source} 里找不到 friend-links 短代码")
    sites = yaml.safe_load(match.group(1)) or []
    if not isinstance(sites, list):
        raise SystemExit("friend-links 短代码内容应为 YAML 站点数组")

    seen: dict[str, str] = {}
    unique: list[dict] = []
    for site in sites:
        if not isinstance(site, dict):
            continue
        name = str(site.get("name") or "").strip()
        url = str(site.get("url") or "").strip()
        if not name or not url:
            print(f"跳过缺少 name / url 的条目：{site}", file=sys.stderr)
            continue
        key = normalize_url(url)
        if key in seen:
            print(f"跳过重复站点：{name}（{url}），与 {seen[key]} 指向同一地址")
            continue
        seen[key] = name
        unique.append(site)
    return unique


def capture(browser, url: str, out_path: Path, args: argparse.Namespace) -> None:
    """打开首页截图、缩放并写出 JPEG。"""
    width, height = args.viewport
    thumb_width, thumb_height = args.thumbnail
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=1,
        locale="zh-CN",
        timezone_id="Asia/Shanghai",
        user_agent=USER_AGENT,
        ignore_https_errors=args.ignore_https_errors,
    )
    try:
        page = context.new_page()
        page.goto(url, wait_until="domcontentloaded", timeout=args.timeout * 1000)
        # networkidle 只等一小会儿：统计脚本常驻的站点等不到真正 idle
        try:
            page.wait_for_load_state(
                "networkidle", timeout=min(args.timeout, 15) * 1000
            )
        except PlaywrightTimeoutError:
            pass
        page.wait_for_timeout(args.settle * 1000)
        png = page.screenshot(full_page=False)
    finally:
        context.close()

    image = Image.open(io.BytesIO(png)).convert("RGB")
    if image.size != (thumb_width, thumb_height):
        image = image.resize((thumb_width, thumb_height), Image.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    image.save(
        out_path, format="JPEG", quality=args.quality,
        optimize=True, progressive=True,
    )


def main() -> int:
    args = parse_args()
    sites = load_sites(args.source)
    if not sites:
        print("友链列表为空，未生成任何缩略图", file=sys.stderr)
        return 1

    filters = [item.strip().casefold() for item in args.only.split(",") if item.strip()]
    generated = skipped = failed = 0
    failures: list[str] = []

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            headless=True,
            args=["--hide-scrollbars", "--disable-dev-shm-usage"],
        )
        try:
            for site in sites:
                name = str(site["name"]).strip()
                url = str(site["url"]).strip()
                slug = make_slug(url)
                if filters and not any(
                    keyword in f"{name} {slug}".casefold() for keyword in filters
                ):
                    continue

                out_path = args.out_dir / f"{slug}.jpg"
                rel_path = out_path.relative_to(REPO_ROOT)
                if out_path.exists() and not args.force:
                    print(f"跳过（已存在）：{name} → {rel_path}")
                    skipped += 1
                    continue

                print(f"抓取：{name}（{url}）", flush=True)
                last_error = ""
                for attempt in range(args.retries + 1):
                    try:
                        capture(browser, url, out_path, args)
                    except Exception as error:  # noqa: BLE001 - 单站失败不影响其余站点
                        last_error = str(error).splitlines()[0][:160]
                        if attempt < args.retries:
                            print(f"  失败：{last_error}，重试中…", file=sys.stderr)
                            time.sleep(2)
                            continue
                        print(f"  失败：{last_error}", file=sys.stderr)
                        failures.append(f"{name}（{url}）：{last_error}")
                        failed += 1
                    else:
                        size_kb = out_path.stat().st_size / 1024
                        print(f"  完成：{rel_path}（{size_kb:.0f} KB）")
                        generated += 1
                        break
        finally:
            browser.close()

    print(
        f"\n完成：生成 {generated}，跳过 {skipped}，失败 {failed}，"
        f"共 {len(sites)} 个站点"
    )
    if failures:
        print("\n失败列表：", file=sys.stderr)
        for item in failures:
            print(f"  - {item}", file=sys.stderr)
        if args.strict:
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
