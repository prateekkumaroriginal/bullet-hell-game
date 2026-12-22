import bakeFragment from "./stage-planet-bake.frag?raw";
import {
  PLANET,
  PLANET_LOOKS,
  PLANET_SURFACES,
  type PlanetSurface,
  RING_TEXTURE
} from "@/game/config/stage-planet-config";
import viewFragment from "./stage-planet.frag?raw";

const fullscreenVertex = `#version 300 es
void main(){
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p,0.,1.);
}`;

type Texture = typeof RING_TEXTURE;
type Look = { surface: WebGLTexture; relief: WebGLTexture };

/**
 * Paints the planet surfaces into textures once, then draws turning planets
 * from them. Call `prepare` once per frame until it returns true.
 */
export function createStagePlanetRenderer(gl: WebGL2RenderingContext) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const sharper = gl.getExtension("EXT_texture_filter_anisotropic");
  const view = link(viewFragment);
  const bake = link(bakeFragment);
  const looks = new Map<PlanetSurface, Look>();
  let work: Generator<void, void> | null = paint();

  // Linking continues in the background. Asking for its result would wait.
  function link(fragment: string) {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, fullscreenVertex],
      [gl.FRAGMENT_SHADER, fragment]
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("WebGL shader unavailable");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    return program;
  }

  function* linked(program: WebGLProgram) {
    while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) yield;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) || "Planet shader failed");
    return (name: string) => gl.getUniformLocation(program, name);
  }

  function* paint(): Generator<void, void> {
    const bakeUniform = yield* linked(bake);
    const viewUniform = yield* linked(view);
    const target = gl.createFramebuffer();

    function* texture({ layer, width, height }: Texture) {
      const handle = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, handle);
      gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(width)), gl.RGBA8, width, height);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (sharper)
        gl.texParameteri(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, PLANET.anisotropy);
      const strips = Math.min(PLANET.strips, height);
      for (let strip = 0; strip < strips; strip++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, handle, 0);
        gl.useProgram(bake);
        gl.uniform1i(bakeUniform("layer"), layer);
        gl.uniform2f(bakeUniform("size"), width, height);
        gl.viewport(0, 0, width, height);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, (strip * height) / strips, width, height / strips);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        yield;
      }
      gl.bindTexture(gl.TEXTURE_2D, handle);
      gl.generateMipmap(gl.TEXTURE_2D);
      return handle;
    }

    const ring = yield* texture(RING_TEXTURE);
    for (const kind of Object.keys(PLANET_LOOKS) as PlanetSurface[]) {
      const look = PLANET_LOOKS[kind];
      const surface = yield* texture(look.surface);
      looks.set(kind, { surface, relief: look.relief ? yield* texture(look.relief) : ring });
    }
    gl.deleteFramebuffer(target);
    gl.deleteProgram(bake);

    gl.useProgram(view);
    ["surface", "relief", "ring"].forEach((name, unit) => gl.uniform1i(viewUniform(name), unit));
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, ring);
    const uniforms = {
      kind: viewUniform("kind"),
      size: viewUniform("size"),
      zoom: viewUniform("zoom"),
      turn: viewUniform("turn"),
      axis: viewUniform("axis")
    };
    draw = (kind, width, height, scale, turn) => {
      const look = looks.get(kind);
      if (!look) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, look.surface);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, look.relief);
      gl.uniform1i(uniforms.kind, PLANET_SURFACES[kind]);
      gl.uniform2f(uniforms.size, width, height);
      gl.uniform1f(uniforms.zoom, scale * (kind === "void" ? PLANET.voidRadius : 1));
      gl.uniform1f(uniforms.turn, turn);
      gl.uniform3fv(uniforms.axis, normalize(PLANET_LOOKS[kind].axis));
      gl.viewport(0, 0, width, height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  let draw = (
    _kind: PlanetSurface,
    _width: number,
    _height: number,
    _scale: number,
    _turn: number
  ): void => {};

  return {
    /** Does a little of the painting. True once planets can be drawn. */
    prepare() {
      if (work?.next().done) work = null;
      return !work;
    },
    /** `scale` is the picture's height divided by the planet's diameter. */
    draw: (...args: Parameters<typeof draw>) => draw(...args)
  };
}

function normalize(vector: readonly number[]) {
  const length = Math.hypot(...vector);
  return vector.map((value) => value / length);
}
