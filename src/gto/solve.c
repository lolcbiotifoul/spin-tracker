// Preflop equilibrium for 2 or 3 players, chip EV, in bb. All-in pots: exact equities. Pots seen postflop: equity-realization model.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define K 169
#define RK 6
typedef float V[K];
static float W[K][K],E[K][K],U[RK][K][K],SG[RK][K]; static float WE[K][K],WU[RK][K][K],PL[K],cw[K];
static double KAP=0.45,POS=0.06,PLW=1.0; static int LIMP3=0;
typedef struct{int n,pl,na,ch[5],act[5];int fold[3],allin[3];double c[3];int seq[3];V reg[5],avg[5];int term;} Node;
#define MAXN 600
static Node nd[MAXN];static int NN;static int P;static double ST[3];
// sequences: per player list of (parent seq, node, action)
#define MAXS 400
static int nseq[3],spar[3][MAXS],snode[3][MAXS],sact[3][MAXS];
static V sr[3][MAXS],sR[3][MAXS],sE[3][MAXS],sPL[3][MAXS],sU[RK][3][MAXS];static char need[3][MAXS],need3[3][MAXS];
enum{F,CX,R1,SH,R2};
static void mv(const float M[K][K],const float*x,float*y){for(int a=0;a<K;a++){float s=0;const float*m=M[a];for(int b=0;b<K;b++)s+=m[b]*x[b];y[a]=s;}}
static int build(int depth,int pl,int toact,double*c,int*fold,int*allin,int*seq,double cur,int raises,int limps,double lastr){
  // advance to next player that must act
  int act=0;for(int i=0;i<P;i++)act+=!fold[i];
  int id=NN++;if(NN>MAXN){fprintf(stderr,"tree\n");exit(1);}Node*x=&nd[id];memset(x,0,sizeof(Node));
  memcpy(x->c,c,sizeof x->c);memcpy(x->fold,fold,12);memcpy(x->allin,allin,12);memcpy(x->seq,seq,12);
  while(toact>0&&(fold[pl]||allin[pl])){pl=(pl+1)%P;toact--;}
  // if everyone else is all-in/folded and nothing to call -> terminal
  if(toact>0){int o=0;for(int i=0;i<P;i++)if(i!=pl&&!fold[i]&&!allin[i])o++;double mx=0;for(int i=0;i<P;i++)if(i!=pl&&!fold[i]&&c[i]>mx)mx=c[i];if(!o&&c[pl]>=mx-1e-9)toact=0;}
  if(act==1||toact<=0){x->term=1;x->pl=-1;for(int i=0;i<P;i++)need[i][seq[i]]=1;return id;}
  x->pl=pl;double eff=0;for(int i=0;i<P;i++)if(i!=pl&&!fold[i]){if(ST[i]>eff)eff=ST[i];}
  if(eff>ST[pl])eff=ST[pl];
  double call=cur<ST[pl]?cur:ST[pl];
  int A[5],na=0;double to[5];
  if(c[pl]<cur-1e-9){A[na]=F;to[na++]=c[pl];}
  int openlimpban=(P==3&&pl==0&&raises==0);
  if(!openlimpban||call<=c[pl]+1e-9||call>=ST[pl]-1e-9){A[na]=CX;to[na++]=call;}
  int others=0;for(int i=0;i<P;i++)if(i!=pl&&!fold[i]&&!allin[i])others++;
  // could someone respond / does raising add anything
  double omax=0;for(int i=0;i<P;i++)if(i!=pl&&!fold[i]&&ST[i]>omax)omax=ST[i];
  if(eff>cur+1e-9&&(others||0)){
    double rz=0;int code=R1;
    if(raises==0){int oop=(P==3&&pl==1)||(P==2&&pl==1);rz=limps?3:(oop?2.5:2);if(P==3&&pl==1&&!limps)rz=2.5;}
    else if(raises==1&&others&&act==2){rz=lastr*(((P==3&&pl==1)||(P==2&&pl==1))?2.75:2.5);code=R2;}
    if(rz>0&&rz<=0.4*eff){A[na]=code;to[na++]=rz;}
    A[na]=SH;to[na++]=ST[pl]<omax?ST[pl]:omax;
  }
  x->na=na;
  for(int k=0;k<na;k++){double c2[3];int f2[3],a2[3],s2[3];memcpy(c2,c,sizeof c2);memcpy(f2,fold,12);memcpy(a2,allin,12);memcpy(s2,seq,12);
    x->act[k]=A[k];int s=nseq[pl]++;if(s>=MAXS){fprintf(stderr,"seq\n");exit(1);}spar[pl][s]=seq[pl];snode[pl][s]=id;sact[pl][s]=k;need[pl][s]=0;s2[pl]=s;
    double cu=cur,lr=lastr;int ra=raises,li=limps,ta=toact-1;
    if(A[k]==F)f2[pl]=1;else{c2[pl]=to[k];if(to[k]>=eff-1e-9&&(A[k]==SH||to[k]>=ST[pl]-1e-9))a2[pl]=1;
      if(to[k]>=ST[pl]-1e-9)a2[pl]=1;
      if(A[k]==CX){if(raises==0&&c[pl]<cur-1e-9)li++;} else {cu=to[k];lr=cu;ra++;ta=P-1;}}
    int r=build(depth+1,(pl+1)%P,ta,c2,f2,a2,s2,cu,ra,li,lr);nd[id].ch[k]=r;}
  return id;}
