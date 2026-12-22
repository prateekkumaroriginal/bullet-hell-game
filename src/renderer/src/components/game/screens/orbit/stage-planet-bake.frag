#version 300 es
precision highp float;
// Paints one planet surface into a texture. It runs once, because this much
// noise is far too slow to compute again for every frame.
uniform int layer;
uniform vec2 size;
out vec4 frag;

const float PI = 3.14159265;

float hash(vec3 p) {
  p = fract(p*.3183099+.1)*17.;
  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}

float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(
    mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y),
    f.z);
}

const mat3 TURN = mat3(0.,.8,.6, -.8,.36,-.48, -.6,-.48,.64);

float fbm(vec3 p) {
  float weight = .5, sum = 0.;
  for (int i = 0; i < 9; i++) {
    sum += weight*noise(p);
    p = TURN*p*2.03;
    weight *= .5;
  }
  return sum;
}

float ridges(vec3 p) {
  float weight = .5, sum = 0.;
  for (int i = 0; i < 7; i++) {
    sum += weight*(1.-abs(2.*noise(p)-1.));
    p = TURN*p*2.07;
    weight *= .48;
  }
  return sum;
}

// One size of crater. xyz tilts the light on the walls, w is the depth.
vec4 craters(vec3 p, float scale) {
  p *= scale;
  vec3 cell = floor(p);
  vec4 sum = vec4(0.);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = cell+vec3(x,y,z);
    if (hash(c+3.) <= .35) continue;
    vec3 delta = p-c-vec3(hash(c), hash(c+7.), hash(c+13.));
    float r = length(delta)/(.18+.42*hash(c+31.));
    float wall = smoothstep(.45,.9,r)-smoothstep(.9,1.2,r);
    sum += vec4(normalize(delta)*wall, -.3*(1.-smoothstep(.5,.85,r)));
  }
  return sum;
}

vec3 clouds(vec3 p) {
  float wisps = fbm(p*vec3(2.2,7.,2.2)+1.3*fbm(p*vec3(3.,6.,3.)));
  float streaks = fbm(p*vec3(5.,19.,5.)+2.*wisps);
  float band = noise(vec3(1., p.y*9.+wisps*2., 2.))*.6 + streaks*.7;
  return mix(vec3(.16,.27,.43), vec3(.94,.97,1.), smoothstep(.35,.95,band));
}

vec3 bumps(vec3 p, float scale) {
  p *= scale;
  return vec3(fbm(p), fbm(p+5.), fbm(p+11.))-.5;
}

vec3 rock(vec3 p) {
  float depth = craters(p,2.6).w + .6*craters(p+3.,6.).w + .4*craters(p+9.,13.).w;
  vec3 color = mix(vec3(.17,.16,.17), vec3(.62,.36,.22), smoothstep(.38,.68,fbm(p*3.4)));
  color = mix(color, vec3(.56,.55,.56), .75*smoothstep(.55,.72,fbm(p*5.+4.)));
  return color*(1.+.8*depth);
}

vec3 rockRelief(vec3 p) {
  return craters(p,2.6).xyz*.6 + craters(p+3.,6.).xyz*.4 + craters(p+9.,13.).xyz*.28 + .5*bumps(p,9.);
}

float ringDensity(float r) {
  float a = smoothstep(1.3,1.36,r)*(1.-smoothstep(2.12,2.2,r));
  a *= 1.-.92*smoothstep(1.77,1.785,r)*(1.-smoothstep(1.85,1.865,r));
  a *= .35 + .65*noise(vec3(r*26.,3.,1.)) + .35*(noise(vec3(r*110.,9.,1.))-.5);
  return clamp(a*mix(.4,1.,smoothstep(1.5,1.54,r)), 0., 1.);
}

// The gas around the black hole, unrolled: angle across, distance up.
vec3 gas(vec2 uv) {
  float a = (uv.x-.5)*2.*PI;
  float r = 1.+uv.y*3.5;
  float swirl = a+r*1.3;
  return vec3(
    fbm(vec3(cos(swirl)*r*1.9, sin(swirl)*r*1.9, r*7.)),
    fbm(vec3(r*15., cos(a)*1.5, sin(a)*1.5)),
    fbm(vec3(cos(a)*3., sin(a)*3., (.8+.8*uv.y)*9.)));
}

void main() {
  vec2 uv = gl_FragCoord.xy/size;
  float lon = (uv.x-.5)*2.*PI, lat = (uv.y-.5)*PI;
  vec3 p = vec3(sin(lon)*cos(lat), sin(lat), cos(lon)*cos(lat));
  vec3 value = vec3(0.);
  if (layer == 0) value = clouds(p);
  if (layer == 1) value = rock(p+3.7);
  if (layer == 2) value = rockRelief(p+3.7)/3.+.5;
  if (layer == 3) {
    p += 7.4;
    // The cracks only use the top of the range, so keep more steps there.
    value = vec3(fbm(p*5.), ridges(p*1.9+.5*fbm(p*3.))*2.-1., 0.);
  }
  if (layer == 4) value = 1.1*bumps(p+7.4,7.)/3.+.5;
  if (layer == 5) value = gas(uv);
  if (layer == 6) value = vec3(ringDensity(1.3+.9*uv.x));
  frag = vec4(value,1.);
}
