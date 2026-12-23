// ---------- Joueurs > Stats adverses: one line per opponent, and a full sheet with ways to adapt ----------
// Same definitions as the HUDs (hudPre / hudPost), over the whole base, for every opponent in one pass.
const OP_MIN = 8; // fewer occasions than this: shown in grey, never judged
const opP = (s, ...cols) => ['hu', '3'].flatMap(g => cols.map(c => g + '.P.' + s + '.' + c));
// id, spot, short label, long label, keys, advice when high, advice when low
const OP_T = {
  fvo: ['Il folde trop face à ton open : ouvre plus de mains, surtout les faibles.', 'Il défend beaucoup face à ton open : ouvre moins de mains faibles.'],
  b3: ['Il 3-bet beaucoup : ouvre moins de mains que tu devras folder, garde celles qui peuvent payer ou remettre tapis.', 'Il 3-bet peu : ouvre plus large, et respecte ses 3-bets.'],
  fvos: ['Il folde trop face au tapis : open-shove plus large.', 'Il paie large face au tapis : retire tes shoves les plus faibles.'],
  iso: ['Il attaque souvent les limps : limpe plus de mains fortes et moins de poubelles.', 'Il attaque peu les limps : tu peux limper plus de mains.'],
  fold: ['Il folde souvent dans cette position : quand il joue, sa main est plus forte que la moyenne.', 'Il joue presque tout : sa range est faible, défends et relance plus.'],
  limp: ['Il limpe beaucoup : relance ses limps plus souvent, surtout s\'il folde ensuite (L/F).', null],
  open: ['Il ouvre large : défends plus et 3-bet plus.', 'Il ouvre peu : ses relances sont fortes, défends moins.'],
  shove: ['Il fait souvent tapis en premier : paie plus large.', 'Il fait rarement tapis en premier : paie plus serré.'],
  lf: ['Il limpe puis folde : relance ses limps avec beaucoup de mains.', 'Il ne lâche pas ses limps : relance-les surtout avec de bonnes mains.'],
  ofai: ['Il ouvre puis folde face au tapis : fais tapis plus large sur ses opens.', 'Il paie le tapis après son open : fais tapis surtout avec de bonnes mains.']
};
const OPS = [
  ['vpip', '', 'VPIP', 'Joue sa main (VPIP)', ['hu.M.VPIP', '3.M.VPIP']],
  ['pfr', '', 'PFR', 'Relance préflop (PFR)', ['hu.M.PFR', '3.M.PFR']],
  ['afvo', 'En BB (HU + 3 joueurs)', 'Fold vs open', 'Fold face à un open, toutes situations', ['hu.BB.FVO', '3.BvBU.FVO', '3.BvS.FVO'], ...OP_T.fvo],
  ['a3b', 'En BB (HU + 3 joueurs)', '3-bet', '3-bet face à un open, toutes situations', ['hu.BB.3B', '3.BvBU.3B', '3.BvS.3B'], ...OP_T.b3],
  ['afvos', 'En BB (HU + 3 joueurs)', 'Fold vs tapis', 'Fold face à un open shove, toutes situations', ['hu.BB.FVOS', '3.BvBU.FVOS', '3.BvS.FVOS'], ...OP_T.fvos],
  ['hfvo', 'BB en HU', 'Fold vs open', 'Fold face à ton open', ['hu.BB.FVO'], ...OP_T.fvo],
  ['h3b', 'BB en HU', '3-bet', '3-bet face à ton open', ['hu.BB.3B'], ...OP_T.b3],
  ['hfvos', 'BB en HU', 'Fold vs tapis', 'Fold face à ton open shove', ['hu.BB.FVOS'], ...OP_T.fvos],
  ['hiso', 'BB en HU', 'Iso', 'Relance ton limp (tapis compris)', ['hu.BB.ISOT'], ...OP_T.iso],
  ['bfvo', 'BB vs BTN', 'Fold vs open', 'Fold face à l\'open du bouton', ['3.BvBU.FVO'], ...OP_T.fvo],
  ['b3b', 'BB vs BTN', '3-bet', '3-bet face à l\'open du bouton', ['3.BvBU.3B'], ...OP_T.b3],
  ['bfvos', 'BB vs BTN', 'Fold vs tapis', 'Fold face au tapis du bouton', ['3.BvBU.FVOS'], ...OP_T.fvos],
  ['sfvo', 'SB vs BTN', 'Fold vs open', 'Fold face à l\'open du bouton', ['3.SvBU.FVO'], ...OP_T.fvo],
  ['s3b', 'SB vs BTN', '3-bet', '3-bet face à l\'open du bouton', ['3.SvBU.3B'], ...OP_T.b3],
  ['sfvos', 'SB vs BTN', 'Fold vs tapis', 'Fold face au tapis du bouton', ['3.SvBU.FVOS'], ...OP_T.fvos],
  ['vfvo', 'BB vs SB', 'Fold vs open', 'Fold face à l\'open de la SB', ['3.BvS.FVO'], ...OP_T.fvo],
  ['v3b', 'BB vs SB', '3-bet', '3-bet face à l\'open de la SB', ['3.BvS.3B'], ...OP_T.b3],
  ['vfvos', 'BB vs SB', 'Fold vs tapis', 'Fold face au tapis de la SB', ['3.BvS.FVOS'], ...OP_T.fvos],
  ['viso', 'BB vs SB', 'Iso', 'Relance le limp de la SB (tapis compris)', ['3.BvS.ISOT'], ...OP_T.iso],
  ['hf', 'SB en HU', 'Fold', 'Folde sa SB', ['hu.SB.FOLD'], ...OP_T.fold],
  ['hl', 'SB en HU', 'Limp', 'Limpe', ['hu.SB.LIMP'], ...OP_T.limp],
  ['ho', 'SB en HU', 'Open', 'Ouvre (relance hors tapis)', ['hu.SB.O'], ...OP_T.open],
  ['hs', 'SB en HU', 'Tapis', 'Open shove', ['hu.SB.OS'], ...OP_T.shove],
  ['hlf', 'SB en HU', 'L/F', 'Limpe puis folde face à une relance', ['hu.SB.LF'], ...OP_T.lf],
  ['uf', 'BTN', 'Fold', 'Folde son bouton', ['3.BU.FOLD'], ...OP_T.fold],
  ['ul', 'BTN', 'Limp', 'Limpe', ['3.BU.LIMP'], ...OP_T.limp],
  ['uo', 'BTN', 'Open', 'Ouvre (relance hors tapis)', ['3.BU.O'], ...OP_T.open],
  ['us', 'BTN', 'Tapis', 'Open shove', ['3.BU.OS'], ...OP_T.shove],
  ['uai', 'BTN', 'O/F', 'Ouvre puis folde face au tapis', ['3.BU.OFAI'], ...OP_T.ofai],
  ['wf', 'SB vs BB', 'Fold', 'Folde sa SB', ['3.SvB.FOLD'], ...OP_T.fold],
  ['wl', 'SB vs BB', 'Limp', 'Limpe', ['3.SvB.LIMP'], ...OP_T.limp],
  ['wo', 'SB vs BB', 'Open', 'Ouvre (relance hors tapis)', ['3.SvB.O'], ...OP_T.open],
  ['ws', 'SB vs BB', 'Tapis', 'Open shove', ['3.SvB.OS'], ...OP_T.shove],
  ['wlf', 'SB vs BB', 'L/F', 'Limpe puis folde face à une relance', ['3.SvB.LF'], ...OP_T.lf],
  ['cb1', 'C-bet', 'Flop', 'C-bet au flop', opP('CB', 'FL', 'FR'), 'Il c-bet très souvent au flop : paie et relance plus, sa mise est souvent faible.', 'Il c-bet peu au flop : sa mise est forte. Quand il checke, attaque.'],
  ['cb2', 'C-bet', 'Turn', 'C-bet à la turn', opP('CB', 'T'), 'Il continue souvent à la turn : garde tes mains moyennes pour payer.', 'Il abandonne souvent à la turn : paie plus son c-bet flop et mise quand il checke.'],
  ['cb3', 'C-bet', 'River', 'C-bet à la river', opP('CB', 'R'), 'Il mise souvent la river : paie plus large.', 'Il mise peu la river : quand il mise, crois-le.'],
  ['fc1', 'Fold au c-bet', 'Flop', 'Fold face au c-bet flop', opP('FVCB', 'FL', 'FR'), 'Il folde trop face au c-bet : c-bet plus souvent, même sans rien.', 'Il ne lâche pas face au c-bet : bluffe moins et mise tes bonnes mains.'],
  ['fc2', 'Fold au c-bet', 'Turn', 'Fold face au c-bet turn', opP('FVCB', 'T'), 'Il lâche à la turn : remets une 2e mise en bluff.', 'Il paie encore à la turn : ne bluffe pas la 2e mise, mise pour la valeur.'],
  ['fc3', 'Fold au c-bet', 'River', 'Fold face au c-bet river', opP('FVCB', 'R'), 'Il lâche à la river : bluffe plus la 3e mise.', 'Il paie la river : pas de bluff, mise plus fin pour la valeur.'],
  ['rc1', 'Postflop', 'Relance c-bet', 'Relance face au c-bet flop', opP('RVCB', 'FL', 'FR'), 'Il relance souvent les c-bets : c-bet moins tes mains sans valeur.', null],
  ['xf', 'Postflop', 'Check-fold', 'Checke puis folde (toutes streets)', opP('XF', 'FL', 'FR', 'T', 'R'), 'Il check-folde beaucoup : mise quand il checke.', 'Il paie après avoir checké : moins de bluffs.'],
  ['fr', 'Postflop', 'Fold vs relance', 'Mise puis folde face à une relance', opP('FVR', 'FL', 'FR', 'T', 'R'), 'Il mise puis folde : relance-le plus souvent en bluff.', 'Il ne folde pas quand on le relance : relance seulement pour la valeur.'],
  ['bx', 'Postflop', 'Mise si check', 'Mise quand l\'agresseur checke', opP('BVX', 'FL', 'FR', 'T', 'R'), 'Il attaque dès que tu checkes : checke plus de bonnes mains pour le piéger.', 'Il n\'attaque pas quand tu checkes : prends tes cartes gratuites.'],
  ['dk', 'Postflop', 'Donk', 'Mise avant l\'agresseur (donk)', opP('DK', 'FL', 'FR', 'T', 'R')],
  ['af', 'Postflop', 'Agression', 'Agression postflop (mises + relances sur toutes ses actions hors check)', ['hu', '3'].flatMap(g => [1, 2, 3].map(s => g + '.M.AF' + s)), 'Il est agressif après le flop : paie plus avec tes mains moyennes.', 'Il est passif après le flop : quand il mise ou relance, crois-le.'],
  ['wt', 'Postflop', 'Abattage', 'Va à l\'abattage après avoir joué le flop (WTSD)', ['x.WTSD'], 'Il va souvent à l\'abattage : bluffe moins, mise plus fin pour la valeur.', 'Il va peu à l\'abattage : bluffe plus à la turn et à la river.'],
  ['wd', 'Postflop', 'Abat. gagné', 'Gagne à l\'abattage (W$SD)', ['x.WSD']]
].map(([id, spot, s, l, keys, hi, lo]) => ({ id, spot, s, l, keys, hi, lo }));
const OP_BY = {}; for (const d of OPS) OP_BY[d.id] = d;
const OP_VIEWS = [
  ['main', 'Essentiel', ['vpip', 'pfr', 'afvo', 'a3b', 'afvos', 'hl', 'hs', 'uo', 'us', 'fc1', 'cb1', 'af', 'wt']],
  ['def', 'Face à un open', ['hfvo', 'h3b', 'hfvos', 'hiso', 'bfvo', 'b3b', 'bfvos', 'sfvo', 's3b', 'sfvos', 'vfvo', 'v3b', 'vfvos', 'viso']],
  ['open', 'Quand il ouvre', ['hf', 'hl', 'ho', 'hs', 'hlf', 'uf', 'ul', 'uo', 'us', 'uai', 'wf', 'wl', 'wo', 'ws', 'wlf']],
  ['post', 'Postflop', ['cb1', 'cb2', 'cb3', 'fc1', 'fc2', 'fc3', 'rc1', 'xf', 'fr', 'bx', 'dk', 'af', 'wt', 'wd']]
];

