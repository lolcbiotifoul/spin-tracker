import numpy as np,base64
z=np.load('T.npz');T3=z['T3'].copy();T2=z['T2'];n=16
rows=[];idx=[]
for m in range(n):
    for s in range(m+1):
        for k in range(3):
            for p in range(3):rows.append(T3[k,s,m,p])
A3=np.array(rows);A2=T2.reshape(-1,169);A=np.r_[A3,A2];print(A.shape,np.isnan(A).sum())
cw=np.array([6 if i//13==i%13 else 4 if i//13>i%13 else 12 for i in range(169)])/1326
# relative weighting: precision matters in proportion to nothing in particular -> combos^.5
D=np.sqrt(cw*169);U,S,V=np.linalg.svd(A*D,full_matrices=False)
for R in(8,12,16,20):
    X=(U[:,:R]*S[:R])@V[:R]/D;print(R,np.sqrt(((X-A)**2*cw).sum(1).mean()),abs(X-A).max())
R=16;C=U[:,:R]*np.sqrt(S[:R]);B=(V[:R].T*np.sqrt(S[:R])).T/D
# scale per component to int16
sc=np.abs(C).max(0)/32767;sb=np.abs(B).max(1)/32767
Ci=np.round(C/sc).astype('<i2');Bi=np.round(B/sb[:,None]).astype('<i2')
X=(Ci*sc)@(Bi*sb[:,None]);print('q',np.sqrt(((X-A)**2*cw).sum(1).mean()),abs(X-A).max())
G=[1,1.5,2,3,4,5,6.5,8,10,12.5,15,18,21,25,30,37.5]
b=lambda x:base64.b64encode(x.tobytes()).decode()
js=f"""// ===== GTO-vs-GTO value of every starting hand (our own preflop equilibria, chip EV, in bb) =====
// 376 three-handed and 16 heads-up games solved by CFR+ (stacks 1 to 37.5 bb; the leader is capped at the second stack).
// All-in pots use exact equities; pots seen postflop use an equity-realization model, so this is an approximation of a full solver.
// Table = rank-{R} factorisation of [game x seat] x 169 hands. Solver sources: src/gto/.
const GTO = (function () {{
  const G = {G}, R = {R}, SC = {[float('%.6g'%(a*c)) for a,c in zip(sc,sb)]};
  const dec = (s) => {{ const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); }};
  let C = null, B = null; const RK = '23456789TJQKA', N3 = {len(A3)};
  const CW = new Float64Array(169); for (let i = 0; i < 169; i++) {{ const a = i / 13 | 0, b = i % 13; CW[i] = (a === b ? 6 : a > b ? 4 : 12) / 1326; }}
  function load() {{ C = dec('{b(Ci)}'); const b = dec('{b(Bi)}'); B = new Float64Array(R * 169); for (let r = 0; r < R; r++) for (let h = 0; h < 169; h++) B[r * 169 + h] = b[r * 169 + h] * SC[r]; }}
  function handIdx(c) {{ const a = RK.indexOf(c[0][0]), b = RK.indexOf(c[1][0]), h = Math.max(a, b), l = Math.min(a, b); return h === l ? h * 13 + h : c[0][1] === c[1][1] ? h * 13 + l : l * 13 + h; }}
  function loc(x) {{ x = Math.min(Math.max(x, G[0]), G[G.length - 1]); let i = 0; while (i < G.length - 2 && G[i + 1] <= x) i++; return [i, (x - G[i]) / (G[i + 1] - G[i])]; }}
  // stacks in bb, in the order BTN, SB, BB (or SB, BB heads-up); seat = index in that list. Returns the 169 EVs (net of the blinds), in bb
  function row(st, seat) {{
    if (!C) load();
    const w = new Float64Array(R), add = (k, f) => {{ if (f > 0) for (let r = 0; r < R; r++) w[r] += f * C[k * R + r]; }};
    if (st.length === 2) {{ const [i, f] = loc(Math.min(st[0], st[1])); add(N3 + i * 2 + seat, 1 - f); add(N3 + (i + 1) * 2 + seat, f); }}
    else {{
      const o = st.slice().sort((a, b) => a - b), k = st.indexOf(o[0]), [i, f] = loc(o[0]), [j, g] = loc(o[1]);
      for (const [a, x] of [[i, 1 - f], [i + 1, f]]) for (const [b, y] of [[j, 1 - g], [j + 1, g]]) {{ const lo = Math.min(a, b), hi = Math.max(a, b); add((hi * (hi + 1) / 2 + lo) * 9 + k * 3 + seat, x * y); }}
    }}
    const out = new Float64Array(169); for (let r = 0; r < R; r++) for (let h = 0; h < 169; h++) out[h] += w[r] * B[r * 169 + h];
    return out;
  }}
  // {{ ev, mean, vr, pct }} in bb for one player's hole cards: value, average over all hands, variance, share of hands that are worse
  function value(h, name) {{
    const c = h.hole[name], me = h.players.find(p => p.name === name); if (!c || c.length < 2 || !me || !(h.bb > 0)) return null;
    const P = (h.n === 3 ? ['BTN', 'SB', 'BB'] : h.n === 2 ? ['SB', 'BB'] : []).map(x => h.players.find(p => p.pos === x)); if (!P.length || P.some(x => !x)) return null;
    const r = row(P.map(p => p.stack / h.bb), P.indexOf(me)), ix = handIdx(c); let m = 0, q = 0, lo = 0;
    for (let i = 0; i < 169; i++) {{ m += CW[i] * r[i]; q += CW[i] * r[i] * r[i]; if (r[i] < r[ix] - 1e-9) lo += CW[i]; else if (Math.abs(r[i] - r[ix]) <= 1e-9) lo += CW[i] / 2; }}
    return {{ ev: r[ix], mean: m, vr: Math.max(0, q - m * m), pct: lo, ix }};
  }}
  return {{ value, row, handIdx, CW }};
}})();
"""
open('../gto.js','w').write(js);print(len(js))
