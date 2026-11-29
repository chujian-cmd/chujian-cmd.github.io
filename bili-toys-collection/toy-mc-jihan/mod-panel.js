// MOD panel for 《MC极寒囤货模拟器》 — session-only cheats, defaults OFF.
// Hooks the game's own live state exposed by the bundle patch:
//   window.__mcState  -> the current run object (ue): .money / .deadline / .phase
//   window.__mcRender -> the game's own re-render (ht)
//   window.__mcFreeze -> flag read by the game's 150ms countdown interval,
//                        which pins ue.deadline forward while it is set.
(function () {
  'use strict';
  if (window.__mcPanelLoaded) return;
  window.__mcPanelLoaded = true;
  window.__mcFreeze = false;
  window.__mcFrozenMs = null;

  var MONEY_MAX = 999999;

  var css = [
    '#mc-mod-btn{position:fixed;right:12px;bottom:118px;z-index:99990;width:52px;height:52px;border-radius:50%;',
    'border:1px solid rgba(255,255,255,.35);background:rgba(16,24,32,.72);color:#fff;font-size:14px;font-weight:700;',
    'backdrop-filter:blur(4px);box-shadow:0 4px 14px rgba(0,0,0,.35);touch-action:manipulation;cursor:pointer}',
    '#mc-mod-btn.on{border-color:#7ee787;color:#7ee787}',
    '#mc-mod-panel{position:fixed;right:12px;bottom:178px;z-index:99991;width:230px;max-width:calc(100vw - 24px);',
    'background:rgba(13,20,28,.88);color:#e8eef4;border:1px solid rgba(255,255,255,.18);border-radius:14px;',
    'padding:14px;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;',
    'box-shadow:0 8px 24px rgba(0,0,0,.45);backdrop-filter:blur(6px);display:none}',
    '#mc-mod-panel.open{display:block}',
    '#mc-mod-panel h3{margin:0 0 10px;font-size:15px;letter-spacing:.05em}',
    '#mc-mod-panel .row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:12px 0}',
    '#mc-mod-panel .row span{font-size:14px}',
    '#mc-mod-panel .row small{display:block;color:#9fb2c3;font-size:11px;margin-top:2px}',
    '#mc-mod-money{width:100%;min-height:46px;border:0;border-radius:10px;background:#2ea043;color:#fff;',
    'font-size:15px;font-weight:700;touch-action:manipulation;cursor:pointer}',
    '#mc-mod-money:active{background:#238636}',
    '#mc-mod-status{margin:10px 0 0;font-size:12px;color:#9fb2c3;min-height:16px;line-height:1.5}',
    '#mc-mod-panel .switch{position:relative;width:52px;height:30px;flex:0 0 auto}',
    '#mc-mod-panel .switch input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}',
    '#mc-mod-panel .track{position:absolute;inset:0;border-radius:999px;background:rgba(255,255,255,.22);transition:.15s;pointer-events:none}',
    '#mc-mod-panel .track:after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:.15s}',
    '#mc-mod-panel .switch input:checked + .track{background:#2ea043}',
    '#mc-mod-panel .switch input:checked + .track:after{transform:translateX(22px)}'
  ].join('');

  function build() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var btn = document.createElement('button');
    btn.id = 'mc-mod-btn';
    btn.type = 'button';
    btn.textContent = '外挂';
    btn.setAttribute('aria-label', '打开外挂面板');

    var panel = document.createElement('div');
    panel.id = 'mc-mod-panel';
    panel.innerHTML =
      '<h3>MOD · 外挂面板</h3>' +
      '<button id="mc-mod-money" type="button">开局资金拉满</button>' +
      '<div class="row"><span>冻结倒计时<small>采购阶段 60 秒不再减少</small></span>' +
      '<label class="switch"><input id="mc-mod-freeze" type="checkbox"><i class="track"></i></label></div>' +
      '<p id="mc-mod-status">仅本局有效，刷新后恢复。</p>';

    document.body.appendChild(btn);
    document.body.appendChild(panel);

    var status = panel.querySelector('#mc-mod-status');
    function say(t) { status.textContent = t; }

    btn.addEventListener('click', function () {
      panel.classList.toggle('open');
    });

    panel.querySelector('#mc-mod-money').addEventListener('click', function () {
      var s = window.__mcState;
      if (!s) { say('还没开始游戏：先点「开始采购」，再回来拉满资金。'); return; }
      s.money = MONEY_MAX;
      if (window.__mcRender) window.__mcRender();
      say(s.phase === 'shopping'
        ? '资金已拉满：' + MONEY_MAX + ' 颗绿宝石，随便买！'
        : '资金已设为 ' + MONEY_MAX + '（采购阶段才会用到）。');
      refreshBtn();
    });

    var freeze = panel.querySelector('#mc-mod-freeze');
    freeze.addEventListener('change', function () {
      window.__mcFreeze = !!freeze.checked;
      if (!freeze.checked) window.__mcFrozenMs = null;
      say(freeze.checked ? '倒计时已冻结，慢慢挑。' : '倒计时恢复流动。');
      refreshBtn();
    });

    function refreshBtn() {
      btn.classList.toggle('on', !!window.__mcFreeze);
    }
  }

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
