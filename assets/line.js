/* ロゴの一筆書きの線がつなぐ2つの場面（トップだけで読み込む）。外部ライブラリなし。検討の経緯は work/motion-mock/README.md
   1. 冒頭：ロゴ → 糸のようにほどけて福岡の街の輪郭 → 写真が現れ、線は波へ沈む（intro-gate.js が html に line-intro を付けたときだけ。app.js のFVから呼ぶ）
   2. 問い合わせ：線が人をつなぎ、家とハートを描いてボタンを囲む */
(() => {
const root = document.documentElement, $ = (s, p = document) => p.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (v, a, b) => clamp((v - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t), io = t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
const outExpo = t => t >= 1 ? 1 : 1 - 2 ** (-9 * t), on = () => root.classList.contains('motion-on');
/* 家とハートの一筆書き。右下から始まり右下で終わる。209×240の座標 */
const MARK = 'M203 233L203 69L104 6L6 69L6 233L38 233C62 233 82 223 102 209C128 190 164 152 164 120C164 100 152 89 135 89C116 89 103 105 102 122C98 111 86 105 70 105C52 105 42 120 42 138C42 165 74 187 102 209C122 223 150 233 178 233L203 233';

window.yoursIntro = done => {
  const sec = $('.rise'), stage = $('.rise-stage'), photo = $('.rise-photo img'), tide = $('.rise-tide');
  const phone = innerWidth <= 760, touch = matchMedia('(hover: none), (pointer: coarse)').matches;
  /* 写真（3200×2000）の街並みの輪郭。写真を差し替えたら採り直す */
  const sky = '0,918;100,906;200,910;350,906;430,914;520,908;620,914;725,906;830,925;862,930;862,904;902,904;902,924;940,915;972,922;972,888;1044,888;1044,908;1110,908;1112,780;1117,700;1121,590;1125,700;1131,780;1164,826;1164,910;1256,912;1256,856;1320,858;1435,874;1435,895;1482,902;1484,912;1550,898;1590,905;1660,906;1662,916;1698,916;1725,922;1728,911;1750,911;1752,922;1780,922;1800,907;1920,920;2000,940;2100,942;2106,938;2110,944;2130,948;2200,932;2260,924;2310,924;2350,903;2400,893;2405,915;2500,913;2520,893;2580,876;2620,874;2680,906;2760,885;2850,871;2910,876;3040,861;3100,872;3200,878'.split(';').map(p => p.split(',').map(Number));
  const skyAt = x => { for (let i = 1; i < sky.length; i++) if (x <= sky[i][0]) { const [a, b] = [sky[i - 1], sky[i]]; return b[0] === a[0] ? b[1] : mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return sky.at(-1)[1]; };
  const N = phone ? 380 : 560;
  const markPts = (() => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', MARK); const L = p.getTotalLength(); return Array.from({ length: N }, (_, i) => { const a = p.getPointAtLength(L * (1 - i / (N - 1))); return [a.x - 104.5, a.y - 120]; }); })();
  /* 糸のようにほどく：座標ではなく「向き」と「長さ」を混ぜてつなぎ直す */
  const turns = pts => { const o = []; let p = 0; for (let i = 1; i < pts.length; i++) { let a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]); if (i > 1) { while (a - p > Math.PI) a -= Math.PI * 2; while (a - p < -Math.PI) a += Math.PI * 2; } o.push(p = a); } const m = Math.round(o.reduce((s, a) => s + a, 0) / o.length / (Math.PI * 2)) * Math.PI * 2; return o.map(a => a - m); };
  const lens = pts => pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const mid = pts => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  const markA = turns(markPts), markL = lens(markPts), markM = mid(markPts);
  const glc = document.createElement('canvas'), lc = document.createElement('canvas'); glc.className = 'intro-paper'; lc.className = 'intro-line'; [glc, lc].forEach(e => e.setAttribute('aria-hidden', 'true'));
  const gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return false;
  /* 紙が街の輪郭から、にじむように消えて写真が現れる */
  const FS = `precision highp float;varying vec2 v;uniform vec2 R;uniform vec4 I;uniform float c;uniform sampler2D sk;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float r=0.,w=.5;for(int i=0;i<${phone ? 3 : 5};i++){r+=w*n(p);p=p*2.03+17.;w*=.5;}return r;}
  void main(){vec2 px=vec2(v.x,1.-v.y)*R,u=(px-I.xy)/I.zw;float al=1.;
    if(c>0.){float g=fb(px/150.)+.25*fb(px/28.),line=texture2D(sk,vec2(u.x,.5)).r*.4+.25,d=max(abs(u.y-line)*1.25+(g-.55)*.42+abs(u.x-.35)*.12,0.)*.95,e=c*1.77;al=smoothstep(e-.42,e,d);}
    vec3 P=vec3(.973,.957,.914)-n(px*.9)*.02-n(px*.23)*.018;gl_FragColor=vec4(P*al,al);}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['R', 'I', 'c'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
  const row = new Uint8Array(1024); for (let i = 0; i < 1024; i++) { let v = 0; for (let m = -60; m <= 60; m += 6) v += skyAt(clamp(i + m, 0, 1023) / 1023 * 3200); row[i] = Math.round((v / 21 / 2000 - .25) / .4 * 255); }  // 塔の縦筋が出ないよう、なだらかにする
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1024, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, row);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  $('.rise-photo').after(glc); stage.append(lc); const c = lc.getContext('2d');

  let W, H, R, k, waveY, skyPts, skyA, skyL, skyM, T = 0, last = 0, speed = phone ? 1.12 : 1, shown = false, raf = 0, wide = innerWidth;
  /* 写真が画面のどこに写っているか（object-fit: cover と拡大を含む）。測るのは始めと、幅が変わったときだけ */
  const measure = () => {
    W = stage.clientWidth; H = stage.clientHeight; const s = stage.getBoundingClientRect(), r = photo.getBoundingClientRect(), [ox, oy] = getComputedStyle(photo).objectPosition.split(' ').map(v => parseFloat(v) / 100);
    k = Math.max(r.width / 3200, r.height / 2000); R = { x: r.left - s.left + (r.width - 3200 * k) * ox, y: r.top - s.top + (r.height - 2000 * k) * oy };
    const gd = touch ? 1 : Math.min(devicePixelRatio || 1, 1.5), ld = Math.min(devicePixelRatio || 1, 2); glc.width = W * gd; glc.height = H * gd; gl.viewport(0, 0, glc.width, glc.height); gl.uniform2f(U.R, W, H); gl.uniform4f(U.I, R.x, R.y, 3200 * k, 2000 * k); lc.width = W * ld; lc.height = H * ld; c.setTransform(ld, 0, 0, ld, 0, 0);
    waveY = H - parseFloat(getComputedStyle(tide).height) + (parseFloat(sec.style.getPropertyValue('--liftmax')) || 0) + 34;
    const p = sky.map(([x, y]) => [R.x + x * k, R.y + y * k]).filter((p, i, a) => (a[i + 1]?.[0] ?? 1e9) > -60 && (a[i - 1]?.[0] ?? -1e9) < W + 60), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    let j = 1; skyPts = Array.from({ length: N }, (_, i) => { const d = L.at(-1) * i / (N - 1); while (j < L.length - 1 && L[j] < d) j++; const f = (d - L[j - 1]) / (L[j] - L[j - 1] || 1); return [mix(p[j - 1][0], p[j][0], f), mix(p[j - 1][1], p[j][1], f)]; });
    skyA = skyPts.slice(1).map((p, i) => Math.atan2(p[1] - skyPts[i][1], p[0] - skyPts[i][0])); skyL = lens(skyPts); skyM = mid(skyPts);
  };
  const paint = t => {
    if (t < 3.35) stage.style.clipPath = 'none';   // 波が画面外の間は app.js が切り抜きを更新しないため、古い形を残さない
    gl.uniform1f(U.c, smooth(seg(t, 2.45, 3.9))); gl.drawArrays(gl.TRIANGLES, 0, 3);
    sec.style.setProperty('--intro-tide', ((1 - outExpo(seg(t, 3.35, 4.4))) * 240).toFixed(1) + 'px');
    c.clearRect(0, 0, W, H); if (t < .15 || t >= 4) return;
    const sc = Math.min(1, H / 820) * (phone ? .8 : 1), mx = W / 2, my = H * .46, un = seg(t, 1.2, 2.25), sink = seg(t, 2.75, 3.85), raw = [[0, 0]]; let sx = 0, sy = 0;
    for (let i = 0; i < N - 1; i++) { const u = i / (N - 2), e = io(clamp(un * 1.25 - Math.abs(u - .5) * .5)), g = mix(markA[i], skyA[i], e), l = mix(markL[i] * sc, skyL[i], e), p = raw[i]; raw.push([p[0] + Math.cos(g) * l, p[1] + Math.sin(g) * l]); sx += p[0]; sy += p[1]; }
    const em = io(un), ox = mix(mx + markM[0] * sc, skyM[0], em) - (sx + raw[N - 1][0]) / N, oy = mix(my + markM[1] * sc, skyM[1], em) - (sy + raw[N - 1][1]) / N, end = (N - 1) * io(seg(t, .15, 1.15));
    c.beginPath();
    for (let i = 0; i <= end; i++) { let x = raw[i][0] + ox, y = raw[i][1] + oy; if (sink > 0) { const u = i / (N - 1), f = io(clamp(sink * 1.4 - (1 - u) * .4)); x = mix(x, u * (W + 40) - 20, f); y = mix(y, waveY + Math.sin(u * 7.5 + t * 1.1) * 15, f); } i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.lineCap = c.lineJoin = 'round'; c.lineWidth = mix(11 * sc, clamp(5 * 3200 * k / 1536, 3, phone ? 4 : 7), em) + sink * (phone ? 3 : 5);
    c.strokeStyle = `rgb(${[35, 41, 43].map((v, i) => Math.round(mix(v, [255, 203, 69][i], smooth(seg(sink, 0, .35))))).join()})`; c.globalAlpha = 1 - seg(t, 3.75, 4); c.stroke();
  };
  const show = () => { if (!shown) { shown = true; try { localStorage.setItem('yours-intro', '1'); } catch {} done(); } };
  const finish = () => { show(); cancelAnimationFrame(raf); glc.remove(); lc.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); sec.style.removeProperty('--intro-tide'); root.classList.replace('line-intro', 'line-intro-done'); };
  const frame = now => {
    if (innerWidth !== wide) { wide = innerWidth; measure(); }
    if (scrollY > 20) speed = 3.5;                 // 先へ読み進めた人は待たせない
    T += Math.min(.05, Math.max(0, now - last) / 1000) * speed; last = now;
    if (T > 3.2) show(); if (T >= 4.5) return finish();
    paint(T); raf = requestAnimationFrame(frame);
  };
  sec.style.setProperty('--intro-tide', '240px'); measure(); paint(0); last = performance.now(); raf = requestAnimationFrame(frame);
  glc.addEventListener('webglcontextlost', () => { if (root.classList.contains('line-intro')) finish(); });
  return true;
};

/* 問い合わせ：線が人から人へ渡り、最後に家とハートを描いてボタンを囲む */
const thread = (() => {
  const sec = $('.contact-finale'); if (!sec) return null; const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('class', 'line-thread'); svg.setAttribute('aria-hidden', 'true'); svg.append(path); $('.finale-wave', sec).after(svg);
  let L = 0, cur = 0, raf = 0, key = [0, 1];
  function build() {
    if (!on()) return;
    const s = sec.getBoundingClientRect(), W = sec.clientWidth, m = W < 760, pd = $('.parade', sec), g = pd.offsetHeight, bt = $('.finale-actions .editorial-link', sec); let bl = 0, tp = 0; for (let e = bt; e && e !== sec; e = e.offsetParent) { bl += e.offsetLeft; tp += e.offsetTop; }   // 登場時のずれ（transform）を含まない位置
    const btn = { left: s.left + bl, top: s.top + tp, right: s.left + bl + bt.offsetWidth, bottom: s.top + tp + bt.offsetHeight };
    const b = { l: btn.left - s.left - (m ? 6 : 9), t: btn.top - s.top - (m ? 6 : 9), r: btn.right - s.left + (m ? 6 : 9), b: btn.bottom - s.top + (m ? 6 : 9) }; const y = u => g * (.62 + Math.sin(u * 5.2) * .13);
    let d = `M${-20} ${y(0).toFixed(1)}`; const n = m ? 3 : 6, step = (W * .95) / n;
    for (let i = 0; i < n; i++) { const x0 = i * step, x1 = x0 + step, xm = (x0 + x1) / 2, r = m ? 15 : 24, y0 = y(x0 / W), y1 = y(x1 / W), ym = (y0 + y1) / 2; d += i % 2 ? `C${xm} ${y0 - 26} ${xm} ${y1 + 26} ${x1} ${y1}` : `C${x0 + step * .3} ${y0 + 16} ${xm - r} ${ym + r} ${xm + r * .4} ${ym + r * .4}C${xm + r * 1.7} ${ym - r * .5} ${xm + r * .7} ${ym - r * 2.3} ${xm - r * .3} ${ym - r * 2.1}C${xm - r * 1.6} ${ym - r * 1.8} ${xm - r} ${ym + r * .6} ${xm + r * 1.4} ${ym + r * .5}S${x1 - step * .2} ${y1 - 8} ${x1} ${y1}`; }
    const mh = m ? 62 : clamp(b.t - g - 40, 60, 118), k = mh / 240, mx = m ? b.r - 209 * k - 26 : b.r - 209 * k - 60, my = b.t - mh - (m ? 9 : 14), P = (x, yy) => `${(mx + x * k).toFixed(1)} ${(my + yy * k).toFixed(1)}`;
    const ex = W * .95 , ey = y(.95), sx = mx + 203 * k, sy = my + 233 * k;
    d += `C${Math.min(W - 6, ex + W * .05)} ${ey + 20} ${Math.min(W - 8, b.r + 40)} ${sy} ${sx + 34} ${sy}L${sx} ${sy}`;
    const mark = MARK.replace(/^M\S+ \S+?(?=L)/, '').replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, yy) => P(+x, +yy)); d += mark;
    const R = (b.b - b.t) / 2, cy = (b.t + b.b) / 2; d += `C${sx + 20} ${sy} ${b.r - R - 10} ${b.t} ${b.r - R} ${b.t}A${R} ${R} 0 0 1 ${b.r - R} ${b.b}L${b.l + R} ${b.b}A${R} ${R} 0 0 1 ${b.l + R} ${b.t}L${b.r - R - 4} ${b.t}`;
    path.setAttribute('d', d); L = path.getTotalLength(); path.style.strokeDasharray = `${L} ${L + 40}`;
    const top = s.top + scrollY; key = [top - innerHeight * .72, top + Math.min(b.b + 60 - innerHeight * .92, 0) + innerHeight * .02]; if (key[1] < key[0] + 300) key[1] = key[0] + 300;
    kick();
  }
  function tick() { raf = 0; if (!on() || !L) return; const t = seg(scrollY, key[0], key[1]); cur += (t - cur) * .075; if (Math.abs(t - cur) < .0008) cur = t; path.style.strokeDashoffset = (L * (1 - cur)).toFixed(1); path.style.visibility = cur > .001 ? 'visible' : 'hidden'; if (cur !== t) raf = requestAnimationFrame(tick); }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener('scroll', kick, { passive: true });
  return { build };
})();
if (thread) {
  const build = () => { if (on()) thread.build(); };
  build(); addEventListener('load', build); document.fonts?.ready.then(build);
  // 地図の読み込みや画面幅の変化で高さが変わったら測り直す（スマホのアドレスバーの出入りは対象外）
  let w = 0, h = 0, timer; new ResizeObserver(() => { const b = document.body, nw = b.offsetWidth, nh = b.offsetHeight; if (nw === w && Math.abs(nh - h) < 4) return; w = nw; h = nh; clearTimeout(timer); timer = setTimeout(build, 200); }).observe(document.body);
}
})();
