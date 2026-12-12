#version 300 es
#include "orbit-lighting.glsl"
layout(location=0) in vec3 point;
layout(location=1) in vec3 face;
layout(location=2) in vec4 orbit;
uniform mat3 basis;
uniform vec3 eye;
uniform vec2 offset;
uniform float zoom;
uniform vec2 size;
uniform float t;
out vec3 color;
mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 float a=orbit.x+t*RING_SPEED*pow(2.45/orbit.y,1.5);
 vec3 center=vec3(sin(a)*orbit.y,orbit.z,cos(a)*orbit.y);
 vec3 p=point;vec3 n=face;
 mat2 A=spin(orbit.x*27.+t*.37),B=spin(t*.68+orbit.z*76.);
 p.xy=A*p.xy;n.xy=A*n.xy;p.yz=B*p.yz;n.yz=B*n.yz;
 vec3 v=transpose(basis)*(center+p*orbit.w-eye);
 vec2 uv=zoom*v.xy/(-v.z)+offset;
 gl_Position=vec4(uv*vec2(2. * size.y / size.x,2.)*(-v.z),(-v.z)*.45-1.,-v.z);
 float lit=max(0.,dot(n,normalize(SUN)));
 color=vec3(.024,.034,.052)+vec3(.68,.72,.8)*sqrt(lit)*.87*planetLight(center);
}
