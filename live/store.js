/* 資料層：手機頁和大螢幕頁共用。
   有 apiUrl 就連 Google Apps Script；沒有就用瀏覽器裡的模擬資料。 */
window.Store = (function () {
  var api = CONFIG.apiUrl, demo = !api || /^tsk7-try/.test(window.name), KEY = 'tsk7-live-demo-2', mem = null;
  /* 試玩頁（試玩.html）把手機頁和大螢幕並排放，票存在外層那一頁 */
  var trial = demo && parent !== window && /^tsk7-try/.test(window.name), box = {}, asks = {}, seq = 0;
  function up(op, args) {
    return new Promise(function (r) { asks[++seq] = r; parent.postMessage({ tsk7: op, n: seq, args: args || [] }, '*'); });
  }
  if (trial) addEventListener('message', function (e) {
    if (e.source !== parent || !e.data || !asks[e.data.n]) return;
    asks[e.data.n](e.data.r); delete asks[e.data.n];
  });
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function get(k) { if (trial) return box[k] || null; try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { if (trial) { box[k] = v; return; } try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- 示範模式 ---------- */
  function load() {
    var s = null;
    try { s = JSON.parse(get(KEY)); } catch (e) {}
    return s || mem || { status: 'ready', round: 1, votes: {} };
  }
  function save(s) { mem = s; set(KEY, JSON.stringify(s)); return s; }
  function demoVote(teams, look) {
    var s = load();
    if (s.status !== 'open') return { ok: false, code: 'notopen', status: s.status };
    s.n = (s.n || 0) + 1; s.nums = s.nums || {};
    teams.forEach(function (id) { s.votes[id] = (s.votes[id] || '') + look; (s.nums[id] = s.nums[id] || []).push(s.n); });   // 每一票是一個字元，代表一隻 Homie
    save(s);
    return { ok: true, round: s.round, num: s.n };
  }
  function demoControl(status) {
    var s = load();
    if (status === 'reset') s = { status: 'ready', round: s.round + 1, votes: {} };
    else s.status = status;
    return Object.assign({ ok: true }, save(s));
  }

  /* ---------- 正式連線 ---------- */
  function call(body) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 15000);
    var req = body
      ? fetch(api, { method: 'POST', body: JSON.stringify(body), signal: c.signal })
      : fetch(api + '?t=' + Date.now(), { signal: c.signal });
    return req.then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .finally(function () { clearTimeout(t); });
  }
  /* 大家同時送出時 Google 可能會擋掉一部分，錯開時間自動重送。
     重送不會重複計票：同一支手機在同一輪只算第一次送出的票。 */
  function retry(body, n) {
    return call(body).catch(function (e) {
      if (n <= 0) throw e;
      return wait(700 + Math.random() * 2300).then(function () { return retry(body, n - 1); });
    });
  }
  function device() {
    var d = get('tsk7-live-device');
    if (!d) {
      d = Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      set('tsk7-live-device', d);
    }
    return d;
  }
  var dev = null, PASS = 'tsk7-live-pass', pass = null;
  function me() { return dev = dev || device(); }
  /* 示範模式的假短碼，讓 QR code 一樣會換 */
  function fakeCodes() {
    var first = Math.floor(Date.now() / 60000);
    return { ok: true, now: Date.now(), step: 60, first: first, codes: Array.from({ length: 20 }, function (_, i) { return 'demo' + ((first + i) * 7919 % 1e6 + 1e6); }) };
  }

  return {
    demo: demo, get: get, set: set,
    state: function () { return trial ? up('state') : demo ? Promise.resolve(Object.assign({ ok: true }, load())) : call(); },
    /* 用 QR code 裡的短碼換通行證；重新整理時沒有短碼，就用存起來的通行證 */
    enter: function (k) {
      if (demo) return Promise.resolve(k === 'old' ? { ok: false, code: 'scan' } : { ok: true });
      if (!k && !get(PASS)) return Promise.resolve({ ok: false, code: 'scan' });
      return retry({ action: 'enter', k: k, device: me(), pass: get(PASS) }, 5).then(function (r) { if (r.ok) set(PASS, pass = r.pass); return r; });
    },
    codes: function (pin) { return demo ? Promise.resolve(fakeCodes()) : call({ action: 'codes', pin: pin }); },
    vote: function (teams, look) {
      if (trial) return wait(350).then(function () { return up('vote', [teams, look]); });
      if (demo) return wait(350).then(function () { return demoVote(teams, look); });
      return retry({ action: 'vote', teams: teams, look: look, device: me(), pass: pass || get(PASS) }, 5);
    },
    control: function (status, pin) {
      return trial ? up('control', [status]) : demo ? Promise.resolve(demoControl(status)) : call({ action: 'control', status: status, pin: pin });
    },
    demoVote: function (teams, look) { return trial ? up('crowd', [teams, look]) : demoVote(teams, look); }
  };
})();
