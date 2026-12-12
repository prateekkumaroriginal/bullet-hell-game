uniform sampler2D grain;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPosition;
float cloud(vec2 q) {
  return texture2D(grain,q).r*.5 + texture2D(grain,q*2.1).r*.26
    + texture2D(grain,q*4.2).r*.16 + texture2D(grain,q*8.6).r*.08;
}
void main() {
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(cameraPosition-vPosition);
  float sun = dot(n,normalize(vec3(-.9,.12,.5)));
  float rim = 1.-max(0.,dot(n,eye));
  vec2 p = vUv*vec2(.3,.65);
  p.y += .024*cloud(p*.31) + .006*cloud(p);
  float bands = cloud(vec2(.2,p.y*1.8)) + .35*cloud(p*vec2(.8,3.));
  vec3 surface = mix(vec3(.09,.16,.3),vec3(.78,.83,.91),smoothstep(.32,.99,bands));
  vec3 col = surface*(.038+.78*sqrt(max(0.,sun)));
  col += vec3(.3,.62,1.)*(.058+.98*smoothstep(-.5,.33,sun))*pow(rim,3.);
  col += vec3(.8,.94,1.)*pow(rim,15.)*smoothstep(-.5,.5,sun);
  gl_FragColor = vec4(col,1.);
}
