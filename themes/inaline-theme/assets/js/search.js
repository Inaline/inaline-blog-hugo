/**
 * 全屏搜索浮层（DESIGN.md §7.15）
 *
 * 交互：
 *  - 点击 Header 搜索按钮：浮层打开，搜索框在视口中央，不自动聚焦；
 *  - 点击 [data-search-open]（如 404 页「搜索文章」）：打开并直接聚焦输入框；
 *  - 点击 / 聚焦搜索框：搜索框上移到顶部；
 *  - 输入变化 300ms 防抖后：Fuse.js 搜索 /index.json，展示最多 5 条结果；
 *  - ⌘ / Ctrl K：打开并直接聚焦输入框；Esc / 关闭按钮 / 点浮层空白收起；
 *  - 关闭 / 重新打开时清空输入并复位到居中初态。
 *
 * Swup 适配（§5.5）：
 *  - 浮层本身不在 Swup 容器里，常驻页面；输入 / 关闭按钮 / 遮罩的监听只绑一次；
 *  - Header 每次被整体替换，.search-toggle 按新元素重新绑定；
 *  - document keydown 只绑一次，读取模块级 state；
 *  - 导航前由 swup-init.js 调 inalineSearchClose({ restoreFocus: false })。
 */
(function () {
  'use strict';

  var DEBOUNCE = 300;

  var state = {
    overlay: null,
    trigger: null,
    input: null,
    field: null,
    results: null,
    list: null,
    status: null,
    moreWrap: null,
    moreLink: null,
    moreBase: '',
    core: null,
    lastFocus: null,
    timer: null,
    searchToken: 0
  };

  var overlayBound = false;
  var keysBound = false;
  var openersBound = false;

  /** 把 state 指向当前 DOM；浮层常驻，但字段每次 init 都重新取一遍 */
  function refreshRefs() {
    var overlay = document.getElementById('search-overlay');
    if (!overlay) return false;

    state.overlay = overlay;
    state.input = overlay.querySelector('[data-search-input]');
    state.field = overlay.querySelector('.search-field');
    state.results = overlay.querySelector('[data-search-results]');
    state.list = overlay.querySelector('[data-search-result-list]');
    state.status = overlay.querySelector('[data-search-status]');
    state.moreWrap = overlay.querySelector('[data-search-more-wrap]');
    state.moreLink = overlay.querySelector('[data-search-more]');
    state.core = window.inalineSearchCore;

    // 只在首次初始化时记录「查看全部」的原始地址，避免被 typing 时的 ?q= 覆盖
    if (state.moreLink && !state.moreBase) {
      state.moreBase = state.moreLink.getAttribute('href') || '';
    }

    return true;
  }

  function focusable() {
    var overlay = state.overlay;
    if (!overlay) return [];
    var nodes = overlay.querySelectorAll(
      'a[href]:not([tabindex="-1"]), button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    return Array.prototype.filter.call(nodes, function (el) {
      return el.offsetParent !== null;
    });
  }

  function updateMore(query) {
    var moreLink = state.moreLink;
    if (!moreLink || !state.moreBase) return;
    var base = state.moreBase.split('?')[0];
    moreLink.setAttribute('href', query ? base + '?q=' + encodeURIComponent(query) : state.moreBase);
  }

  function setStatus(text) {
    var status = state.status;
    if (!status) return;
    status.textContent = text || '';
    status.hidden = !text;
  }

  function hideMore() {
    if (state.moreWrap) state.moreWrap.hidden = true;
  }

  function clearResults() {
    if (state.list) state.list.textContent = '';
    setStatus('');
    hideMore();
  }

  function hideResults() {
    state.searchToken++;
    window.clearTimeout(state.timer);
    if (state.results) state.results.hidden = true;
    clearResults();
    updateMore('');
  }

  function showResults(resultsData, query) {
    var results = state.results;
    var list = state.list;
    if (!results || !list) return;

    results.hidden = false;
    list.textContent = '';
    setStatus('');
    hideMore();

    if (!resultsData.length) {
      setStatus('没有找到相关内容');
      return;
    }

    var limit = Math.min(resultsData.length, 5);
    for (var i = 0; i < limit; i++) {
      list.appendChild(state.core.createCard(resultsData[i], i));
    }
    if (state.moreWrap) state.moreWrap.hidden = false;
    updateMore(query);
    state.core.bindCards();
  }

  function runSearch(query) {
    var core = state.core;
    var overlay = state.overlay;
    var results = state.results;
    var list = state.list;
    if (!overlay || !results || !list) return;

    if (!core) {
      setStatus('搜索组件加载失败');
      results.hidden = false;
      return;
    }

    var token = ++state.searchToken;
    results.hidden = false;
    list.textContent = '';
    hideMore();
    setStatus('正在搜索…');

    core.search(query).then(function (resultsData) {
      if (token !== state.searchToken || overlay.hidden) return;
      showResults(resultsData, query);
    }).catch(function () {
      if (token !== state.searchToken || overlay.hidden) return;
      list.textContent = '';
      hideMore();
      setStatus('搜索索引加载失败，请稍后再试');
    });
  }

  function scheduleSearch() {
    window.clearTimeout(state.timer);
    var query = state.input ? state.input.value.trim() : '';
    updateMore(query);

    if (!query) {
      hideResults();
      return;
    }

    state.timer = window.setTimeout(function () {
      runSearch(query);
    }, DEBOUNCE);
  }

  function reset() {
    state.searchToken++;
    window.clearTimeout(state.timer);
    var overlay = state.overlay;
    if (!overlay) return;

    overlay.classList.remove('is-active');
    overlay.scrollTop = 0;
    if (state.input) state.input.value = '';
    if (state.results) state.results.hidden = true;
    clearResults();
    updateMore('');
  }

  function preload() {
    if (state.core) state.core.load().catch(function () {});
  }

  function open(opts) {
    opts = opts || {};
    var overlay = state.overlay;
    if (!overlay) return;

    if (!overlay.hidden) {
      if (opts.focusInput && state.input) state.input.focus({ preventScroll: true });
      return;
    }

    state.lastFocus = document.activeElement;
    reset();
    overlay.hidden = false;
    document.body.classList.add('search-open');
    if (state.trigger && state.trigger.isConnected) {
      state.trigger.setAttribute('aria-expanded', 'true');
    }
    preload();

    window.requestAnimationFrame(function () {
      if (!overlay.isConnected) return;
      if (opts.focusInput && state.input) {
        // ⌘ / Ctrl K：直接进入输入态（搜索框上移）
        overlay.classList.add('is-active');
        state.input.focus({ preventScroll: true });
      } else {
        // 点击入口：保持居中初态，焦点先落在浮层本身
        overlay.focus({ preventScroll: true });
      }
    });
  }

  /** opts.restoreFocus === false：导航前关闭，不把焦点还给即将卸载的元素 */
  function close(opts) {
    opts = opts || {};
    var overlay = state.overlay;
    if (!overlay) return;

    if (overlay.hidden) {
      document.body.classList.remove('search-open');
      return;
    }

    overlay.hidden = true;
    document.body.classList.remove('search-open');
    if (state.trigger && state.trigger.isConnected) {
      state.trigger.setAttribute('aria-expanded', 'false');
    }
    reset();

    if (opts.restoreFocus !== false) {
      var target = state.lastFocus && document.contains(state.lastFocus)
        ? state.lastFocus
        : state.trigger;
      if (target && target.isConnected && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }
  }

  /** 浮层内部是常驻节点，监听只绑一次 */
  function bindOverlay() {
    if (overlayBound) return;
    var overlay = state.overlay;
    if (!overlay) return;
    overlayBound = true;

    if (state.input) {
      state.input.addEventListener('focus', function () {
        overlay.classList.add('is-active');
      });
      state.input.addEventListener('input', scheduleSearch);
    }

    // 点胶囊内除关闭按钮外的任何空白 / 图标都聚焦输入框
    if (state.field) {
      state.field.addEventListener('click', function (e) {
        if (!state.input || e.target.closest('[data-search-close]')) return;
        state.input.focus({ preventScroll: true });
      });
    }

    Array.prototype.forEach.call(overlay.querySelectorAll('[data-search-close]'), function (btn) {
      btn.addEventListener('click', function () { close(); });
    });

    // 点击浮层空白（结果区 / 胶囊之外的区域）收起
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });
  }

  /** Header 每次被 Swup 替换：新的 .search-toggle 按元素重新绑定 */
  function bindTrigger() {
    var trigger = document.querySelector('.search-toggle');
    if (!trigger) return;
    state.trigger = trigger;

    if (trigger.dataset.searchBound === 'true') return;
    trigger.dataset.searchBound = 'true';

    trigger.addEventListener('click', function () {
      if (state.overlay && state.overlay.hidden) open();
      else close();
    });
  }

  /** 页面内任意 [data-search-open]（如 404 页的「搜索文章」）：委托监听只绑一次，
      Swup 替换主内容后新按钮同样生效。与 Header 按钮不同，这类入口是明确的
      "来搜索"动作，打开后直接聚焦输入框 */
  function bindOpeners() {
    if (openersBound) return;
    openersBound = true;

    document.addEventListener('click', function (e) {
      var opener = e.target.closest('[data-search-open]');
      if (!opener) return;
      e.preventDefault();
      if (state.overlay && state.overlay.hidden) open({ focusInput: true });
    });
  }

  /** 全局快捷键与焦点锁只绑一次，读取 state 中的当前节点 */
  function bindKeys() {
    if (keysBound) return;
    keysBound = true;

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open({ focusInput: true });
        return;
      }

      var overlay = state.overlay;
      if (!overlay || overlay.hidden) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }

      if (e.key !== 'Tab') return;

      var items = focusable();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      var active = document.activeElement;

      if (e.shiftKey && (active === first || active === overlay)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  function init() {
    if (!refreshRefs()) return;

    bindOverlay();
    bindTrigger();
    bindOpeners();
    bindKeys();

    // 正常导航前浮层已被关闭；这里只同步一次 aria 状态，防止 DOM 被替换后残留
    if (state.trigger && state.trigger.isConnected && state.overlay) {
      state.trigger.setAttribute('aria-expanded', String(!state.overlay.hidden));
    }
  }

  init();
  window.inalineSearchInit = init;
  // 导航前由 swup-init.js 调用
  window.inalineSearchClose = close;
})();