// position rank postflop: larger = in position
static int prank(int i){if(P==2)return i==0?1:0;return i==0?2:i==1?0:1;}
static V util[3][MAXN];
static void terminal(int id,int i,float*out){Node*x=&nd[id];int o[2],no=0;for(int j=0;j<P;j++)if(j!=i)o[no++]=j;
  float*Rj=sR[o[0]][x->seq[o[0]]],*Rk=no>1?sR[o[1]][x->seq[o[1]]]:0;
  double ci=x->c[i];
  if(x->fold[i]){for(int a=0;a<K;a++)out[a]=-ci*Rj[a]*(Rk?Rk[a]:1);return;}
  int act=0;for(int j=0;j<P;j++)act+=!x->fold[j];
  double pot=0;for(int j=0;j<P;j++)pot+=x->c[j];
  if(act==1){for(int a=0;a<K;a++)out[a]=(pot-ci)*Rj[a]*(Rk?Rk[a]:1);return;}
  memset(out,0,sizeof(V));
  int live=0;for(int j=0;j<P;j++)if(!x->fold[j]&&!x->allin[j])live++;
  int post=live>=2;
  // depth behind (spr) scales the realization effects
  double beh=1e9;for(int j=0;j<P;j++)if(!x->fold[j]&&!x->allin[j]){double b=ST[j]-x->c[j];if(b<beh)beh=b;}
  double spr=post?beh/pot:0,sc=post?(1-exp(-spr/1.5)):0;
  // pot layers
  double lev[4];int nl=0;for(int j=0;j<P;j++)if(!x->fold[j]){int d=0;for(int q=0;q<nl;q++)if(fabs(lev[q]-x->c[j])<1e-9)d=1;if(!d)lev[nl++]=x->c[j];}
  for(int p=0;p<nl;p++)for(int q=p+1;q<nl;q++)if(lev[q]<lev[p]){double t=lev[p];lev[p]=lev[q];lev[q]=t;}
  double prev=0;
  for(int l=0;l<nl;l++){double amt=0;int el[3],ne=0,me=0;for(int j=0;j<P;j++){double u=fmin(x->c[j],lev[l])-prev;if(u>0)amt+=u;if(!x->fold[j]&&x->c[j]>=lev[l]-1e-9){el[ne++]=j;if(j==i)me=1;}}
    if(l==nl-1)for(int j=0;j<P;j++)if(x->fold[j]&&x->c[j]>lev[l])amt+=x->c[j]-lev[l];
    prev=lev[l];if(!me)continue;
    if(ne==1){for(int a=0;a<K;a++)out[a]+=amt*Rj[a]*(Rk?Rk[a]:1);}
    else if(ne==2){int j=el[0]==i?el[1]:el[0];int k=-1;for(int q=0;q<P;q++)if(q!=i&&q!=j)k=q;
      float*Ej=sE[j][x->seq[j]],*R=sR[j][x->seq[j]],*Pj=sPL[j][x->seq[j]],*Rf=k>=0?sR[k][x->seq[k]]:0;
      int adj=post&&!x->allin[i]&&!x->allin[j];double kp=adj?KAP*sc:0,ps=adj?(prank(i)>prank(j)?POS:-POS)*sc:0,pw=adj?PLW*sc:0;
      for(int a=0;a<K;a++){double v=(0.5-0.5*(1+kp)+ps+pw*PL[a])*R[a]+(1+kp)*Ej[a]-pw*Pj[a];out[a]+=amt*v*(Rf?Rf[a]:1);}}
    else{int j=o[0],k=o[1];int adj=live==3;double kp=adj?KAP*sc:0,ps=adj?(prank(i)-1)*POS*0.8*sc:0,pw=adj?PLW*sc*0.7:0;
      float*Rj_=sR[j][x->seq[j]],*Rk_=sR[k][x->seq[k]],*pj=sPL[j][x->seq[j]],*pk=sPL[k][x->seq[k]];
      for(int a=0;a<K;a++){double e=0;for(int r=0;r<RK;r++)e+=SG[r][a]*sU[r][j][x->seq[j]][a]*sU[r][k][x->seq[k]][a];
        double v=(1+kp)*e+(1./3-(1+kp)/3+ps+pw*PL[a])*Rj_[a]*Rk_[a]-pw*0.5*(pj[a]*Rk_[a]+pk[a]*Rj_[a]);out[a]+=amt*v;}}
  }
  for(int a=0;a<K;a++)out[a]-=ci*Rj[a]*(Rk?Rk[a]:1);}
