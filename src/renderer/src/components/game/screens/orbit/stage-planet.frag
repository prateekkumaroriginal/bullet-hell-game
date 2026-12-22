#version 300 es
precision highp float;
// Draws one planet with a transparent background from the baked textures.
uniform int kind;
uniform vec2 size;
uniform float zoom;
uniform float turn;
uniform vec3 axis;
uniform sampler2D surface;
uniform sampler2D relief;
uniform sampler2D ring;
out vec4 frag;

const int CLOUDS = 0;
const int CRATERS = 1;
const int LAVA = 2;
const int VOID = 3;
const float PI = 3.14159265;
const vec3 LIGHT = vec3(-.727,.505,.465);

vec4 over(vec4 top, vec4 bottom) {
  return top+bottom*(1.-top.a);
}

float ringDensity(float r, float blur) {
  float x = (r-1.3)/.9;
  return x < 0. || x > 1. ? 0. : textureGrad(ring, vec2(x,.5), vec2(blur/.9,0.), vec2(0.)).r;
}

// Reading the angle's slope from its parts avoids a seam where it wraps around.
vec4 polar(vec2 p, float spin, float from, float range) {
  float r = length(p);
  vec2 uv = vec2((atan(p.y,p.x)-spin)/(2.*PI)+.5, (r-from)/range);
  vec2 px = dFdx(p), py = dFdy(p);
  vec2 dx = vec2((p.x*px.y-p.y*px.x)/(r*r*2.*PI), dot(p,px)/(r*range));
  vec2 dy = vec2((p.x*py.y-p.y*py.x)/(r*r*2.*PI), dot(p,py)/(r*range));
  return textureGrad(surface, uv, dx, dy);
}

vec4 blackHole(vec2 p) {
  const vec3 HOT = vec3(1.,.82,.95), WARM = vec3(1.,.16,.62), COOL = vec3(.34,.1,.75);
  float r = length(p);
  vec2 tilted = mat2(.966,-.259,.259,.966)*p;
  vec2 disc = vec2(tilted.x, tilted.y/.2);
  float reach = length(disc);
  // Two layers at different speeds, so the gas keeps changing as it flows.
  float swirl = polar(disc, turn*2.5, 1., 3.5).r;
  float streaks = polar(disc, turn*3.5, 1., 3.5).g;
  float halo = polar(p, turn, .8, .8).b;
  float density = smoothstep(1.02,1.2,reach)*exp(-(reach-1.1)*1.75)*(.35+3.*swirl*streaks);
  float beam = 1.-.6*tilted.x/max(reach,.5);
  float outside = smoothstep(.80,.83,r);
  float glow = density*beam*(tilted.y < 0. ? 1. : outside);
  vec3 gas = mix(mix(COOL,WARM,smoothstep(.05,.45,glow)), HOT, smoothstep(.5,1.35,glow));
  vec3 color = gas*glow*1.7;
  color += mix(WARM,HOT,.35)*1.05*beam*exp(-abs(r-.9)*13.)*(.6+.7*halo)*smoothstep(.81,.87,r);
  color += HOT*1.3*exp(-abs(r-.845)*70.);
  color += COOL*.42*exp(-max(0.,r-.8)*5.)*outside;
  return vec4(min(color,1.), 1.-outside);
}

