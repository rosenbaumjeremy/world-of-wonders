// Painted-looking backdrops: raymarched land + lit clouds + water. usage: scene <land> <out.ppm>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static V v(float a,float b,float c){V r={a,b,c};return r;}
static V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);}
static V mm(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);} static V mix(V a,V b,float t){return add(mul(a,1-t),mul(b,t));}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V nrm(V a){return mul(a,1/sqrtf(dot(a,a)));}
static float cl(float x){return x<0?0:x>1?1:x;} static float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
static V hex(int h){return v(((h>>16)&255)/255.f,((h>>8)&255)/255.f,(h&255)/255.f);}
static float R[256][256];
static float vn(float x,float y,float*dx,float*dy){int i=floorf(x),j=floorf(y);x-=i;y-=j;float u=x*x*x*(x*(x*6-15)+10),w=y*y*y*(y*(y*6-15)+10);
 float a=R[i&255][j&255],b=R[(i+1)&255][j&255],c=R[i&255][(j+1)&255],d=R[(i+1)&255][(j+1)&255],k=a-b-c+d;
 if(dx){float du=30*x*x*(x*(x-2)+1),dw=30*y*y*(y*(y-2)+1);*dx=du*(b-a+k*w);*dy=dw*(c-a+k*u);}return a+(b-a)*u+(c-a)*w+k*u*w;}
static float fbm(float x,float y,int o){float s=0,a=.5;while(o--){s+=a*vn(x,y,0,0);a*=.5;float t=1.6f*x+1.2f*y;y=-1.2f*x+1.6f*y+7.3f;x=t+3.1f;}return s;}
static float bil(float x,float y,int o){float s=0,a=.5;while(o--){s+=a*(1-fabsf(2*vn(x,y,0,0)-1));a*=.5;float t=1.6f*x+1.2f*y;y=-1.2f*x+1.6f*y+7.3f;x=t+3.1f;}return s;}
static float ero(float x,float y,int o){float a=0,b=1,dx=0,dy=0;while(o--){float p,q,n=vn(x,y,&p,&q);dx+=p;dy+=q;a+=b*n/(1+dx*dx+dy*dy);b*=.5;float t=1.6f*x+1.2f*y;y=-1.2f*x+1.6f*y;x=t;}return a;}
static float hash(int a,int b){return R[(a*37+b*11)&255][(b*53+a*7+91)&255];}
static int L; static float H,YS; static int CUT; static float C=1.6f,F=900; static V sun,sunc,amb,haze;
static float tree(float x,float z,float*id){ // round/cone canopy
 float g=L==2?.8f:L==3?.5f:.36f,best=0;int ci=floorf(x/g),cj=floorf(z/g);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){int a=ci+i,b=cj+j;float r=hash(a,b),d=fbm(a*.13f+9,b*.13f+4,3);if(d+(r-.5f)*.25f<(L==2?.60f:.52f))continue;float px=(a+.2f+.6f*hash(b,a))*g,pz=(b+.2f+.6f*hash(a+9,b+5))*g,q=hypotf(x-px,z-pz)/(g*(.45f+.25f*r));if(q<1){float h=(L>1||r>.72f?sqrtf(1-q*q)*(L==2?.45f:.85f)*(1+.25f*(vn(x*9/g*.5f,z*9/g*.5f,0,0)-.5f)):(1-q)*2.1f*(1-.18f*(q*4-floorf(q*4))))*g*(.45f+.9f*r);if(h>best){best=h;*id=r;}}}return best;}
