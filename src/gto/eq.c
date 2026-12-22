// equity tables: 169x169 two-way, 169^3 three-way (sampled)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
static uint64_t s0,s1; static inline uint64_t rn(){uint64_t a=s0,b=s1;s0=b;a^=a<<23;s1=a^b^(a>>17)^(b>>26);return s1+b;}
static inline uint32_t rr(uint32_t n){return ((rn()>>32)*n)>>32;}
static int top5[8192],strt[8192],top1[8192],top3[8192],top2[8192];
static void init(){for(int m=0;m<8192;m++){int c=0,r=0,k;int t[5]={0};for(k=12;k>=0&&c<5;k--)if(m>>k&1)t[c++]=k+1;top1[m]=t[0];top2[m]=t[0]*16+t[1];top3[m]=t[0]*256+t[1]*16+t[2];top5[m]=(((t[0]*16+t[1])*16+t[2])*16+t[3])*16+t[4];strt[m]=0;for(int h=12;h>=4;h--)if(((m>>(h-4))&31)==31){strt[m]=h+1;break;}if(!strt[m]&&(m&0x100f)==0x100f)strt[m]=4;}}
static inline int ev(const int*sm,const uint8_t*cnt){ // suit masks, rank counts
  int mask=sm[0]|sm[1]|sm[2]|sm[3];
  for(int s=0;s<4;s++)if(__builtin_popcount(sm[s])>=5){if(strt[sm[s]])return 8<<20|strt[sm[s]];return 5<<20|top5[sm[s]];}
  int a=sm[0],b=sm[1],c=sm[2],d=sm[3];
  int q=a&b&c&d; if(q)return 7<<20|top1[q]<<4|top1[mask&~(1<<(top1[q]-1))];
  int two=(a&b)|(a&c)|(a&d)|(b&c)|(b&d)|(c&d), tr=(a&b&c)|(a&b&d)|(a&c&d)|(b&c&d);
  if(tr){int t=top1[tr];int r=two&~(1<<(t-1));if(r)return 6<<20|t<<4|top1[r];if(strt[mask])return 4<<20|strt[mask];return 3<<20|t<<8|top2[mask&~(1<<(t-1))];}
  if(strt[mask])return 4<<20|strt[mask];
  if(two){int p=top1[two];int r=two&~(1<<(p-1));if(r){int p2=top1[r];return 2<<20|p<<8|p2<<4|top1[mask&~(1<<(p-1))&~(1<<(p2-1))];}return 1<<20|p<<12|top3[mask&~(1<<(p-1))];}
  return top5[mask];}
static inline int cls(int x,int y){int a=x>>2,b=y>>2;if(a<b){int t=a;a=b;b=t;}if(a==b)return a*13+a;return (x&3)==(y&3)?a*13+b:b*13+a;} // suited: hi*13+lo, off: lo*13+hi
int main(int c,char**v){init();int seed=atoi(v[1]);int NB=atoi(v[2]);long NT=atol(v[3]);s0=seed*0x9E3779B97F4A7C15ull+1;s1=seed*7919+3;for(int i=0;i<20;i++)rn();
 static double S[169][169],N[169][169];static float T[169][169][169];static float C[169][169][169];
 static int sc[1326],cl[1326],h1[1326],h2[1326];int sm[4];
 for(int b=0;b<NB;b++){int bd[5];uint64_t u=0;for(int i=0;i<5;){int x=rr(52);if(u>>x&1)continue;u|=1ull<<x;bd[i++]=x;}int bs[4]={0};for(int i=0;i<5;i++)bs[bd[i]&3]|=1<<(bd[i]>>2);
  int n=0;for(int x=0;x<52;x++)if(!(u>>x&1))for(int y=0;y<x;y++)if(!(u>>y&1)){memcpy(sm,bs,16);sm[x&3]|=1<<(x>>2);sm[y&3]|=1<<(y>>2);sc[n]=ev(sm,0);cl[n]=cls(x,y);h1[n]=x;h2[n]=y;n++;}
  for(int i=0;i<n;i++)for(int j=0;j<i;j++){if(h1[i]==h1[j]||h1[i]==h2[j]||h2[i]==h1[j]||h2[i]==h2[j])continue;double r=sc[i]>sc[j]?1:sc[i]==sc[j]?.5:0;S[cl[i]][cl[j]]+=r;N[cl[i]][cl[j]]++;S[cl[j]][cl[i]]+=1-r;N[cl[j]][cl[i]]++;}}
 for(long t=0;t<NT;t++){int d[11];uint64_t u=0;for(int i=0;i<11;){int x=rr(52);if(u>>x&1)continue;u|=1ull<<x;d[i++]=x;}int bs[4]={0};for(int i=6;i<11;i++)bs[d[i]&3]|=1<<(d[i]>>2);int s[3],k[3];
  for(int p=0;p<3;p++){memcpy(sm,bs,16);sm[d[2*p]&3]|=1<<(d[2*p]>>2);sm[d[2*p+1]&3]|=1<<(d[2*p+1]>>2);s[p]=ev(sm,0);k[p]=cls(d[2*p],d[2*p+1]);}
  int m=s[0]>s[1]?s[0]:s[1];if(s[2]>m)m=s[2];int w=(s[0]==m)+(s[1]==m)+(s[2]==m);
  for(int p=0;p<3;p++){int q=(p+1)%3,r=(p+2)%3;float x=s[p]==m?1.f/w:0;T[k[p]][k[q]][k[r]]+=x;C[k[p]][k[q]][k[r]]++;T[k[p]][k[r]][k[q]]+=x;C[k[p]][k[r]][k[q]]++;}}
 FILE*f=fopen(v[4],"wb");fwrite(S,8,169*169,f);fwrite(N,8,169*169,f);fwrite(T,4,169*169*169,f);fwrite(C,4,169*169*169,f);fclose(f);}