vec4 globe(vec2 p) {
  vec3 air = kind == CLOUDS ? vec3(.5,.72,1.) : kind == CRATERS ? vec3(.75,.6,.5) : vec3(1.,.3,.07);
  float r = length(p);
  float pixel = 2.*zoom/size.y;
  vec4 color = vec4(0.);

  float glow = exp(-(r-1.)*(kind == LAVA ? 9. : 16.))*smoothstep(-.9,.9,dot(p/max(r,.01),normalize(LIGHT.xy)));
  glow *= kind == CRATERS ? .18 : kind == LAVA ? .6 : .55;
  if (r >= 1.-pixel) color = vec4(air*glow, glow*.8);

  if (r < 1.+pixel) {
    vec3 normal = vec3(p, sqrt(max(0.,1.-r*r)));
    // The planet's own frame: y is the axis it turns around.
    vec3 side = normalize(cross(axis, vec3(0.,0.,1.)));
    mat3 frame = mat3(side, axis, cross(side,axis));
    vec3 local = normalize(normal)*frame;
    float wide = max(.0001, dot(local.xz,local.xz));
    vec2 uv = vec2((atan(local.x,local.z)-turn)/(2.*PI)+.5, asin(clamp(local.y,-1.,1.))/PI+.5);
    vec3 lx = dFdx(local), ly = dFdy(local);
    vec2 dx = vec2((local.z*lx.x-local.x*lx.z)/(wide*2.*PI), lx.y/(sqrt(wide)*PI));
    vec2 dy = vec2((local.z*ly.x-local.x*ly.z)/(wide*2.*PI), ly.y/(sqrt(wide)*PI));
    vec3 paint = textureGrad(surface, uv, dx, dy).rgb;

    float direct = dot(normal,LIGHT);
    float sun = 0.;
    if (kind != CLOUDS) {
      vec3 tilt = (textureGrad(relief, uv, dx, dy).rgb-.5)*3.;
      float c = cos(turn), s = sin(turn);
      tilt = frame*vec3(c*tilt.x+s*tilt.z, tilt.y, c*tilt.z-s*tilt.x);
      sun = 1.6*max(0.,dot(normalize(normal+tilt),LIGHT));
    }
    vec3 body;
    if (kind == CLOUDS) body = paint*(.02+1.15*smoothstep(-.08,.9,direct));
    if (kind == CRATERS) body = paint*(.015+sun*smoothstep(-.1,.25,direct));
    if (kind == LAVA) {
      float heat = paint.g*.5+.5;
      body = mix(vec3(.075,.06,.062), vec3(.26,.19,.17), paint.r)*(.05+sun);
      body += smoothstep(.70,.86,heat)*vec3(1.,.2,.03)*(.55+.6*paint.r);
      body += smoothstep(.79,.93,heat)*vec3(1.,.62,.18)*1.2;
      body += vec3(.9,.16,.02)*.12*smoothstep(.55,.8,heat);
    }
    float rim = pow(1.-normal.z, kind == CLOUDS ? 2.6 : 3.4);
    body += air*rim*(.06+.95*smoothstep(-.15,.6,direct))*(kind == CRATERS ? .35 : kind == LAVA ? .9 : 1.);
    if (kind == CLOUDS) {
      float k = -dot(normal,axis)/dot(LIGHT,axis);
      if (k > 0.) body *= 1.-.75*ringDensity(length(normal+LIGHT*k), pixel);
    }
    color = over(vec4(body,1.)*smoothstep(1.+pixel*.5, 1.-pixel*.5, r), color);
  }

  if (kind == CLOUDS) {
    vec3 point = vec3(p, -dot(p,axis.xy)/axis.z);
    float reach = length(point);
    float a = ringDensity(reach, fwidth(reach));
    float along = dot(point,LIGHT);
    float lit = along < 0. ? smoothstep(.96,1.03,length(point-LIGHT*along)) : 1.;
    vec3 tint = mix(vec3(.5,.62,.8), vec3(1.,.98,.94), a)*(.35+.75*a)*(.08+.92*lit);
    vec4 band = vec4(tint*a,a)*.95;
    color = point.z > 0. ? over(band,color) : over(color,band);
  }
  return color;
}

void main() {
  vec2 p = (gl_FragCoord.xy*2.-size)/size.y*zoom;
  vec4 color = kind == VOID ? blackHole(p) : globe(p);
  vec3 light = pow(clamp(color.rgb,0.,1.), vec3(.9));
  float alpha = max(color.a, max(light.r,max(light.g,light.b)));
  // Fade the glow out before the edge of the picture.
  float inside = length(p) < (kind == VOID ? .8 : 1.) || kind == CLOUDS
    ? 1. : 1.-smoothstep(.72,1.,length(gl_FragCoord.xy*2./size-1.));
  frag = vec4(light,alpha)*inside;
}
