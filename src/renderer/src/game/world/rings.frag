uniform sampler2D grain;
varying vec2 vUv;
void main() {
  float r = length(vUv-.5)*2.;
  float grainValue = texture2D(grain,vec2(r*.35,.3)).r;
  float alpha = smoothstep(.6,.7,r)*(1.-smoothstep(.93,1.,r));
  if(abs(r-.82)<.014 || abs(r-.91)<.005) discard;
  gl_FragColor = vec4(vec3(.55,.67,.82)*(.46+grainValue*.54),alpha*(.25+.52*grainValue));
}