static float dune(float x,float z){float w=x*.17f+z*.10f+1.7f*fbm(x*.09f,z*.09f,3),f=w-floorf(w),k=f<.72f?f/.72f:(1-f)/.28f;return k*k*(3-2*k)*(.5f+fbm(x*.09f+3,z*.09f,2));}
static float des(float x,float z){return L==1?ss(-1.5f,4.f,x*(18/(z+8))+1.5f*(fbm(z*.1f,x*.1f,3)-.5f)):0;}
static float ht(float x,float z,int o,int tr,float*tid,float*th){
 float ramp=ss((float[]){30,20,30,26}[L],(float[]){74,58,70,66}[L],z),A=(float[]){25,21,5,23}[L],h=0,d=des(x,z);
 h=ramp*A*powf(ero(x*.062f+11.3f+L*17,z*.062f+5.1f,o)*.78f,1.35f)*(1-.8f*d);
 h+=(fbm(x*.16f+L*9,z*.16f,4)-.45f)*1.5f*ss(6,20,z)*(1-d)+(fbm(x*.9f,z*.9f,4)-.5f)*.12f*(1-d);
 if(d>0)h+=d*(dune(x,z)*2.6f*ss(6,20,z)+.1f);
 if(L==1&&d<1)h+=(1-d)*.35f*bil(x*.35f,z*.35f,4)*ss(4,12,z);
 if(tr){float id=0,t=0;if(z>5&&z<60&&h<3.2f&&L!=1){t=tree(x,z,&id)*ss(5,7,z)*(1-ss(2.4f,3.2f,h));}*tid=id;*th=t;h+=t;}
 return h;}
static V sky(float x,float y){ // unit coords
 static const int S[4][8]={{0x070b24,0x0d1740,0x16307a,0x2f74c9,0x6fc0ea,0xc9ecf5,0xffe9c4,0xffe9c4},{0x061a3d,0x0a2f6b,0x1259a8,0x2f8fd8,0x74c6ee,0xbfe8f6,0xe9f6f5,0xf4f7ee},{0x2a0f2e,0x6b1830,0xa9322c,0xdb5a2c,0xf5913a,0xffc258,0xffe49a,0xfff0b8},{0x240d2c,0x4d1a3e,0x87304c,0xc05458,0xe88568,0xf9b984,0xffdca8,0xffe9c6}};
 static const float P0[8]={-1400,-900,-300,60,300,470,570,700},P1[8]={-2060,-1500,-900,-350,60,330,520,700},*P;P=L?P1:P0;
 if(L==0)y+=((x-400)/900)*((x-400)/900)*90*ss(500,-100,y);
 int i=0;while(i<6&&y>P[i+1])i++;V c=mix(hex(S[L][i]),hex(S[L][i+1]),ss(0,1,cl((y-P[i])/(P[i+1]-P[i]))));return c;}
static V SUNP; // sun disc centre (x,y) and radius
static V stars(float x,float y,V c){float top=L?-2060:-1400,k=ss(L?-900:60,top+300,y);if(k<=0)return c;
 float n=fbm(x*.0022f+5,y*.0022f+L*3,7),m=fbm(x*.004f+n*2,y*.004f+9,6);V a=L==0?hex(0x3a6fe0):L==1?hex(0x2aa7c9):hex(0xd2557a),b=L==0?hex(0xe05a9c):L==1?hex(0x4fe0a8):hex(0xffa35c);
 float band=expf(-powf((x-400+420*sinf((y+900)*.0017f))/420,2));c=add(c,mul(a,k*.55f*band*ss(.42f,.8f,n)));c=add(c,mul(b,k*.5f*band*ss(.5f,.85f,m)*n));c=mul(c,1-.35f*k*band*ss(.55f,.7f,fbm(x*.006f+30,y*.006f,5)));
 if(L==1){for(int q=0;q<6;q++){float w=(y+1560+q*150+(q>2?750:0))+90*sinf(x*.0045f+q*1.7f)+150*(fbm(x*.004f+q*9,2.2f,4)-.5f);float up=w<0?expf(w/170.f):expf(-w/16.f);float ray=.45f+.8f*fbm(x*.045f+q*4,y*.0012f,4);V g=mix(hex(0x3dffb0),hex(0x4aa8ff),cl(-w/260));c=add(c,mul(g,k*.55f*up*ray*ss(-500,100,x)*ss(1500,900,x)));}}
 for(int s=0;s<3;s++){float g=(float[]){13,34,90}[s];int i=floorf(x/g),j=floorf(y/g);float r=hash(i+s*31,j+s*7);if(r>(float[]){.72f,.74f,.8f}[s]){float px=(i+.2f+.6f*hash(j,i+s))*g,py=(j+.2f+.6f*hash(j+7,i+s*3))*g,d=hypotf(x-px,y-py),rr=(float[]){.55f,.95f,1.5f}[s];float br=expf(-d*d/(rr*rr))+(s==2?.25f*expf(-d/6)+.5f*expf(-fabsf(x-px)*.9f-fabsf(y-py)*.09f)+.5f*expf(-fabsf(y-py)*.9f-fabsf(x-px)*.09f):0);c=add(c,mul(mix(hex(0xcfe0ff),hex(0xffe9c8),hash(i,j+3)),k*br*(.5f+r*.6f)));}}
 return c;}