// stack bucket against the biggest stack still in when he first acts (a player who folded before him does not count)
function opBk(h, me) {
  const m = h.players.find(p => p.name === me), out = new Set();
  for (const a of h.acts) { if (a.st !== 0 || a.p === me && !['sb', 'bb', 'ante'].includes(a.a)) break; if (a.a === 'f') out.add(a.p); }
  let mx = 0; for (const p of h.players) if (p.name !== me && !out.has(p.name)) mx = Math.max(mx, p.stack);
  return hudBk(Math.min(m.stack, mx) / h.bb);
}
let OPC = { key: '', P: null }, OPG = { key: '', G: null };
function opData() { // Map name -> Map stat key -> { o, x, hs }
  const key = S.hands.length + '|' + (S.hands.length ? S.hands[0].id + S.hands[S.hands.length - 1].id : '');
  if (OPC.key === key && OPC.P) return OPC.P;
  const P = new Map();
  for (const h of S.hands) {
    if (h.n !== 2 && h.n !== 3 || !(h.bb > 0)) continue;
    const g = h.n === 2 ? 'hu' : '3';
    for (const me of h.opps) {
      const I = h.pf[me]; if (!I) continue;
      let M = P.get(me); if (!M) P.set(me, M = new Map());
      const put = (k, hit) => { let r = M.get(k); if (!r) M.set(k, r = { o: 0, x: 0, hs: [] }); r.o++; if (hit) r.x++; r.hs.push(h); };
      if (I.decisions.length) { put(g + '.M.VPIP', I.vpip); put(g + '.M.PFR', I.pfr); }
      const b = opBk(h, me);
      hudPre(h, me, (k, hit) => { put(k + '.' + b, hit); put(k + '.a', hit); });
      hudPost(h, me, g, put, true);
      if (h.acts.some(a => a.st >= 1 && a.p === me)) { const sd = h.sd && !h.folded[me]; put('x.WTSD', sd); if (sd) put('x.WSD', (h.won[me] || 0) > 0); }
    }
  }
  OPC = { key, P }; OPG.key = ''; return P;
}
function opGroups() { // totals of the pool: all, reg, fish
  const P = opData(), key = OPC.key + '|' + JSON.stringify(S.prefs.cls) + '|' + JSON.stringify(S.prefs.overrides);
  if (OPG.key === key) return OPG.G;
  const G = { all: new Map(), reg: new Map(), fish: new Map() };
  for (const [n, M] of P) { const t = tagOf(n); for (const T of [G.all, G[t]]) if (T) for (const [k, r] of M) { let z = T.get(k); if (!z) T.set(k, z = { o: 0, x: 0 }); z.o += r.o; z.x += r.x; } }
  OPG = { key, G }; return G;
}
const OP_PRE = /^(hu\.(SB|BB)|3\.\w+)\.[^.]+$/; // preflop keys carry a stack suffix (.a = all stacks)
function opSum(M, keys, suf) {
  const r = { o: 0, x: 0, hs: [] }; if (!M) return r;
  for (const k of keys) { const z = M.get(OP_PRE.test(k) && !/\.M\./.test(k) ? k + '.' + (suf || 'a') : k); if (z) { r.o += z.o; r.x += z.x; if (z.hs) r.hs.push(z.hs); } }
  return r;
}
// pool average for a stat, weighted by HIS mix of situations (he may have been BB in HU more often than others)
function opRef(M, R, keys, suf) {
  if (!R) return null; const a = opSum(R, keys, suf); if (keys.length < 2) return a;
  let w = 0, t = 0; for (const k of keys) { const mine = opSum(M, [k], suf).o, r = opSum(R, [k], suf); if (mine && r.o) { w += mine; t += mine * r.x / r.o; } }
  return w ? { o: a.o, x: a.o * t / w } : a;
}
const opHands = (r) => [...new Set(r.hs.flat())].sort((a, b) => a.ts - b.ts);
// two-sided probability of a result this far from the average p0 by pure chance
function opPv(x, n, p0) {
  if (!(p0 > 0 && p0 < 1)) return 1;
  if (n > 300) return 2 * (1 - normCdf(Math.abs(x - n * p0) / Math.sqrt(n * p0 * (1 - p0))));
  let lp = n * Math.log(1 - p0), lo = 0, hi = 0; const q = Math.log(p0 / (1 - p0));
  for (let k = 0; k <= n; k++) { const p = Math.exp(lp); if (k <= x) lo += p; if (k >= x) hi += p; lp += Math.log((n - k) / (k + 1)) + q; }
  return Math.min(1, 2 * Math.min(lo, hi));
}
// lv: 0 = nothing to say, 1 = tendency (90 %), 2 = reliable (99 %); d = gap with the average in points
function opJudge(r, ref) {
  if (!r.o) return null;
  const v = r.x / r.o * 100, m = ref && ref.o >= 30 ? ref.x / ref.o * 100 : null, e = { v, m, o: r.o, x: r.x, few: r.o < OP_MIN, d: m == null ? null : v - m, lv: 0 };
  if (!e.few && m != null && Math.abs(e.d) >= 5) { const p = opPv(r.x, r.o, m / 100); e.lv = p < .01 ? 2 : p < .1 ? 1 : 0; }
  return e;
}
const opCls = (e) => !e ? 'na' : e.few ? 'few' : e.lv ? (e.d > 0 ? 'up' : 'dn') + e.lv : '';
function opTd(d, M, R, suf, extra) {
  const r = opSum(M, d.keys, suf), e = opJudge(r, opRef(M, R, d.keys, suf));
  if (!e) return '<td class="n op-c na">—</td>';
  return '<td class="n op-c ' + opCls(e) + '"' + (extra || '') + ' title="' + esc((d.spot ? d.spot + ' · ' : '') + d.l + '\n' + fmtN(e.x) + ' fois sur ' + fmtN(e.o) + (e.m != null ? '\nMoyenne : ' + fmtP(e.m, 0) : '')) + '"><b>' + Math.round(e.v) + '</b><small>' + fmtN(e.o) + '</small></td>';
}
const opRefName = () => ({ all: 'tous tes adversaires', reg: 'tes regs', fish: 'tes fish' }[S.ui.op.ref]);
S.ui.op = { view: 'main', sort: 'hands', dir: -1, page: 0, min: 20, ref: 'all' };
function plTabs() { const s = S.ui.pl.sub === 'stats'; return '<div class="seg"><button class="' + (s ? '' : 'on') + '" data-op="sub:list">Liste</button><button class="' + (s ? 'on' : '') + '" data-op="sub:stats">Stats adverses</button></div>'; }
function viewOpps() {
  const u = S.ui.op, p = S.ui.pl, P = opData(), G = opGroups(), R = G[u.ref], V = OP_VIEWS.find(v => v[0] === u.view), D = V[2].map(k => OP_BY[k]);
  const all = [...S.players.values()].filter(s => !s.hero), q = p.q.toLowerCase();
  let L = all.filter(s => s.hands >= (q ? 1 : u.min) && (!q || s.name.toLowerCase().includes(q)) && (p.tag !== 'reg' && p.tag !== 'fish' || tagOf(s.name) === p.tag));
  const st = OP_BY[u.sort], val = (s) => { if (u.sort === 'hands') return s.hands; if (u.sort === 'name') return s.name.toLowerCase(); const r = opSum(P.get(s.name), st.keys); return r.o >= OP_MIN ? r.x / r.o : null; };
  L = L.map(s => [s, val(s)]).sort((a, b) => a[1] == null ? (b[1] == null ? b[0].hands - a[0].hands : 1) : b[1] == null ? -1 : (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) * u.dir || b[0].hands - a[0].hands).map(x => x[0]);
  const per = 50, pages = Math.max(1, Math.ceil(L.length / per)); u.page = Math.min(u.page, pages - 1);
  const ar = (k) => u.sort === k ? (u.dir < 0 ? ' ↓' : ' ↑') : '';
  let h = '<div class="bar">' + plTabs() + '<input type="text" id="plq" placeholder="Rechercher un pseudo…" value="' + esc(p.q) + '" aria-label="Rechercher un pseudo" style="min-width:200px">' +
    [['all', 'Tous'], ['reg', 'Reg'], ['fish', 'Fish']].map(([k, l]) => '<button class="chip ' + ((p.tag === k || k === 'all' && p.tag !== 'reg' && p.tag !== 'fish') ? 'on' : '') + '" data-pltag="' + k + '">' + (k !== 'all' ? '<i class="dot ' + k + '"></i>' : '') + l + '</button>').join('') +
    '<select id="opMin" aria-label="Mains minimum">' + [1, 10, 20, 50, 100, 200].map(n => '<option value="' + n + '"' + (u.min === n ? ' selected' : '') + '>' + (n === 1 ? 'Tous les volumes' : 'Au moins ' + n + ' mains') + '</option>').join('') + '</select>' +
    '<select id="opRef" aria-label="Comparer à">' + [['all', 'Comparer à tous'], ['reg', 'Comparer aux regs'], ['fish', 'Comparer aux fish']].map(([k, l]) => '<option value="' + k + '"' + (u.ref === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select><div class="grow"></div>' + qm('opp') + '</div>' +
    '<div class="bar"><div class="seg">' + OP_VIEWS.map(v => '<button class="' + (v === V ? 'on' : '') + '" data-op="view:' + v[0] + '">' + v[1] + '</button>').join('') + '</div><span class="op-leg"><span><i class="up2"></i>plus que la moyenne</span><span><i class="dn2"></i>moins que la moyenne</span><span>couleur pâle = tendance à confirmer</span><span>petit chiffre = nombre d\'occasions</span></span></div>';
  // spot header: consecutive columns of the same spot are grouped
  const gr = []; for (const d of D) { const l = gr[gr.length - 1]; if (l && l.s === d.spot) l.n++; else gr.push({ s: d.spot, n: 1 }); }
  const first = new Set(); { let i = 0; for (const x of gr) { first.add(i); i += x.n; } }
  const cells = (M, ref) => D.map((d, i) => opTd(d, M, ref).replace('op-c', 'op-c' + (first.has(i) ? ' gs' : ''))).join('');
  const grp = (k, l) => '<tr class="op-g"><td>' + l + '</td><td class="n">' + fmtN(all.filter(s => k === 'all' || tagOf(s.name) === k).reduce((x, s) => x + s.hands, 0)) + '</td>' + cells(G[k], k === u.ref ? null : R) + '</tr>';
  h += '<div class="panel" style="padding:0"><div class="scroll"><table class="op-t op-main"><thead><tr class="op-s"><th colspan="2"></th>' + gr.map(x => '<th class="gs" colspan="' + x.n + '">' + esc(x.s) + '</th>').join('') + '</tr><tr><th class="sort" data-op="sort:name">Pseudo' + ar('name') + '</th><th class="sort n" data-op="sort:hands">Mains' + ar('hands') + '</th>' +
    D.map((d, i) => '<th class="sort n' + (first.has(i) ? ' gs' : '') + '" data-op="sort:' + d.id + '" title="' + esc(d.l) + '">' + esc(d.s) + ar(d.id) + '</th>').join('') + '</tr></thead><tbody>' +
    grp('all', 'Tous') + grp('reg', '<i class="dot reg"></i> Regs') + grp('fish', '<i class="dot fish"></i> Fish') +
    (L.length ? L.slice(u.page * per, u.page * per + per).map(s => '<tr class="click" data-opp="' + esc(s.name) + '"><td><i class="dot ' + tagOf(s.name) + '"></i> <button class="op-n">' + esc(s.name) + '</button></td><td class="n">' + fmtN(s.hands) + '</td>' + cells(P.get(s.name), R) + '</tr>').join('') : '<tr><td colspan="' + (D.length + 2) + '" class="empty">Aucun adversaire avec ce volume de mains</td></tr>') + '</tbody></table></div>' +
    '<div class="pager" style="padding-bottom:10px"><button class="btn small" data-op="page:-1"' + (u.page ? '' : ' disabled') + '>Précédent</button>' + (u.page + 1) + ' / ' + pages + '<button class="btn small" data-op="page:1"' + (u.page < pages - 1 ? '' : ' disabled') + '>Suivant</button><span class="mut" style="margin-left:20px">Adversaires : <b>' + fmtN(L.length) + '</b></span></div></div>';
  return h;
}

// ---------- the sheet of one opponent ----------
let OPS_CUR = null;
const OP_SHOWN = [['shove', 'Tapis en premier'], ['raise', 'Open'], ['limp', 'Limp'], ['cs', 'Paie un tapis'], ['cr', 'Paie une relance'], ['re', 'Relance ou tapis par-dessus']];
function opShown(name) {
  const C = {}; for (const h of S.hands) {
    const c = h.hole[name], I = h.pf[name]; if (!I || !c || c.length !== 2 || !I.decisions.length) continue;
    const d = I.decisions[0], seq = d.key.split(' | ')[1], fs = / shove/.test(seq), fr = fs || / raise/.test(seq);
    const k = d.act === 'call' ? (fs ? 'cs' : 'cr') : d.act === 'raise' || d.act === 'shove' ? (fr ? 're' : d.act) : d.act === 'limp' ? 'limp' : null;
    if (k) (C[k] = C[k] || []).push({ h, k: handKey(c), bb: d.eff });
  }
  for (const k in C) C[k].sort((a, b) => PF_ORDER.indexOf(a.k) - PF_ORDER.indexOf(b.k) || b.bb - a.bb);
  return C;
}
function opOpen(name) {
  const s = S.players.get(name); if (!s) return;
  const u = S.ui.op, M = opData().get(name) || new Map(), R = opGroups()[u.ref], t = tagOf(name), ov = S.prefs.overrides[name] || '', C = opShown(name);
  OPS_CUR = { name, M, C };
  const tips = OPS.filter(d => d.hi || d.lo).map(d => ({ d, e: opJudge(opSum(M, d.keys), opRef(M, R, d.keys)) })).filter(x => x.e && x.e.lv && (x.e.d > 0 ? x.d.hi : x.d.lo)).sort((a, b) => b.e.lv - a.e.lv || Math.abs(b.e.d) * Math.sqrt(b.e.o) - Math.abs(a.e.d) * Math.sqrt(a.e.o));
  const tip = (x) => '<li><button data-oph="' + x.d.id + '" title="Revoir ces mains"><span class="op-tv op-c ' + opCls(x.e) + '"><b>' + fmtP(x.e.v, 0) + '</b><small>moy. ' + fmtP(x.e.m, 0) + '</small></span><span><b>' + esc((x.d.spot && !['Postflop', 'C-bet', 'Fold au c-bet'].includes(x.d.spot) ? x.d.spot + ' · ' : '') + x.d.l) + '</b> <small>' + fmtN(x.e.o) + ' occasions</small><br>' + esc(x.e.d > 0 ? x.d.hi : !x.e.x && x.d.lo === OP_T.open[1] ? 'Il n\'ouvre jamais en relance ici : soit il fait tapis, soit il limpe ou folde.' : x.d.lo) + '</span></button></li>';
  // the "all situations" stats only show up when none of their parts already says the same thing
  const FAM = { afvo: ['hfvo', 'bfvo', 'vfvo'], a3b: ['h3b', 'b3b', 'v3b'], afvos: ['hfvos', 'bfvos', 'vfvos'] };
  const keep = tips.filter(x => !(FAM[x.d.id] || []).some(k => tips.some(y => y.d.id === k && y.e.lv >= x.e.lv)) && !tips.some(y => (FAM[y.d.id] || []).includes(x.d.id) && y.e.lv > x.e.lv));
  const A = keep.filter(x => x.e.lv === 2), B = keep.filter(x => x.e.lv === 1).slice(0, 6);
  const td = (d, suf) => opTd(d, M, R, suf, ' data-oph="' + d.id + (suf ? ':' + suf : '') + '"');
  const avg = (d) => { const r = opRef(M, R, d.keys); return '<td class="n mut">' + (r.o ? Math.round(r.x / r.o * 100) : '—') + '</td>'; };
  const pre = (sp) => '<tr class="op-sp"><th colspan="6">' + sp + '</th></tr>' + OPS.filter(d => d.spot === sp).map(d => '<tr><td>' + esc(d.l) + '</td>' + td(d) + avg(d) + ['0', '1', '2'].map(i => td(d, i)).join('') + '</tr>').join('');
  const preT = (ti, sps) => '<div><h4>' + ti + '</h4><table class="op-t"><thead><tr><th></th><th class="n">Lui</th><th class="n">Moy.</th>' + HUD_BK.map(b => '<th class="n">' + b + ' bb</th>').join('') + '</tr></thead><tbody>' + sps.map(pre).join('') + '</tbody></table></div>';
  const line = (id) => { const d = OP_BY[id]; return '<tr><td>' + esc(d.l) + '</td>' + td(d) + avg(d) + '</tr>'; };
  const T = (ti, ids) => '<div><h4>' + ti + '</h4><table class="op-t"><thead><tr><th></th><th class="n">Lui</th><th class="n">Moy.</th></tr></thead><tbody>' + ids.map(line).join('') + '</tbody></table></div>';
  const shown = OP_SHOWN.filter(([k]) => C[k]), nS = shown.reduce((x, [k]) => x + C[k].length, 0);
  $('#modalRoot').innerHTML = '<div class="modal-bg" data-act="closeModal"><div class="modal op-m" role="dialog" aria-modal="true" aria-label="Fiche de ' + esc(name) + '">' +
    '<div class="row"><h3>' + esc(name) + '</h3><select data-ov="' + esc(name) + '" data-tag="' + t + '" data-tagl="' + (t === 'reg' ? 'Reg' : t === 'fish' ? 'Fish' : 'Inconnu') + '" aria-label="Statut"><option value=""' + (!ov ? ' selected' : '') + '>Auto (' + (s.auto === 'reg' ? 'Reg' : s.auto === 'fish' ? 'Fish' : 'Inconnu') + ')</option><option value="reg"' + (ov === 'reg' ? ' selected' : '') + '>Toujours Reg</option><option value="fish"' + (ov === 'fish' ? ' selected' : '') + '>Toujours Fish</option></select>' +
    '<span class="note">' + fmtN(s.hands) + ' mains · ' + fmtN(s.tours) + ' spin' + (s.tours > 1 ? 's' : '') + ' · vu ' + ago(s.last) + (s.hus ? ' · toi en HU contre lui : <b class="' + cls(-s.cevHu) + '">' + fmtS(-s.cevHu) + '</b> cEV' + (isFinite(s.cevHuCi) ? ' ± ' + fmtN(s.cevHuCi) : '') + ' par duel (' + fmtN(s.hus) + ')' : '') + '</span><div class="grow" style="flex:1"></div><button class="btn small" data-act="closeModal">Fermer</button></div>' +
    '<section><h4>Comment t\'adapter <span class="note">par rapport à ' + opRefName() + '</span></h4>' + (A.length ? '<ul class="op-tips">' + A.map(tip).join('') + '</ul>' : '<p class="note">Aucun écart fiable pour l\'instant' + (s.hands < 100 ? ' : ' + fmtN(s.hands) + ' mains, c\'est encore peu' : '') + '.</p>') +
    (B.length ? '<h5>Tendances à confirmer</h5><ul class="op-tips weak">' + B.map(tip).join('') + '</ul>' : '') + '</section>' +
    '<section class="op-2">' + preT('Face à un open', ['En BB (HU + 3 joueurs)', 'BB en HU', 'BB vs BTN', 'SB vs BTN', 'BB vs SB']) + preT('Quand il ouvre', ['SB en HU', 'BTN', 'SB vs BB']) + '</section>' +
    '<section class="op-2">' + T('Postflop : ses mises', ['cb1', 'cb2', 'cb3', 'bx', 'dk', 'af']) + T('Postflop : face à une mise', ['fc1', 'fc2', 'fc3', 'rc1', 'xf', 'fr', 'wt', 'wd']) + '</section>' +
    (nS ? '<section><h4>Mains montrées <span class="note">' + fmtN(nS) + ' vues à l\'abattage, avec son tapis effectif en bb. Clique pour revoir la main.</span></h4>' + shown.map(([k, l]) => '<div class="op-sh"><span>' + l + ' <small>' + C[k].length + '</small></span><div>' + C[k].map((x, i) => '<button data-opsh="' + k + ':' + i + '">' + x.k + '<small>' + Math.round(x.bb) + '</small></button>').join('') + '</div></div>').join('') + '</section>' : '') + '</div></div>';
}
// closing the replayer comes back to the sheet
function opReplay(hs, i, t) { const n = OPS_CUR.name; openReplayer(hs, i, n + ' · ' + t); RP.after = () => opOpen(n); }
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-oph]');
  if (a && OPS_CUR) { const [id, suf] = a.dataset.oph.split(':'), d = OP_BY[id], hs = opHands(opSum(OPS_CUR.M, d.keys, suf)); if (hs.length) opReplay(hs, 0, (d.spot ? d.spot + ' · ' : '') + d.l); return; }
  const b = e.target.closest('[data-opsh]');
  if (b && OPS_CUR) { const [k, i] = b.dataset.opsh.split(':'); opReplay(OPS_CUR.C[k].map(x => x.h), +i, 'mains montrées'); return; }
  const r = e.target.closest('[data-opp]'); if (r) { opOpen(r.dataset.opp); return; }
  const t = e.target.closest('[data-op]'); if (!t) return; const [k, v] = t.dataset.op.split(':'), u = S.ui.op;
  if (k === 'sub') S.ui.pl.sub = v; else if (k === 'view') u.view = v; else if (k === 'page') { u.page += +v; $('#main').scrollTop = 0; }
  else if (k === 'sort') { if (u.sort === v) u.dir *= -1; else { u.sort = v; u.dir = v === 'name' ? 1 : -1; } u.page = 0; }
  if (k === 'view' && !['hands', 'name'].includes(u.sort) && !OP_VIEWS.find(x => x[0] === v)[2].includes(u.sort)) { u.sort = 'hands'; u.dir = -1; }
  render();
});
document.addEventListener('change', function (e) {
  const u = S.ui.op, t = e.target;
  if (t.id === 'opMin') { u.min = +t.value; u.page = 0; render(); } else if (t.id === 'opRef') { u.ref = t.value; render(); }
  else if (t.dataset && t.dataset.ov !== undefined && t.closest('.op-m')) setTimeout(() => opOpen(t.dataset.ov), 0);
});
