/**
 * Swup 页面过渡（DESIGN.md §5.5）
 *
 * 职责：
 *  1. 接管站内链接，切换 baseof 里的五个容器：
 *     #swup-page-bg / #swup-header / #swup-mobile-menu / #swup-main / #swup-footer
 *  2. 在 page:view 里重新执行各模块的幂等 init，让 Header、页脚、评论、
 *     统计、页面模块都指向新 DOM
 *  3. 同步 body 的页面态 class、<head> 元信息与常驻搜索浮层的封面
 *  4. 导航前关闭搜索 / 抽屉 / 图片预览，避免滚动锁和焦点锁残留
 *
 * 约定（与 main.js 一致）：
 *  - 只做生命周期编排，具体交互仍在各自模块里
 *  - 容器被 Swup 整体 clone 替换，绑在容器元素上的监听必须按新节点重建
 *  - vendor 缺失时直接退出，链接回退为整页导航
 */
(function () {
  'use strict';

  if (!window.Swup) return;

  var reduce = !!(window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // baseof 里由页面类型决定的两个互斥 class（§6 / §8）
  var PAGE_CLASSES = ['has-hero', 'has-post-hero'];

  // 五个 Swup 容器（§5.5）；换页后的清理也要按同一组容器找节点
  var CONTAINERS = [
    '#swup-page-bg',
    '#swup-header',
    '#swup-mobile-menu',
    '#swup-main',
    '#swup-footer'
  ];

  // 首次整页加载仍保留 Header 进场动画；第一次 SPA 导航后不再重播
  var firstNavigation = true;

  // 右上角环形进度圈：与进度条同档延迟，避免预加载后的快速跳转闪一下
  var SPINNER_DELAY = 150;
  var spinner = document.querySelector('[data-swup-spinner]');
  var spinnerTimer = null;

  /**
   * 这些链接交给浏览器原生处理：外链、下载、新标签页、
   * 搜索索引 / RSS / Sitemap 与静态资源。同页 hash 已被 linkSelector 排除。
   */
  function ignoreVisit(url, opts) {
    var el = opts && opts.el;
    if (el) {
      if (el.hasAttribute('download')) return true;
      if (el.closest('[data-no-swup]')) return true;
      if (el.target && el.target !== '_self') return true;
    }

    var next;
    try {
      next = new URL(url, window.location.href);
    } catch (e) {
      return true;
    }
    if (next.origin !== window.location.origin) return true;

    var path = next.pathname;
    if (path === '/index.json' || path === '/index.xml' || path === '/sitemap.xml') return true;
    if (/\.(?:xml|json|txt|pdf|zip|rar|7z|tar|gz|png|jpe?g|gif|svg|webp|avif|ico|css|js|mjs|woff2?|ttf|otf|eot|mp4|webm|mp3|ogg)$/i.test(path)) {
      return true;
    }

    return false;
  }

  var plugins = [];

  if (window.SwupScrollPlugin) {
    plugins.push(new window.SwupScrollPlugin({
      // 页面切换后的复位瞬时完成；页内锚点仍平滑（§5.3 / §7.2）
      animateScroll: reduce ? false : {
        betweenPages: false,
        samePageWithHash: true,
        samePage: true
      },
      // 复用 CSS 的 scroll-margin-top，让 fixed Header 的让位规则只有一处来源
      offset: function (target) {
        var style = window.getComputedStyle(target);
        return {
          top: parseFloat(style.scrollMarginTop) || 0,
          left: parseFloat(style.scrollMarginLeft) || 0
        };
      }
    }));
  }

  if (window.SwupProgressPlugin) {
    plugins.push(new window.SwupProgressPlugin({
      delay: 150,
      transition: 200
    }));
  }

  if (window.SwupPreloadPlugin) {
    // 悬停 / 触摸 / 键盘聚焦时预取；插件自带 5 个并发上限与 saveData 判断
    plugins.push(new window.SwupPreloadPlugin());
  }

  var swup = new window.Swup({
    containers: CONTAINERS,
    // 动画只作用在主内容；Header / 抽屉 / 搜索 / 页脚瞬时替换
    animationSelector: reduce ? false : '#swup-main',
    // 只接管站内绝对 / 根相对链接，排除 href="#" 这类页内按钮
    linkSelector: 'a[href^="/"], a[href^="http"], a[href^="."]',
    ignoreVisit: ignoreVisit,
    plugins: plugins
  });

  window.inalineSwup = swup;

  /** 整卡跳转（main.js 的 data-card-href）统一走这里，避免整页刷新 */
  window.inalineNavigate = function (url) {
    if (typeof url !== 'string' || !url) return;
    swup.navigate(url);
  };

  /**
   * 移除换页后容器里的 <noscript> 降级节点。
   *
   * Swup 抓取下一页后用 DOMParser 解析 HTML，而 DOMParser 创建的文档默认
   * 禁用脚本——解析器会把 <noscript> 的内容当成普通节点解析出来（包括
   * <style>）。这些节点随容器 clone 进当前页面后就变成"活"的，例如侧栏
   * 近期评论的 noscript 里那条 [data-sidebar-comment-list] { display: none }
   * 会全局生效，把已渲染的评论列表藏起来；文章页的 noscript 提示也会重复
   * 出现在评论区上方。当前页面脚本已启用，降级内容没有意义，整棵移除。
   * 整页加载不受影响：那时浏览器按"脚本已启用"解析，noscript 内容只是惰性文本。
   */
  function stripNoscript() {
    CONTAINERS.forEach(function (selector) {
      var root = document.querySelector(selector);
      if (!root) return;
      Array.prototype.forEach.call(root.querySelectorAll('noscript'), function (node) {
        node.remove();
      });
    });
  }

  /** 入站文档：page:load 之后 Swup 会解析好 visit.to.document */
  function incomingDocument(visit) {
    if (visit && visit.to && visit.to.document) return visit.to.document;
    if (visit && visit.to && visit.to.html) {
      try {
        return new DOMParser().parseFromString(visit.to.html, 'text/html');
      } catch (e) {
        /* 解析失败时跳过同步，页面主体仍可切换 */
      }
    }
    return null;
  }

  /** body 的两个页面态 class 以入站文档为准，其余运行时 class 保留 */
  function syncBodyClasses(doc) {
    if (!doc || !doc.body) return;
    PAGE_CLASSES.forEach(function (name) {
      document.body.classList.toggle(name, doc.body.classList.contains(name));
    });
  }

  /** 同步 <head> 里的页面级元信息；title 用 textContent 兜底 Swup 的 innerText 读取 */
  function syncHead(doc) {
    if (!doc || !doc.head) return;

    var title = doc.querySelector('title');
    if (title && title.textContent) document.title = title.textContent;

    syncHeadNode(doc, 'meta[name="description"]');
    syncHeadNode(doc, 'meta[name="robots"]');
    syncHeadNode(doc, 'link[rel="canonical"]');
    syncHeadNodes(doc, 'meta[property^="og:"]');
    syncHeadNodes(doc, 'meta[property^="article:"]');
    syncHeadNodes(doc, 'meta[name^="twitter:"]');
    syncJsonLd(doc);
  }

  function syncHeadNode(doc, selector) {
    var next = doc.head.querySelector(selector);
    var current = document.head.querySelector(selector);

    if (!next) {
      if (current) current.remove();
      return;
    }

    if (!current) {
      document.head.appendChild(next.cloneNode(true));
      return;
    }

    while (current.attributes.length) {
      current.removeAttribute(current.attributes[0].name);
    }
    Array.prototype.forEach.call(next.attributes, function (attr) {
      current.setAttribute(attr.name, attr.value);
    });
  }

  /** 同步一组同类 <meta>（og / article / twitter）：先清空当前页的，再按入站文档重建 */
  function syncHeadNodes(doc, selector) {
    Array.prototype.forEach.call(document.head.querySelectorAll(selector), function (node) {
      node.remove();
    });
    Array.prototype.forEach.call(doc.head.querySelectorAll(selector), function (node) {
      document.head.appendChild(node.cloneNode(true));
    });
  }

  /** JSON-LD 整块替换文本；节点缺失时按入站文档补建或移除 */
  function syncJsonLd(doc) {
    var next = doc.querySelector('script#inaline-jsonld');
    var current = document.querySelector('script#inaline-jsonld');

    if (!next) {
      if (current) current.remove();
      return;
    }

    if (!current) {
      current = document.createElement('script');
      current.id = 'inaline-jsonld';
      current.type = 'application/ld+json';
      document.head.appendChild(current);
    }
    current.textContent = next.textContent;
  }

  /** 搜索浮层常驻，封面却属于当前页：只同步 --search-cover */
  function syncSearchCover(doc) {
    var overlay = document.getElementById('search-overlay');
    if (!overlay) return;

    var incoming = doc && doc.getElementById('search-overlay');
    var cover = incoming && incoming.style
      ? incoming.style.getPropertyValue('--search-cover')
      : '';

    if (cover) overlay.style.setProperty('--search-cover', cover);
    else overlay.style.removeProperty('--search-cover');
  }

  function closeForNavigation() {
    if (typeof window.inalineSearchClose === 'function') {
      window.inalineSearchClose({ restoreFocus: false });
    }
    if (typeof window.inalineMenuClose === 'function') {
      window.inalineMenuClose({ restoreFocus: false });
    }
    if (typeof window.inalineLightboxClose === 'function') {
      window.inalineLightboxClose();
    }

    // 兜底：防止某个模块关到一半留下滚动锁
    document.body.classList.remove('search-open', 'is-menu-open');
    document.documentElement.classList.remove('is-lightbox-open');
  }

  function showSpinner() {
    spinnerTimer = null;
    if (spinner) spinner.classList.add('is-active');
  }

  /** 访问开始：延迟 150ms 再显示；已经在显示时保持不动，避免连续导航闪烁 */
  function startSpinner() {
    if (!spinner) return;
    if (spinner.classList.contains('is-active')) return;

    if (spinnerTimer) window.clearTimeout(spinnerTimer);
    spinnerTimer = window.setTimeout(showSpinner, SPINNER_DELAY);
  }

  function hideSpinner() {
    if (spinnerTimer) {
      window.clearTimeout(spinnerTimer);
      spinnerTimer = null;
    }
    if (spinner) spinner.classList.remove('is-active');
  }

  // -------------------------------------------------------------------------
  // 生命周期
  // -------------------------------------------------------------------------

  swup.hooks.on('visit:start', function () {
    if (firstNavigation) {
      firstNavigation = false;
      document.documentElement.classList.add('is-swup-nav');
    }

    if (typeof window.inalinePageTeardown === 'function') {
      window.inalinePageTeardown();
    }

    closeForNavigation();
    startSpinner();
  });

  swup.hooks.on('content:replace', function (visit) {
    // 默认处理器刚完成容器替换；先清掉 DOMParser 带进来的 noscript 降级节点
    stripNoscript();

    var doc = incomingDocument(visit);
    if (!doc) return;

    syncBodyClasses(doc);
    syncHead(doc);
    syncSearchCover(doc);

    // 新 Header 是 clone 出来的，正常不带收起态；这里只防模板级残留
    var header = document.querySelector('.site-header');
    if (header) header.classList.remove('is-hidden');
  });

  swup.hooks.on('page:view', function (visit) {
    // 内容已经替换，加载结束；进度条也在这个钩子停住
    hideSpinner();

    var context = {
      url: visit && visit.to ? visit.to.url : window.location.href,
      hash: visit && visit.to ? visit.to.hash : window.location.hash
    };

    var steps = [
      window.inalineInit,
      window.inalinePageInit,
      window.inalineCommentInit,
      window.inalineWalineStatsInit,
      window.inalineSearchInit
    ];

    steps.forEach(function (fn) {
      if (typeof fn !== 'function') return;
      try {
        fn(context);
      } catch (error) {
        // 单个模块失败不应中断整次导航
        console.error('[swup] page init failed', error);
      }
    });
  });

  swup.hooks.on('visit:end', function () {
    // 滚动与动画都已结束，再把焦点交给新页面
    var main = document.querySelector('#swup-main main') || document.querySelector('main');
    if (main && typeof main.focus === 'function') {
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      main.focus({ preventScroll: true });
    }

    var announcer = document.querySelector('[data-swup-announcer]');
    if (announcer) announcer.textContent = document.title;

    hideSpinner();
  });

  // 失败 / 被新访问中止时，别把圈留在屏幕上
  swup.hooks.on('visit:fail', hideSpinner);
  swup.hooks.on('visit:abort', hideSpinner);
})();
