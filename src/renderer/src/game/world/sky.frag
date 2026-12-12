uniform sampler2D stars;
uniform sampler2D grain;
varying vec3 vPosition;
float cloud(vec3 p) {
  vec2 q = p.xy + p.z * vec2(.32, .77);
  return texture2D(grain,q).r*.51 + texture2D(grain,q*2.05).r*.26
    + texture2D(grain,q*4.14).r*.15 + texture2D(grain,q*8.3).r*.08;
}
void main() {
  vec3 d = normalize(vPosition-cameraPosition);
  vec2 uv = vec2(atan(d.y,d.x),asin(d.z)) / 6.283185;
  float fog = cloud(d*.021 + .002*cloud(d*.047));
  float lane = exp(-abs(d.z+.24*d.x-.14*d.y+.42*fog-.22)*5.);
  vec3 tint = mix(vec3(.12,.35,.68),vec3(.68,.25,.31),smoothstep(-.7,.6,d.x));
  vec3 col = vec3(.008,.014,.033) + tint*pow(fog,3.)*(.17+lane*.56);
  col += texture2D(stars,uv*4.).rgb*(.62+.38*lane);
  vec3 sun = normalize(vec3(-.76,.61,.15));
  float r = length(d-sun);
  col += vec3(1.,.76,.52)*(.9*exp(-r*15.) + 3.*exp(-r*100.) + .12*exp(-r*3.));
  gl_FragColor = vec4(col,1.);
}
