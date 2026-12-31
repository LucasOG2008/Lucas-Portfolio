// Luz de vitral calculada no shader: cada ponto do salão "olha" para o sol e
// lê a cor do vidro por onde o raio passou. Sem mapa de sombra, nítida e barata.
import * as THREE from 'three';
import { SOL, JAN, FIM, XP } from './medidas.js';
export const U = {
  tVitral: { value: null }, tMarmore: { value: null }, uSol: { value: 2.6 }, uTempo: { value: 0 },
  tReflexo: { value: null }, uMatReflexo: { value: new THREE.Matrix4() }, uTemReflexo: { value: 0 }
};
const f = (n) => Number(n).toFixed(4);
export const GLSL_LUZ = /* glsl */`
uniform sampler2D tVitral; uniform float uSol;
const vec3 SOL = vec3(${SOL.map(f).join(',')});
vec3 luzVitral(vec3 p, vec3 n){
  float ndl = max(dot(n, SOL), 0.0);
  float t = (${f(XP - 0.2)} - p.x) / SOL.x;
  if (t < 0.0 || ndl <= 0.0) return vec3(0.0);
  vec3 q = p + SOL * t;
  if (q.z > 0.0 || q.z < ${f(FIM)}) return vec3(0.0);
  float bz = mod(q.z, 12.0) - 6.0;
  vec2 uv = vec2(bz / ${f(JAN.w)} + 0.5, (q.y - ${f(JAN.y0)}) / ${f(JAN.h)});
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0);
  float oc = 1.0;
  if (p.x < 7.8) {
    vec3 c = p + SOL * ((9.0 - p.x) / SOL.x);
    float d = abs(mod(c.z + 6.0, 12.0) - 6.0);
    oc = smoothstep(1.0, 1.35, d) * step(c.y, 21.0);
  }
  vec3 g = textureLod(tVitral, uv, clamp(t * 0.09, 0.6, 3.2)).rgb;
  return g * oc * ndl * uSol;
}`;
const GLSL_MARM = /* glsl */`
uniform sampler2D tMarmore;
vec3 marmore(vec3 p, vec3 n, float e){
  vec3 w = pow(abs(n), vec3(5.0)); w /= (w.x + w.y + w.z);
  p *= e;
  float gr = 0.55 + 0.47 * texture(tMarmore, vec2(p.x + p.z, p.y + 0.5 * p.x) * 0.23).g;
  return gr * (texture(tMarmore, p.zy).rgb * w.x + texture(tMarmore, p.xz + 0.37).rgb * w.y + texture(tMarmore, p.xy + 0.71).rgb * w.z);
}`;
// opções: escala do mármore (0 = sem), extra (GLSL que altera diffuseColor), luz (0..1)
export function banhar(mat, { marm = 0, extra = '', luz = 1, pos = '', decl = '', unif = {}, vert = null, fim = '', tecido = false } = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, unif);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;' + (vert ? vert.decl : ''));
    if (vert) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', vert.normal).replace('#include <begin_vertex>', vert.pos);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpM = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wpM = instanceMatrix * wpM;
      #endif
      vMundo = (modelMatrix * wpM).xyz;` + pos);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo; uniform float uTempo;\n' + GLSL_LUZ + (marm ? GLSL_MARM : '') + decl)
      .replace('#include <map_fragment>', '#include <map_fragment>\n vec3 nMundo = inverseTransformDirection(normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), viewMatrix);\n'
        + (marm ? `diffuseColor.rgb *= marmore(vMundo, nMundo, ${f(marm)});\n` : '') + extra)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 nLuz = inverseTransformDirection(normal, viewMatrix);
        reflectedLight.directDiffuse += diffuseColor.rgb * luzVitral(vMundo, nLuz) * ${f(luz)};`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (tecido ? 'roughnessFactor = mix(roughnessFactor, 0.36, metalnessFactor);' : ''))
      .replace('#include <opaque_fragment>', fim + '\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => [marm, extra, luz, pos, decl, fim, tecido, vert ? vert.pos + vert.normal : ''].join('|');
  return mat;
}
