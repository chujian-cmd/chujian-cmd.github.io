// CLANG! 外挂菜单 (MOD) — session-only cheats, all OFF by default.
// Hooks the game's own runtime via flags the patched bundle consults:
//   window.__CLANG_GOD   -> player hurt() guard in assets/index-*.js (takes no damage)
//   window.__CLANG_AMMO  -> shoot() magazine-- and throwGrenade() grenadeCount-- are skipped
//   window.__CLANG_SPEED -> multiplier at the player controller's ground-speed computation
// No localStorage / persistent state is written for cheat state.
(function () {
  'use strict';
  if (window.__CLANG_MOD_PANEL__) return;
  window.__CLANG_MOD_PANEL__ = true;
  window.__CLANG_GOD = false;
  window.__CLANG_AMMO = false;
  window.__CLANG_SPEED = 1;

  var SPEEDS = [0.5, 1, 1.5, 2, 3];
  var state = { god: false, ammo: false, speed: 1 };

  var css = [
    '#clang-mod-btn{position:fixed;top:calc(12px + env(safe-area-inset-top,0px));right:12px;z-index:2147482000;',
    'min-width:52px;height:40px;padding:0 12px;border-radius:10px;border:2px solid rgba(242,193,78,.75);',
    'background:rgba(20,15,10,.62);color:#f2c14e;font:700 15px/1 "Microsoft YaHei",sans-serif;letter-spacing:.12em;',
    'cursor:pointer;backdrop-filter:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '#clang-mod-btn.on{background:rgba(90,52,10,.78);color:#ffe9a8}',
    '#clang-mod-panel{position:fixed;top:calc(60px + env(safe-area-inset-top,0px));right:12px;z-index:2147482000;',
    'width:min(272px,calc(100vw - 24px));border-radius:12px;border:2px solid rgba(242,193,78,.55);',
    'background:rgba(14,10,7,.88);color:#efe4cc;font:600 15px/1.45 "Microsoft YaHei",sans-serif;',
    'padding:12px 14px 14px;box-shadow:0 8px 28px rgba(0,0,0,.5)}',
    '#clang-mod-panel[hidden]{display:none}',
    '#clang-mod-panel .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}',
    '#clang-mod-panel .hd b{color:#f2c14e;font-size:16px;letter-spacing:.08em}',
    '#clang-mod-panel .x{border:1px solid rgba(239,228,204,.4);background:transparent;color:#efe4cc;',
    'width:34px;height:34px;border-radius:8px;font-size:16px;cursor:pointer}',
    '#clang-mod-panel .row{display:flex;align-items:center;justify-content:space-between;gap:10px;',
    'min-height:48px;border-top:1px solid rgba(239,228,204,.14)}',
    '#clang-mod-panel .row .lab{flex:1}',
    '#clang-mod-panel .row .sub{display:block;font-size:12px;font-weight:400;color:#a99b80}',
    '#clang-mod-panel .sw{flex:0 0 auto;width:56px;height:32px;border-radius:16px;border:2px solid rgba(239,228,204,.45);',
    'background:rgba(255,255,255,.08);position:relative;cursor:pointer;padding:0}',
    '#clang-mod-panel .sw i{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#a99b80;transition:left .15s,background .15s}',
    '#clang-mod-panel .sw[aria-checked="true"]{border-color:#f2c14e;background:rgba(242,193,78,.25)}',
    '#clang-mod-panel .sw[aria-checked="true"] i{left:27px;background:#f2c14e}',
    '#clang-mod-panel .speeds{display:flex;gap:6px;flex-wrap:wrap}',
    '#clang-mod-panel .sp{flex:1;min-width:42px;height:38px;border-radius:8px;border:1px solid rgba(239,228,204,.35);',
    'background:rgba(255,255,255,.06);color:#efe4cc;font:700 14px/1 sans-serif;cursor:pointer;padding:0 4px}',
    '#clang-mod-panel .sp.sel{border-color:#f2c14e;background:rgba(242,193,78,.28);color:#ffe9a8}',
    '#clang-mod-panel .note{margin-top:8px;font-size:12px;font-weight:400;color:#a99b80}'
  ].join('');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function build() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var btn = el('button', null, '外挂');
    btn.id = 'clang-mod-btn';
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'true');

    var panel = el('div');
    panel.id = 'clang-mod-panel';
    panel.hidden = true;

    var hd = el('div', 'hd');
    hd.appendChild(el('b', null, '外挂菜单'));
    var close = el('button', 'x', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭外挂菜单');
    hd.appendChild(close);
    panel.appendChild(hd);

    function toggleRow(label, sub, key) {
      var row = el('div', 'row');
      var lab = el('span', 'lab', label);
      if (sub) lab.appendChild(el('span', 'sub', sub));
      var sw = el('button', 'sw');
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', 'false');
      sw.setAttribute('aria-label', label);
      sw.appendChild(el('i'));
      sw.addEventListener('click', function () {
        state[key] = !state[key];
        sw.setAttribute('aria-checked', String(state[key]));
        apply();
      });
      row.appendChild(lab);
      row.appendChild(sw);
      panel.appendChild(row);
      return sw;
    }

    toggleRow('无敌', '受伤不掉血', 'god');
    toggleRow('无限弹药 / 手雷', '开火、投雷不消耗', 'ammo');

    var srow = el('div', 'row');
    var slab = el('span', 'lab', '移速调节');
    slab.appendChild(el('span', 'sub', '步行 / 疾跑速度倍率'));
    srow.appendChild(slab);
    panel.appendChild(srow);
    var speeds = el('div', 'speeds');
    SPEEDS.forEach(function (v) {
      var b = el('button', 'sp' + (v === 1 ? ' sel' : ''), v + '×');
      b.type = 'button';
      b.setAttribute('aria-label', '移速 ' + v + ' 倍');
      b.addEventListener('click', function () {
        state.speed = v;
        speeds.querySelectorAll('.sp').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel');
        apply();
      });
      speeds.appendChild(b);
    });
    panel.appendChild(speeds);
    panel.appendChild(el('div', 'note', '仅本次打开页面有效，刷新即恢复原样。'));

    // Keep panel touches/clicks from reaching the game's own input handlers.
    [btn, panel].forEach(function (n) {
      ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'wheel'].forEach(function (ev) {
        n.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
      });
    });

    btn.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', String(!panel.hidden));
    });
    close.addEventListener('click', function () { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); });

    document.body.appendChild(btn);
    document.body.appendChild(panel);

    function apply() {
      window.__CLANG_GOD = !!state.god;
      window.__CLANG_AMMO = !!state.ammo;
      window.__CLANG_SPEED = state.speed;
      btn.classList.toggle('on', state.god || state.ammo || state.speed !== 1);
      markAssisted();
    }
    apply();
  }

  // Mirror the game's own creator-mode rule: an assisted run does not unlock
  // levels (src progress reach() honours C.assisted). Only touched while the
  // game's creator mode itself is off, and only while a cheat is active.
  function markAssisted() {
    var g = window.__CLANG;
    if (!g || !g.C || g.C.enabled) return;
    g.C.assisted = !!(state.god || state.ammo || state.speed !== 1);
  }
  setInterval(markAssisted, 500);

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