typedef struct{float x,y,w,s;}Cl;
static float cden(float x,float y,const Cl*c,int seed,int o){float u=(x-c->x)/c->w,t=(y-c->y)/(c->w*c->s*1.45f);if(fabsf(u)>1.5f||t<-1.7f||t>.7f)return -1;float bot=t>0?t*2.8f:t;float e=1-u*u-bot*bot*.9f;float n=bil(x*.0135f+seed*7.7f,y*.0135f+seed*3.1f,7);return e*.95f+(n-.60f)*1.9f;}
static const Cl CW[4][26]={
{{-250,330,200,.45},{330,420,120,.4},{980,360,230,.45},{160,250,90,.35},{620,470,130,.35},{-60,480,160,.3},{1180,500,170,.3}},
{{-280,-1700,150,.35},{1050,-1500,170,.35},{330,-1150,120,.4},{-200,-1050,210,.45},{980,-960,230,.45},{420,-760,110,.4},{-350,-620,230,.45},{1120,-520,250,.45},{360,-540,120,.4},{60,-420,100,.35},{720,-330,120,.4},{-260,-160,250,.45},{360,-140,110,.4},{1100,-40,260,.45},{330,110,140,.42},{-160,170,200,.42},{400,330,120,.35},{1000,280,230,.42},{650,330,110,.3},{-420,420,210,.35}},
{{-280,-1050,170,.35},{1050,-960,200,.35},{420,-760,110,.35},{-330,-620,220,.35},{1120,-520,250,.35},{360,-540,130,.33},{700,-330,120,.3},{-260,-160,250,.32},{350,-120,120,.3},{1100,-40,260,.32},{250,120,170,.25},{-160,210,220,.24},{1000,260,240,.24},{700,250,120,.2},{-380,420,240,.18},{560,440,200,.13},{1150,430,220,.16}},
{{-280,-1050,170,.35},{1050,-960,200,.35},{420,-760,110,.38},{-330,-620,220,.4},{1120,-520,250,.4},{360,-540,130,.38},{700,-330,120,.35},{-260,-160,250,.4},{350,-120,120,.36},{1100,-40,260,.4},{330,120,150,.36},{-200,190,220,.36},{1000,230,240,.36},{420,330,120,.25},{-380,380,220,.25},{1180,400,180,.25}}};
static V clouds(float x,float y,V c){V lit=(V[]){hex(0xffffff),hex(0xffffff),hex(0xffd9a0),hex(0xffe2c4)}[L],sh=(V[]){hex(0x7fa6d8),hex(0x7fb0dc),hex(0xa8434a),hex(0xa05a78)}[L];
 for(int i=0;i<26&&CW[L][i].w>0;i++){const Cl*k=&CW[L][i];float d=cden(x,y,k,i+L*5,6);if(d<=0)continue;float a=ss(0,.22f,d);float e=k->w*.05f;float t=sqrtf(cl(d));float dx=sqrtf(cl(cden(x+e,y,k,i+L*5,5)))-sqrtf(cl(cden(x-e,y,k,i+L*5,5))),dy=sqrtf(cl(cden(x,y+e,k,i+L*5,5)))-sqrtf(cl(cden(x,y-e,k,i+L*5,5)));
  V n=nrm(v(-dx*1.5f,-dy*1.5f,.55f));V l=nrm(v(sun.x*1.0f,L==2?.35f:-.8f,.55f));float df=cl(dot(n,l)*.75f+.28f);float hgt=cl(.55f-(y-k->y)/(k->w*k->s)*.55f);V s=sky(x,y);V q=mix(mix(sh,s,.35f),lit,cl(df*.75f+hgt*.38f)*cl(.35f+t));q=add(q,mul(lit,.35f*ss(.25f,0,d)));c=mix(c,q,a*(L?.94f:.9f)*ss(L?-2000:-100,L?-1300:250,y+0));}
 return c;}
