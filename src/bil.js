// ---------- Review: is it worth playing these hands? (play vs fold, over the listed hands) ----------
// For every hand where hero had to pay to continue: result of playing (cEV) against what folding right away would have cost,
// i.e. exactly the blind already posted. Hand by hand, so the comparison is in the same spots by construction.
const BIL_ACT = [['limp', 'Limp'], ['call', 'Call'], ['raise', 'Relance'], ['shove', 'Tapis'], ['fold', 'Fold'], ['free', 'Check possible (BB)'], ['walk', 'Sans décision']];
const BIL_MIN = 30; // below this many played hands no verdict: the ± itself is not reliable
function bilFacts(h) { // k = first preflop decision, post = chips already posted (what a fold costs)
  if (h._bl) return h._bl;
  const me = h.hero, com = {}; let cur = 0, post = 0, k = 'walk';
  for (const a of h.acts) {
    if (a.st !== 0) break;
    if (a.a === 'ante') { if (a.p === me) post += a.add; continue; }
    if (a.a === 'sb' || a.a === 'bb') { com[a.p] = (com[a.p] || 0) + a.add; cur = Math.max(cur, com[a.p]); if (a.p === me) post += a.add; continue; }
    if (a.p === me) {
      if (cur - (com[me] || 0) <= 0.001) k = 'free';
      else { const d = h.pf[me] && h.pf[me].decisions[0]; k = d ? d.act : 'walk'; }
      break;
    }
    com[a.p] = (com[a.p] || 0) + (a.add || 0); cur = Math.max(cur, com[a.p]);
  }
  return h._bl = { k, post, play: k === 'limp' || k === 'call' || k === 'raise' || k === 'shove' };
}
function bilStat(a) { // mean, 95 % half-width, and 1 / 0 / -1 when the interval excludes 0
  const n = a.length, m = mean(a), ci = ci95(a), ok = n >= BIL_MIN && isFinite(ci) && Math.abs(m) > ci;
  return { n, m, ci, sig: ok ? Math.sign(m) : 0 };
}
function bilCalc(list, unit) {
  const f = (h) => unit === 'c' ? h.cf : 1 / h.bb;
  const G = { all: [], play: [], fold: 0, free: 0, walk: 0 };
  for (const h of list) {
    const b = bilFacts(h), u = f(h), r = { h, b, ev: (h.E.ev[h.hero] || 0) * u, net: (h.net[h.hero] || 0) * u, cost: -b.post * u };
    r.d = r.ev - r.cost; G.all.push(r);
    if (b.play) G.play.push(r); else G[b.k]++;
  }
  G.play.sort((a, b) => a.h.ts - b.h.ts || (a.h.id < b.h.id ? -1 : 1));
  return G;
}
// filters that look at how the hand went on: played hands kept that way are already picked by their result
function bilBiased() {
  const u = S.ui.rv; if (!['all', 'vpip'].includes(u.kind)) return true;
  return (u.hf || []).some(it => {
    const id = it.k.split('@')[0];
    if (['players', 'pos', 'eff', 'range', 'pfsit', 'vpip', 'pf1', 'pfr'].includes(id)) return false;
    if (id === 'pfn') return !it.sel.every(v => ['open', 'openshove', 'limp', 'iso', 'callopen', 'foldopen', 'callshove', 'foldshove'].includes(v));
    return true;
  });
}
const BIL = { by: 'act', all: false, G: null };
const bilP = () => S.prefs.bil || (S.prefs.bil = { off: false, u: 'bb' });
const bilActive = () => { const u = S.ui.rv; return !!((u.hf || []).length || u.pos !== 'all' || F.pos && F.pos.length); };
function bilHtml(list) {
  if (!bilActive()) return '';
  const p = bilP(), c = p.u === 'c', dg = c ? 1 : 2, U = c ? ' chips' : ' bb';
  const G = BIL.G = bilCalc(list, p.u), P = G.play, s = bilStat(P.map(r => r.d));
  const v = (x) => fmtS(x, dg), dec = P.length + G.fold;
  let verdict, col = '';
  if (!P.length) verdict = 'Aucune main jouée dans cette sélection';
  else if (s.n < BIL_MIN) verdict = 'Trop peu de mains jouées pour conclure (' + s.n + ')';
  else if (s.sig > 0) { verdict = 'Les jouer rapporte plus que les folder'; col = 'pos'; }
  else if (s.sig < 0) { verdict = 'Les jouer coûte plus cher que les folder'; col = 'neg'; }
  else verdict = 'Pas encore tranché' + (Math.abs(s.m) > s.ci / 2 ? s.m > 0 ? ', plutôt en faveur de jouer' : ', plutôt en faveur du fold' : '');
  const bias = P.length > 0 && bilBiased(); if (bias) { verdict = 'Comparaison faussée par tes filtres'; col = ''; }
  let h = '<div class="panel bil"><div class="bil-h"><h3>Jouer ou folder ?</h3>' + qm('bil') + '<b class="' + col + '">' + verdict + '</b>' + (p.off && P.length ? '<span class="note">' + v(s.m) + U + ' par main jouée' + (isFinite(s.ci) ? ' ± ' + fmtN(s.ci, dg) : '') + '</span>' : '') + '<div class="grow"></div>' +
    (p.off ? '' : '<div class="seg"><button class="' + (c ? '' : 'on') + '" data-bil="u:bb">bb</button><button class="' + (c ? 'on' : '') + '" data-bil="u:c">Chips</button></div>') +
    '<button class="btn small" data-bil="off" aria-expanded="' + !p.off + '">' + (p.off ? 'Afficher' : 'Réduire') + '</button></div>';
  if (p.off || !P.length) { if (!P.length) BIL.G = null; return h + '</div>'; }
  const evs = P.map(r => r.ev), tot = P.reduce((x, r) => x + r.d, 0);
  let say = '';
  if (bias) say = 'Un de tes filtres dépend de la suite du coup (résultat, abattage, board, favoris…). Les mains sont donc déjà triées par ce qui s\'est passé après ta décision. Garde seulement les cartes, la position, le tapis et la situation préflop.';
  else if (s.n >= BIL_MIN && !s.sig) {
    const need = Math.ceil(Math.pow(s.ci / s.m, 2) * s.n) - s.n;
    say = 'L\'écart (' + v(s.m) + U + ') ' + (Math.abs(s.m) > s.ci * .9 ? 'est à la limite de' : 'est plus petit que') + ' la marge d\'erreur (± ' + fmtN(s.ci, dg) + ').' + (isFinite(need) && need <= s.n * 9 ? ' S\'il reste le même, il faudra environ ' + fmtN(Math.max(50, Math.ceil(need / 50) * 50)) + ' mains jouées de plus pour trancher.' : ' Jouer ou folder revient à peu près au même sur ces mains, ou il en faudrait beaucoup plus pour voir la différence.');
  }
  if (say) h += '<p class="bil-say">' + say + '</p>';
  const tile = (l, x, sub, k) => '<div class="tile"><div class="l">' + l + '</div><div class="v ' + (k || '') + '">' + x + '</div><div class="sub">' + sub + '</div></div>';
  h += '<div class="bil-g"><div class="bil-l">' +
    tile('Quand tu les joues', v(mean(evs)) + '<small>' + U + '</small>', '<i class="hd" style="background:#fb923c"></i>cEV par main · <i class="hd" style="background:#22c55e"></i>réel ' + v(mean(P.map(r => r.net)))) +
    tile('Si tu les foldais', v(mean(P.map(r => r.cost))) + '<small>' + U + '</small>', 'ta blinde déjà posée') +
    tile('Écart jouer − folder', v(s.m) + '<small>' + U + '</small>', isFinite(s.ci) ? '± ' + fmtN(s.ci, dg) + ' par main (95 %)' : 'par main', bias ? '' : s.sig > 0 ? 'pos' : s.sig < 0 ? 'neg' : '') +
    tile('Mains jouées', fmtN(P.length) + '<small> / ' + fmtN(dec) + '</small>', (dec ? fmtP(P.length / dec * 100, 0) : '—') + ' · total ' + fmtS(tot, 0) + U) +
    '</div><div class="chart-wrap bil-c" id="bilChart"></div></div>';
  h += '<div class="bil-tb"><span class="note">Détail</span><div class="seg">' + [['act', 'Première action'], ['pos', 'Situation'], ['eff', 'Tapis effectif'], ['hand', 'Main']].map(([k, l]) => '<button class="' + (BIL.by === k ? 'on' : '') + '" data-bil="by:' + k + '">' + l + '</button>').join('') + '</div>' +
    (G.free + G.walk ? '<span class="note">' + fmtN(G.free + G.walk) + ' main' + (G.free + G.walk > 1 ? 's' : '') + ' hors comparaison : check possible ou aucune décision</span>' : '') + '</div>';
  return h + bilTable(G, dg, U, bias) + '</div>';
}
function bilTable(G, dg, U, bias) {
  const by = BIL.by, M = new Map(), key = (r) => by === 'act' ? r.b.k : by === 'pos' ? r.h.posKey : by === 'eff' ? bucketOf(E.effStackBB(r.h, r.h.hero)) : (r.h.hole[r.h.hero] && r.h.hole[r.h.hero].length === 2 ? handKey(r.h.hole[r.h.hero]) : '?');
  for (const r of G.all) { if (by !== 'act' && !r.b.play && r.b.k !== 'fold') continue; const k = key(r); let g = M.get(k); if (!g) M.set(k, g = { k, n: 0, P: [], ev: [] }); g.n++; if (r.b.play) g.P.push(r); g.ev.push(r.ev); }
  const ord = { act: BIL_ACT.map(x => x[0]), pos: POSKEYS, eff: BUCKETS.map((_, i) => i), hand: PF_ORDER }[by];
  const L = [...M.values()].sort((a, b) => ord.indexOf(a.k) - ord.indexOf(b.k)), cap = by === 'hand' && !BIL.all && L.length > 15 ? 12 : L.length;
  const lab = (k) => by === 'act' ? BIL_ACT.find(x => x[0] === k)[1] : by === 'eff' ? bucketName(k) + ' bb' : k;
  const row = (g) => {
    const s = bilStat(g.P.map(r => r.d)), x = by === 'act' ? g.ev : g.P.map(r => r.ev), cost = g.P.map(r => r.cost);
    return '<tr><td>' + esc(lab(g.k)) + '</td><td class="n">' + fmtN(g.n) + '</td>' + (by === 'act' ? '<td class="n mut">' + fmtP(g.n / G.all.length * 100, 0) + '</td>' : '<td class="n">' + fmtN(g.P.length) + ' <span class="sub">' + fmtP(g.P.length / g.n * 100, 0) + '</span></td>') +
      '<td class="n">' + fmtS(mean(x), dg) + '</td><td class="n mut">' + fmtS(mean(cost), dg) + '</td><td class="n ' + (bias || !s.sig ? '' : s.sig > 0 ? 'pos' : 'neg') + '">' + (g.P.length ? '<b>' + fmtS(s.m, dg) + '</b>' + (s.n >= 10 && isFinite(s.ci) ? '<span class="ci">± ' + fmtN(s.ci, dg) + '</span>' : '') : '—') + '</td></tr>';
  };
  return '<div class="scroll"><table class="bil-t"><thead><tr><th>' + { act: 'Première action', pos: 'Situation', eff: 'Tapis effectif', hand: 'Main' }[by] + '</th><th class="n">' + (by === 'act' ? 'Mains' : 'Reçues') + '</th><th class="n">' + (by === 'act' ? 'Part' : 'Jouées') + '</th><th class="n">' + (by === 'act' ? 'cEV / main' : 'cEV si jouée') + '</th><th class="n">Si fold</th><th class="n">Écart (' + U.trim() + ')</th></tr></thead><tbody>' + L.slice(0, cap).map(row).join('') + '</tbody></table></div>' +
    (cap < L.length ? '<button class="lnk bil-more" data-bil="all">Voir les ' + L.length + ' mains</button>' : '');
}
function afterReview() {
  const w = $('#bilChart'); if (!w || !BIL.G) return;
  const P = BIL.G.play, c = bilP().u === 'c', dg = c ? 0 : 1, d = [], r = []; let a = 0, b = 0;
  for (const x of P) { a += x.d; b += x.net - x.cost; d.push(a); r.push(b); }
  const f = (v) => fmtN(v, Math.abs(v) >= 100 || Math.abs(v % 1) < 1e-9 ? 0 : dg);
  lineChart(w, { series: [{ name: 'Réel', color: '#22c55e', data: r, on: true }, { name: 'cEV', color: '#fb923c', data: d, on: true }], xLabel: 'Mains jouées · gain cumulé par rapport au fold (' + (c ? 'chips' : 'bb') + ')', yFmt: f,
    tipHead: (i) => { const h = P[i].h, k = h.hole[h.hero]; return 'Main ' + fmtN(i + 1) + ' · ' + fmtDate(h.ts, true) + ' · ' + (k && k.length === 2 ? handKey(k) + ' · ' : '') + (h.posKey || '') + ' · écart ' + fmtS(P[i].d, c ? 0 : 1); }, onPick: (i) => openReplayer(P.map(x => x.h), i, 'Jouer ou folder') });
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-bil]'); if (!t) return; const [k, v] = t.dataset.bil.split(':'), p = bilP();
  if (k === 'u') { p.u = v; savePrefs(); } else if (k === 'off') { p.off = !p.off; savePrefs(); } else if (k === 'by') { BIL.by = v; BIL.all = false; } else if (k === 'all') BIL.all = true;
  render();
});
