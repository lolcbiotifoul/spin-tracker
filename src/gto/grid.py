import subprocess,sys,os
G=[1,1.5,2,3,4,5,6.5,8,10,12.5,15,18,21,25,30,37.5]
hu=[f"{g} {g}" for g in G]
t=[]
for i,m in enumerate(G):
    for j in range(i+1):
        s=G[j]
        if s==m: t.append(f"{m} {m} {m}")
        else:
            for k in range(3):
                x=[m]*3;x[k]=s;t.append(' '.join(map(str,x)))
env=os.environ
p=[subprocess.Popen(['./solve','3','500','0'],stdin=subprocess.PIPE,stdout=open(f'g3_{q}.txt','w'),text=True) for q in range(2)]
for q in range(2):p[q].stdin.write('\n'.join(t[q::2])+'\n');p[q].stdin.close()
open('g2.txt','w').write(subprocess.run(['./solve','2','1500','0'],input='\n'.join(hu)+'\n',capture_output=True,text=True).stdout)
[x.wait() for x in p];print(len(t),len(hu))