static V skyall(float x,float y){V c=sky(x,y);c=stars(x,y,c);float d=hypotf(x-SUNP.x,y-SUNP.y),r=SUNP.z;if(r>0){c=add(c,mul(sunc,.55f*expf(-d/(r*2.6f))+.35f*expf(-d/(r*7))));c=mix(c,hex(0xfffbe6),ss(r+1.5f,r-1.5f,d));
  float a=atan2f(y-SUNP.y,x-SUNP.x);c=add(c,mul(sunc,.10f*ss(.35f,.75f,fbm(a*5+20,1.3f,4))*expf(-d/520)*ss(r,r*3,d)));}
 c=clouds(x,y,c);return c;}
static int march(V d,float*T){float t=2;for(int i=0;i<460&&t<130;i++){float a,b,x=d.x*t,z=d.z*t,y=C+d.y*t;if(y>24&&d.y>=0)return 0;float h=ht(x,z,8,1,&a,&b),e=y-h;if(e<.0011f*t){*T=t;return 1;}t+=fmaxf(.0045f*t,e*.36f);}return 0;}
static V land(V d,float t,float*zout){float x=d.x*t,z=d.z*t,e=.0011f*t+.002f,id,th,a,b;*zout=z;float h=ht(x,z,10,1,&id,&th);
 V n=nrm(v(ht(x-e,z,10,1,&a,&b)-ht(x+e,z,10,1,&a,&b),2*e,ht(x,z-e,10,1,&a,&b)-ht(x,z+e,10,1,&a,&b)));
 float sd=1;for(float s=.05f+.01f*t,i=0;i<34;i++){float y=h+.01f*t+sun.y*s,q=y-ht(x+sun.x*s,z+sun.z*s,5,1,&a,&b);sd=fminf(sd,cl(.5f+q*7/s));if(sd<=0||y>24)break;s+=fmaxf(.05f+.02f*t,q*.5f);}
 float D=des(x,z),hg=h-th,sl=n.y,nn=fbm(x*3,z*3,5),big=fbm(x*.25f,z*.25f,3);V g,rk;
 switch(L){case 0:g=mix(hex(0x3f8f3a),hex(0x9ccc4e),cl(big*1.5f-.2f));rk=hex(0x8a7f86);break;case 1:g=hex(0xc4dcee);rk=hex(0x5a7196);break;case 2:g=mix(hex(0xb8802c),hex(0xf0c04e),cl(big*1.6f-.25f));rk=hex(0xa86a36);break;default:g=mix(hex(0x5a8a34),hex(0xb9b14a),cl(big*1.6f-.3f));rk=hex(0x9a6a58);}
 if(L==2)g=mix(g,hex(0x7fa03c),ss(12,4,z)*.8f);
 g=mul(g,.72f+.56f*nn);V c=mix(mul(rk,.65f+.7f*nn),g,ss(.55f,.8f,sl)*(1-ss(L==1?90:3.2f,L==1?91:5.5f,hg+nn)));
 float sn=(L==0||L==1||L==3)?ss(L==1?.2f:(L==3?6.2f:4.6f),L==1?1.2f:(L==3?7.5f:6),hg+big*1.5f)*ss(.42f,.66f,sl):0;c=mix(c,L==1?hex(0xd6e8f5):hex(0xf6faff),sn*(1-D));
 if(D>0){V s=mix(hex(0xb9652c),hex(0xe39a4c),cl(sl*sl));s=mul(s,.86f+.2f*nn+.07f*sinf((x*9+z*4+4*nn)*3));c=mix(c,s,D*(1-ss(4,7,hg)*.6f));}
 if(th>.015f){V tr=L==2?hex(0x6f8a2e):L==3?mix(hex(0x3f7a36),hex(0x9a9a38),id):mix(hex(0x1f6b3a),hex(0x63ac3f),id);c=mul(tr,.5f+1.1f*cl(th*2.4f)+.3f*(nn-.5f));c=mul(c,.62f+.76f*fbm(x*17,z*17,3));}
 if(z<14&&L!=1&&th<=.015f){float bl=fbm(x*42,z*13,3);c=mul(c,.72f+.6f*bl);}
 float df=cl(dot(n,sun))*sd;V o=mm(c,add(mul(sunc,1.12f*df),add(mul(amb,.42f+.3f*sl),mul(sunc,.12f*cl(-n.x*sun.x-n.z*sun.z)))));
 float f=1-expf(-powf(z*.0125f,1.5f));V hz=mix(haze,sunc,.25f*powf(cl(dot(d,sun)),4));return mix(o,hz,f*.93f);}
