#version 300 es
precision highp float;
uniform sampler2D grain;
uniform sampler2D stars;
uniform vec2 size;
uniform float t;
uniform mat3 basis;
uniform vec3 eye;
uniform vec2 offset;
uniform float zoom;
out vec4 frag;
float N(vec2 p){return textureLod(grain,p/float(textureSize(grain,0).x),0.).r;}
float cloud(vec2 p){
 return N(p)*.49+N(p*2.14+13.)*.26+N(p*4.26)*.14+N(p*8.54)*.075+N(p*17.2)*.035;
}
vec2 hit(vec3 o,vec3 d,float r){
 float b=dot(o,d),v=dot(o,o)-b*b,h=r*r-v;
 return vec2(h>0.?-b-sqrt(h):1e3,sqrt(max(v,0.)));
}
vec3 light=normalize(vec3(-.77,.64,-.33));
float bands(float r){
 float f=smoothstep(1.21,1.31,r)*(1.-smoothstep(2.08,2.19,r));
 f*=.45+.55*smoothstep(1.36,1.42,r);
 f*=1.-.94*smoothstep(1.777,1.784,r)*(1.-smoothstep(1.829,1.836,r));
 f*=1.-.88*smoothstep(1.998,2.002,r)*(1.-smoothstep(2.012,2.015,r));
 f*=1.-.53*smoothstep(1.51,1.53,r)*(1.-smoothstep(1.554,1.56,r));
 return f*(.37+.39*N(vec2(r*74.,42.))+.24*N(vec2(r*335.,18.)));
}
float moonNoise(vec3 p){return cloud(p.xy*5.+p.z*4.)*.63+cloud(p.zy*12.-p.x*11.)*.37;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*size)/size.y-offset;
 vec3 ray=normalize(basis*vec3(uv,-zoom));
 vec2 planet=hit(eye,ray,1.);
 vec2 sky=ray.xy/(max(.1,-ray.z)+1.)*1.54;
 vec2 fog=sky*4.+vec2(10.2,13.7);
 float dust=cloud(fog*2.+cloud(fog*5.)*.9);
 float streak=exp(-abs(sky.y-.34*sky.x-.11)*6.);
 vec3 col=vec3(.006,.012,.027)+vec3(.17,.24,.32)*pow(dust,3.)*(.37+streak*2.);
 col+=texture(stars,sky*.69).rgb*(.48+streak*.58);
 vec3 sun=normalize(vec3(-.85,.72,-.25));
 vec3 s=transpose(basis)*sun;
 vec2 glint=uv-normalize(s.xy)*zoom/sqrt(dot(eye,eye)-1.)*1.03;
 float flare=length(glint);

 float depth=planet.x;
 vec3 shade=vec3(.49,.66,.89);
 if(depth<100.){
  vec3 p=normalize(eye+depth*ray);
  float lat=asin(p.y);
  float lon=atan(p.x,p.z);
  vec2 st=vec2(lon*3.-t*(.09+.04*sin(lat*24.)),lat*16.);
  float turbulence=cloud(st*2.+cloud(st*4.)*.71);
  float latitude=lat+.027*(turbulence-.5)+.006*sin(6.*lon+lat*23.+t*.4);
  float stripe=N(vec2(11.,latitude*18.))*.4+N(vec2(1.,latitude*82.))*.28+N(vec2(3.,latitude*256.))*.18+N(vec2(23.,latitude*520.))*.14;
  vec3 albedo=mix(vec3(.18,.26,.38),vec3(.95,.955,.98),smoothstep(.13,.94,stripe+.39*(turbulence-.5)));
  float u=-p.y/light.y;
  float shadow=u>0.?bands(length((p+u*light).xz)):0.;
  float diffuse=max(0.,dot(light,p));
  float rim=pow(1.-max(0.,dot(-ray,p)),2.35);
  col=albedo*(.038+.96*pow(diffuse,.63)*(1.-.9*shadow))+.009*shade;
  col+=shade*rim*(.18+1.4*diffuse);
  col+=.28*shade*pow(max(0.,dot(p,sun)),8.);
 }else{
  float edge=planet.y-1.;
  col+=shade*(.04+.83*exp(-flare*3.5))*(1.1*exp(-edge*130.)+.36*exp(-edge*16.));
 }
 for(int j=0;j<2;j++){
  float k=float(j),a=t*(.105-.041*k)-.83+3.52*k;
  vec3 center=vec3(1.58*sin(a),.68*cos(a*1.6+1.32)-.16,1.63*cos(a));
  float radius=.113-.047*k;
  vec2 m=hit(eye-center,ray,radius);
  if(m.x<depth){
    depth=m.x;vec3 p=normalize(eye+ray*depth-center);
    float n=moonNoise(p);
    vec3 a=normalize(p+.19*vec3(moonNoise(p+vec3(.035,0.,0.))-n,moonNoise(p+vec3(0.,.035,0.))-n,0.)*14.);
    col=vec3(.016,.024,.038)+vec3(.85,.89,.93)*smoothstep(.12,.83,n)*pow(max(0.,dot(a,light)),.73)+shade*.12*pow(1.+dot(ray,p),3.);
  }
 }
 // Intersect the ring plane before compositing the sun glare.
 float plane=-eye.y/ray.y;
 if(plane>0.&&plane<depth){
  vec3 p=eye+plane*ray;
  float r=length(p.xz);
  if(r>1.21&&r<2.19){
   float view=abs(ray.y);
   float a=bands(r);
   float lightPath=max(0.,-dot(p,light));
   float sunlit=smoothstep(.945,1.04,length(p+lightPath*light));
   float scatter=N(vec2(atan(p.x,p.z)*230.-t*19./pow(r,1.5),r*440.));
   float val=(.25+a*.8+scatter*.19)*(.17+.88*sunlit);
   vec3 ring=mix(vec3(.53,.65,.8),vec3(.99,.977,.947),a)*val;
   col=mix(col,ring,1.-exp(-a*.75/max(view,.09)));
   if(a>.35)depth=plane;
  }
 }
 col+=vec3(.72,.86,1.)*(.36*exp(-flare*10.)+1.4*exp(-flare*60.)+.34*exp(-abs(glint.y)*570.-abs(glint.x)*8.))*smoothstep(.948,1.012,planet.y);
 col+=vec3(.8,.9,1.)*exp(-flare*220.)*4.;
 col+=.013*(N(gl_FragCoord.xy)-.5);
 // Match the asteroid projection so depth clipping never stretches a triangle.
 gl_FragDepth=depth>100.?1.:min(1.,.725-.5/max(.01,depth*dot(ray,-basis[2])));
 frag=vec4(col,1.);
}
