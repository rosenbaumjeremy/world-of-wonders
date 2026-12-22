// floating islands: raymarched, straight alpha. usage: isle <land> <variant> <out.raw> <w> <h>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static float R[256][256];
static float cl(float x){return x<0?0:x>1?1:x;} static float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
static float vn(float x,float y){int i=floorf(x),j=floorf(y);x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);float a=R[i&255][j&255],b=R[(i+1)&255][j&255],c=R[i&255][(j+1)&255],d=R[(i+1)&255][(j+1)&255];return a+(b-a)*x+(c-a)*y+(a-b-c+d)*x*y;}
static float n3(float x,float y,float z){float k=floorf(z),f=z-k;f=f*f*(3-2*f);return vn(x+k*37.1f,y+k*17.7f)*(1-f)+vn(x+k*37.1f+37.1f,y+k*17.7f+17.7f)*f;}
static float f3(float x,float y,float z,int o){float s=0,a=.5;while(o--){s+=a*n3(x,y,z);a*=.5;x=x*2.03f+1.7f;y=y*2.01f+9.2f;z=z*2.02f+3.3f;}return s;}
static int L;static float S;
static float top(float x,float z){float r=hypotf(x,z);float h=.045f*(f3(x*3+S,z*3,1,3)-.45f);if(L==0){for(int i=0;i<9;i++){float a=i*2.4f+S,q=.25f+.1f*i*.95f,cx=cosf(a)*q,cz=sinf(a)*q,cr=.07f+.08f*R[i][7],d=hypotf(x-cx,z-cz)/cr;if(d<1.35f)h+=cr*.32f*(d<1?(d*d-1)+.35f*d*d*d:.35f*(1-(d-1)/.35f));}}else h+=.016f*vn(x*46,z*46)+.014f*vn(x*23+5,z*90);return h-.10f*ss(.8f,1.15f,r);}
static float D(float x,float y,float z){float a=atan2f(z,x),r=hypotf(x,z);float R0=1.05f+.16f*(f3(cosf(a)*1.3f+S,sinf(a)*1.3f,3,3)-.45f)*2;float up=y-top(x,z);float dp=cl(-y/1.02f);
 float und=R0*powf(1-dp,.72f)*(1-.12f*dp);float rough=.34f*(f3(x*2.2f+S*3,y*1.5f,z*2.2f,5)-.45f)*ss(0,.22f,-y)+.10f*(1-fabsf(2*f3(x*5+S,y*3.2f,z*5,3)-1))*ss(.05f,.3f,-y);float side=r-und+rough-.06f*ss(.13f,.0f,-y);float bt=-y-1.02f;return fmaxf(fmaxf(up,side*.62f),bt)*.62f;}
int main(int c,char**v){L=atoi(v[1]);int V=atoi(v[2]),W=atoi(v[4]),HH=atoi(v[5]);S=V*5.3f+L*1.7f;srand(5);for(int i=0;i<256;i++)for(int j=0;j<256;j++)R[i][j]=rand()/(float)RAND_MAX;
 float gr[4][2][3]={{{.42,.45,.62},{.66,.68,.82}},{{.22,.52,.17},{.58,.80,.28}},{{.60,.56,.14},{.90,.80,.30}},{{.36,.50,.16},{.70,.74,.28}}},rk[4][2][3]={{{.20,.21,.36},{.50,.50,.70}},{{.36,.23,.15},{.72,.54,.37}},{{.42,.17,.09},{.82,.44,.22}},{{.36,.20,.18},{.74,.50,.42}}},am[4][3]={{.40,.50,.95},{.50,.68,.92},{.72,.42,.36},{.62,.42,.52}},su[4][3]={{1.1,1.05,1.05},{1.15,1.08,.92},{1.3,.95,.6},{1.25,.95,.72}};
 float sx=-.52f,sy=.50f,sz=-.69f;unsigned char*o=calloc(W*HH,4);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<HH;j++)for(int i=0;i<W;i++){float A=0,C[3]={0};for(int q=0;q<4;q++){float px=(i+.25f+.5f*(q&1)-W*.5f)/(W*.5f)*1.32f,py=.42f-(j+.25f+.5f*(q>>1))/(W*.5f)*1.32f;
  // orthographic, tilted down
  float t=-3,ca=.955f,sa=.296f;float ox=px,oy=py*ca,oz=py*sa;float dx=0,dy=-sa,dz=ca;int hit=0;for(int k=0;k<150&&t<3;k++){float d=D(ox+dx*t,oy+dy*t,oz+dz*t);if(d<.0016f){hit=1;break;}t+=d;}
  if(!hit)continue;float x=ox,y=oy+dy*t,z=oz+dz*t,e=.004f,nx=D(x+e,y,z)-D(x-e,y,z),ny=D(x,y+e,z)-D(x,y-e,z),nz=D(x,y,z+e)-D(x,y,z-e),l=1/sqrtf(nx*nx+ny*ny+nz*nz);nx*=l;ny*=l;nz*=l;
  float sh=1;for(float s=.02f;s<1.6f;){float d=D(x+sx*s,y+sy*s,z+sz*s);sh=fminf(sh,cl(d*14/s));if(d<.001f)break;s+=fmaxf(d,.01f);}float ao=1;for(int k=1;k<5;k++){float s=.05f*k;ao-=(s-D(x+nx*s,y+ny*s,z+nz*s)/.62f)*.9f/k;}ao=cl(ao);
  float g=ss(-.10f-.09f*vn(atan2f(z,x)*9,S),-.05f-.07f*vn(atan2f(z,x)*9,S),y),n=f3(x*9,y*22,z*9,4),m=f3(x*3+7,y*3,z*3,3);float df=cl(nx*sx+ny*sy+nz*sz)*sh,rim=powf(1-cl(-nz*ca+ny*sa),3);
  A+=1;for(int k=0;k<3;k++){float a=gr[L][0][k]+(gr[L][1][k]-gr[L][0][k])*cl(m*1.9f-.42f),b=rk[L][0][k]+(rk[L][1][k]-rk[L][0][k])*cl(n*2.1f-.5f);float al=b+(a-b)*g;if(g<.5f)al*=1.15f-.35f*cl(-y);else al*=.8f+.45f*vn(x*70,z*70);float col=al*(su[L][k]*df*1.12f+am[L][k]*(.35f+.65f*ao)*(.62f+.10f*ny)+.10f*rim*am[L][k]*3*ao);C[k]+=cl(col);}
  if(L&&g>.6f){float f=vn(x*33+S,z*33+9);if(f>.93f){int h=(int)(x*33+z*70);float fc[3][3]={{1,1,1},{1,.82f,.25f},{1,.45f,.6f}};for(int k=0;k<3;k++)C[k]+=(fc[(h%3+3)%3][k]*(.5f+.6f*df)-C[k]/A)*.8f;}}
 }if(A>0){unsigned char*p=o+(j*W+i)*4;for(int k=0;k<3;k++)p[2-k]=cl(C[k]/A)*255;p[3]=A/4*255;}}
 FILE*f=fopen(v[3],"wb");fwrite(o,4,W*HH,f);fclose(f);return 0;}
