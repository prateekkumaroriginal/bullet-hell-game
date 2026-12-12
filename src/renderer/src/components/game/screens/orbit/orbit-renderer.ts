import lighting from "./orbit-lighting.glsl?raw";
import { GAME_DESIGN_WIDTH, GAME_DESIGN_HEIGHT } from "@/game/config/game-window-config";
import planetFragment from "./planet.frag?raw";
import rockVertex from "./asteroid.vert?raw";
import { makeOrbitAssets } from "./orbit-assets";
import { CAMERA, ORBIT } from "./orbit-config";

const fullscreenVertex = `#version 300 es
void main(){
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p,0.,1.);
}`;
const rockFragment = `#version 300 es
precision highp float;
in vec3 color;
out vec4 outColor;
void main(){ outColor = vec4(color,1.); }`;

export function createOrbitRenderer(gl: WebGL2RenderingContext) {
  const cleanup: (() => void)[] = [];
  const dispose = () => {
    gl.useProgram(null);
    gl.bindVertexArray(null);
    for (const release of cleanup.splice(0)) release();
  };
  function program(vertex: string, fragment: string) {
    const handle = gl.createProgram();
    if (!handle) throw new Error("WebGL program unavailable");
    cleanup.push(() => gl.deleteProgram(handle));
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment]
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("WebGL shader unavailable");
      gl.shaderSource(shader, source.replace('#include "orbit-lighting.glsl"', lighting));
      gl.compileShader(shader);
      gl.attachShader(handle, shader);
      gl.deleteShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader) ?? "Shader compilation failed");
    }
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(handle) ?? "Shader link failed");
    const uniform = (name: string) => gl.getUniformLocation(handle, name);
    return {
      handle,
      time: uniform("t"),
      size: uniform("size"),
      basis: uniform("basis"),
      eye: uniform("eye"),
      offset: uniform("offset"),
      zoom: uniform("zoom")
    };
  }
  function texture(unit: number) {
    const handle = gl.createTexture();
    if (!handle) throw new Error("WebGL texture unavailable");
    cleanup.push(() => gl.deleteTexture(handle));
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, handle);
  }
  function upload(data: Float32Array<ArrayBuffer>) {
    const handle = gl.createBuffer();
    if (!handle) throw new Error("WebGL buffer unavailable");
    cleanup.push(() => gl.deleteBuffer(handle));
    gl.bindBuffer(gl.ARRAY_BUFFER, handle);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  }
  try {
    const planet = program(fullscreenVertex, planetFragment);
    const debris = program(rockVertex, rockFragment);
    const { noise, sky, rock, orbits } = makeOrbitAssets();
    gl.useProgram(planet.handle);
    texture(0);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      ORBIT.noiseSize,
      ORBIT.noiseSize,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      noise
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(gl.getUniformLocation(planet.handle, "grain"), 0);
    texture(1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sky);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(gl.getUniformLocation(planet.handle, "stars"), 1);

    const vao = gl.createVertexArray();
    if (!vao) throw new Error("WebGL vertex array unavailable");
    cleanup.push(() => gl.deleteVertexArray(vao));
    gl.bindVertexArray(vao);
    upload(rock);
    const xyz = 3,
      vertexSize = xyz * 2,
      orbitSize = 4;
    for (const index of [0, 1]) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(
        index,
        xyz,
        gl.FLOAT,
        false,
        vertexSize * rock.BYTES_PER_ELEMENT,
        index * xyz * rock.BYTES_PER_ELEMENT
      );
    }
    upload(orbits);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, orbitSize, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
    const basis = new Float32Array(9);
    const passes = [planet, debris];
    function draw(t: number, dx: number, dy: number) {
      const { cos, sin } = Math;
      const yaw = CAMERA.yaw * sin(CAMERA.yawRate * t) + CAMERA.yawPointer * dx;
      const tilt =
        CAMERA.tilt + CAMERA.tiltRange * sin(t * CAMERA.tiltRate) + CAMERA.tiltPointer * dy;
      const roll =
        CAMERA.roll + CAMERA.rollRange * sin(t * CAMERA.rollRate) + dy * CAMERA.rollPointer;
      const distance =
        CAMERA.distance + CAMERA.distanceRange * sin(t * CAMERA.distanceRate + CAMERA.phase);
      const sy = sin(yaw),
        cy = cos(yaw),
        st = sin(tilt),
        ct = cos(tilt),
        sr = sin(roll),
        cr = cos(roll);
      // Camera right, up and back vectors, stored as columns for GLSL.
      basis[0] = cy * cr + sy * st * sr;
      basis[1] = -ct * sr;
      basis[2] = -sy * cr + cy * st * sr;
      basis[3] = cy * sr - sy * st * cr;
      basis[4] = ct * cr;
      basis[5] = -sy * sr - cy * st * cr;
      basis[6] = sy * ct;
      basis[7] = st;
      basis[8] = cy * ct;
      const width = gl.drawingBufferWidth,
        height = gl.drawingBufferHeight;
      const x =
        CAMERA.centerX + CAMERA.drift * cos(t * CAMERA.horizontalRate) + dx * CAMERA.pointerX;
      const y =
        CAMERA.centerY + CAMERA.drift * sin(t * CAMERA.verticalRate) + dy * CAMERA.pointerY;
      const aspect = width / height;
      const designAspect = GAME_DESIGN_WIDTH / GAME_DESIGN_HEIGHT;
      const scale = Math.min(1, aspect / designAspect);
      gl.viewport(0, 0, width, height);
      for (const pass of passes) {
        gl.useProgram(pass.handle);
        gl.uniform1f(pass.time, t);
        gl.uniform2f(pass.size, width, height);
        gl.uniform1f(pass.zoom, CAMERA.zoom * scale);
        gl.uniformMatrix3fv(pass.basis, false, basis);
        gl.uniform3f(pass.eye, basis[6] * distance, basis[7] * distance, basis[8] * distance);
        gl.uniform2f(pass.offset, (x * aspect) / designAspect, y);
        if (pass === planet) {
          // The fullscreen pass writes depth for the planet, rings and moons.
          gl.depthFunc(gl.ALWAYS);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else {
          gl.depthFunc(gl.LESS);
          gl.bindVertexArray(vao);
          gl.drawArraysInstanced(
            gl.TRIANGLES,
            0,
            rock.length / vertexSize,
            orbits.length / orbitSize
          );
          gl.bindVertexArray(null);
        }
      }
    }
    return { draw, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