static void strat(Node*x,V*s,int avg){for(int a=0;a<K;a++){float t=0;for(int k=0;k<x->na;k++){float r=avg?x->avg[k][a]:x->reg[k][a];if(r<0)r=0;s[k][a]=r;t+=r;}for(int k=0;k<x->na;k++)s[k][a]=t>0?s[k][a]/t:1.f/x->na;}}
static V sig[MAXN][5];
static void reaches(int avg){for(int i=0;i<NN;i++)if(!nd[i].term)strat(&nd[i],sig[i],avg);
  for(int p=0;p<P;p++){for(int a=0;a<K;a++)sr[p][0][a]=1;for(int s=1;s<nseq[p];s++){float*f=sr[p][spar[p][s]],*g=sig[snode[p][s]][sact[p][s]];for(int a=0;a<K;a++)sr[p][s][a]=f[a]*g[a];}
   for(int s=0;s<nseq[p];s++)if(need[p][s]){V t;mv(W,sr[p][s],sR[p][s]);mv(WE,sr[p][s],sE[p][s]);for(int a=0;a<K;a++)t[a]=sr[p][s][a]*PL[a];mv(W,t,sPL[p][s]);if(need3[p][s])for(int r=0;r<RK;r++)mv(WU[r],sr[p][s],sU[r][p][s]);}}}
static void walk(int id,int i,float*out,int mode,float w){Node*x=&nd[id];if(x->term){terminal(id,i,out);return;}
  V ch[5];for(int k=0;k<x->na;k++)walk(x->ch[k],i,ch[k],mode,w);
  if(x->pl!=i){for(int a=0;a<K;a++){float s=0;for(int k=0;k<x->na;k++)s+=ch[k][a];out[a]=s;}return;}
  if(mode==2){for(int a=0;a<K;a++){float m=-1e30;for(int k=0;k<x->na;k++)if(ch[k][a]>m)m=ch[k][a];out[a]=m;}return;}
  for(int a=0;a<K;a++){float s=0;for(int k=0;k<x->na;k++)s+=sig[id][k][a]*ch[k][a];out[a]=s;
    if(mode==0)for(int k=0;k<x->na;k++){float r=x->reg[k][a]+ch[k][a]-s;x->reg[k][a]=r>0?r:0;x->avg[k][a]+=w*sr[i][x->seq[i]][a]*sig[id][k][a];}}}
