/**
 * 图片预览（DESIGN.md §5.4）：点击内容图片打开全屏大图，可缩放 / 拖动 / 切换。
 *
 * 分组约定（模板按容器打标即可，脚本不感知页面类型）：
 *  - 最近的 [data-lightbox-group] 祖先内的图片归为同一组；
 *  - 没有该属性时回退到最近的 .markdown（文章正文 / 页面内容）；
 *  - [data-lightbox-ignore] 祖先内的图片不参与预览（头像、表情等）；
 *    评论里的 .wl-emoji 也自动忽略，点表情不会打开大图；
 *  - data-lightbox-src 指定大图地址（缩略图场景），
 *    data-lightbox-caption 覆盖图注（默认取 alt）。
 *
 * 切换采用三张图的滑动窗口：DOM 里只保留「上一张 / 当前 / 下一张」，
 * 横向拖动时整条 track 跟手位移；提交后把离场的那张循环复用为新的远端图，
 * 不渲染整组图片，也不整页重建。缩放 / 旋转仍只作用于当前 img，
 * 与 track 的横向位移互不干扰。
 *
 * 点击用事件委托、分组在点击时现算，Waline 等后插入的图片无需重新初始化。
 * 这是全局脚本（同 main.js），页面切换复用一套监听即可。
 */
