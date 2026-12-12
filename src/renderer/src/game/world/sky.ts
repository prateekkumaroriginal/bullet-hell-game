import {
  BackSide, BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, Group,
  InstancedMesh, Mesh, MeshPhongMaterial, Object3D, RedFormat, RepeatWrapping,
  RingGeometry, ShaderMaterial, SphereGeometry, DoubleSide, LinearFilter
} from "three";
import { makeOrbitAssets } from "../../components/game/screens/orbit/orbit-assets";
import { ORBIT } from "../../components/game/screens/orbit/orbit-config";
import { CHASE as C } from "../config/chase-config";
import sky from "./sky.frag?raw";
import planet from "./planet.frag?raw";
import rings from "./rings.frag?raw";

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.);
    vPosition = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

export function makeSky() {
  const assets = makeOrbitAssets();
  const noise = new DataTexture(assets.noise, ORBIT.noiseSize, ORBIT.noiseSize, RedFormat);
  noise.magFilter = noise.minFilter = LinearFilter;
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.needsUpdate = true;
  const stars = new CanvasTexture(assets.sky);
  stars.wrapS = stars.wrapT = RepeatWrapping;
  const uniforms = { grain: { value: noise }, stars: { value: stars } };
  const group = new Group();
  const dome = new Mesh(
    new SphereGeometry(C.skyRadius, C.skySegments, C.skySegments),
    new ShaderMaterial({ vertexShader, fragmentShader: sky, uniforms, side: BackSide, depthWrite: false })
  );
  const giant = new Mesh(
    new SphereGeometry(C.planetRadius, C.ringSegments, C.skySegments),
    new ShaderMaterial({ vertexShader, fragmentShader: planet, uniforms })
  );
  giant.position.set(...C.planetPosition);
  giant.rotation.x = Math.PI / 2;
  giant.rotation.y = C.planetTilt;
  const ring = new Mesh(
    new RingGeometry(C.planetRadius * C.ringInner, C.planetRadius * C.ringOuter, C.ringSegments),
    new ShaderMaterial({
      vertexShader, fragmentShader: rings, uniforms, transparent: true, side: DoubleSide, depthWrite: false
    })
  );
  ring.position.copy(giant.position);
  ring.rotation.y = C.planetTilt;
  group.add(dome, giant, ring);

  const geometry = new BufferGeometry();
  const coordinates = new Float32Array(assets.rock.length / 2);
  for (let i = 0; i < coordinates.length; i += 3) {
    coordinates.set(assets.rock.subarray(i * 2, i * 2 + 3), i);
  }
  geometry.setAttribute("position", new BufferAttribute(coordinates, 3));
  geometry.computeVertexNormals();
  const debris = new InstancedMesh(geometry, new MeshPhongMaterial({ color: C.debrisColor }), C.debrisCount);
  const transform = new Object3D();
  let seed: number = ORBIT.seed;
  const random = () => (seed = seed * ORBIT.multiplier % ORBIT.modulus) / ORBIT.modulus;
  for (let i = 0; i < C.debrisCount; i++) {
    const angle = random() * Math.PI * 2;
    const radius = C.debrisRadius + random() * C.debrisSpread;
    transform.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, (random() - 0.5) * C.debrisHeight);
    transform.rotation.set(angle, random() * Math.PI, random() * Math.PI);
    transform.scale.setScalar(1 + random() ** 3 * C.debrisScale);
    transform.updateMatrix();
    debris.setMatrixAt(i, transform.matrix);
  }
  group.add(debris);
  return {
    group,
    debris,
    destroy() {
      for (const mesh of [dome, giant, ring, debris]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      debris.dispose();
      stars.dispose();
      noise.dispose();
    }
  };
}
