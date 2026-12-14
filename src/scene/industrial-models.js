import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function createStudioEnvironment(renderer) {
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  generator.dispose();
  return environment;
}

export function createBrushedSteelMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x8299a5,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.45
  });
}

function roundedRectangle(width, height, radius) {
  const x = -width / 2, y = -height / 2;
  const s = new THREE.Shape();
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function addHole(shape, x, y, radius) {
  const hole = new THREE.Path();
  hole.absellipse(x, y, radius, radius, 0, Math.PI * 2, true);
  shape.holes.push(hole);
}

function addSlot(shape, x, y, width, radius) {
  const half = width / 2;
  const hole = new THREE.Path();
  hole.moveTo(x - half + radius, y - radius);
  hole.lineTo(x + half - radius, y - radius);
  hole.quadraticCurveTo(x + half, y - radius, x + half, y);
  hole.quadraticCurveTo(x + half, y + radius, x + half - radius, y + radius);
  hole.lineTo(x - half + radius, y + radius);
  hole.quadraticCurveTo(x - half, y + radius, x - half, y);
  hole.quadraticCurveTo(x - half, y - radius, x - half + radius, y - radius);
  shape.holes.push(hole);
}

function extrudeMetal(shape, material, depth = 0.12, bevelSize = 0.025) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 20
  });
  geometry.computeVertexNormals();
  const group = new THREE.Group();
  const body = new THREE.Mesh(geometry, material);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 24),
    new THREE.LineBasicMaterial({ color: 0xc5d5dc, transparent: true, opacity: 0.22 })
  );
  group.add(edge);
  return group;
}

export function createPrecisionPart(index, material) {
  const profiles = [
    () => {
      const s = roundedRectangle(1.5, 1.02, 0.11);
      addHole(s, -0.48, -0.31, 0.085); addHole(s, 0.48, -0.31, 0.085);
      addHole(s, -0.48, 0.31, 0.085); addHole(s, 0.48, 0.31, 0.085);
      addSlot(s, 0, 0, 0.48, 0.09); return s;
    },
    () => {
      const s = new THREE.Shape();
      s.moveTo(-0.78,-0.48); s.lineTo(0.78,-0.48); s.lineTo(0.78,-0.18);
      s.lineTo(0.24,-0.18); s.lineTo(0.24,0.48); s.lineTo(-0.78,0.48); s.closePath();
      addHole(s,-0.48,-0.2,0.09); addHole(s,-0.48,0.2,0.09); addHole(s,0.49,-0.33,0.075);
      return s;
    },
    () => {
      const s = roundedRectangle(1.58, 0.94, 0.12);
      addHole(s,-0.53,0,0.095); addHole(s,0.53,0,0.095);
      addSlot(s,0,-0.22,0.42,0.075); addSlot(s,0,0.22,0.42,0.075); return s;
    },
    () => {
      const s = new THREE.Shape();
      s.moveTo(-0.78,-0.46); s.lineTo(0.48,-0.46); s.lineTo(0.78,-0.16);
      s.lineTo(0.78,0.46); s.lineTo(-0.48,0.46); s.lineTo(-0.78,0.16); s.closePath();
      addHole(s,-0.45,-0.18,0.085); addHole(s,0.45,-0.18,0.085); addHole(s,0,0.22,0.085);
      return s;
    },
    () => {
      const s = roundedRectangle(1.36, 1.08, 0.14);
      addHole(s,0,0,0.16); addHole(s,-0.43,-0.34,0.07); addHole(s,0.43,-0.34,0.07);
      addHole(s,-0.43,0.34,0.07); addHole(s,0.43,0.34,0.07); return s;
    },
    () => {
      const s = new THREE.Shape();
      s.moveTo(-0.78,-0.42); s.lineTo(0.78,-0.42); s.lineTo(0.78,0.12);
      s.lineTo(0.42,0.48); s.lineTo(-0.42,0.48); s.lineTo(-0.78,0.12); s.closePath();
      addHole(s,-0.42,-0.16,0.085); addHole(s,0.42,-0.16,0.085); addHole(s,0,0.27,0.085);
      return s;
    }
  ];
  const part = extrudeMetal(profiles[index % profiles.length](), material, 0.11, 0.028);
  part.rotation.x = -Math.PI / 2;
  return part;
}

export function createSheetMetalPanel(material) {
  const panel = roundedRectangle(6.6, 4.1, 0.16);
  for (let x = -2.65; x <= 2.66; x += 1.06) {
    addHole(panel, x, -1.72, 0.055);
    addHole(panel, x, 1.72, 0.055);
  }
  for (let z = -1.15; z <= 1.16; z += 1.15) {
    addSlot(panel, -2.95, z, 0.34, 0.07);
    addSlot(panel, 2.95, z, 0.34, 0.07);
  }
  const assembly = extrudeMetal(panel, material, 0.065, 0.018);
  return assembly;
}

export function createPrecisionGear(material) {
  const teeth = 12, points = [];
  for (let i = 0; i < teeth * 4; i++) {
    const angle = (i / (teeth * 4)) * Math.PI * 2;
    const step = i % 4;
    const radius = step === 0 || step === 3 ? 1.16 : 1.38;
    points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  addHole(shape, 0, 0, 0.38);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    addHole(shape, Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0.075);
  }
  const gear = extrudeMetal(shape, material, 0.22, 0.035);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.12, 48), material);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.2;
  gear.add(hub);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 10, 48), new THREE.MeshStandardMaterial({ color: 0xc5f36b, metalness: 0.7, roughness: 0.22 }));
  collar.position.z = 0.27;
  gear.add(collar);
  return gear;
}

export function createMountingBracket(material) {
  const shape = new THREE.Shape();
  shape.moveTo(0,0); shape.lineTo(2.15,0); shape.lineTo(2.15,0.36);
  shape.lineTo(0.43,0.36); shape.lineTo(0.43,1.62); shape.lineTo(0,1.62); shape.closePath();
  addHole(shape, 0.21, 0.28, 0.075);
  addHole(shape, 1.72, 0.18, 0.075);
  addHole(shape, 0.22, 1.28, 0.075);
  const bracket = extrudeMetal(shape, material, 0.18, 0.035);
  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(0.43,0.36); gussetShape.lineTo(1.05,0.36); gussetShape.lineTo(0.43,0.98); gussetShape.closePath();
  const gusset = extrudeMetal(gussetShape, material, 0.12, 0.018);
  gusset.position.z = 0.03;
  bracket.add(gusset);
  return bracket;
}
