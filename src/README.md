# Sources

Le site publié (`../index.html`) est généré à partir de ces fichiers :

```
mkdir -p site && python3 build_pwa.py   # crée pwa_site/ (index.html, sw.js, manifest, icônes)
```

- `app.html` : interface, vues, graphiques, état
- `engine.js` : lecture des historiques Betclic, pots, équités, EV
- `hud.js` : HUD heads-up et 3 joueurs du Leak Finder, références perso
- `extra.js` : fenêtres d'aide « ? », menus déroulants, onglet Multiplicateurs
- `opp.js` : Joueurs, onglet « Stats adverses » et fiche d'un adversaire
- `bil.js` : Review, bloc « Jouer ou folder ? » (rentabilité d'un groupe de mains)
- `rp.js` / `rp.css` : replayer
- `fm.js` : filtres
- `gto.js` : table des valeurs GTO par main (générée par `gto/`)
- `cards.js` : courbe GTO et onglet Cartes
- `gto/` : solveur préflop (C) et scripts qui produisent `gto.js`
- `pwa.js` : dossier lié, synchronisation, sauvegarde des réglages
