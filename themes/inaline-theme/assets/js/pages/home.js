// 首页专用脚本（DESIGN.md §4.3：每个页面单独一个文件，不挤进 main.js）
(function () {
  'use strict';

  // -------------------------------------------------------------------------
  // 一言打字机（§7.5）：随机取一条，逐字打出 → 停留 → 逐字删除 → 换下一条
  // 鼠标悬停卡片（或键盘焦点进入）时暂停，移开 / 失焦后从断点续上
  // -------------------------------------------------------------------------

  var TYPE_INTERVAL = 110;   // 打字时每字间隔
  var PUNCT_PAUSE = 260;     // 中文标点后的额外停顿，让节奏带点"语气"
  var HOLD = 2800;           // 整句打完后停留展示的时间
  var DELETE_INTERVAL = 45;  // 删除时每字间隔（比打字快，不拖沓）
  var RESTART_DELAY = 500;   // 删完到打出下一句首字的间隔
  var START_DELAY = 1100;    // 进场延迟：等卡片落位（800ms 入场 + 140ms 延迟）后再开打
  var PUNCT_RE = /[，。！？；：、…,.!?;:]/;

  // Swup 切换页面时 visit:start 调 teardown：停掉打字机与轮播的定时器链
  var carousels = [];
  var homeCleanups = [];
  var visibilityBound = false;

  // 焦点条件只认"键盘焦点"：鼠标点击按钮同样会产生焦点（Chrome / Firefox
  // 的行为），点完再移开鼠标，焦点还留在按钮上——若把这种焦点也计入暂停 /
  // 悬停态，打字机与轮播图就永远不恢复。:focus-visible 是浏览器的"这焦点
  // 是键盘给的"判定；老浏览器不支持该伪类（matches 抛错）时退回"焦点即生效"
  function isKeyboardFocus(el) {
    try {
      return el.matches(':focus-visible');
    } catch (e) {
      return true;
    }
  }

  function initHeroQuote() {
    var box = document.querySelector('.hero-quote');
    var textEl = box && box.querySelector('.hero-quote-typed');
    if (!textEl || box.dataset.bound === 'true') return;
    box.dataset.bound = 'true';

    var quotes;
    try {
      quotes = JSON.parse(box.dataset.hitokoto || '[]');
    } catch (e) {
      quotes = []; // 解析失败就保留模板静态渲染的第一条，不再接管
    }
    if (!quotes.length) return;

    // 降级：不做打字动画，直接静态展示随机一条（光标由 CSS 隐藏）
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      textEl.textContent = quotes[Math.floor(Math.random() * quotes.length)];
      return;
    }

    // —— 可暂停的下一步调度 ——
    // 卡片尺寸跟随打字变化，而切换按钮就压在卡片左下角：卡片"边打边长"
    // 会把按钮从指针底下挪走，点空。所以鼠标移上卡片（或键盘焦点进入）
    // 先暂停，移开 / 失焦再从断点精确续上——暂停时记下剩余时间，
    // 恢复时按剩余时间重新计时，而不是从头再等一遍
    var pending = null;  // 当前挂起的下一步：{ fn, left, id, started }
    var paused = false;
    var hovering = false;
    var focused = false;
    var stopped = false;
    var schedule; // 由下面赋值，打字 / 删除 / 停留全走它

    function updatePause() {
      var shouldPause = hovering || focused;
      if (shouldPause === paused) return;
      paused = shouldPause;
      if (!pending) return;
      if (paused) {
        clearTimeout(pending.id);
        pending.left -= Date.now() - pending.started;
        if (pending.left < 0) pending.left = 0;
      } else {
        startPending();
      }
    }

    function startPending() {
      var job = pending;
      job.started = Date.now();
      job.id = setTimeout(function () {
        pending = null;
        if (stopped || !box.isConnected) return;
        job.fn();
      }, job.left);
    }

    schedule = function (fn, ms) {
      if (stopped) return;
      pending = { fn: fn, left: ms, id: 0, started: 0 };
      if (!paused) startPending();
    };

    box.addEventListener('mouseenter', function () { hovering = true; updatePause(); });
    box.addEventListener('mouseleave', function () { hovering = false; updatePause(); });
    box.addEventListener('focusin', function (e) {
      focused = !!(e && e.target && isKeyboardFocus(e.target));
      updatePause();
    });
    box.addEventListener('focusout', function () { focused = false; updatePause(); });

    // 当前条目的下标。0 = 模板静态渲染的那条，先原样打出它，
    // 不在开打时整句跳变；之后的轮换才是随机的
    var current = 0;

    // 随机取下一句，且不与当前句重复
    function pickNext() {
      if (quotes.length === 1) return 0;
      var next;
      do {
        next = Math.floor(Math.random() * quotes.length);
      } while (next === current);
      return next;
    }

    function typeQuote(index) {
      current = index;
      var chars = quotes[index];
      var pos = 0;
      textEl.textContent = '';
      box.classList.add('is-typing'); // 打字期间光标常亮

      (function type() {
        pos += 1;
        textEl.textContent = chars.slice(0, pos);

        if (pos < chars.length) {
          var justTyped = chars.charAt(pos - 1);
          schedule(type, TYPE_INTERVAL + (PUNCT_RE.test(justTyped) ? PUNCT_PAUSE : 0));
          return;
        }

        box.classList.remove('is-typing'); // 打完了，光标恢复闪烁
        // 只有一条时打完就停住——删除重打同一句像故障，不是展示
        if (quotes.length > 1) schedule(erase, HOLD);
      })();
    }

    function erase() {
      box.classList.add('is-typing');

      // 先删再判断：删空的那一刻就排下一句，
      // 否则要多等一个 DELETE_INTERVAL 刻度才发现已经删空
      (function backspace() {
        var rest = textEl.textContent.slice(0, -1);
        textEl.textContent = rest;
        if (rest.length > 0) {
          schedule(backspace, DELETE_INTERVAL);
          return;
        }
        schedule(function () { typeQuote(pickNext()); }, RESTART_DELAY);
      })();
    }

    schedule(function () { typeQuote(0); }, START_DELAY);

    homeCleanups.push(function () {
      stopped = true;
      if (pending) {
        clearTimeout(pending.id);
        pending = null;
      }
    });
  }

  // -------------------------------------------------------------------------
  // 首页背景切换：卡片左下角左右箭头在封面上循环，交叉淡入
  // 图层是整页背景（.page-bg，见 page-background.html），不在 Hero 里
  // -------------------------------------------------------------------------

  function initPageCovers() {
    var bg = document.querySelector('.page-bg');
    var layers = bg ? bg.querySelectorAll('.page-bg-layer') : [];
    var box = document.querySelector('.hero-quote');
    var prev = box && box.querySelector('.hero-cover-btn--prev');
    var next = box && box.querySelector('.hero-cover-btn--next');
    if (!bg || layers.length < 2 || !prev || !next || bg.dataset.coversBound === 'true') return;
    bg.dataset.coversBound = 'true';

    // 与模板里 .is-active 的那层对应
    var index = 0;
    var i;
    for (i = 0; i < layers.length; i++) {
      if (layers[i].classList.contains('is-active')) { index = i; break; }
    }

    function show(target) {
      var count = layers.length;
      var j = ((target % count) + count) % count; // 负数取模也回绕
      layers[index].classList.remove('is-active');
      layers[j].classList.add('is-active');
      index = j;
    }

    // initial_cover = random：模板那次随机是"每次构建"的，只当无 JS 兜底；
    // 构建产物是静态 HTML，要让浏览器刷新也换图，只能在这里按每次载入重摇
    if (bg.dataset.coverRandom === 'true') {
      show(Math.floor(Math.random() * layers.length));
    }

    prev.addEventListener('click', function () { show(index - 1); });
    next.addEventListener('click', function () { show(index + 1); });
  }

  // -------------------------------------------------------------------------
  // 文章列表顶部轮播图（§7.10）：点击右侧指示器切换；触屏可横向滑动；
  // 可选自动轮播，鼠标悬停 / 键盘焦点进入时暂停，移开 / 失焦后恢复。
  // 鼠标点击指示器留下的焦点不算暂停，否则移开鼠标后轮播图永远停住
  // -------------------------------------------------------------------------

  function initCarousel() {
    bindVisibility();

    var roots = document.querySelectorAll('[data-carousel]');

    Array.prototype.forEach.call(roots, function (root) {
      if (root.dataset.bound === 'true') return;
      root.dataset.bound = 'true';

      var slides = root.querySelectorAll('[data-carousel-slide]');
      var dots = root.querySelectorAll('[data-carousel-dot]');
      if (slides.length < 2 || !dots.length) return;

      var index = 0;
      var i;
      for (i = 0; i < slides.length; i++) {
        if (slides[i].classList.contains('is-active')) { index = i; break; }
      }

      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var autoplay = root.dataset.autoplay === 'true' && !reduced;
      var interval = parseInt(root.dataset.interval, 10);
      if (!isFinite(interval) || interval < 2000) interval = 6000;

      var timer = null;
      var paused = false;
      var hovering = false;
      var keyboardFocus = false;

      function show(target) {
        var next = ((target % slides.length) + slides.length) % slides.length;

        Array.prototype.forEach.call(slides, function (slide, n) {
          var active = n === next;
          slide.classList.toggle('is-active', active);
          slide.setAttribute('aria-hidden', active ? 'false' : 'true');
          if (active) {
            slide.removeAttribute('inert');
          } else {
            slide.setAttribute('inert', '');
          }
        });

        Array.prototype.forEach.call(dots, function (dot, n) {
          var active = n === next;
          dot.classList.toggle('is-active', active);
          if (active) {
            dot.setAttribute('aria-current', 'true');
          } else {
            dot.removeAttribute('aria-current');
          }
        });

        index = next;
      }

      function stop() {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      }

      function schedule() {
        stop();
        if (!autoplay || paused || document.hidden) return;
        timer = setTimeout(function () {
          if (!root.isConnected) {
            stop();
            return;
          }
          show(index + 1);
          schedule();
        }, interval);
      }

      // 悬停与键盘焦点分开记：任一条件成立即暂停，全都撤销才恢复。
      // 不合并成一个布尔值，否则鼠标移出会盖掉仍在轮播图内的键盘焦点
      function updatePause() {
        var shouldPause = hovering || keyboardFocus;
        if (shouldPause === paused) return;
        paused = shouldPause;
        if (paused) {
          stop();
        } else {
          schedule();
        }
      }

      Array.prototype.forEach.call(dots, function (dot, n) {
        dot.addEventListener('click', function () {
          show(n);
          schedule(); // 手动切换后重新计时，别让刚点到的图立刻被带走
        });
      });

      // -----------------------------------------------------------------------
      // 触屏横向滑动翻页：阈值 40px，横向位移必须明显大于纵向，
      // 避免把页面的上下滚动误判成翻页。手指按住时暂停自动轮播，松手重新计时。
      // 滑动结束后浏览器可能还会合成一次 click（整卡 / 标题链接），
      // 在捕获阶段拦掉这一次，避免"刚切完图就跳走"。
      // -----------------------------------------------------------------------

      var touchStartX = 0;
      var touchStartY = 0;
      var touchTracking = false;
      var swiped = false;
      var swipeReset = null;

      function clearSwipeTimer() {
        if (!swipeReset) return;
        clearTimeout(swipeReset);
        swipeReset = null;
      }

      root.addEventListener('touchstart', function (e) {
        clearSwipeTimer();
        swiped = false;

        if (e.touches.length !== 1) {
          touchTracking = false;
          return;
        }

        touchTracking = true;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        stop(); // 手指按住时先停自动轮播
      }, { passive: true });

      root.addEventListener('touchend', function (e) {
        if (!touchTracking) return;
        touchTracking = false;
        schedule(); // 松手后重新计时

        var touch = e.changedTouches && e.changedTouches[0];
        if (!touch) return;

        var dx = touch.clientX - touchStartX;
        var dy = touch.clientY - touchStartY;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;

        swiped = true;
        show(dx < 0 ? index + 1 : index - 1);

        // 没有后续合成 click 时也把标记收掉，别影响下一次键盘 / 鼠标点击
        swipeReset = setTimeout(function () {
          swiped = false;
          swipeReset = null;
        }, 400);
      }, { passive: true });

      root.addEventListener('touchcancel', function () {
        touchTracking = false;
        schedule();
      }, { passive: true });

      root.addEventListener('click', function (e) {
        if (!swiped) return;
        swiped = false;
        clearSwipeTimer();
        e.preventDefault();
        e.stopPropagation();
      }, true);

      root.addEventListener('mouseenter', function () { hovering = true; updatePause(); });
      root.addEventListener('mouseleave', function () { hovering = false; updatePause(); });
      root.addEventListener('focusin', function (e) {
        keyboardFocus = !!(e.target && isKeyboardFocus(e.target));
        updatePause();
      });
      root.addEventListener('focusout', function (e) {
        // 焦点还在轮播图内时交给下一次 focusin 判定，避免换节点时先恢复再暂停
        if (e.relatedTarget && root.contains(e.relatedTarget)) return;
        keyboardFocus = false;
        updatePause();
      });
      var carousel = { root: root, stop: stop, schedule: schedule };
      carousels.push(carousel);
      homeCleanups.push(function () {
        stop();
        var pos = carousels.indexOf(carousel);
        if (pos !== -1) carousels.splice(pos, 1);
      });

      schedule();
    });
  }

  /** 所有轮播共用一个 visibilitychange 监听，避免每次进首页都叠加一个 */
  function bindVisibility() {
    if (visibilityBound) return;
    visibilityBound = true;

    document.addEventListener('visibilitychange', function () {
      Array.prototype.forEach.call(carousels, function (carousel) {
        if (!carousel.root.isConnected) return;
        if (document.hidden) carousel.stop();
        else carousel.schedule();
      });
    });
  }

  function init() {
    initHeroQuote();
    initPageCovers();
    initCarousel();
  }

  function teardown() {
    // 先停定时器，再执行各实例的清理（打字机 pending、轮播出栈）
    Array.prototype.forEach.call(carousels, function (carousel) {
      carousel.stop();
    });
    carousels.length = 0;

    Array.prototype.forEach.call(homeCleanups, function (fn) {
      fn();
    });
    homeCleanups.length = 0;
  }

  // Swup 在 page:view / visit:start 统一调度（§4.3）
  if (window.inalineRegisterPageModule) {
    window.inalineRegisterPageModule(init, teardown);
  }
  init();
})();
