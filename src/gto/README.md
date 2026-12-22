# Valeurs GTO préflop

```
gcc -O3 -march=native eq.c -o eq && ./eq 1 30000 150000000 e1.bin & ./eq 2 30000 150000000 e2.bin; wait
python3 fit.py                                                   # équités 2 et 3 joueurs -> tab.bin
gcc -O3 -march=native -ffast-math solve.c -o solve -lm
python3 grid.py && python3 val.py && python3 pack.py             # 392 équilibres -> ../gto.js
```

Équilibres CFR+ en chips (pas d'ICM). Arbre : fold, limp (SB), raise, 3-bet, tapis. All-in payés à l'équité (3 joueurs : table factorisée, erreur moyenne ~2 points) ;
pots joués postflop estimés par un modèle de réalisation d'équité (`KAP`, `POS`, `PLW`).
