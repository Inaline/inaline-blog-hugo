/**
 * 归档页专用脚本（DESIGN.md §7.13）
 *
 * 发布热力图在窄屏下横向滚动，网格从最早一周排到最近一周；
 * 默认停在最左侧会先看到一年前的内容。进入页面时把滚动容器推到底，
 * 让「最近」先露出来。纯展示逻辑，无网络请求。
 */
(function () {
  'use strict';

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-heatmap-scroll]'), function (el) {
      // 幂等：同一节点只处理一次；Swup 换页后是新节点，会重新执行
      if (el.dataset.heatmapReady === 'true') return;
      el.dataset.heatmapReady = 'true';

      // 桌面端内容本来就能放下，只有确实溢出时才移动
      if (el.scrollWidth > el.clientWidth + 1) {
        el.scrollLeft = el.scrollWidth;
      }
    });
  }

  // Swup 在 page:view / visit:start 统一调度（§4.3）
  if (window.inalineRegisterPageModule) {
    window.inalineRegisterPageModule(init, null);
  }
  init();
})();
