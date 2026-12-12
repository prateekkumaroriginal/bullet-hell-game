// Shared by the planet and the instanced rocks. Distances use the equatorial radius.
const vec3 SUN = vec3(-0.79, 0.55, -0.27);
const float POLAR_RADIUS = 0.946;
const float INNER_RING = 1.21;
const float OUTER_RING = 2.19;
const float CLOUD_SPEED = 0.042;
const float RING_SPEED = 0.083;
const float MOON_SPEED = 0.091;
const float OUTER_MOON_RADIUS = 0.091;
const float INNER_MOON_RADIUS = 0.049;
const float OUTER_MOON_ORBIT = 2.36;
const float INNER_MOON_ORBIT = 1.117;
const vec3 POLAR_SCALE = vec3(1., 1. / POLAR_RADIUS, 1.);

float planetLight(vec3 position) {
  vec3 p = position * POLAR_SCALE;
  vec3 light = normalize(SUN * POLAR_SCALE);
  return smoothstep(.973, 1.027, length(p + light * max(0., -dot(p, light))));
}
