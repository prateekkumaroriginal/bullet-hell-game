#version 300 es
precision highp float;
#include "orbit-lighting.glsl"
uniform sampler2D grain;
uniform sampler2D stars;
uniform vec2 size;
uniform float t;
uniform mat3 basis;
uniform vec3 eye;
uniform vec2 offset;
uniform float zoom;
out vec4 frag;

const float FAR = 1000.;
const vec3 ICE = vec3(.49, .69, .96);

float noiseAt(vec2 p) {
  return textureLod(grain, p / float(textureSize(grain, 0).x), 0.).r;
}

float cloud(vec2 p) {
  return noiseAt(p)*.49 + noiseAt(p*2.14+13.)*.26 + noiseAt(p*4.26)*.14
       + noiseAt(p*8.54)*.075 + noiseAt(p*17.2)*.035;
}

// Return the front intersection and closest approach, even for a grazing miss.
vec2 hit(vec3 origin, vec3 ray, float radius) {
  float b = dot(origin, ray);
  float d = max(0., dot(origin, origin) - b*b);
  float h = radius*radius - d;
  return vec2(h > 0. ? -b - sqrt(h) : FAR, sqrt(d));
}

float gap(float r, float start, float end, float blur) {
  return smoothstep(start-blur, start+blur, r) * (1.-smoothstep(end-blur, end+blur, r));
}

// The same radial density determines transmitted light and the shadow on the clouds.
float density(float r, float blur) {
  if (r < INNER_RING || r > OUTER_RING) return 0.;
  float a = smoothstep(INNER_RING, 1.37, r) * (1.-smoothstep(2.11, OUTER_RING, r));
  a *= .26 + .74*smoothstep(1.395, 1.42, r);
  a *= 1. - .95*gap(r, 1.78, 1.85, blur);
  a *= 1. - .86*gap(r, 2.007, 2.021, blur);
  a *= 1. - .46*gap(r, 1.52, 1.56, blur);
  float bands = .48 + .32*noiseAt(vec2(r*54., 12.)) + .18*noiseAt(vec2(r*146., 28.));
  float fine = textureLod(grain, vec2(r*1.3, .43), max(0., log2(blur*620.))).r;
  return a * (bands + (fine-.5)*.36);
}

vec3 weather(vec3 p) {
  float lat = asin(clamp(p.y, -1., 1.));
  float longitude = atan(p.x, p.z) - t*CLOUD_SPEED;
  // Advect neighboring jet streams at different speeds. Wrap the storm at the dateline.
  vec2 vortex = vec2(atan(sin(longitude+.46), cos(longitude+.46)), lat-.185);
  vortex.y *= 2.25;
  float radius = length(vortex);
  float swirl = exp(-radius*radius*13.);
  float angle = swirl*2.7;
  vec2 flow = mat2(cos(angle), sin(angle), -sin(angle), cos(angle))*vortex;
  float belt = lat + (flow.y-vortex.y)*.39;
  vec2 uv = vec2(longitude+(flow.x-vortex.x)+.06*sin(lat*19.+t*.27), belt);
  vec2 streams = uv*vec2(8., 29.);
  float eddies = cloud(streams + 1.65*cloud(streams*1.74));
  float wisps = cloud(streams*vec2(3., 4.) + 3.6*eddies);
  float y = belt + .048*(eddies-.5) + .012*(wisps-.5);
  float band = .49*noiseAt(vec2(11., y*15.)) + .28*noiseAt(vec2(1., y*66.))
             + .15*noiseAt(vec2(3., y*165.)) + .08*noiseAt(vec2(23., y*320.));
  float value = band + .44*(eddies-.5) + .35*(wisps-.5) + .075*sin(27.*y);
  value += .15*swirl*cos(radius*66. + 3.*wisps);
  vec3 low = mix(vec3(.21,.30,.42), vec3(.47,.405,.355), .36+.28*sin(y*16.));
  return mix(low, vec3(.99,.975,.94), smoothstep(.13,.92,value));
}

vec3 moonSurface(vec3 normal, vec3 center, vec3 light) {
  vec3 p = normal + .25*normalize(center);
  vec2 uv = p.xy*11. + p.z*4.;
  float rock = cloud(uv) + .38*cloud(uv*4.);
  vec2 slope = vec2(cloud(uv+vec2(.09,0.)), cloud(uv+vec2(0.,.09))) - cloud(uv);
  // Crater bowls have inward sloping walls and a narrow raised lip.
  vec2 cell = floor(uv);
  vec2 delta = fract(uv)-.5 + .22*(vec2(noiseAt(cell),noiseAt(cell+19.))-.5);
  float r = length(delta) / (.14+.22*noiseAt(cell+31.));
  float wall = smoothstep(.46, .91, r) - smoothstep(.91, 1.18, r);
  vec3 n = normalize(normal + vec3(slope*2.4-delta*wall*1.65, 0.));
  float direct = max(0., dot(n, light)) * smoothstep(-.14,.18,dot(normal,light));
  float reflected = max(0., dot(normal, -normalize(center)));
  return vec3(.012,.017,.026) + ICE*.092*reflected
       + vec3(.92,.9,.87)*rock*sqrt(direct*planetLight(center))*(.86+.23*wall);
}

