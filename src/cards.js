// ---------- card distribution: the "GTO" curve and the Cartes tab ----------
// GTOV(h) = value of hero's hole cards for a GTO player against GTO players, same seat and stacks, in 500-chip units.
// Its average over all possible hands is known, so (value - average) is pure card luck, with a known variance.
// The curve adds up the raw value, seat average included, like PST2: on 2 632 shared button hands (Aug 2026) 22 141 chips here, 21 615 in PST2.
const GTO_COL = '#22d3ee';
function GTOV(h) {
  if (h.G === undefined) { const g = h.hero ? GTO.value(h, h.hero) : null, k = h.bb * h.cf; h.G = g ? { ev: g.ev * k, mean: g.mean * k, vr: g.vr * k * k, pct: g.pct } : null; }
  return h.G || { ev: 0, mean: 0, vr: 0, pct: null };
}
// spins grouped in sessions: a new one starts after 30 minutes without any open spin
function cdSessions() {
  const out = []; let c = null, end = -Infinity;
  for (const t of F.T) { if (t.start - end > 30 * 60e3) { c = { T: [] }; out.push(c); } c.T.push(t); end = Math.max(end, t.end); c.end = end; }
  for (const s of out) { s.id = String(s.T[0].gid); s.start = s.T[0].start; }
  return out.reverse();
}
function cdHands() {
  const u = S.ui.cd, L = cdSessions(); let s = null;
  if (u.sess !== 'all') { s = L.find(x => x.id === u.sess) || L[0]; }
  const H = s ? s.T.flatMap(t => t.hands).sort((a, b) => a.ts - b.ts) : F.H;
  return { L, s, H: H.filter(h => h.hero && h.hole[h.hero]) };
}
// spread of (cEV - GTO) per hand over the whole database: what play, opponents and flops make vary from hand to hand
function cdNoise() {
  const ck = S.hands.length + '|' + F.pos.join(); if (S.cdN && S.cdN.k === ck) return S.cdN.v;
  let n = 0, a = 0, b = 0; for (const h of S.hands) if (h.hero && (!F.pos.length || F.pos.some(k => posMatch(h, k)))) { const x = EVc(h, h.hero) - GTOV(h).ev; n++; a += x; b += x * x; }
  const v = n > 30 ? b / n - (a / n) ** 2 : NaN; S.cdN = { k: ck, v }; return v;
}
const CD_Q = [['TT+ et AK', k => PF_PCT[k] <= PF_PCT.TT + 1e-9 || k.slice(0, 2) === 'AK'], ['Paires', k => k.length === 2], ['Un as', k => k[0] === 'A'], ['Top 20 %', k => PF_PCT[k] <= 20], ['Pire tiers', k => PF_PCT[k] > 66.7]];
let CD_EXP = null;
function cdExpected() { if (!CD_EXP) CD_EXP = CD_Q.map(([, f]) => Object.keys(PF_PCT).reduce((x, k) => x + (f(k) ? (k.length === 2 ? 6 : k[2] === 's' ? 4 : 12) : 0), 0) / 1326); return CD_EXP; }
function cdStats(H) {
  const r = { n: H.length, ev: 0, g: 0, m: 0, vr: 0, ai: 0, q: CD_Q.map(() => 0) };
  for (const h of H) { const g = GTOV(h), e = EVc(h, h.hero), k = handKey(h.hole[h.hero]); r.ev += e; r.g += g.ev; r.m += g.mean; r.vr += g.vr; r.ai += NET(h, h.hero) - e; CD_Q.forEach(([, f], i) => { if (f(k)) r.q[i]++; }); }
  r.luck = r.g - r.m; r.z = r.vr > 0 ? r.luck / Math.sqrt(r.vr) : 0; r.p = normCdf(r.z) * 100; r.rest = F.pos.length ? r.ev - r.g : r.ev - r.luck; /* one seat: its average is not 0, so compare with the GTO total */ r.rci = 1.96 * Math.sqrt(cdNoise() * r.n);
  return r;
}
const cdWord = (z) => z < -1.6 ? 'très mauvaises' : z < -0.7 ? 'mauvaises' : z <= 0.7 ? 'dans la moyenne' : z <= 1.6 ? 'bonnes' : 'très bonnes';
const cdCutIdx = (n) => Math.max(1, Math.min(n - 1, Math.round(n * S.ui.cd.cut / 100)));
const cdPct = (p) => p < 1 ? '< 1 %' : p > 99 ? '> 99 %' : fmtP(p);
function viewCards() {
  if (!posWhole(F.pos)) return '<div class="panel empty">La valeur GTO d\'une main compte toutes les suites possibles : elle n\'existe que pour un siège entier. Choisis BTN, SB ou BB dans Filtres → Position.</div>';
  const D = cdHands();
  if (D.H.length < 4) return '<div class="panel empty">Pas assez de mains dans cette période.</div>';
  const lab = (s) => { const d = new Date(s.end), z = (x) => String(x).padStart(2, '0'); return fmtDate(s.start, true) + ' → ' + z(d.getHours()) + ':' + z(d.getMinutes()) + ' · ' + s.T.length + ' spin' + (s.T.length > 1 ? 's' : ''); };
  const cur = D.s ? D.s.id : 'all';
  return '<div class="dash-grid cd-grid"><aside class="cd-side" aria-label="Distribution des cartes">' +
    '<select id="cdSess" aria-label="Session"><option value="all"' + (cur === 'all' ? ' selected' : '') + '>Toute la période · ' + fmtN(F.T.length) + ' spins</option>' + D.L.slice(0, 200).map(s => '<option value="' + esc(s.id) + '"' + (cur === s.id ? ' selected' : '') + '>Session ' + esc(lab(s)) + '</option>').join('') + '</select>' +
    '<div class="cd-cut"><label for="cdCut">Couper à <b id="cdCutL"></b></label><input type="range" id="cdCut" min="5" max="95" step="1" value="' + S.ui.cd.cut + '"><button class="btn small" data-cd="half">Moitié</button><button class="btn small" data-cd="peak">Sommet</button></div>' +
    '<div id="cdBody"></div></aside><div class="panel has-qm dchart">' + qm('cards') + '<div class="chart-wrap" id="chart"></div><div class="legend-row cd-leg"><div class="legend" id="legend"></div></div></div></div>';
}
function cdBody(H) {
  const c = cdCutIdx(H.length), A = cdStats(H), B = cdStats(H.slice(0, c)), C = cdStats(H.slice(c)), X = cdExpected(), all = [A, B, C];
  $('#cdCutL').textContent = 'la main ' + fmtN(c);
  const row = (l, f, k) => '<tr' + (k ? ' class="' + k + '"' : '') + '><th scope="row">' + l + '</th>' + all.map(r => '<td>' + f(r) + '</td>').join('') + '</tr>';
  const v = (x) => '<b class="' + cls(Math.round(x)) + '">' + fmtS(Math.round(x)) + '</b>';
  const noisy = Math.abs(C.rest) <= C.rci;
  const say = '<div class="cd-say"><b>2e partie : cartes ' + cdWord(C.z) + '</b><p>Ta cEV y fait ' + v(C.ev) + ' chips. Tes cartes y comptent pour ' + v(C.luck) + ' : ' + (C.p <= 50 ? cdPct(C.p) + ' des tirages auraient été pires.' : cdPct(100 - C.p) + ' des tirages auraient été meilleurs.') + '</p><p>' + (F.pos.length ? 'L\'écart avec la GTO, ' : 'Le reste, ') + v(C.rest) + ', mélange ton jeu, celui des autres et les flops' + (isFinite(C.rci) ? (noisy ? ' : c\'est dans le bruit normal (± ' + fmtN(C.rci) + ')' + (C.rest < 0 ? ', ça ne prouve pas que tu as mal joué.' : '.') : ' : c\'est au-delà du bruit normal (± ' + fmtN(C.rci) + ')' + (C.rest < 0 ? ', va revoir ces mains.' : ', très bon signe.')) : '.') + '</p></div>';
  $('#cdBody').innerHTML = say + '<div class="cd-t"><table><thead><tr><td></td><th scope="col">Tout</th><th scope="col">1re partie</th><th scope="col">2e partie</th></tr></thead><tbody>' +
    row('Mains', r => fmtN(r.n)) + row('cEV', r => v(r.ev)) + row('Courbe GTO', r => v(r.g)) + row('Chance de cartes', r => v(r.luck), 'hl') + row('Mieux que (tirages)', r => cdPct(r.p)) + row(F.pos.length ? 'cEV − GTO' : 'Reste', r => v(r.rest)) + row('Chance all-in', r => v(r.ai)) +
    '<tr class="sep"><th colspan="4">Mains reçues <span>/ attendues</span></th></tr>' + CD_Q.map(([l], i) => row(l, r => '<b>' + r.q[i] + '</b><small> / ' + fmtN(X[i] * r.n, X[i] * r.n < 10 ? 1 : 0) + '</small>')).join('') + '</tbody></table></div>';
}
function cdChart(H) {
  const ev = [], g = [], hi = [], lo = []; let a = 0, b = 0, m = 0, q = 0;
  for (const h of H) { const x = GTOV(h); a += EVc(h, h.hero); b += x.ev; m += x.mean; q += x.vr; const w = 1.96 * Math.sqrt(q); ev.push(a); g.push(b); hi.push(m + w); lo.push(m - w); }
  const series = [{ k: 'ev', name: 'cEV', color: '#fb923c', data: ev, on: 1, fixed: 1, help: 'chips:3' }, { k: 'g', name: 'Courbe GTO (tes cartes)', color: GTO_COL, data: g, on: 1, fixed: 1, help: 'chips:4' }, { k: 'b', name: 'Zone normale des cartes (95 %)', color: '#8a8a8a', data: hi, on: 1, fixed: 1, dash: 1, help: 'cards:2' }, { k: 'b2', name: 'Bas de la zone', color: '#8a8a8a', data: lo, on: 1, dash: 1 }];
  lineChart($('#chart'), { series, vline: cdCutIdx(H.length), xLabel: 'Mains jouées', yFmt: (v) => fmtN(v), tipHead: (i) => cdTip(H[i], i), onPick: (i) => openReplayer(H, i, 'Distribution des cartes') });
  legend(series.slice(0, 3), 'cards');
}
function cdTip(h, i) { const p = h.players.find(x => x.hero), x = GTOV(h); return 'Main ' + fmtN(i + 1) + ' · ' + fmtDate(h.ts, true) + ' · ' + handKey(h.hole[h.hero]) + ' en ' + (h.n === 2 ? 'HU ' : '') + p.pos + ' (' + fmtN(E.effStackBB(h, h.hero), 0) + ' bb) · cEV ' + fmtS(EVc(h, h.hero)) + ' · GTO ' + fmtS(x.ev); }
function afterCards() { if (!$('#cdBody')) return; const D = cdHands(); S.cdH = D.H; cdBody(D.H); cdChart(D.H); }
document.addEventListener('input', (e) => { if (e.target.id !== 'cdCut') return; S.ui.cd.cut = +e.target.value; cancelAnimationFrame(S.cdRaf); S.cdRaf = requestAnimationFrame(() => { if ($('#cdBody')) { cdBody(S.cdH); cdChart(S.cdH); } }); });
document.addEventListener('change', (e) => { if (e.target.id === 'cdSess') { S.ui.cd.sess = e.target.value; S.ui.cd.cut = 50; render(); } });
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cd]'); if (!b) return; const H = S.cdH;
  if (b.dataset.cd === 'half') S.ui.cd.cut = 50;
  else { let a = 0, m = -Infinity, k = 0; H.forEach((h, i) => { a += EVc(h, h.hero); if (a > m) { m = a; k = i + 1; } }); S.ui.cd.cut = Math.max(5, Math.min(95, k / H.length * 100)); }
  $('#cdCut').value = S.ui.cd.cut; cdBody(H); cdChart(H);
});
