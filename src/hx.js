// ---------- Export a hand as a shareable image (Betclic-style card) ----------
const HX = { h: null, unit: 'bb', anon: false, inc: false, hide: false, nores: false, eq: true, url: null, blob: null };
const HX_CAT = ['Hauteur', 'Paire', 'Deux paires', 'Brelan', 'Quinte', 'Couleur', 'Full', 'Carré', 'Quinte flush'];
const HX_SUIT = { s: '♠', h: '♥', d: '♦', c: '♣' }, HX_COL = { s: '#5b6069', h: '#d2393f', d: '#2f6fd6', c: '#2a9a52' };
const HX_POS = { BTN: 'Bouton', SB: 'SB', BB: 'BB' };
function hxAmt(h, v) { return HX.unit === 'bb' ? fmtN(v / h.bb, Math.abs(v / h.bb) < 100 ? 1 : 0) + ' bb' : fmtN(v); }
function hxName(h, n) {
  if (n === h.hero) return HX.inc ? 'Hero' : n;
  if (!HX.anon) return n;
  const opp = h.players.filter(p => p.name !== h.hero).map(p => p.name);
  return 'Adversaire ' + (opp.indexOf(n) + 1);
}
function hxAct(h, a) {
  const m = a.n;
  if (a.ai && a.a !== 'f' && a.a !== 'x') return 'All-in ' + hxAmt(h, m);
  return { f: 'Fold', x: 'Check', c: 'Call ' + hxAmt(h, m), b: 'Bet ' + hxAmt(h, m), r: 'Raise ' + hxAmt(h, m) }[a.a] || a.a;
}
function hxHandName(hole, board) {
  if (!hole || hole.length < 2 || board.length < 3) return '';
  const c = hole.concat(board).map(E.cardId);
  return HX_CAT[E.eval7(c, c.length) >> 20] || '';
}
// rows to draw, each with its height; drawn in a second pass
function hxModel(h) {
  const me = h.hero, rows = [], live = h.players.map(p => p.name).filter(n => !h.folded[n]);
  rows.push({ t: 'head', hh: 86 });
  rows.push({ t: 'gap', hh: 8 });
  const order = h.n === 2 ? ['SB', 'BB'] : ['BTN', 'SB', 'BB'];
  const ps = h.players.slice().sort((a, b) => order.indexOf(a.pos) - order.indexOf(b.pos));
  rows.push({ t: 'box0', hh: 10 });
  for (const p of ps) rows.push({ t: 'player', p, hh: 34 });
  rows.push({ t: 'box1', hh: 10 });
  let pot = 0; const acts = h.acts;
  const nSt = h.board.length >= 5 ? 3 : h.board.length >= 4 ? 2 : h.board.length >= 3 ? 1 : 0;
  for (let s = 0; s <= nSt; s++) {
    const before = acts.filter(a => a.st < s).reduce((x, a) => x + (a.add || 0), 0);
    pot = s === 0 ? acts.filter(a => a.st === 0 && (a.a === 'sb' || a.a === 'bb' || a.a === 'ante')).reduce((x, a) => x + (a.add || 0), 0) : before;
    const sa = acts.filter(a => a.st === s && a.a !== 'sb' && a.a !== 'bb' && a.a !== 'ante');
    rows.push({ t: 'gap', hh: 10 });
    rows.push({ t: 'street', s, pot, hh: 42 });
    for (const a of sa) rows.push({ t: 'act', a, hh: 30 });
    if (!sa.length && s > 0) rows.push({ t: 'note', txt: 'Joueurs à tapis : pas d\'action', hh: 26 });
    rows.push({ t: 'sep', hh: 6 });
  }
  if (live.length >= 2) {
    rows.push({ t: 'gap', hh: 10 });
    rows.push({ t: 'street', s: 4, pot: h.acts.reduce((x, a) => x + (a.add || 0), 0) - (h.uncalled || 0), hh: 42 });
    for (const n of live) rows.push({ t: 'sd', n, hh: 62 });
    rows.push({ t: 'sep', hh: 6 });
  } else {
    rows.push({ t: 'gap', hh: 10 });
    const w = Object.keys(h.won)[0];
    rows.push({ t: 'note', txt: HX.nores ? 'Fin de la main sans abattage' : (w ? hxName(h, w) + ' remporte ' + hxAmt(h, h.won[w]) : 'Fin de la main') + ' sans abattage', hh: 30 });
  }
  rows.push({ t: 'gap', hh: 8 });
  rows.push({ t: 'foot', hh: 54 });
  return rows;
}
function hxRR(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function hxCard(x, c, X, Y, w, hgt, dim, back) {
  x.save(); if (dim) x.globalAlpha = 0.45;
  if (back) { hxRR(x, X, Y, w, hgt, 4); x.fillStyle = '#3a4152'; x.fill(); x.strokeStyle = '#596276'; x.lineWidth = 1; hxRR(x, X + 3, Y + 3, w - 6, hgt - 6, 2); x.stroke(); x.restore(); return; }
  hxRR(x, X, Y, w, hgt, 4); x.fillStyle = c ? HX_COL[c[1]] : '#2a2d35'; x.fill();
  if (c) { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.font = '700 ' + Math.round(hgt * 0.42) + 'px Inter, system-ui, sans-serif'; x.fillText(c[0] === 'T' ? '10' : c[0], X + w / 2, Y + hgt * 0.5);
    x.font = Math.round(hgt * 0.36) + 'px system-ui, sans-serif'; x.fillText(HX_SUIT[c[1]], X + w / 2, Y + hgt * 0.88); }
  x.restore();
}
function hxDraw(h) {
  const W = 460, P = 16, rows = hxModel(h), H = rows.reduce((a, r) => a + r.hh, 0) + 8, k = 2;
  const cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k;
  const x = cv.getContext('2d'); x.scale(k, k);
  const F = (w, s) => w + ' ' + s + 'px Inter, system-ui, sans-serif';
  const me = h.hero, bb = h.bb, net = h.net[me] || 0;
  // background
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b1f2a'); g.addColorStop(1, '#12141b'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  let y = 4, boxTop = 0;
  const shownAt = (n) => h.hole[n] && h.hole[n].length === 2;
  for (const r of rows) {
    x.textBaseline = 'middle'; x.textAlign = 'left';
    if (r.t === 'head') {
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = F(700, 18);
      x.fillText(HX.nores ? 'Main à analyser' : HX.unit === 'bb' ? fmtS(net / bb, 1) + ' bb' : fmtS(net), W / 2, y + 26);
      x.font = F(500, 13); x.fillStyle = '#9aa0ad';
      x.fillText((h.gname || 'Spin & Rush') + ' · Buy-in ' + fmtN(h.bi || 0, (h.bi || 0) % 1 ? 2 : 0) + ' € · x' + (h.mult || '?'), W / 2, y + 50);
      x.font = F(400, 11.5); x.fillStyle = '#6f7582';
      x.fillText(HX.inc ? fmtDate(h.ts) + ' · Blindes ' + fmtN(h.sb) + '/' + fmtN(h.bb) : fmtDate(h.ts, true) + ' · Blindes ' + fmtN(h.sb) + '/' + fmtN(h.bb) + ' · ' + h.id, W / 2, y + 70);
      const hc = h.hole[me] || []; hxCard(x, hc[0], W - P - 52, y + 10, 24, 34); hxCard(x, hc[1], W - P - 26, y + 10, 24, 34);
    } else if (r.t === 'box0') { boxTop = y; }
    else if (r.t === 'player') {
      const p = r.p, hero = p.name === me;
      if (hero) { hxRR(x, P + 6, y + 2, W - 2 * P - 12, r.hh - 4, 6); x.fillStyle = '#3a3f4c'; x.fill(); }
      x.fillStyle = '#e8e9ec'; x.font = F(hero ? 700 : 600, 13.5);
      const nm = hxName(h, p.name) + ' (' + hxAmt(h, p.stack) + ')'; x.fillText(nm, P + 16, y + r.hh / 2);
      x.textAlign = 'right'; x.fillStyle = '#c8cbd2'; x.font = F(600, 12.5);
      x.fillText(h.n === 2 && p.pos === 'SB' ? 'SB · Bouton' : HX_POS[p.pos] || p.pos, W - P - 16, y + r.hh / 2);
    } else if (r.t === 'box1') {
      x.save(); hxRR(x, P, boxTop, W - 2 * P, y + r.hh - boxTop, 10); x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#232734'; x.fill(); x.restore();
    } else if (r.t === 'street') {
      hxRR(x, P, y, W - 2 * P, r.hh, 8); x.fillStyle = '#262b38'; x.fill();
      x.fillStyle = '#fff'; x.font = F(700, 14);
      x.fillText([ 'Préflop', 'Flop', 'Turn', 'River', 'Showdown' ][r.s] + ' – Pot ' + hxAmt(h, r.pot), P + 12, y + r.hh / 2);
      if (r.s >= 1 && r.s <= 3) { const n = r.s === 1 ? 3 : r.s === 2 ? 4 : 5; for (let i = 0; i < 5; i++) hxCard(x, i < n ? h.board[i] : null, W - P - 12 - (5 - i) * 25, y + 6, 23, 30); }
    } else if (r.t === 'act') {
      const a = r.a, hero = a.p === me;
      if (hero) { hxRR(x, P + 4, y + 2, W - 2 * P - 8, r.hh - 4, 5); x.fillStyle = '#323745'; x.fill(); }
      x.fillStyle = '#e8e9ec'; x.font = F(hero ? 700 : 600, 13); x.fillText(hxName(h, a.p), P + 14, y + r.hh / 2);
      x.textAlign = 'right'; x.font = F(600, 13); x.fillStyle = a.a === 'f' ? '#8a8f9a' : a.ai ? '#f59e0b' : '#e8e9ec';
      x.fillText(hxAct(h, a), W - P - 14, y + r.hh / 2);
    } else if (r.t === 'note') {
      x.fillStyle = '#8a8f9a'; x.font = F(500, 12); x.fillText(r.txt, P + 14, y + r.hh / 2);
    } else if (r.t === 'sd') {
      const n = r.n, won = h.won[n] || 0, win = won > 0 && !HX.nores;
      hxRR(x, P + 4, y + 3, W - 2 * P - 8, r.hh - 6, 8); x.fillStyle = win ? '#2b3040' : '#232734'; x.fill();
      if (win) { x.strokeStyle = '#cfd3dc'; x.lineWidth = 1.2; x.stroke(); }
      x.fillStyle = '#fff'; x.font = F(700, 13); x.fillText(hxName(h, n), P + 14, y + 18);
      const hc = h.hole[n] || [], hid = HX.hide && n !== me;
      hxCard(x, hc[0], P + 14, y + 27, 21, 28, !hid && !shownAt(n), hid); hxCard(x, hc[1], P + 37, y + 27, 21, 28, !hid && !shownAt(n), hid);
      x.fillStyle = hid ? '#8a8f9a' : '#c8cbd2'; x.font = F(600, 12); x.fillText(hid ? 'Cartes cachées' : hxHandName(hc, h.board) || '—', P + 74, y + 41);
      const eqOn = HX.eq && !HX.nores && !(HX.hide && n !== me) && h.E && h.E.adj && h.E.eq && h.E.eq[n] != null;
      x.textAlign = 'right'; x.font = F(700, 13.5); x.fillStyle = win ? '#22c55e' : '#8a8f9a';
      if (!HX.nores) x.fillText(win ? '+' + hxAmt(h, won) : 'Perdu', W - P - 16, y + (eqOn ? 24 : r.hh / 2));
      if (eqOn) { x.fillStyle = '#8a8f9a'; x.font = F(500, 11.5); x.fillText(fmtN(h.E.eq[n] * 100, 0) + ' % au tapis', W - P - 16, y + 43); }
    } else if (r.t === 'foot') {
      x.strokeStyle = '#2c3140'; x.lineWidth = 1; x.beginPath(); x.moveTo(P, y + 6); x.lineTo(W - P, y + 6); x.stroke();
      x.font = F(600, 12.5); x.fillStyle = '#c8cbd2';
      let t = 'Résultat ' + hxName(h, me) + ' : ' + (HX.unit === 'bb' ? fmtS(net / bb, 1) + ' bb' : fmtS(net));
      if (h.E && h.E.adj) { const ev = h.E.ev[me] || 0; t += ' · cEV ' + (HX.unit === 'bb' ? fmtS(ev / bb, 1) + ' bb' : fmtS(ev)); }
      if (!HX.nores) x.fillText(t, P, y + 28);
      x.textAlign = 'right'; x.fillStyle = '#f59e0b'; x.font = F(700, 12.5); x.fillText('⚡ Spin Tracker', W - P, y + 28);
    } else if (r.t === 'sep') { /* spacing */ }
    y += r.hh;
  }
  return cv;
}
async function hxBuild() {
  const seq = HX.seq = (HX.seq || 0) + 1;
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
  if (seq !== HX.seq || !HX.h) return;
  const cv = hxDraw(HX.h), blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  if (seq !== HX.seq) return;
  HX.blob = blob;
  if (HX.url) URL.revokeObjectURL(HX.url);
  HX.url = HX.blob ? URL.createObjectURL(HX.blob) : cv.toDataURL('image/png');
  HX.dataUrl = cv.toDataURL('image/png');
}
function hxFileName() { const h = HX.h; return HX.inc ? 'main-poker.png' : 'main-' + (h.id || 'spin').slice(-8) + '.png'; }
async function hxOpen(h) {
  HX.h = h; if (RP && RP.unit) HX.unit = RP.unit;
  const sv = S.prefs.hx || {}; HX.inc = !!sv.inc; HX.anon = !!sv.anon; HX.hide = !!sv.hide; HX.nores = !!sv.nores; if (sv.eq != null) HX.eq = sv.eq;
  let root = document.getElementById('hxRoot'); if (!root) { root = document.createElement('div'); root.id = 'hxRoot'; document.body.appendChild(root); }
  await hxBuild(); hxRender();
}
function hxRender() {
  const root = document.getElementById('hxRoot'); if (!root || !HX.h) return;
  const canShare = !!(navigator.canShare && HX.blob && navigator.canShare({ files: [new File([HX.blob], hxFileName(), { type: 'image/png' })] }));
  root.innerHTML = '<div class="hx-bg" data-hx="bg"><div class="hx" role="dialog" aria-modal="true" aria-label="Exporter la main en image">' +
    '<div class="hx-head"><b>Image de la main</b><button class="fm-x" data-hx="close" aria-label="Fermer">✕</button></div>' +
    '<div class="hx-body"><div class="hx-prev"><img alt="Aperçu de la main" src="' + HX.dataUrl + '"></div>' +
    '<div class="hx-side"><div class="hx-opt"><span>Montants</span><span class="seg"><button class="' + (HX.unit === 'bb' ? 'on' : '') + '" data-hx="unit:bb">bb</button><button class="' + (HX.unit === 'chips' ? 'on' : '') + '" data-hx="unit:chips">chips</button></span></div>' +
    '<label class="hx-chk"><input type="checkbox" data-hx="inc"' + (HX.inc ? ' checked' : '') + '> <span><b>Mode incognito</b> : ton pseudo devient « Hero », sans l\'ID de la main ni l\'heure</span></label>' +
    '<label class="hx-chk"><input type="checkbox" data-hx="hide"' + (HX.hide ? ' checked' : '') + '> Cacher les cartes des adversaires</label>' +
    '<label class="hx-chk"><input type="checkbox" data-hx="nores"' + (HX.nores ? ' checked' : '') + '> Cacher qui a gagné le coup (gains, équités, résultat)</label>' +
    '<label class="hx-chk"><input type="checkbox" data-hx="anon"' + (HX.anon ? ' checked' : '') + '> Masquer les pseudos des adversaires</label>' +
    '<label class="hx-chk"><input type="checkbox" data-hx="eq"' + (HX.eq ? ' checked' : '') + '> Afficher l\'équité au tapis</label>' +
    '<div class="hx-btns"><button class="btn primary" data-hx="dl">Télécharger l\'image</button><button class="btn" data-hx="copy">Copier l\'image</button>' + (canShare ? '<button class="btn" data-hx="share">Partager…</button>' : '') + '</div>' +
    '<p class="note">Colle-la directement dans Discord, WhatsApp, etc. après « Copier l\'image ».</p></div></div></div></div>';
}
function hxClose() { const r = document.getElementById('hxRoot'); if (r) r.innerHTML = ''; HX.h = null; }
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-hx]'); if (!t || !document.getElementById('hxRoot') || !HX.h) return;
  e.stopPropagation(); const a = t.dataset.hx;
  if (a === 'bg') { if (e.target === t) hxClose(); return; }
  if (a === 'close') return hxClose();
  if (a.startsWith('unit:')) { HX.unit = a.slice(5); await hxBuild(); return hxRender(); }
  if (t.type === 'checkbox') return; // handled on change
  if (a === 'dl') {
    // inside a Claude artifact, files go through the platform's downloads capability
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null;
    if (dl) { try { await dl.save({ filename: hxFileName(), data: HX.blob }); toast('Image enregistrée'); } catch (err) { if (err && err.code !== 'declined') toast('Téléchargement impossible ici : utilise « Copier l\'image »'); } return; }
    const l = document.createElement('a'); l.href = HX.dataUrl; l.download = hxFileName(); document.body.appendChild(l); l.click(); l.remove(); toast('Image téléchargée'); return;
  }
  if (a === 'copy') { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': HX.blob })]); toast('Image copiée : colle-la où tu veux'); } catch (err) { toast('Copie refusée par le navigateur : utilise « Télécharger »'); } return; }
  if (a === 'share') { try { await navigator.share({ files: [new File([HX.blob], hxFileName(), { type: 'image/png' })], title: 'Main de poker' }); } catch (err) { /* cancelled */ } return; }
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && HX.h) { e.stopPropagation(); hxClose(); } }, true);
// option checkboxes: update the preview in place
document.addEventListener('change', async (e) => {
  const t = e.target; if (!HX.h || !t.dataset || !['anon', 'eq', 'inc', 'hide', 'nores'].includes(t.dataset.hx)) return;
  HX[t.dataset.hx] = t.checked; S.prefs.hx = { inc: HX.inc, anon: HX.anon, eq: HX.eq, hide: HX.hide, nores: HX.nores }; savePrefs();
  await hxBuild(); const img = document.querySelector('.hx-prev img'); if (img && HX.dataUrl) img.src = HX.dataUrl;
});