static V shade(V d,float ux,float uy,float*z){float t;*z=999;if(uy<H-420)return skyall(ux,uy);if(march(d,&t))return land(d,t,z);return skyall(ux,uy);}
static V deep(float x,float y,float ys,float bot){float k=(y-ys)/(bot-ys);V c=mix(mix(hex(0x35c4cf),hex(0x0f7f9e),ss(0,.45f,k)),hex(0x05304c),ss(.3f,1,k));
 float r=fbm((x+ (y-ys)*.42f)*.013f,3.3f,4)*fbm((x+(y-ys)*.42f)*.05f+4,1.1f,3);c=add(c,mul(hex(0xa8fff0),1.5f*ss(.16f,.42f,r)*expf(-k*2.6f)*.5f));
 float ca=1-fabsf(2*vn(x*.03f+2*fbm(x*.02f,y*.05f,3),y*.11f,0,0)-1);c=add(c,mul(hex(0xbffff2),.35f*powf(ca,9)*expf(-(y-ys)/45)));
 // rock walls and floor, three depths
 for(int i=0;i<3;i++){float f=(float[]){.5f,.75f,1}[i],e=bot-(float[]){150,95,48}[i]+90*(fbm(x*.006f+i*8,i*3.f,5)-.5f);float wall=0;if(L==1){float hw=(float[]){330,300,270}[i]*(1-.35f*ss(ys+150,bot,y))+110*(fbm(i*5.f,y*.012f,5)-.5f);wall=fabsf(x-420)-hw-(1-ss(ys+90,ys+200,y))*900;}
  float in=fmaxf((y-e)/40,L==1?wall/40:-9);if(in>0){float n=bil(x*.02f+i*3,y*.02f,6);float ex=bil((x-3)*.02f+i*3,(y-3)*.02f,6);V rk=mix(hex(0x0b4a66),hex(0x2a8a94),cl(.25f+(n-ex)*5+n*.45f));rk=mul(rk,(1.25f-.7f*k)*(.7f+.4f*f));rk=add(rk,mul(hex(0x8ff0e4),.55f*ss(.22f,0,in)*(1-k*.8f)));c=mix(rk,c,(1-f)*.75f);}}
 for(int s=0;s<2;s++){float g=(float[]){46,90}[s];int i=floorf(x/g),j=floorf(y/g);float rr=hash(i+3,j+s*9);if(rr>.86f){float px=(i+.3f+.4f*hash(j,i))*g,py=(j+.3f+.4f*hash(j+7,i))*g,d=hypotf(x-px,y-py),R1=(2.2f+3*hash(i,j))*(s+1);float ring=expf(-powf((d-R1)/.9f,2))*.55f+(d<R1?.10f:0)+.8f*expf(-powf(hypotf(x-px+R1*.4f,y-py+R1*.4f)/(R1*.22f),2));c=add(c,mul(hex(0xd8fffb),ring*.7f));}}
 return c;}
