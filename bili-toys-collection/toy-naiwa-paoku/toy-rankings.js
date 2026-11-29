(function () {
  'use strict';
  var MAX_SCORE = 16777215, PERIOD = 'all', LIMIT = 100;
  var sdkReady = null, cache = {}, reads = {}, revision = {};
  var blockedUntil = 0, backoff = 0, runId = 0, writeQueue = Promise.resolve();
  function error(type, code) { return { type: type, code: code }; }
  function localPreview() {
    return /^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(window.location.hostname) && window.parent === window;
  }
  function timed(promise, ms) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(error('timeout')); }, ms);
      Promise.resolve(promise).then(function (value) { clearTimeout(timer); resolve(value); }, function (reason) { clearTimeout(timer); reject(reason); });
    });
  }
  function ready() {
    if (localPreview()) return Promise.reject(error('unsupported'));
    if (!sdkReady) {
      sdkReady = new Promise(function (resolve, reject) {
        if (window.toy) { resolve(window.toy); return; }
        var script = document.getElementById('toy-sdk');
        if (!script) { reject(error('unsupported')); return; }
        var timer = setTimeout(function () { finish(error('timeout')); }, 10000);
        function finish(reason) {
          clearTimeout(timer);
          script.removeEventListener('load', loaded);
          script.removeEventListener('error', failed);
          if (reason) reject(reason); else resolve(window.toy);
        }
        function loaded() { finish(window.toy ? null : error('unsupported')); }
        function failed() { finish(error('network_error')); }
        script.addEventListener('load', loaded);
        script.addEventListener('error', failed);
      }).then(function (sdk) {
        return timed(Promise.all(['submitScore', 'getRankList', 'getMyRank'].map(function (name) {
          if (typeof sdk[name] !== 'function' || typeof sdk.isSupport !== 'function') throw error('unsupported');
          return sdk.isSupport(name);
        })), 10000).then(function (support) {
          if (support.some(function (ok) { return !ok; })) throw error('unsupported');
          return sdk;
        });
      }).catch(function (reason) { sdkReady = null; throw reason; });
    }
    return sdkReady;
  }
  function limited() { return Date.now() < blockedUntil; }
  function call(name, req) {
    if (limited()) return Promise.reject(error('http_error', 307044));
    return ready().then(function (sdk) {
      if (limited()) throw error('http_error', 307044);
      var pending = sdk[name](req);
      // The first submission may wait for platform consent. Do not time it out
      // locally and risk retrying a still-active write or opening a second dialog.
      return name === 'submitScore' ? pending : timed(pending, 12000);
    }).catch(function (reason) {
      if (reason && Number(reason.code) === 307044 && !limited()) {
        backoff = Math.min(backoff ? backoff * 2 : 30000, 300000);
        blockedUntil = Date.now() + backoff;
      }
      throw reason || error('network_error');
    });
  }
  function validScore(score) { return Number.isInteger(score) && score >= 0 && score <= MAX_SCORE; }
  function validBoard(board) { return board === 1 || board === 2 || board === 3; }
  function invalidate(board) { delete cache[board]; revision[board] = (revision[board] || 0) + 1; }
  function validateRows(rows) {
    if (!Array.isArray(rows)) throw error('invalid_response');
    return rows.slice(0, LIMIT).map(function (row) {
      if (!row || !Number.isInteger(row.rank) || row.rank < 1 || !validScore(row.score) || typeof row.nickname !== 'string') throw error('invalid_response');
      return { rank: row.rank, score: row.score, nickname: row.nickname.slice(0, 80), avatar: typeof row.avatar === 'string' ? row.avatar : '' };
    });
  }
  function list(board, refresh) {
    if (!validBoard(board)) return Promise.reject(error('invalid_param'));
    var version = revision[board] || 0;
    if (reads[board] && reads[board].version === version) return reads[board].promise;
    if (!refresh && cache[board] && Date.now() - cache[board].time < 60000) return Promise.resolve(cache[board].rows);
    var request = { version: version };
    request.promise = call('getRankList', { board: board, period: PERIOD, limit: LIMIT }).then(validateRows).then(function (rows) {
      // A query started before a successful submission must not overwrite its cache.
      if ((revision[board] || 0) === version) cache[board] = { time: Date.now(), rows: rows };
      return rows;
    }).finally(function () { if (reads[board] === request) delete reads[board]; });
    reads[board] = request;
    return request.promise;
  }
  function mine() {
    return call('getMyRank', { board: 1, period: PERIOD }).then(function (value) {
      if (!value || typeof value.ranked !== 'boolean') throw error('invalid_response');
      if (!value.ranked) return { ranked: false, rank: 0, score: 0 };
      if (!Number.isInteger(value.rank) || value.rank < 1 || !validScore(value.score)) throw error('invalid_response');
      return { ranked: true, rank: value.rank, score: value.score };
    });
  }
  function beginRun() { return { id: ++runId, snapshot: null, jobs: [], task: null, attempted: false, result: null }; }
  function prepare(run, distance, coins) {
    if (run.snapshot) return run;
    if (!Number.isFinite(distance) || distance < 0 || !Number.isInteger(coins) || coins < 0) throw error('invalid_param');
    run.snapshot = Object.freeze({ distance: Math.floor(distance), coins: coins });
    run.jobs = [{ board: 1, score: run.snapshot.distance, done: false }, { board: 2, score: coins, done: false }];
    if (coins === 0) run.jobs.push({ board: 3, score: run.snapshot.distance, done: false });
    return run;
  }
  function submitRun(run, retry) {
    if (!run || !run.snapshot) return Promise.reject(error('invalid_param'));
    if (run.task) return run.task;
    if (run.attempted && !retry) return Promise.resolve(run.result);
    run.attempted = true;
    // Serialize submissions across runs so first-use consent is never requested
    // concurrently. Each job keeps the finished run's immutable values.
    var task = writeQueue.then(function () {
      var problem = null, chain = Promise.resolve();
      run.jobs.forEach(function (job) {
        chain = chain.then(function () {
          if (job.done || problem) return;
          if (!validScore(job.score)) { problem = error('invalid_param'); return; }
          return call('submitScore', { board: job.board, score: job.score }).then(function (value) {
            if (!value || !validScore(value.score) || value.score < job.score) throw error('invalid_response');
            job.done = true;
            invalidate(job.board);
          }).catch(function (reason) { problem = reason; });
        });
      });
      return chain.then(function () {
        if (!run.jobs[0].done) return { mine: null, error: problem };
        return mine().then(function (value) { return { mine: value, error: problem }; }, function (reason) { return { mine: null, error: problem || reason }; });
      });
    }).then(function (result) { run.result = result; return result; }).finally(function () { run.task = null; });
    run.task = task;
    writeQueue = task.catch(function () {});
    return task;
  }
  function message(reason) {
    if (reason && Number(reason.code) === 307044) return '请求较多，请稍后重试';
    if (reason && (reason.type === 'not_logged_in' || Number(reason.code) === -101)) return '登录后可记录成绩';
    if (reason && reason.type === 'user_denied') return '尚未授权记录成绩';
    if (reason && reason.type === 'unsupported') return '排行榜暂不可用';
    if (reason && reason.type === 'invalid_param') return '成绩超出排行榜范围';
    return '连接失败，请稍后重试';
  }
  window.ToyRankings = { list: list, beginRun: beginRun, prepare: prepare, submitRun: submitRun, message: message };
}());