void main() {
  vec2 uv = (gl_FragCoord.xy-.5*size)/size.y-offset;
  vec3 ray = normalize(basis*vec3(uv,-zoom));
  vec3 light = normalize(SUN);
  vec3 scaledRay = ray*POLAR_SCALE;
  vec2 planet = hit(eye*POLAR_SCALE, normalize(scaledRay), 1.);
  float depth = planet.x/length(scaledRay);
  vec2 sky = ray.xy/(max(.1,-ray.z)+1.)*1.54;
  vec2 sunDir = normalize((transpose(basis)*light).xy);
  float limb = zoom/sqrt(dot(eye,eye)-1.);
  vec2 glint = uv - sunDir*limb*(.99+.045*sin(t*.22));
  float flare = length(glint);
  vec3 col;
  if (depth < FAR*.5) {
    vec3 p = eye + depth*ray;
    vec3 normal = normalize(p*POLAR_SCALE*POLAR_SCALE);
    float reflected = max(0., dot(normal,light));
    float shadowRadius = length((p-light*p.y/light.y).xz);
    float shadow = p.y < 0. ? density(shadowRadius,.016) : 0.;
    float rim = 1.-max(0., dot(normal,-ray));
    float twilight = smoothstep(-.18,.22,dot(normal,light));
    vec3 albedo = weather(normalize(p*POLAR_SCALE));
    col = albedo*(.023 + .91*sqrt(reflected)*exp(-1.85*shadow));
    col += ICE*(.008+.092*twilight+.23*pow(rim,2.))*exp(-.77*shadow);
    col += ICE*pow(rim,5.)*(.04+.88*twilight);
  } else {
    vec2 fog = sky*4.+vec2(10.2,13.7);
    float dust = cloud(fog*2.+cloud(fog*5.)*.9);
    float streak = exp(-abs(sky.y-.34*sky.x-.11)*6.);
    col = vec3(.005,.009,.021)+vec3(.17,.24,.32)*pow(dust,3.)*(.32+streak*1.85);
    col += textureLod(stars,sky*.69,max(0.,log2(1100./size.y))).rgb*(.46+.53*streak);
    float edge = max(0.,planet.y-1.);
    col += ICE*(.014+.83*exp(-flare*3.5))*(1.1*exp(-edge*130.)+.36*exp(-edge*16.));
  }

  for(int j=0;j<2;j++) {
    float a = j==0 ? t*MOON_SPEED-.45 : t*MOON_SPEED*2.4+2.69;
    float inclination = j==0 ? .14 : -.26;
    float orbit = j==0 ? OUTER_MOON_ORBIT : INNER_MOON_ORBIT;
    float radius = j==0 ? OUTER_MOON_RADIUS : INNER_MOON_RADIUS;
    vec3 center = orbit*vec3(sin(a), cos(a)*sin(inclination), cos(a)*cos(inclination));
    vec2 moon = hit(eye-center,ray,radius);
    if(moon.x<depth) {
      depth=moon.x;
      col=moonSurface(normalize(eye+ray*depth-center),center,light);
    }
  }

  float plane = -eye.y/min(ray.y,-.0001);
  vec3 ringPoint = eye+plane*ray;
  float r = length(ringPoint.xz);
  float footprint = clamp(fwidth(r),.001,.04);
  if(plane<depth && r>INNER_RING && r<OUTER_RING) {
    float a = density(r,footprint);
    float opacity = 1.-exp(-a*.91/max(abs(ray.y),.06));
    float scatter = noiseAt(vec2(atan(ringPoint.x,ringPoint.z)*227.-t*19./pow(r,1.5),r*426.));
    float brightness = (.28+.66*a+.09*scatter)*(.074+.926*planetLight(ringPoint));
    vec3 ring = mix(vec3(.51,.63,.79),vec3(1.,.976,.931),a)*brightness;
    col = mix(col,ring,opacity);
    if(a>.35)depth=plane;
  }

  float visible = smoothstep(.965,1.02,planet.y);
  col += vec3(.79,.88,1.)*visible*(.32*exp(-flare*11.)+1.9*exp(-flare*68.)
       + .22*exp(-abs(glint.y)*630.-abs(glint.x)*9.));
  col += .009*(noiseAt(gl_FragCoord.xy)-.5);
  // Match the asteroid projection so depth clipping never stretches a triangle.
  gl_FragDepth = depth>FAR*.5 ? 1. : min(1.,.725-.5/max(.01,depth*dot(ray,-basis[2])));
  frag=vec4(col,1.);
}