int main(int ac,char**av){L=atoi(av[1]);srand(7);for(int i=0;i<256;i++)for(int j=0;j<256;j++)R[i][j]=rand()/(float)RAND_MAX;
 float top=L?-3300:-2640,bot=L?1130:1330,P=ac>3?atof(av[3]):1.25f;int w=1800*P,h=(bot-top)*P;H=(float[]){575,560,545,505}[L];YS=(float[]){905,690,985,865}[L];CUT=L<2;float yc=(float[]){942,722,9999,9999}[L];
 sun=nrm((V[]){{-.62f,.5f,-.25f},{-.72f,.40f,-.34f},{-.62f,.42f,.42f},{-.75f,.36f,.25f}}[L]);sunc=(V[]){{1.08f,1.f,.84f},{1.1f,1.02f,.88f},{1.25f,.82f,.42f},{1.2f,.84f,.6f}}[L];amb=(V[]){{.55f,.72f,.95f},{.42f,.62f,.95f},{.95f,.66f,.55f},{.72f,.56f,.68f}}[L];haze=(V[]){hex(0xbfe4f0),hex(0x9fd0ee),hex(0xffcf80),hex(0xf6b890)}[L];
 SUNP=(V[]){{0,0,0},{0,0,0},{400,372,74},{0,0,0}}[L];
 unsigned char*o=malloc(w*(size_t)h*3);
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float x=-500+(i+.5f)/P,y=top+(j+.5f)/P;V c=v(0,0,0);int N=(y>H-420&&y<YS+40)?2:1;for(int a=0;a<N;a++){float xx=x+(N>1?(a-.5f)*.5f/P:0),yy=y+(N>1?(a-.5f)*.6f/P:0);V q;
  float wl=yc+5*sinf(xx*.016f)+3*sinf(xx*.041f+1),sh=YS+26*(fbm(xx*.006f+L*5,2.f,4)-.5f)*2+(L>1?60*sinf((xx-(L==2?-100:300))*.0028f):0);
  if(CUT&&yy>wl){q=deep(xx,yy,wl,bot);q=add(q,mul(hex(0xffffff),.9f*expf(-(yy-wl)/2.2f)+.25f*expf(-(yy-wl)/12)));}
  else if(yy>sh){ // water surface
   float dy=yy-H,z=C*F/dy;float px=(xx-400)/F*z;float rp=fbm(px*3+1,z*9,5)-.5f,r2=fbm(px*11,z*30,3)-.5f;V d=nrm(v((xx-400)/F+rp*.10f,dy/F*.8f+.02f+fabsf(rp)*.22f,1));float zz;float ry=H-(dy*.8f)-rp*150;V rf=ry<H-420?sky(xx,ry):shade(d,xx+rp*60,ry,&zz);V dp=(V[]){hex(0x1a9fb5),hex(0x1c94b8),hex(0x3a8a8a),hex(0x226f8c)}[L];float fr=.25f+.6f*powf(1-cl(dy/650),3);q=mix(mul(dp,.8f+.8f*cl(rp+.5f)*.5f),rf,fr);
   q=add(q,mul(sunc,.5f*ss(.16f,.34f,rp+r2*.5f)*(L==2?.4f+1.6f*expf(-powf((xx-400)/150,2)):.5f)));float fo=yy-sh;float fm=ss(.45f,.62f,fbm(xx*.05f,fo*.09f,4)+.35f*expf(-fo/9));q=mix(q,hex(0xffffff),.85f*fm*expf(-fo/16));q=mix(q,mix(hex(0x7fe0d8),q,.4f),.5f*expf(-fo/40));}
  else{V d=nrm(v((xx-400)/F,-(yy-H)/F,1));float z;q=shade(d,xx,yy,&z);if(yy>sh-16&&z<30){V s=L==1&&xx<430?hex(0xdff2fa):hex(0xf0d9a0);q=mix(q,mul(s,.9f+.2f*fbm(xx*.2f,yy*.4f,3)),ss(sh-16,sh-3,yy)*.9f);}}
  c=add(c,q);}
  c=mul(c,1.f/N);float gr=(hash(i*3+j,j*5+i)-.5f)*.014f;float ch[3]={c.x,c.y,c.z},lum=.3f*c.x+.59f*c.y+.11f*c.z;for(int k=0;k<3;k++){float q=lum+(ch[k]-lum)*1.12f+gr;q=q>.8f?.8f+.2f*(1-expf(-(q-.8f)/.2f)):q;q=cl(q);q=q+(q*q*(3-2*q)-q)*.28f;o[(j*(size_t)w+i)*3+k]=cl(q)*255+.5f;}}
 FILE*f=fopen(av[2],"wb");fprintf(f,"P6\n%d %d\n255\n",w,h);fwrite(o,1,w*(size_t)h*3,f);fclose(f);return 0;}
