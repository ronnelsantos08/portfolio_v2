import * as THREE from "three";

export type HeadUniforms = {
  uNeckY: { value: number };
  uBlend: { value: number };
  uPivot: { value: THREE.Vector3 };
  uHeadRot: { value: THREE.Matrix3 };
};

// Everything above `uNeckY` rotates by `uHeadRot` around `uPivot`.
export function createHeadUniforms(): HeadUniforms {
  return {
    uNeckY: { value: 0 },
    uBlend: { value: 0.05 },
    uPivot: { value: new THREE.Vector3() },
    uHeadRot: { value: new THREE.Matrix3() },
  };
}

// Patches a material so its vertices (and normals/tangents) follow the head rotation.
// A smoothstep across the neck blends body -> head, so the neck bends instead of tearing.
// Works for both lit (Standard) and unlit (Basic) materials.
export function patchMaterial(mat: THREE.Material, uniforms: HeadUniforms) {
  if (!mat || mat.userData.headRig) return;
  mat.userData.headRig = true;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uNeckY;
uniform float uBlend;
uniform vec3 uPivot;
uniform mat3 uHeadRot;
float headW(float y) { return smoothstep(uNeckY - uBlend, uNeckY + uBlend, y); }`
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
objectNormal = normalize(mix(objectNormal, uHeadRot * objectNormal, headW(position.y)));
#ifdef USE_TANGENT
objectTangent = normalize(mix(objectTangent, uHeadRot * objectTangent, headW(position.y)));
#endif`
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed = mix(transformed, uHeadRot * (transformed - uPivot) + uPivot, headW(position.y));"
      );
  };
  mat.customProgramCacheKey = () => "headrig";
  mat.needsUpdate = true;
}
