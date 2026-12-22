/* Homie（角色）和厝（房子）的畫法，手機和大螢幕共用。
   圖都放在 assets/art/，想換圖就用同樣的檔名、同樣的比例蓋過去，程式不用改。
   look 是一個字元 0-9a-z，除以 9 的餘數決定是哪一隻Homie。 */
window.Guests = (function () {
  var INK = '#1f4d55', KINDS = 9, imgs = {}, small = {};

  function img(name) {
    var im = imgs[name];
    if (!im) { im = imgs[name] = new Image(); im.src = 'assets/art/' + name + '.webp'; }
    return im;
  }
  function ok(im) { return im.complete && im.naturalWidth > 0; }
  function pic(c, name, x, y, w, h) { var im = img(name); if (ok(im)) c.drawImage(im, x, y, w, h === undefined ? w * im.naturalHeight / im.naturalWidth : h); }
  function preload(names) { return Promise.all(names.map(function (n) { var im = img(n); return ok(im) ? 0 : new Promise(function (r) { im.addEventListener('load', r); im.addEventListener('error', r); }); })); }
  function kind(look) { return (parseInt(look, 36) || 0) % KINDS; }
  function randomLook() { return Math.floor(Math.random() * 36).toString(36); }

  /* 縮好的小圖存起來重複貼，幾百隻同時在畫面上也順 */
  function sprite(name, px) {
    var im = img(name); if (!ok(im)) return null;
    var s = 24; while (s < px) s = Math.ceil(s * 1.25); if (s >= im.naturalWidth) return im;
    var key = name + s, cv = small[key];
    if (!cv) { cv = small[key] = document.createElement('canvas'); cv.width = cv.height = s; var g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, s, s); }
    return cv;
  }
  function draw(c, look, x, y, r, angle, blink, sx, sy) {
    var d = r * 2.24, n = 'guest-' + kind(look), px = d * Math.abs(c.getTransform().a || 1), s = (blink && sprite(n + '-blink', px)) || sprite(n, px);
    if (!s) return;
    c.save(); c.translate(x, y); if (angle) c.rotate(angle); if (sx) c.scale(sx, sy);
    c.drawImage(s, -d / 2, -d / 2, d, d); c.restore();
  }
  /* 號碼牌：舉在頭上，(x, y) 是牌子底部的棍子尖端，h 是牌子高度 */
  function tag(c, x, y, h, num) {
    c.save(); c.translate(x, y); c.font = '900 ' + h * .74 + 'px ' + getComputedStyle(document.body).fontFamily; c.textAlign = 'center'; c.textBaseline = 'middle';
    var w = Math.max(h * 1.25, c.measureText(num).width + h * .7), s = h * .32;
    c.fillStyle = '#1f4d55'; c.strokeStyle = '#fff'; c.lineWidth = h * .14; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-h * .2, -s - 1); c.lineTo(0, 0); c.lineTo(h * .2, -s - 1); c.roundRect(-w / 2, -s - h, w, h, h * .4); c.stroke(); c.fill();
    c.fillStyle = '#eef7a8'; c.fillText(num, 0, -s - h * .46); c.restore();
  }
  function shadow(c, x, y, r, k) { c.fillStyle = 'rgba(40,110,120,' + .2 * k + ')'; c.beginPath(); c.ellipse(x, y, r * .8 * (.6 + .4 * k), r * .16, 0, 0, 7); c.fill(); }
  /* 牆上的門鈴，中心 (x, y)。平常是一顆小按鈕；ring 是按下後經過的毫秒數（0 = 沒在響），響的 2 秒內從按鈕上方冒出半徑 r 的小泡泡，裡面的鈴鐺左右抖 2 次後靜止，再縮回去 */
  function bell(c, x, y, r, col, ring) {
    c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(x, y, r * .5, 0, 7); c.fill(); c.fillStyle = ring ? '#dbe67c' : col; c.beginPath(); c.arc(x, y, r * .28, 0, 7); c.fill();
    if (!ring) return;
    var u = r * .62, m = (ring - 200) / 700, rot = m > 0 && m < 1 ? Math.sin(m * Math.PI * 4) * .36 : 0, p = Math.min(1, ring / 160), k = Math.min(.2 + .8 * p + Math.sin(p * Math.PI) * .1, Math.max(.01, (2000 - ring) / 160));
    c.save(); c.translate(x, y - r * .62); c.scale(k, k); c.translate(0, -r * 1.3); c.lineCap = c.lineJoin = 'round';
    c.fillStyle = 'rgba(40,110,120,.2)'; c.beginPath(); c.arc(0, r * .1, r * 1.07, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.beginPath(); c.moveTo(-r * .34, r * .88); c.lineTo(0, r * 1.3); c.lineTo(r * .34, r * .88); c.fill();
    c.translate(0, -u * .85); c.rotate(rot); c.fillStyle = c.strokeStyle = col;
    c.beginPath(); c.arc(0, u * 1.5, u * .2, 0, 7); c.fill();
    c.beginPath(); c.arc(0, 0, u * .15, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-u * .78, u * 1.3); c.quadraticCurveTo(-u * .5, u * 1.05, -u * .5, u * .6); c.bezierCurveTo(-u * .5, -u * .1, u * .5, -u * .1, u * .5, u * .6); c.quadraticCurveTo(u * .5, u * 1.05, u * .78, u * 1.3); c.closePath(); c.fill();
    c.lineWidth = u * .16; c.stroke(); c.restore();
  }
  /* 門鈴在牆上的位置：門邊、比 Homie 高一點，要跳起來按。side -1 在門的左邊、1 在右邊 */
  function button(w, f, side) { return { x: (side || -1) * (doorSize(w, f).w * .5 + w * .13), y: -Math.min(w * .64, f * .7), r: w * .14 }; }

  /* 厝：四層樓的透光果凍。以地面中心為原點，寬 w、每層高 f。一樓是門和果凍液，二到四樓住 Homie */
  /* 每組顏色：果凍本體、透光淺色、門內深色 */
  var TINT = [['#dbe67c', '#f3f8bd', '#66731a'], ['#7fd0db', '#d5f1f0', '#1d6b78'], ['#94dfc0', '#e0f7dc', '#23745a'], ['#b7dcee', '#eaf8fb', '#33708c'], ['#bde5a8', '#f4f9cb', '#4a7a3c'], ['#c3d2ea', '#ebf3f3', '#4a628a'], ['#eee0a2', '#faf6da', '#7a6a2c'], ['#c2d3d4', '#eef4f3', '#4c666a']];
  function rgba(h, a) { var n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function doorSize(w, f) { var h = Math.min(w * .46, f * .74); return { w: h * .68, h: h }; }
  function topY(w, f) { return -4 * f - w * .36; }   // 屋頂最高點
  /* 小圓角多邊形：點是 [x, y, 圓角] */
  function poly(c, p) {
    c.beginPath(); c.moveTo((p[0][0] + p[p.length - 1][0]) / 2, p[0][1]);
    p.forEach(function (q, i) { var n = p[(i + 1) % p.length]; c.arcTo(q[0], q[1], n[0], n[1], q[2]); });
    c.closePath();
  }
  /* 果凍邊緣：由外往內的透光白邊，再描一圈本體色 */
  function rim(c, path, w, t) {
    c.save(); path(); c.clip();
    [[.12, .16], [.075, .28], [.036, .62]].forEach(function (q) { path(); c.lineWidth = w * q[0]; c.strokeStyle = 'rgba(255,255,255,' + q[1] + ')'; c.stroke(); });
    c.restore(); path(); c.lineWidth = Math.max(1, w * .009); c.strokeStyle = rgba(t[0], .9); c.stroke();
  }
  /* open 0 關門、1 全開；now 讓液面晃動；sq 是整棟的彈性；ring 是門鈴響了幾毫秒、side 是門鈴在門的哪一邊；inside 畫住在樓上的Homie */
  function house(c, w, f, i, open, now, sq, inside, ring, side) {
    var t = TINT[i % TINT.length], h = f * 4, d = doorSize(w, f), x = w * .46, y = -h + w * .02, a = w * .014, ph = (now || 0) / 520 + i, g, k, q;
    function wall() { poly(c, [[-x, 0, w * .11], [-x, -h, w * .03], [x, -h, w * .03], [x, 0, w * .11]]); }
    function roof() { poly(c, [[-w * .54, y, w * .05], [-w * .37, y - w * .38, w * .07], [w * .37, y - w * .38, w * .07], [w * .54, y, w * .05]]); }
    function wave(o) { for (var u = -8; u <= 8; u++) c.lineTo(u / 8 * x, -f + o + Math.sin(u / 16 * 6.3 + ph) * a); }
    g = c.createRadialGradient(0, 0, 0, 0, 0, w * .72); g.addColorStop(0, rgba(t[2], .26)); g.addColorStop(1, rgba(t[2], 0));
    c.save(); c.translate(0, w * .015); c.scale(1, .15); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
    c.save(); if (sq) c.scale(1 + sq * .5, 1 - sq * .35);
    /* 牆和樓板 */
    wall(); g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, rgba(t[1], .75)); g.addColorStop(1, 'rgba(255,255,255,.6)'); c.fillStyle = g; c.fill();
    for (q = 2; q < 4; q++) { c.fillStyle = rgba(t[0], .55); c.fillRect(-x, -f * q, x * 2, w * .03); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(-x, -f * q, x * 2, w * .012); }
    if (inside) inside();
    /* 一樓的果凍液 */
    c.save(); wall(); c.clip();
    c.beginPath(); c.moveTo(-x, 0); wave(0); c.lineTo(x, 0); c.closePath();
    g = c.createLinearGradient(0, -f, 0, 0); g.addColorStop(0, rgba(t[0], .78)); g.addColorStop(.55, t[0]); g.addColorStop(1, t[1]); c.fillStyle = g; c.fill();
    c.beginPath(); wave(w * .018); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = w * .02; c.stroke();
    g = c.createLinearGradient(0, y, 0, y + w * .12); g.addColorStop(0, rgba(t[2], .2)); g.addColorStop(1, rgba(t[2], 0)); c.fillStyle = g; c.fillRect(-x, y, x * 2, w * .12);
    c.restore(); rim(c, wall, w, t);
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = w * .032;
    c.beginPath(); c.moveTo(-w * .37, -f * 3.75); c.lineTo(-w * .37, -f * 3.3); c.stroke(); c.beginPath(); c.moveTo(-w * .37, -f * 3.1); c.lineTo(-w * .37, -f * 3.09); c.stroke();
    /* 圓拱門 */
    function arch() { k = d.w / 2; c.beginPath(); c.moveTo(-k, -w * .04); c.lineTo(-k, -d.h + k); c.arc(0, -d.h + k, k, Math.PI, 0); c.lineTo(k, -w * .04); c.closePath(); }
    arch(); g = c.createLinearGradient(0, -d.h, 0, 0); g.addColorStop(0, t[2]); g.addColorStop(1, rgba(t[2], .72)); c.fillStyle = g; c.fill();
    c.save(); c.translate(-d.w / 2, 0); c.scale(1 - .86 * open, 1); c.translate(d.w / 2, 0);
    arch(); g = c.createLinearGradient(0, -d.h, 0, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, t[1]); c.fillStyle = g; c.fill(); c.lineWidth = w * .013; c.strokeStyle = rgba(t[2], .35); c.stroke();
    c.beginPath(); c.arc(d.w * .27, -d.h * .42, d.w * .065, 0, 7); c.fillStyle = t[2]; c.fill(); c.restore();
    q = button(w, f, side); bell(c, q.x, q.y, q.r, t[2], ring);
    /* 小煙囪在屋頂後面，再畫梯形屋頂 */
    function stack() { poly(c, [[w * .145, y - w * .2, w * .01], [w * .145, y - w * .53, w * .03], [w * .345, y - w * .53, w * .03], [w * .345, y - w * .2, w * .01]]); }
    function cap() { poly(c, [[w * .12, y - w * .5, w * .02], [w * .12, y - w * .555, w * .02], [w * .37, y - w * .555, w * .02], [w * .37, y - w * .5, w * .02]]); }
    stack(); g = c.createLinearGradient(0, y - w * .53, 0, y - w * .36); g.addColorStop(0, t[1]); g.addColorStop(1, t[0]); c.fillStyle = g; c.fill(); rim(c, stack, w * .6, t);
    cap(); c.fillStyle = t[0]; c.fill(); rim(c, cap, w * .5, t);
    roof(); g = c.createLinearGradient(0, y - w * .38, 0, y); g.addColorStop(0, '#fff'); g.addColorStop(.3, t[1]); g.addColorStop(.72, t[0]); g.addColorStop(1, t[0]); c.fillStyle = g; c.fill();
    rim(c, roof, w, t); c.restore();
  }
  return { tag: tag, draw: draw, pic: pic, preload: preload, kind: kind, KINDS: KINDS, randomLook: randomLook, shadow: shadow, button: button, doorSize: doorSize, topY: topY, house: house, INK: INK };
})();
