(function () {
  'use strict';
  var dialog = document.getElementById('leaderboard');
  var canvas = document.getElementById('leaderboard-canvas');
  var opener = document.getElementById('leaderboard-button');
  var closeButton = document.getElementById('leaderboard-close');
  var homePanel = document.getElementById('panel');
  var results = document.getElementById('leaderboard-results');
  var tabs = Array.prototype.slice.call(dialog.querySelectorAll('[role="tab"]'));
  var ranks = window.ToyRankings;
  var rowList = document.getElementById('leaderboard-rows');
  var empty = document.getElementById('leaderboard-empty');
  var emptyText = document.getElementById('leaderboard-empty-text');
  var status = document.getElementById('leaderboard-status');
  var refresh = document.getElementById('leaderboard-refresh');
  var rankText = document.getElementById('settlement-rank-text');
  var rankRetry = document.getElementById('settlement-rank-retry');
  var currentBoard = 'distance', viewToken = 0, resultToken = 0;
  var currentRun = null, resultVisible = false;
  var boards = {
    distance: { id: 1, rule: '按单局最佳里程排名', metric: '里程' },
    coins: { id: 2, rule: '按单局最多金币数排名', metric: '金币数' },
    zeroCoinsDistance: { id: 3, rule: '仅记录整局金币数为 0 的里程', metric: '里程' }
  };
  function formatScore(board, score) { return board === 2 ? String(score) : (score / 1000).toFixed(3) + 'km'; }
  function renderRows(rows, board) {
    rowList.textContent = '';
    rows.forEach(function (row) {
      var item = document.createElement('li');
      var position = document.createElement('span');
      position.className = 'leaderboard-position';
      position.textContent = row.rank;
      if (row.rank <= 3) item.className = 'leaderboard-top-' + row.rank;
      var person = document.createElement('span');
      person.className = 'leaderboard-person';
      var avatar = document.createElement('span');
      avatar.className = 'leaderboard-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = (row.nickname || '玩').slice(0, 1);
      // User-controlled names are text, and avatars only accept HTTPS URLs.
      try {
        var url = new URL(row.avatar.indexOf('//') === 0 ? 'https:' + row.avatar : row.avatar);
        if (url.protocol === 'https:') {
          var img = document.createElement('img');
          img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
          img.addEventListener('error', function () { img.remove(); });
          img.src = url.href;
          avatar.appendChild(img);
        }
      } catch (ignored) {}
      var name = document.createElement('span');
      name.className = 'leaderboard-name';
      name.textContent = row.nickname || '玩家';
      person.appendChild(avatar); person.appendChild(name);
      var score = document.createElement('span');
      score.className = 'leaderboard-score';
      score.textContent = formatScore(board, row.score);
      item.appendChild(position); item.appendChild(person); item.appendChild(score);
      rowList.appendChild(item);
    });
    rowList.scrollTop = 0;
    rowList.hidden = !rows.length;
    empty.hidden = !!rows.length;
    emptyText.textContent = '暂无排名';
  }
  function loadBoard(force) {
    var token = ++viewToken, board = boards[currentBoard];
    refresh.disabled = true;
    status.textContent = '总榜 · 前 100 名';
    rowList.hidden = true; empty.hidden = false;
    emptyText.textContent = '加载中…';
    results.setAttribute('aria-busy', 'true');
    return ranks.list(board.id, force).then(function (rows) {
      if (dialog.hidden || token !== viewToken) return;
      renderRows(rows, board.id);
    }, function (reason) {
      if (dialog.hidden || token !== viewToken) return;
      emptyText.textContent = ranks.message(reason);
    }).finally(function () {
      if (token !== viewToken) return;
      refresh.disabled = false;
      results.setAttribute('aria-busy', 'false');
    });
  }
  function select(tab) {
    var board = boards[tab.dataset.board];
    currentBoard = tab.dataset.board;
    tabs.forEach(function (item) {
      item.setAttribute('aria-selected', item === tab ? 'true' : 'false');
      item.tabIndex = item === tab ? 0 : -1;
    });
    results.setAttribute('aria-labelledby', tab.id);
    document.getElementById('leaderboard-rule').textContent = board.rule;
    document.getElementById('leaderboard-metric').textContent = board.metric;
    if (!dialog.hidden) loadBoard(false);
  }
  function resize() {
    canvas.style.transform = 'translate(-50%,-50%) scale(' + Math.min(window.innerWidth / 720, window.innerHeight / 1280) + ')';
  }
  function close(restoreFocus) {
    if (dialog.hidden) return;
    dialog.hidden = true;
    viewToken++;
    homePanel.inert = false;
    opener.inert = false;
    if (restoreFocus !== false && !opener.hidden) opener.focus();
  }
  opener.addEventListener('click', function () {
    if (opener.hidden) return;
    select(tabs[0]);
    resize();
    dialog.hidden = false;
    homePanel.inert = true;
    opener.inert = true;
    tabs[0].focus();
    loadBoard(false);
  });
  refresh.addEventListener('click', function () { loadBoard(true); });
  closeButton.addEventListener('click', function () { close(); });
  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () { select(tab); });
    tab.addEventListener('keydown', function (event) {
      var next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      select(tabs[next]);
      tabs[next].focus();
    });
  });
  dialog.addEventListener('keydown', function (event) {
    // Keep menu navigation from reaching the game's keyboard controls.
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key !== 'Tab') return;
    if (event.shiftKey && document.activeElement === closeButton) {
      event.preventDefault(); (refresh.disabled ? results : refresh).focus();
    } else if (!event.shiftKey && (document.activeElement === refresh || (document.activeElement === results && refresh.disabled))) {
      event.preventDefault(); closeButton.focus();
    }
  });
  function leaveResult() { resultVisible = false; resultToken++; }
  function beginRun() {
    leaveResult();
    currentRun = ranks.beginRun();
    rankText.textContent = '里程排名：暂无排名';
    rankRetry.hidden = true;
  }
  function prepareResult(distance, coins) {
    if (!currentRun) currentRun = ranks.beginRun();
    ranks.prepare(currentRun, distance, coins);
    rankText.textContent = '里程排名：查询中…';
    rankRetry.hidden = true;
  }
  function renderResult(result) {
    var reason = result.error, value = result.mine;
    rankRetry.hidden = !reason || reason.type === 'unsupported' || reason.type === 'invalid_param';
    rankRetry.disabled = false;
    rankRetry.title = reason ? ranks.message(reason) : '';
    if (value) {
      rankText.textContent = '里程排名：' + (value.ranked ? '第 ' + value.rank + ' 名' : '暂无排名');
      return;
    }
    var label = '暂不可用';
    if (reason && (reason.type === 'not_logged_in' || Number(reason.code) === -101)) label = '未登录';
    else if (reason && reason.type === 'user_denied') label = '未授权';
    else if (reason && Number(reason.code) === 307044) label = '稍后重试';
    else if (reason && reason.type !== 'unsupported') label = '同步失败';
    rankText.textContent = '里程排名：' + label;
  }
  function showResult(retry) {
    if (!currentRun || !currentRun.snapshot) return;
    resultVisible = true;
    var run = currentRun, token = ++resultToken;
    rankText.textContent = '里程排名：查询中…';
    rankRetry.hidden = true; rankRetry.disabled = true;
    ranks.submitRun(run, !!retry).then(function (result) {
      if (resultVisible && currentRun === run && resultToken === token) renderResult(result);
    }).catch(function (reason) {
      if (resultVisible && currentRun === run && resultToken === token) renderResult({ mine: null, error: reason });
    });
  }
  rankRetry.addEventListener('click', function () { showResult(true); });
  window.addEventListener('resize', resize);
  resize();
  window.RunnerLeaderboards = {
    close: close, isOpen: function () { return !dialog.hidden; },
    beginRun: beginRun, prepareResult: prepareResult, showResult: showResult, leaveResult: leaveResult
  };
}());
