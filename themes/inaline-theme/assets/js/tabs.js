/**
 * 标签页（DESIGN.md §9.8）
 *
 * 短代码输出完整结构，本模块只做增强：
 *  - JS 就绪后露出导航条（模板里默认 hidden），给根元素加 data-tabs-ready
 *  - 只显示当前面板，其余面板加 hidden
 *  - 点击与键盘（← / → / Home / End）切换，并轮换 tabindex
 *
 * 结构会随 Swup 整体替换，所以增强写成幂等 init 并注册为页面模块
 * （page:view 时重新执行）；点击 / 键盘用 document 级委托，全站只绑一次。
 * 无 JS 时导航条保持隐藏，面板全部展开，内容不会丢。
 */
(function () {
  'use strict';

  var ROOT_SELECTOR = '[data-tabs]';
  var TAB_SELECTOR = '[data-tabs-tab]';
  var PANEL_SELECTOR = '[data-tabs-panel]';

  function tabsOf(root) {
    // 只取属于当前根元素的按钮：嵌套 tabs 时，外层不能误操作内层的按钮与面板
    return Array.prototype.slice.call(root.querySelectorAll(TAB_SELECTOR)).filter(function (tab) {
      return tab.closest(ROOT_SELECTOR) === root;
    });
  }

  function panelOf(tab) {
    var id = tab.getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
  }

  function activate(root, tab, focus) {
    tabsOf(root).forEach(function (item) {
      var active = item === tab;
      var panel = panelOf(item);

      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', active ? 'true' : 'false');
      item.setAttribute('tabindex', active ? '0' : '-1');

      if (panel) {
        panel.classList.toggle('is-active', active);
        panel.hidden = !active;
      }
    });

    // 键盘切换时焦点跟随选中项；鼠标点击时焦点本来就落在按钮上
    if (focus) tab.focus();
  }

  function enhance(root) {
    if (root.dataset.tabsReady === 'true') return;

    var tabs = tabsOf(root);
    // 面板同样只统计当前根元素的，嵌套时内层面板不计入外层的数量判断
    var panels = Array.prototype.slice.call(root.querySelectorAll(PANEL_SELECTOR)).filter(function (panel) {
      return panel.closest(ROOT_SELECTOR) === root;
    });
    if (!tabs.length || !panels.length) return;

    root.dataset.tabsReady = 'true';

    var nav = root.querySelector('.tabs-nav');
    if (nav) nav.hidden = false;

    // 模板已把第一个按钮标成 is-active；这里补齐面板的显隐
    activate(root, tabs[0], false);
  }

  function init() {
    var roots = document.querySelectorAll(ROOT_SELECTOR);
    Array.prototype.forEach.call(roots, enhance);
  }

  function rootOf(tab) {
    return tab.closest ? tab.closest(ROOT_SELECTOR) : null;
  }

  // 全局委托：Swup 换页后无需重绑
  document.addEventListener('click', function (e) {
    var tab = e.target.closest && e.target.closest(TAB_SELECTOR);
    if (!tab) return;

    var root = rootOf(tab);
    if (!root) return;

    activate(root, tab, false);
  });

  document.addEventListener('keydown', function (e) {
    var tab = e.target.closest && e.target.closest(TAB_SELECTOR);
    if (!tab) return;

    var root = rootOf(tab);
    if (!root) return;

    var tabs = tabsOf(root);
    var index = tabs.indexOf(tab);
    if (index < 0) return;

    var next = -1;
    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;

    e.preventDefault();
    activate(root, tabs[next], true);
  });

  // Swup 在 page:view / visit:start 统一调度（§4.3）
  if (window.inalineRegisterPageModule) {
    window.inalineRegisterPageModule(init, null);
  }

  // 首次整页加载不走 Swup 的 page:view，先自己增强一次
  init();
})();
