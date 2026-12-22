import numpy as np,json,subprocess
G=[1,1.5,2,3,4,5,6.5,8,10,12.5,15,18,21,25,30,37.5];n=len(G);ix={g:i for i,g in enumerate(G)}
T3=np.full((3,n,n,3,169),np.nan) # short pos, s, m, pos, hand
for f in('g3_0.txt','g3_1.txt'):
    for l in open(f):
        v=list(map(float,l.split()));s=v[:3];x=np.array(v[5:]).reshape(3,169)
        a=min(s);m=max(s)
        for k in range(3):
            if s[k]==a:T3[k,ix[a],ix[m]]=x
T2=np.zeros((n,2,169))
for l in open('g2.txt'):
    v=list(map(float,l.split()));T2[ix[v[0]]]=np.array(v[5:]).reshape(2,169)
np.savez('T.npz',T3=T3,T2=T2)
