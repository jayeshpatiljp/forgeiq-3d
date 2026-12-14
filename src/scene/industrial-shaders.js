import * as THREE from 'three';

export function applyBrushedSteelShader(material) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
       float forgeGrain = sin(vViewPosition.y * 520.0) * 0.012 + sin(vViewPosition.y * 91.0) * 0.018;
       roughnessFactor = clamp(roughnessFactor + forgeGrain, 0.12, 0.82);`
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
       float forgeRim = pow(1.0 - max(dot(normalize(normal), normalize(-vViewPosition)), 0.0), 3.2);
       diffuseColor.rgb += vec3(0.13, 0.25, 0.31) * forgeRim * 0.22;`
    );
  };
  material.customProgramCacheKey = () => 'forgeiq-brushed-steel-v1';
  material.needsUpdate = true;
  return material;
}

export function createLaserMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uHot: { value: new THREE.Color(0xff9c55) },
      uCore: { value: new THREE.Color(0xfff0c2) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uHot;
      uniform vec3 uCore;
      varying vec2 vUv;
      void main() {
        float radial = 1.0 - smoothstep(0.02, 0.5, abs(vUv.x - 0.5));
        float pulse = 0.82 + 0.18 * sin(uTime * 18.0 + vUv.y * 34.0);
        float core = exp(-pow((vUv.x - 0.5) * 34.0, 2.0));
        float flicker = 0.94 + 0.06 * sin(uTime * 47.0);
        vec3 color = mix(uHot, uCore, core);
        float alpha = radial * pulse * flicker * 0.88;
        gl_FragColor = vec4(color * (1.0 + core * 1.8), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

export function createLaserHalo() {
  const material = new THREE.MeshBasicMaterial({
    color: 0xff9c55,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 48), material);
  halo.rotation.x = -Math.PI / 2;
  return halo;
}

export function createLightShaft() {
  const geometry = new THREE.ConeGeometry(0.75, 7.5, 24, 1, true);
  const material = new THREE.MeshBasicMaterial({
    color: 0x68d9e8,
    transparent: true,
    opacity: 0.035,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const shaft = new THREE.Mesh(geometry, material);
  shaft.position.set(4.5, 1.1, -18);
  shaft.rotation.z = Math.PI;
  return shaft;
}
