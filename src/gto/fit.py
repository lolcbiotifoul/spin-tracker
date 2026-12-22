import numpy as np
S=0;N=0;T=0;C=0
for f in('e1.bin','e2.bin'):
    b=open(f,'rb').read();o=169*169*8
    S=S+np.frombuffer(b[:o]).reshape(169,169);N=N+np.frombuffer(b[o:2*o]).reshape(169,169)
    r=np.frombuffer(b[2*o:],np.float32);T=T+r[:169**3].reshape(169,169,169).astype(float);C=C+r[169**3:].reshape(169,169,169)
E=S/N
W=N/N.sum(1,keepdims=True)
name=lambda i:(lambda a,b:'23456789TJQKA'[max(a,b)]+'23456789TJQKA'[min(a,b)]+('' if a==b else 's' if a>b else 'o'))(i//13,i%13)
ix={name(i):i for i in range(169)}
for a,b in(('AA','KK'),('AKs','QQ'),('AKo','22'),('72o','AA'),('JTs','AKo')):print(a,b,round(E[ix[a],ix[b]]*100,2))
R=6
V=np.zeros((R,169,169));L=np.zeros((R,169));err=[]
for a in range(169):
    n=C[a];m=np.where(n>0,T[a]/np.maximum(n,1),0)
    x=m.copy()
    for it in range(25):  # weighted low rank (EM style)
        w,v=np.linalg.eigh(x);k=np.argsort(-abs(w))[:R];lo=(v[:,k]*w[k])@v[:,k].T
        g=n/(n+20);x=g*m+(1-g)*lo
    V[:,a]=v[:,k].T;L[:,a]=w[k]
    err.append(np.sqrt((n*((m-lo)**2-np.maximum(m*(1-m),0.01)/np.maximum(n,1))).sum()/n.sum()+0j).real)
print('3way rms model err',np.mean(err))
np.save('E.npy',E);np.save('W.npy',W)
U=np.einsum('ra,rab->rab',np.sqrt(abs(L)),V);sg=np.sign(L)
with open('tab.bin','wb') as f:
    W.astype(np.float32).tofile(f);E.astype(np.float32).tofile(f);U.astype(np.float32).tofile(f);sg.astype(np.float32).tofile(f)
t=lambda a,b,c:sum(sg[r,ix[a]]*U[r,ix[a],ix[b]]*U[r,ix[a],ix[c]] for r in range(R))
for x in(('AA','KK','QQ'),('AKs','QQ','JTs'),('22','AKo','KQs'),('72o','AKo','T9s')):print(x,[round(t(x[i],x[(i+1)%3],x[(i+2)%3])*100,1) for i in range(3)])
