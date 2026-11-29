/* 《大狗叫园区》摸狗助手面板（离线玩具包专用）
 * 原理：游戏没有对外暴露任何摸狗/计数接口（计数全在 Unity 内部，
 * 云存档/排行榜桥只管存档与分数），所以本面板用只读方式识别每只狗
 * 头顶的血条 + 其下方的狗毛色来定位狗，再向 Unity 画布派发与真实
 * 手指等价的 pointer/mouse/touch 事件：把手贴到狗身上持续摸，并
 * 周期性补点击——走的是游戏自己的输入路径，不改存档、不伪造数据。
 * 自动摸默认关，仅本页会话内有效；关页即停。
 */
(function () {
  'use strict';
  if (window.__toyPetPanelInstalled) return;
  window.__toyPetPanelInstalled = true;

  var pets = 0;          // 本面板已派发的点击脉冲数
  var kills = 0;         // 被摸后消失的狗（按血条消失估算）
  var autoOn = false;
  var engineTimer = null;   // 摸狗引擎（自动摸/一键摸死共用）
  var engineMode = null;    // 'auto' | 'burst'
  var engineDeadline = 0;
  var emptyStreak = 0;
  var lastPulse = 0;
  var dogs = [];         // {fx, fy, fill} 舞台坐标系分数位置（血条中心，已验毛色）
  var lastDogCount = 0;

  /* ---------------- 狗定位：rAF 同步抓帧，找血条并验毛色 ---------------- */
  var cap = document.createElement('canvas');
  cap.width = 422; cap.height = 195;
  var lastScan = 0;

  function isRed(r, g, b) { return r > 150 && g > 35 && g < 115 && b < 70 && r - g > 55; }
  function isDark(r, g, b) { return r > 55 && r < 135 && g > 20 && g < 70 && b < 55 && r - g > 25; }
  function isFur(r, g, b) { return r > 185 && g > 135 && b > 85 && r - b > 45; }

  function scan() {
    var cv = document.getElementById('unity-canvas');
    if (!cv || !cv.width) { dogs = []; return; }
    var W = cap.width, H = Math.max(64, Math.round(W * cv.height / cv.width));
    if (cap.height !== H) cap.height = H;
    var ctx = cap.getContext('2d', { willReadFrequently: true });
    try { ctx.drawImage(cv, 0, 0, W, H); } catch (e) { return; }
    var img;
    try { img = ctx.getImageData(0, 0, W, H).data; } catch (e) { return; }
    var mask = new Uint8Array(W * H);
    var i, x, y, r, g, b;
    for (i = 0; i < W * H; i++) {
      r = img[i * 4]; g = img[i * 4 + 1]; b = img[i * 4 + 2];
      x = i % W; y = (i / W) | 0;
      if ((isRed(r, g, b) || isDark(r, g, b)) && x < W * 0.84 && y > H * 0.13) mask[i] = 1;
    }
    var seen = new Uint8Array(W * H);
    var found = [];
    for (i = 0; i < W * H; i++) {
      if (!mask[i] || seen[i]) continue;
      var stack = [i]; seen[i] = 1;
      var n = 0, sx = 0, sy = 0, minx = 1e9, maxx = -1, maxy = -1, redN = 0, redMin = 1e9, redMax = -1;
      while (stack.length) {
        var p = stack.pop(); n++;
        var px = p % W, py = (p / W) | 0;
        sx += px; sy += py;
        if (px < minx) minx = px;
        if (px > maxx) maxx = px;
        if (py > maxy) maxy = py;
        r = img[p * 4]; g = img[p * 4 + 1]; b = img[p * 4 + 2];
        if (isRed(r, g, b)) { redN++; if (px < redMin) redMin = px; if (px > redMax) redMax = px; }
        if (px > 0 && mask[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
        if (px < W - 1 && mask[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
        if (py > 0 && mask[p - W] && !seen[p - W]) { seen[p - W] = 1; stack.push(p - W); }
        if (py < H - 1 && mask[p + W] && !seen[p + W]) { seen[p + W] = 1; stack.push(p + W); }
      }
      var w = maxx - minx + 1;
      if (n >= 14 && w >= 13 && w <= 30 && redN >= 4) {
        // 验毛色：血条下方约 4~16 个采样像素内要有足够狗毛色，排除肉块/UI 静态件
        var fur = 0, total = 0;
        var cxm = (minx + maxx) >> 1;
        for (var yy = maxy + 2; yy < Math.min(H, maxy + 16); yy++) {
          for (var xx = Math.max(0, cxm - 8); xx < Math.min(W, cxm + 8); xx++) {
            var j = (yy * W + xx) * 4;
            total++;
            if (isFur(img[j], img[j + 1], img[j + 2])) fur++;
          }
        }
        if (total > 0 && fur / total >= 0.08) {
          found.push({
            fx: sx / n / W, fy: sy / n / H,
            fill: Math.max(0, Math.min(1, (redMax - redMin + 1) / w))
          });
        }
      }
    }
    found.sort(function (a, b2) { return a.fy - b2.fy || a.fx - b2.fx; });
    // 短暂保持：单帧没扫到不立刻清空（狗转身/被手挡住时毛色占比会瞬时变低）
    if (!found.length && dogs.length && Date.now() - lastFoundAt < 900) return;
    if (found.length) lastFoundAt = Date.now();
    if (found.length < lastDogCount) kills += (lastDogCount - found.length);
    lastDogCount = found.length;
    dogs = found;
  }
  var lastFoundAt = 0;

  var debug = { scans: 0, lastError: '', lastFound: -1 };
  var trackGen = 0;
  var foundOnce = false;
  var trackStartAt = 0;
  var restarted = false;
  function trackLoop(ts) {
    var gen = trackGen;
    requestAnimationFrame(function (t) { if (gen === trackGen) trackLoop(t); });
    if (ts - lastScan < 110) return;   // ~9Hz 扫描，省电
    lastScan = ts;
    try {
      scan();
      debug.scans++;
      debug.lastFound = dogs.length;
      if (dogs.length) foundOnce = true;
    } catch (e) {
      debug.lastError = String(e && e.message || e);
    }
    // 自愈：抓帧回调必须排在 Unity 渲染之后注册，否则抓到的是已清空的缓冲。
    // 若追踪开始 8 秒后仍从未找到狗，重新注册一次（此时必然晚于 Unity 的循环）。
    if (!restarted && !foundOnce && trackStartAt && ts - trackStartAt > 8000) {
      restarted = true;
      startTracking();
    }
    refreshStatus();
  }
  function startTracking() {
    trackGen++;
    trackStartAt = performance.now();
    lastScan = 0;
    requestAnimationFrame(trackLoop);
  }

  /* ---------------- 坐标换算：舞台分数 -> 屏幕 client 坐标 ---------------- */
  function stageToClient(fx, fy) {
    var container = document.getElementById('unity-container');
    var vw = window.innerWidth || 1, vh = window.innerHeight || 1;
    if (container && container.classList && container.classList.contains('toy-stage-rotated')) {
      // 竖屏时舞台被 CSS 旋转 90°：舞台 (fx, fy) 显示在屏幕 (1-fy, fx)，
      // 页面外壳的输入适配器会把真实触摸按同一规则映射回舞台坐标。
      return { x: (1 - fy) * vw, y: fx * vh };
    }
    var cv = document.getElementById('unity-canvas');
    if (cv) {
      var rect = cv.getBoundingClientRect();
      return { x: rect.left + fx * rect.width, y: rect.top + fy * rect.height };
    }
    return { x: fx * vw, y: fy * vh };
  }

  /* ---------------- 事件派发 ---------------- */
  function dispatchAt(d, kind) {
    var cv = document.getElementById('unity-canvas');
    if (!cv || !d) return false;
    var p = stageToClient(d.fx, d.fy + 0.07); // 血条下方约 7% 屏高 = 狗头/身体
    var x = Math.round(p.x), y = Math.round(p.y);
    var base = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: 0 };
    function fire(type, Ctor, extra) {
      try { cv.dispatchEvent(new Ctor(type, Object.assign({}, base, extra || {}))); } catch (e) {}
    }
    if (kind === 'move' || kind === 'down' || kind === 'click') {
      if (window.PointerEvent) fire('pointermove', PointerEvent, { buttons: kind === 'move' ? 0 : 1, pointerId: 7, pointerType: 'touch', isPrimary: true });
      fire('mousemove', MouseEvent, { buttons: kind === 'move' ? 0 : 1 });
    }
    if (kind === 'down' || kind === 'click') {
      if (window.PointerEvent) fire('pointerdown', PointerEvent, { buttons: 1, pointerId: 7, pointerType: 'touch', isPrimary: true });
      if (kind === 'click' && window.TouchEvent && window.Touch) {
        try {
          var t = new Touch({ identifier: 7, target: cv, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y });
          cv.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, composed: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
        } catch (e) {}
      }
      fire('mousedown', MouseEvent, { buttons: 1 });
    }
    if (kind === 'up' || kind === 'click') {
      if (window.PointerEvent) fire('pointerup', PointerEvent, { buttons: 0, pointerId: 7, pointerType: 'touch', isPrimary: true });
      if (kind === 'click' && window.TouchEvent && window.Touch) {
        try {
          var t2 = new Touch({ identifier: 7, target: cv, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y });
          cv.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, composed: true, touches: [], targetTouches: [], changedTouches: [t2] }));
        } catch (e) {}
      }
      fire('mouseup', MouseEvent, { buttons: 0 });
      if (kind === 'click') fire('click', MouseEvent, { buttons: 0 });
    }
    return true;
  }

  /* ---------------- 摸狗引擎：贴住一只狗持续摸 + 脉冲点击 ---------------- */
  var focusDog = null;   // 当前贴住的狗（舞台分数坐标，随扫描更新）
  var focusSince = 0;

  function pickFocus() {
    if (!dogs.length) { focusDog = null; return null; }
    if (focusDog) {
      var best = null, bd = 1e9;
      for (var i = 0; i < dogs.length; i++) {
        var dist = Math.abs(dogs[i].fx - focusDog.fx) + Math.abs(dogs[i].fy - focusDog.fy);
        if (dist < bd) { bd = dist; best = dogs[i]; }
      }
      if (best && bd <= 0.1) { focusDog = best; return best; }
    }
    focusDog = dogs[0];
    focusSince = Date.now();
    return focusDog;
  }

  function engineTick() {
    var d = pickFocus();
    if (!d) {
      emptyStreak++;
      if (engineMode === 'burst' && (emptyStreak >= 5 || Date.now() > engineDeadline)) stopEngine();
      return;
    }
    emptyStreak = 0;
    // 一只狗贴满 3 秒还没摸没就换下一只，避免卡死在一只身上
    if (Date.now() - focusSince > 3000 && dogs.length > 1) {
      var idx = dogs.indexOf(d);
      focusDog = dogs[(idx + 1) % dogs.length];
      focusSince = Date.now();
      d = focusDog;
    }
    dispatchAt(d, 'move');                    // 手跟住狗
    if (Date.now() - lastPulse >= 380) {      // 脉冲点击
      dispatchAt(d, 'click');
      pets++;
      lastPulse = Date.now();
    }
    if (engineMode === 'burst' && Date.now() > engineDeadline) stopEngine();
    refreshStatus();
  }

  function startEngine(mode) {
    stopEngine();
    engineMode = mode;
    engineDeadline = Date.now() + (mode === 'burst' ? 15000 : 0);
    emptyStreak = 0;
    focusDog = null;
    engineTimer = setInterval(engineTick, 120);
    refreshStatus();
  }

  function stopEngine() {
    if (engineTimer) { clearInterval(engineTimer); engineTimer = null; }
    engineMode = null;
    focusDog = null;
    refreshStatus();
  }

  function setAuto(on) {
    autoOn = !!on;
    if (autoOn) startEngine('auto');
    else if (engineMode === 'auto') stopEngine();
    refreshStatus();
  }

  function burst() {
    if (engineMode === 'burst') return;
    if (engineMode === 'auto') { /* 一键摸死优先，结束后恢复自动摸 */ }
    startEngine('burst');
    if (autoOn) {
      var iv = setInterval(function () {
        if (engineMode !== 'burst') { clearInterval(iv); if (autoOn) startEngine('auto'); }
      }, 400);
    }
  }

  /* ---------------- 面板 UI ---------------- */
  var statusEl = null, autoBtn = null, burstBtn = null;

  function refreshStatus() {
    if (!statusEl) return;
    var state = engineMode === 'burst' ? '一键摸死中…' : (autoOn ? '自动摸开启中' : '已停');
    statusEl.textContent = '发现狗：' + dogs.length + ' 只 · 已摸 ' + pets + ' 下 · 摸没约 ' + kills + ' 只 · ' + state;
    if (autoBtn) {
      autoBtn.textContent = autoOn ? '自动摸：开' : '自动摸：关';
      autoBtn.style.background = autoOn ? '#7a4b12' : 'rgba(255,255,255,0.12)';
    }
    if (burstBtn) {
      burstBtn.textContent = engineMode === 'burst' ? '正在摸死…' : '一键摸死';
      burstBtn.disabled = engineMode === 'burst';
      burstBtn.style.opacity = engineMode === 'burst' ? '0.6' : '1';
    }
  }

  function build() {
    if (!document.body) { setTimeout(build, 300); return; }
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.textContent = '摸';
    fab.setAttribute('aria-label', '打开摸狗助手');
    fab.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99999;width:54px;height:54px;border-radius:50%;border:2px solid rgba(255,220,150,0.85);background:rgba(43,32,18,0.88);color:#ffe9bb;font-size:22px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,0.45);touch-action:manipulation;';

    var panelEl = document.createElement('div');
    panelEl.style.cssText = 'position:fixed;left:12px;bottom:76px;z-index:99999;width:224px;max-width:72vw;background:rgba(24,19,13,0.92);color:#f7ead2;border:1px solid rgba(255,220,150,0.35);border-radius:14px;padding:12px 12px 10px;font-family:sans-serif;box-shadow:0 8px 24px rgba(0,0,0,0.5);display:none;';

    var title = document.createElement('div');
    title.textContent = '大狗叫 · 摸狗助手';
    title.style.cssText = 'font-size:15px;font-weight:700;margin-bottom:8px;color:#ffe9bb;';
    panelEl.appendChild(title);

    autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.style.cssText = 'display:block;width:100%;padding:10px 0;margin-bottom:8px;border-radius:10px;border:1px solid rgba(255,220,150,0.5);background:rgba(255,255,255,0.12);color:#fff;font-size:15px;touch-action:manipulation;';
    autoBtn.addEventListener('click', function () { setAuto(!autoOn); });
    panelEl.appendChild(autoBtn);

    burstBtn = document.createElement('button');
    burstBtn.type = 'button';
    burstBtn.style.cssText = 'display:block;width:100%;padding:10px 0;margin-bottom:8px;border-radius:10px;border:none;background:#b3392e;color:#fff;font-size:15px;font-weight:700;touch-action:manipulation;';
    burstBtn.addEventListener('click', function () { burst(); });
    panelEl.appendChild(burstBtn);

    statusEl = document.createElement('div');
    statusEl.style.cssText = 'font-size:12px;line-height:1.5;color:#e8d9bd;min-height:36px;';
    panelEl.appendChild(statusEl);

    var note = document.createElement('div');
    note.textContent = '自动摸只在本页开着时有效，关页即停。先进游戏再开，效果最好。';
    note.style.cssText = 'font-size:11px;line-height:1.4;color:rgba(232,217,189,0.65);margin-top:4px;';
    panelEl.appendChild(note);

    fab.addEventListener('click', function () {
      panelEl.style.display = panelEl.style.display === 'none' ? 'block' : 'none';
      refreshStatus();
    });

    document.body.appendChild(panelEl);
    document.body.appendChild(fab);
    refreshStatus();
    // 等 Unity 实例起来后再开始追踪，保证抓帧回调注册在 Unity 渲染循环之后
    var waitIv = setInterval(function () {
      if (window.unityInstance) {
        clearInterval(waitIv);
        setTimeout(startTracking, 800);
      }
    }, 500);
    setTimeout(function () { clearInterval(waitIv); if (!trackStartAt) startTracking(); }, 90000);
  }

  // 供验收/调试用
  window.__toyPet = {
    getDogs: function () { return dogs.slice(); },
    getPets: function () { return pets; },
    getKills: function () { return kills; },
    isAuto: function () { return autoOn; },
    setAuto: setAuto,
    burst: burst,
    stop: stopEngine,
    debug: debug
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