(function () {
  'use strict';

  var GROUP_ATTR = 'data-lightbox-group';
  var IGNORE_SELECTOR = '[data-lightbox-ignore], .wl-emoji';
  var MAX_SCALE = 4;
  var ZOOM_STEP = 0.5;
  var SWIPE_DOWN = 80;        // 下滑关闭的最小距离
  var AXIS_LOCK = 8;          // 判定横 / 竖手势前允许的抖动
  var COMMIT_RATIO = 0.25;    // 横向拖动超过轨道宽度的这个比例即提交
  var COMMIT_MAX = 140;       // 宽屏上不按比例放大提交距离
  var COMMIT_MIN = 32;        // 快速轻扫时允许更短的距离
  var FLICK_VELOCITY = 0.5;   // 快速轻扫的速度阈值（px/ms）
  var SPINNER_DELAY = 200;    // 超过这个时间还没加载完才露 spinner，缓存图片不闪
  var SLIDE_FALLBACK = 500;   // 轨道动画约 400ms，超时兜底

  var initialized = false;
  var ui = null;
  var gallery = [];
  var slides = [];
  var index = 0;
  var scale = 1;
  var tx = 0;
  var ty = 0;
  // 连续角度，不取模：每次 ±90° 都朝同方向转，避免 270° → 0° 被补间成反向 270°
  var rotation = 0;
  var isOpen = false;
  var lastFocus = null;
  var pointers = {};
  var pointerCount = 0;
  var gesture = null;
  var closeTimer = null;
  var stageSize = null; // 舞台内容区尺寸缓存，resize / 重新打开时失效

  // 轨道状态：null 表示静止；switch 表示正在切换；snap 表示松手回弹
  var trackPhase = null;
  var switchDirection = 1;
  var switchTarget = 0;
  var switchToken = 0;
  var switchTimer = null;
  var trackX = 0;         // 当前轨道的水平位移，用于判断是否真的需要补间
  var pendingDelta = 0;   // 切换动画期间累计的按钮 / 键盘请求
  var suppressClick = false;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function prefersReducedMotion() {
    return window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function wrap(position) {
    var len = gallery.length;
    return len ? ((position % len) + len) % len : 0;
  }

  /** 图片地址：优先显式大图，其次浏览器已选中的 currentSrc，最后退回 src */
  function fullSrc(img) {
    return img.getAttribute('data-lightbox-src') ||
      img.currentSrc ||
      img.getAttribute('src') ||
      '';
  }

  /** 分组根：最近的 data-lightbox-group，没有则回退到 .markdown 内容容器 */
  function groupOf(img) {
    return img.closest('[' + GROUP_ATTR + ']') || img.closest('.markdown');
  }

  /** 取组内全部可预览图片（含传递性地排除 data-lightbox-ignore 子树） */
  function collect(root) {
    var out = [];
    Array.prototype.forEach.call(root.querySelectorAll('img'), function (img) {
      if (!img.closest(IGNORE_SELECTOR) && fullSrc(img)) out.push(img);
    });
    return out;
  }

  function values(obj) {
    var out = [];
    for (var key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) out.push(obj[key]);
    }
    return out;
  }

  function distance(a, b) {
    var dx = a.x - b.x;
    var dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function midpoint(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  /** 未缩放的图片中心 = 舞台中心（图片由 slide 的 flex 居中） */
  function stageCenter() {
    var rect = ui.stage.getBoundingClientRect();
    return {
      x: rect.left + ui.stage.clientWidth / 2,
      y: rect.top + ui.stage.clientHeight / 2
    };
  }

  /** 轨道宽度：一张图的宽度，也是切一张图要位移的距离 */
  function trackWidth() {
    return ui.track.clientWidth || ui.stage.clientWidth || 1;
  }

  function setTrackPosition(x) {
    trackX = x;
    ui.track.style.transform = 'translate3d(' + x + 'px, 0, 0)';
  }

  function setTrackTransition(animate) {
    ui.track.classList.toggle('is-animating', !!animate);
  }

  function buildUi() {
    if (ui) return;

    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', '图片预览');

    // 三张 slide 固定存在，切换时只换内容和偏移；离场的那张循环复用
    var slideHtml = [
      '<div class="lightbox-slide">',
      '  <div class="lightbox-loader" aria-hidden="true"></div>',
      '  <img class="lightbox-image" alt="" draggable="false">',
      '</div>'
    ].join('');

    lb.innerHTML = [
      '<div class="lightbox-stage" data-lightbox-stage>',
      '  <div class="lightbox-track" data-lightbox-track>',
      slideHtml,
      slideHtml,
      slideHtml,
      '  </div>',
      '  <p class="lightbox-caption" hidden></p>',
      '</div>',
      '<button type="button" class="lightbox-button lightbox-close" aria-label="关闭图片预览">',
      '  <i class="fa-solid fa-xmark" aria-hidden="true"></i>',
      '</button>',
      '<button type="button" class="lightbox-button lightbox-prev" aria-label="上一张">',
      '  <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>',
      '</button>',
      '<button type="button" class="lightbox-button lightbox-next" aria-label="下一张">',
      '  <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>',
      '</button>',
      '<div class="lightbox-toolbar">',
      '  <span class="lightbox-counter" aria-live="polite"></span>',
      '  <span class="lightbox-toolbar-sep" aria-hidden="true"></span>',
      '  <button type="button" class="lightbox-button lightbox-rotate-left" aria-label="向左旋转">',
      '    <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>',
      '  </button>',
      '  <button type="button" class="lightbox-button lightbox-rotate-right" aria-label="向右旋转">',
      '    <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>',
      '  </button>',
      '  <span class="lightbox-toolbar-sep" aria-hidden="true"></span>',
      '  <button type="button" class="lightbox-button lightbox-zoom-out" aria-label="缩小">',
      '    <i class="fa-solid fa-magnifying-glass-minus" aria-hidden="true"></i>',
      '  </button>',
      '  <span class="lightbox-zoom" aria-hidden="true">100%</span>',
      '  <button type="button" class="lightbox-button lightbox-zoom-in" aria-label="放大">',
      '    <i class="fa-solid fa-magnifying-glass-plus" aria-hidden="true"></i>',
      '  </button>',
      '  <button type="button" class="lightbox-button lightbox-reset" aria-label="重置缩放与旋转">',
      '    <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>',
      '  </button>',
      '</div>'
    ].join('');
    document.body.appendChild(lb);

    var slideEls = [];
    Array.prototype.forEach.call(lb.querySelectorAll('.lightbox-slide'), function (el) {
      slideEls.push({
        el: el,
        img: el.querySelector('img'),
        source: null,
        src: null,
        token: 0,
        timer: null
      });
    });

    ui = {
      root: lb,
      stage: lb.querySelector('[data-lightbox-stage]'),
      track: lb.querySelector('[data-lightbox-track]'),
      slideEls: slideEls,
      image: slideEls[1].img,
      caption: lb.querySelector('.lightbox-caption'),
      counter: lb.querySelector('.lightbox-counter'),
      sep: lb.querySelector('.lightbox-toolbar-sep'),
      zoom: lb.querySelector('.lightbox-zoom'),
      close: lb.querySelector('.lightbox-close'),
      prev: lb.querySelector('.lightbox-prev'),
      next: lb.querySelector('.lightbox-next'),
      rotateLeft: lb.querySelector('.lightbox-rotate-left'),
      rotateRight: lb.querySelector('.lightbox-rotate-right'),
      zoomIn: lb.querySelector('.lightbox-zoom-in'),
      zoomOut: lb.querySelector('.lightbox-zoom-out'),
      reset: lb.querySelector('.lightbox-reset')
    };

    slides = slideEls.slice();
    bindUi();
  }

  function bindUi() {
    var el = ui;

    el.close.addEventListener('click', close);
    el.prev.addEventListener('click', function () { requestSwitch(-1); });
    el.next.addEventListener('click', function () { requestSwitch(1); });
    el.rotateLeft.addEventListener('click', function () { rotateBy(-90); });
    el.rotateRight.addEventListener('click', function () { rotateBy(90); });
    el.zoomIn.addEventListener('click', function () {
      zoomTo(scale + ZOOM_STEP, stageCenter(), false);
    });
    el.zoomOut.addEventListener('click', function () {
      zoomTo(scale - ZOOM_STEP, stageCenter(), false);
    });
    el.reset.addEventListener('click', function () {
      if (!trackPhase) resetView(true);
    });

    // 点空白遮罩 / 空白 slide 关闭；拖动后的 click 由 suppressClick 吞掉
    el.stage.addEventListener('click', onStageClick);

    el.stage.addEventListener('wheel', onWheel, { passive: false });
    el.track.addEventListener('pointerdown', onPointerDown);
    el.track.addEventListener('pointermove', onPointerMove);
    el.track.addEventListener('pointerup', onPointerUp);
    el.track.addEventListener('pointercancel', onPointerUp);
    el.track.addEventListener('dblclick', onDoubleClick);
    el.track.addEventListener('transitionend', onTrackTransitionEnd);
  }

  /** 给某张 slide 装载图片；只有地址变化时才重新加载并重置该图的变换 */
  function assignSlide(slide, source) {
    var src = source ? fullSrc(source) : '';
    slide.source = source;
    slide.img.alt = source ? (source.getAttribute('alt') || '') : '';

    if (slide.src === src) return;

    slide.src = src;
    var token = ++slide.token;

    if (slide.timer) {
      clearTimeout(slide.timer);
      slide.timer = null;
    }
    slide.el.classList.remove('is-loading', 'is-error');

    // 复用节点前清掉上一位图的缩放 / 旋转，避免旧变换闪一下
    slide.img.style.transition = 'none';
    slide.img.style.transform = '';
    void slide.img.offsetWidth;
    slide.img.style.transition = '';

    function settle(ok) {
      if (token !== slide.token) return;
      if (slide.timer) {
        clearTimeout(slide.timer);
        slide.timer = null;
      }
      slide.el.classList.remove('is-loading');
      if (!ok) {
        slide.el.classList.add('is-error');
        return;
      }
      // 图片尺寸此时才可知：竖图旋转 90° / 270° 时按新外接框重新适配
      if (isOpen && ui.image === slide.img && slide === slides[1] &&
        normalizedRotation() % 180 !== 0) {
        clampPan();
        applyTransform(false);
      }
    }

    slide.img.onload = function () { settle(true); };
    slide.img.onerror = function () { settle(false); };

    // 先移除旧地址，避免慢网络下先闪出这张 slide 上一次显示的图片
    slide.img.removeAttribute('src');
    if (!src) return;

    slide.img.src = src;

    if (slide.img.complete && slide.img.naturalWidth) {
      settle(true);
    } else {
      // 缓存图片会在延迟内直接 settle，spinner 根本不会出现
      slide.timer = setTimeout(function () {
        if (token !== slide.token) return;
        slide.el.classList.add('is-loading');
      }, SPINNER_DELAY);
    }
  }

  /** 以当前 index 为中心，给三张 slide 重新分配偏移与图片 */
  function assignWindow() {
    if (!gallery.length) return;

    for (var i = 0; i < slides.length; i++) {
      var offset = i - 1;
      slides[i].el.style.transform = 'translateX(' + (offset * 100) + '%)';
      // 只有当前 slide 参与读屏，前后两张只是预加载 / 滑动准备
      if (i === 1) slides[i].el.removeAttribute('aria-hidden');
      else slides[i].el.setAttribute('aria-hidden', 'true');

      // 单图时不占三份 DOM 图片；多图时前后各留一张
      var source = (gallery.length === 1 && i !== 1)
        ? null
        : gallery[wrap(index + offset)];
      assignSlide(slides[i], source);
    }
  }

  /** 预热切换后才会进入窗口的远端图（当前 ±2），减少下一次滑动等待 */
  function preloadAhead(direction) {
    if (gallery.length < 3) return;
    var src = fullSrc(gallery[wrap(switchTarget + direction)]);
    if (!src) return;
    var img = new Image();
    img.src = src;
  }

  function updateMeta(position) {
    var len = gallery.length;
    var source = gallery[position];
    if (!source) return;

    var caption = source.getAttribute('data-lightbox-caption') ||
      source.getAttribute('alt') || '';
    ui.caption.textContent = caption;
    ui.caption.hidden = !caption;

    var single = len < 2;
    ui.prev.hidden = single;
    ui.next.hidden = single;
    ui.counter.hidden = single;
    ui.sep.hidden = single;
    ui.counter.textContent = (position + 1) + ' / ' + len;
  }

  /**
   * 切到相邻一张。拖动松手提交与按钮 / 键盘共用：
   * track 从当前位置滑到 ±100%，结束后再重排 slide 并归零。
   */
  function startSwitch(direction) {
    if (!isOpen || gallery.length < 2 || trackPhase) return;

    switchDirection = direction > 0 ? 1 : -1;
    switchTarget = wrap(index + switchDirection);
    trackPhase = 'switch';
    switchToken++;

    // 先把当前图的缩放 / 旋转平滑归位，再让整条 track 滑走
    resetView(true);
    updateMeta(switchTarget);
    // 提前预热切换后会被循环复用的远端图，下一次滑动不空白
    preloadAhead(switchDirection);

    var targetX = -switchDirection * trackWidth();
    var fromX = trackX;
    setTrackTransition(true);
    setTrackPosition(targetX);

    if (prefersReducedMotion() || Math.abs(fromX - targetX) < 0.5) {
      if (prefersReducedMotion()) {
        finishSwitch();
      } else {
        requestAnimationFrame(function () {
          if (trackPhase === 'switch') finishSwitch();
        });
      }
      return;
    }

    var token = switchToken;
    switchTimer = setTimeout(function () {
      if (token === switchToken && trackPhase === 'switch') finishSwitch();
    }, SLIDE_FALLBACK);
  }

  function finishSwitch() {
    if (trackPhase !== 'switch') return;

    trackPhase = null;
    switchToken++;
    if (switchTimer) {
      clearTimeout(switchTimer);
      switchTimer = null;
    }

    index = switchTarget;

    // 把离场那张循环到远端：下一张时 [prev, cur, next] → [cur, next, prev]
    if (switchDirection > 0) {
      slides.push(slides.shift());
    } else {
      slides.unshift(slides.pop());
    }

    // 先换偏移再归零 track：调换在同一个绘制帧内完成，画面不闪
    setTrackTransition(false);
    setTrackPosition(0);
    assignWindow();

    ui.image = slides[1].img;
    scale = 1;
    tx = 0;
    ty = 0;
    rotation = 0;
    applyTransform(true);
    updateMeta(index);
    processPending();
  }

  /** 未达到提交条件：轨道弹回原位 */
  function snapTrackBack() {
    if (trackPhase) return;

    trackPhase = 'snap';
    switchToken++;
    var fromX = trackX;
    setTrackTransition(true);
    setTrackPosition(0);

    if (prefersReducedMotion() || Math.abs(fromX) < 0.5) {
      if (prefersReducedMotion()) {
        finishSnapBack();
      } else {
        requestAnimationFrame(function () {
          if (trackPhase === 'snap') finishSnapBack();
        });
      }
      return;
    }

    var token = switchToken;
    switchTimer = setTimeout(function () {
      if (token === switchToken && trackPhase === 'snap') finishSnapBack();
    }, SLIDE_FALLBACK);
  }

  function finishSnapBack() {
    if (trackPhase !== 'snap') return;

    trackPhase = null;
    switchToken++;
    if (switchTimer) {
      clearTimeout(switchTimer);
      switchTimer = null;
    }
    setTrackTransition(false);
    setTrackPosition(0);
    processPending();
  }

  /** 动画期间累计的切换请求，等本次结束后按顺序继续 */
  function requestSwitch(delta) {
    if (!isOpen || gallery.length < 2 || !delta) return;

    delta = delta > 0 ? 1 : -1;
    if (trackPhase) {
      pendingDelta = clamp(pendingDelta + delta, -4, 4);
      return;
    }
    if (gesture) return;

    startSwitch(delta);
  }

  function processPending() {
    if (!isOpen || !pendingDelta || trackPhase) return;

    var delta = pendingDelta > 0 ? 1 : -1;
    pendingDelta -= delta;
    requestAnimationFrame(function () {
      if (!isOpen) return;
      if (trackPhase || gesture) {
        // 被新手势 / 新动画占用：把请求放回去，等轨道空闲再处理
        pendingDelta = clamp(pendingDelta + delta, -4, 4);
        return;
      }
      startSwitch(delta);
    });
  }

  function onTrackTransitionEnd(e) {
    if (e.target !== ui.track || e.propertyName !== 'transform') return;
    if (trackPhase === 'switch') finishSwitch();
    else if (trackPhase === 'snap') finishSnapBack();
  }

  function onStageClick(e) {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (e.target.closest('img')) return;
    if (e.target === ui.stage || e.target === ui.track ||
      e.target.classList.contains('lightbox-slide')) {
      close();
    }
  }

  /** 以 point 为锚点缩放到 next。 */
  function zoomTo(next, point, immediate) {
    if (!isOpen || trackPhase) return;
    next = clamp(next, 1, MAX_SCALE);
    if (Math.abs(next - scale) < 0.001) return;

    var c = stageCenter();
    var px = point.x - c.x;
    var py = point.y - c.y;
    var ratio = next / scale;

    tx = px - ratio * (px - tx);
    ty = py - ratio * (py - ty);
    scale = next;
    clampPan();
    applyTransform(!!immediate);
  }

  /** 只重置缩放与平移，保留旋转（双击用） */
  function resetZoom(animate) {
    scale = 1;
    tx = 0;
    ty = 0;
    clampPan();
    applyTransform(!animate);
  }

  /** 归一化到 0–359，仅用于判断是否旋转了 90° 的奇数倍 */
  function normalizedRotation() {
    return ((rotation % 360) + 360) % 360;
  }

  /** 缩放 / 平移 / 旋转全部归位（切图与工具栏重置用） */
  function resetView(animate) {
    // 归位到最近的「正立」等价角（360° 的整数倍），动画走最短路径：
    // 直接写 0 会让 270° 反向补间 270°（§5.4）
    rotation = Math.round(rotation / 360) * 360;
    resetZoom(animate);
  }

  /** 逆时针（-90）/ 顺时针（90）旋转：以图片中心为轴，平移归零 */
  function rotateBy(delta) {
    if (!isOpen || trackPhase) return;
    rotation += delta; // 不取模，保证过渡始终朝点击方向走 90°
    tx = 0;
    ty = 0;
    clampPan();
    applyTransform(false);
  }

  /** slide 内容区尺寸（去掉四周边距），旋转后的适配按它计算 */
  function stageContentSize() {
    if (stageSize) return stageSize;

    var slide = slides[1] ? slides[1].el : ui.track;
    var cs = window.getComputedStyle(slide);
    stageSize = {
      w: Math.max(0, slide.clientWidth -
        parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)),
      h: Math.max(0, slide.clientHeight -
        parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom))
    };
    return stageSize;
  }

  /** 旋转 90° / 270° 时按新的外接框缩到可容纳的尺寸；0° / 180° 保持原尺寸 */
  function fitScale() {
    if (normalizedRotation() % 180 === 0) return 1;

    var w = ui.image.offsetWidth || 0;
    var h = ui.image.offsetHeight || 0;
    if (!w || !h) return 1;

    var avail = stageContentSize();
    return Math.min(1, avail.w / h, avail.h / w);
  }

  /** 实际渲染倍率 = 用户缩放 × 旋转适配 */
  function renderScale() {
    return scale * fitScale();
  }

  function clampPan() {
    var w = ui.image.offsetWidth || 0;
    var h = ui.image.offsetHeight || 0;
    var scaled = renderScale();
    // 旋转 90° / 270° 后外接框的宽高互换
    var swap = normalizedRotation() % 180 !== 0;
    var boxW = (swap ? h : w) * scaled;
    var boxH = (swap ? w : h) * scaled;
    var avail = stageContentSize();
    var limitX = Math.max(0, (boxW - avail.w) / 2);
    var limitY = Math.max(0, (boxH - avail.h) / 2);

    tx = clamp(tx, -limitX, limitX);
    ty = clamp(ty, -limitY, limitY);
  }

  function applyTransform(immediate) {
    var img = ui.image;
    var value = 'translate(' + tx + 'px, ' + ty + 'px) scale(' +
      renderScale() + ') rotate(' + rotation + 'deg)';

    if (immediate) {
      // 拖动 / 滚轮 / 双指缩放必须跟手，不能被 transition 拖慢；
      // 下一帧再恢复过渡，让按钮缩放与旋转仍有缓动
      img.style.transition = 'none';
      img.style.transform = value;
      void img.offsetWidth;
      requestAnimationFrame(function () {
        img.style.transition = '';
      });
    } else {
      img.style.transition = '';
      img.style.transform = value;
    }

    ui.root.classList.toggle('is-zoomed', scale > 1.001);
    ui.zoom.textContent = Math.round(scale * 100) + '%';
  }

  function onWheel(e) {
    if (!isOpen) return;
    e.preventDefault();
    if (trackPhase || (gesture && gesture.mode === 'slide')) return;
    var factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    zoomTo(scale * factor, { x: e.clientX, y: e.clientY }, true);
  }

  function onDoubleClick(e) {
    if (!isOpen || trackPhase) return;
    var img = e.target.closest('img');
    if (!img || img !== ui.image) return;

    e.preventDefault();
    if (scale > 1.001) {
      resetZoom(false);
    } else {
      zoomTo(2, { x: e.clientX, y: e.clientY }, false);
    }
  }

  function onPointerDown(e) {
    if (!isOpen || trackPhase) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    suppressClick = false;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    pointerCount++;

    if (pointerCount === 1) {
      if (scale > 1.001) {
        gesture = {
          mode: 'pan',
          startX: e.clientX,
          startY: e.clientY,
          startTx: tx,
          startTy: ty
        };
        ui.root.classList.add('is-dragging');
      } else {
        gesture = {
          mode: 'pending',
          startX: e.clientX,
          startY: e.clientY,
          startTime: Date.now(),
          dx: 0,
          dy: 0
        };
        ui.root.classList.remove('is-dragging');
      }
    } else if (pointerCount === 2) {
      // 第二根手指落下：取消尚未提交的横滑，轨归位后进入捏合
      if (gesture && gesture.mode === 'slide') {
        setTrackTransition(false);
        setTrackPosition(0);
      }
      suppressClick = true;

      var pts = values(pointers);
      gesture = {
        mode: 'pinch',
        startDist: distance(pts[0], pts[1]) || 1,
        startScale: scale,
        startTx: tx,
        startTy: ty
      };
      ui.root.classList.remove('is-swiping');
      ui.root.classList.add('is-dragging');
    }

    // 捕获在按下目标上而不是 track：pointerup 会重定向到捕获元素，
    // click 的目标仍是图片 / slide，不会被误判成「点空白」而关闭
    var captureTarget = e.target;
    if (captureTarget && captureTarget.setPointerCapture) {
      try {
        captureTarget.setPointerCapture(e.pointerId);
      } catch (err) {
        /* 不支持指针捕获时退化为普通移动，不影响单指操作 */
      }
    }
  }

  function clampDrag(dx, width) {
    return clamp(dx, -width, width);
  }

  function onPointerMove(e) {
    if (!pointers[e.pointerId] || !gesture) return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };

    if (gesture.mode === 'pinch' && pointerCount >= 2) {
      var pts = values(pointers);
      var mid = midpoint(pts[0], pts[1]);
      var next = clamp(
        gesture.startScale * (distance(pts[0], pts[1]) / gesture.startDist),
        1,
        MAX_SCALE
      );
      var c = stageCenter();
      var px = mid.x - c.x;
      var py = mid.y - c.y;
      var ratio = next / gesture.startScale;

      scale = next;
      tx = px - ratio * (px - gesture.startTx);
      ty = py - ratio * (py - gesture.startTy);
      clampPan();
      applyTransform(true);
      return;
    }

    if (gesture.mode === 'pan') {
      var panDx = e.clientX - gesture.startX;
      var panDy = e.clientY - gesture.startY;
      if (Math.abs(panDx) + Math.abs(panDy) > 6) suppressClick = true;
      tx = gesture.startTx + panDx;
      ty = gesture.startTy + panDy;
      clampPan();
      applyTransform(true);
      return;
    }

    if (gesture.mode === 'pending') {
      var dx = e.clientX - gesture.startX;
      var dy = e.clientY - gesture.startY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < AXIS_LOCK) return;
      suppressClick = true;

      if (Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (gallery.length < 2) {
          gesture.mode = 'none';
          return;
        }
        gesture.mode = 'slide';
        gesture.width = trackWidth();
        gesture.dx = dx;
        gesture.dy = dy;
        ui.root.classList.add('is-swiping');
        setTrackTransition(false);
        setTrackPosition(clampDrag(dx, gesture.width));
      } else if (dy > 0 && Math.abs(dy) > Math.abs(dx) * 1.2) {
        gesture.mode = 'dismiss';
        gesture.dx = dx;
        gesture.dy = dy;
      } else {
        gesture.mode = 'none';
      }
      return;
    }

    if (gesture.mode === 'slide') {
      var slideDx = e.clientX - gesture.startX;
      gesture.dx = slideDx;
      gesture.dy = e.clientY - gesture.startY;
      gesture.width = gesture.width || trackWidth();
      setTrackPosition(clampDrag(slideDx, gesture.width));
      if (Math.abs(slideDx) > AXIS_LOCK) suppressClick = true;
      return;
    }

    if (gesture.mode === 'dismiss') {
      gesture.dx = e.clientX - gesture.startX;
      gesture.dy = e.clientY - gesture.startY;
    }
  }

  function onPointerUp(e) {
    if (!pointers[e.pointerId]) return;
    delete pointers[e.pointerId];
    if (pointerCount > 0) pointerCount--;

    if (pointerCount === 0) {
      var cancelled = e.type === 'pointercancel';

      if (gesture) {
        if (gesture.mode === 'slide') {
          var width = gesture.width || trackWidth();
          var dx = (!cancelled && typeof e.clientX === 'number')
            ? e.clientX - gesture.startX
            : (gesture.dx || 0);
          var elapsed = Math.max(1, Date.now() - gesture.startTime);
          var velocity = Math.abs(dx) / elapsed;
          var threshold = Math.min(width * COMMIT_RATIO, COMMIT_MAX);
          var commit = !cancelled && (Math.abs(dx) > threshold ||
            (Math.abs(dx) > COMMIT_MIN && velocity > FLICK_VELOCITY));

          if (commit && gallery.length > 1) {
            suppressClick = true;
            startSwitch(dx < 0 ? 1 : -1);
          } else {
            snapTrackBack();
          }
        } else if (gesture.mode === 'dismiss' && !cancelled) {
          if (gesture.dy > SWIPE_DOWN &&
            Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.2) {
            close();
          }
        }
      }

      gesture = null;
      ui.root.classList.remove('is-dragging', 'is-swiping');

      // 手势结束但没进入切换 / 回弹时，把动画期间排队的请求接上
      if (!trackPhase) processPending();
    } else if (pointerCount === 1 && gesture && gesture.mode === 'pinch') {
      // 双指变单指：剩下的手指从当前状态继续拖拽，而不是回到手势起点
      var rest = values(pointers)[0];
      gesture = {
        mode: scale > 1.001 ? 'pan' : 'pending',
        startX: rest.x,
        startY: rest.y,
        startTime: Date.now(),
        dx: 0,
        dy: 0,
        startTx: tx,
        startTy: ty
      };
      ui.root.classList.toggle('is-dragging', gesture.mode === 'pan');
      ui.root.classList.remove('is-swiping');
    }
  }

  function focusables() {
    return [ui.close, ui.prev, ui.next, ui.rotateLeft, ui.rotateRight,
      ui.zoomOut, ui.zoomIn, ui.reset]
      .filter(function (el) {
        return el && !el.hidden && el.offsetParent !== null;
      });
  }

  function trapFocus(e) {
    var list = focusables();
    if (!list.length) return;

    var first = list[0];
    var last = list[list.length - 1];
    var active = document.activeElement;

    if (!ui.root.contains(active)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onKeydown(e) {
    if (!isOpen) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowLeft' && gallery.length > 1) {
      e.preventDefault();
      requestSwitch(-1);
    } else if (e.key === 'ArrowRight' && gallery.length > 1) {
      e.preventDefault();
      requestSwitch(1);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      zoomTo(scale + ZOOM_STEP, stageCenter(), false);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      zoomTo(scale - ZOOM_STEP, stageCenter(), false);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      rotateBy(e.shiftKey ? -90 : 90); // R 顺时针、Shift + R 逆时针
    } else if (e.key === '0') {
      e.preventDefault();
      if (!trackPhase) resetView(true);
    } else if (e.key === 'Tab') {
      trapFocus(e);
    }
  }

  function onResize() {
    if (!isOpen) return;
    stageSize = null;

    // 动画中改窗口尺寸：直接落到目标位置，避免按旧宽度继续补间
    if (trackPhase === 'switch') finishSwitch();
    else if (trackPhase === 'snap') finishSnapBack();

    if (gesture && gesture.mode === 'slide') gesture.mode = 'none';
    setTrackTransition(false);
    setTrackPosition(0);
    resetZoom(false);
  }

  function open(list, startIndex) {
    buildUi();
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (switchTimer) {
      clearTimeout(switchTimer);
      switchTimer = null;
    }

    trackPhase = null;
    switchToken++;
    pendingDelta = 0;
    suppressClick = false;

    gallery = list;
    index = startIndex;
    lastFocus = document.activeElement;
    isOpen = true;
    stageSize = null;
    pointers = {};
    pointerCount = 0;
    gesture = null;

    ui.root.hidden = false;
    void ui.root.offsetWidth; // 让 opacity 过渡从 0 开始
    ui.root.classList.add('is-open');
    document.documentElement.classList.add('is-lightbox-open');

    // 每次打开都从自然顺序的三张 slide 开始，清掉上一轮的加载与变换
    slides = ui.slideEls.slice();
    ui.slideEls.forEach(function (slide) {
      slide.token++;
      slide.src = null;
      if (slide.timer) {
        clearTimeout(slide.timer);
        slide.timer = null;
      }
      slide.el.classList.remove('is-loading', 'is-error');
      slide.img.style.transition = 'none';
      slide.img.style.transform = '';
    });

    scale = 1;
    tx = 0;
    ty = 0;
    rotation = 0;
    setTrackTransition(false);
    setTrackPosition(0);
    assignWindow();

    ui.image = slides[1].img;
    applyTransform(true);
    updateMeta(index);
    ui.close.focus();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    trackPhase = null;
    switchToken++;
    pendingDelta = 0;
    suppressClick = false;

    if (switchTimer) {
      clearTimeout(switchTimer);
      switchTimer = null;
    }
    // 不强行把轨道拉回原位：淡出期间保持当前画面，避免动画中关闭时跳一下；
    // 下次 open() 会重新归零并重排三张 slide
    setTrackTransition(false);

    ui.root.classList.remove('is-open', 'is-dragging', 'is-swiping', 'is-zoomed');
    document.documentElement.classList.remove('is-lightbox-open');

    pointers = {};
    pointerCount = 0;
    gesture = null;

    ui.slideEls.forEach(function (slide) {
      slide.token++;
      if (slide.timer) {
        clearTimeout(slide.timer);
        slide.timer = null;
      }
      slide.el.classList.remove('is-loading', 'is-error');
    });

    closeTimer = setTimeout(function () {
      closeTimer = null;
      if (isOpen) return; // 淡出期间又重新打开了
      ui.root.hidden = true;
      ui.slideEls.forEach(function (slide) {
        slide.img.removeAttribute('src');
        slide.src = null;
      });
    }, prefersReducedMotion() ? 0 : 200);

    if (lastFocus && lastFocus.focus) {
      try {
        lastFocus.focus({ preventScroll: true });
      } catch (err) {
        lastFocus.focus();
      }
    }

    lastFocus = null;
    gallery = [];
    index = 0;
  }

  /**
   * 点击内容图片打开预览。带修饰键的点击不接管：
   * 图片被链接包着时，用户仍可 Ctrl / Cmd + 点击按平台习惯打开链接。
   */
  function onClick(e) {
    if (e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var target = e.target;
    if (!target || !target.closest) return;

    var img = target.closest('img');
    if (!img || img.closest('.lightbox')) return;
    if (img.closest(IGNORE_SELECTOR)) return;

    var root = groupOf(img);
    if (!root) return;

    var list = collect(root);
    var start = list.indexOf(img);
    if (start < 0) return;

    e.preventDefault();
    open(list, start);
  }

  function init() {
    if (initialized) return;
    initialized = true;

    // 捕获阶段：先于整卡跳转（data-card-href）的冒泡监听，
    // preventDefault 之后卡片监听会主动让路，预览不会被带跳走
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeydown);
    window.addEventListener('resize', onResize);
  }

  init();

  // 与其他全局脚本一致：后续接入 Swup 时可在 page:view 再次调用
  window.inalineLightboxInit = init;
  // 导航前由 swup-init.js 关闭，避免滚动锁残留
  window.inalineLightboxClose = close;
})();