static const char*AN[]={"fold","call/x","raise","shove","3bet"};
int main(int c,char**v){ // solve n iters out|- s0 s1 s2 ... from stdin lines
  P=atoi(v[1]);int IT=atoi(v[2]);int verbose=atoi(v[3]);if(getenv("KAP"))KAP=atof(getenv("KAP"));if(getenv("POS"))POS=atof(getenv("POS"));if(getenv("PLW"))PLW=atof(getenv("PLW"));
  FILE*f=fopen("tab.bin","rb");if(fread(W,4,K*K,f)&&fread(E,4,K*K,f)&&fread(U,4,RK*K*K,f)&&fread(SG,4,RK*K,f)){}
  double tw=0;for(int i=0;i<K;i++){int a=i/13,b=i%13;cw[i]=a==b?6:a>b?4:12;tw+=cw[i];}for(int i=0;i<K;i++)cw[i]/=tw;
  for(int a=0;a<K;a++)for(int b=0;b<K;b++){WE[a][b]=W[a][b]*E[a][b];for(int r=0;r<RK;r++)WU[r][a][b]=W[a][b]*U[r][a][b];}
  // playability: suited, connected; small mean-zero bonus in pot share
  double m=0;for(int i=0;i<K;i++){int a=i/13,b=i%13;int hi=a>b?a:b,lo=a>b?b:a,g=hi-lo;double p=0;if(a>b)p+=.03;if(g>0&&g<5&&lo>=2)p+=.006*(5-g);if(a==b)p+=.0;PL[i]=p;m+=p*cw[i];}for(int i=0;i<K;i++)PL[i]-=m;
  double s[3];while(scanf("%lf %lf",&s[0],&s[1])==2){if(P==3&&scanf("%lf",&s[2])!=1)break;
    double mx1=0;for(int i=0;i<P;i++){double o=0;for(int j=0;j<P;j++)if(j!=i&&s[j]>o)o=s[j];ST[i]=s[i]<o?s[i]:o;}
    NN=0;for(int i=0;i<P;i++){nseq[i]=1;memset(need[i],0,MAXS);memset(need3[i],P==3,MAXS);}
    double ct[3]={0};int fo[3]={0},al[3]={0},sq[3]={0};int sb=P==2?0:1,bb=P==2?1:2;ct[sb]=fmin(.5,ST[sb]);ct[bb]=fmin(1,ST[bb]);if(ST[sb]<=.5+1e-9)al[sb]=1;if(ST[bb]<=1+1e-9)al[bb]=1;
    build(0,0,P,ct,fo,al,sq,1,0,0,1);
    static V o;for(int t=1;t<=IT;t++){reaches(0);for(int i=0;i<P;i++)walk(0,i,o,0,t);}
    reaches(1);double tot=0,ex=0;V val[3];for(int i=0;i<P;i++){walk(0,i,val[i],1,0);V br;walk(0,i,br,2,0);double x=0,y=0;for(int a=0;a<K;a++){x+=cw[a]*val[i][a];y+=cw[a]*br[a];}tot+=x;ex+=y-x;if(verbose)printf("EV%d %.4f gain %.4f\n",i,x,y-x);}
    if(verbose){printf("nodes %d sum %.4f exploit %.4f\n",NN,tot,ex);
      for(int i=0;i<NN;i++)if(!nd[i].term){double rt=0,fr[5]={0};float*r=sr[nd[i].pl][nd[i].seq[nd[i].pl]];for(int a=0;a<K;a++){rt+=cw[a]*r[a];for(int k=0;k<nd[i].na;k++)fr[k]+=cw[a]*r[a]*sig[i][k][a];}
        // path
        char path[200]="";int q=i;/* find parents */char tmp[200];while(q){int f=0;for(int j=0;j<q&&!f;j++)if(!nd[j].term)for(int k=0;k<nd[j].na;k++)if(nd[j].ch[k]==q){sprintf(tmp,"P%d %s,%s",nd[j].pl,AN[nd[j].act[k]],path);strcpy(path,tmp);q=j;f=1;break;}}
        if(strlen(path)<45){printf("P%d after [%s]:",nd[i].pl,path);for(int k=0;k<nd[i].na;k++)printf(" %s %.0f",AN[nd[i].act[k]],100*fr[k]/rt);printf("\n");}}
      const char*rk="23456789TJQKA";int show[][2]={{12,12},{12,11},{11,12},{5,5},{0,0},{12,0},{0,12},{9,8},{8,9},{5,0},{0,5}};for(int z=0;z<11;z++){int a=show[z][0],b=show[z][1];printf("%c%c%s",rk[a>b?a:b],rk[a>b?b:a],a==b?" ":a>b?"s":"o");for(int i=0;i<P;i++)printf(" %.3f",val[i][a*13+b]);printf("\n");}}
    else{printf("%g %g %g %.5f %.5f",s[0],s[1],P==3?s[2]:0,tot,ex);for(int i=0;i<P;i++)for(int a=0;a<K;a++)printf(" %.4f",val[i][a]);printf("\n");fflush(stdout);}
  }}
