import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import gsap from 'gsap';
import { initScrollExperience } from './interaction/scroll.js';
import './style.css';
import { siteConfig } from './config/site.config.js';
import { createBrushedSteelMaterial, createPrecisionPart, createSheetMetalPanel, createStudioEnvironment, createPrecisionGear, createMountingBracket } from './scene/industrial-models.js';
import { applyBrushedSteelShader, createLaserMaterial, createLaserHalo, createLightShaft } from './scene/industrial-shaders.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector('#webgl');
const boot = document.querySelector('#boot');
document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelectorAll('.contact-direct a')[0].href = 'mailto:' + siteConfig.contact.email;
document.querySelectorAll('.contact-direct a')[0].textContent = siteConfig.contact.email;
document.querySelectorAll('.contact-direct a')[1].href = 'tel:' + siteConfig.contact.phoneHref;
document.querySelectorAll('.contact-direct a')[1].textContent = siteConfig.contact.phoneDisplay;

const form = document.querySelector('#leadForm');
const status = document.querySelector('#formStatus');
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  status.textContent = 'Demo only, nothing was sent';
  status.classList.add('success');
  form.reset();
});

let renderer, scene, camera, composer, frame = 0;
const clock = new THREE.Clock();
const world = new THREE.Group();
const animated = { parts: [], sparks: [], logo: null, head: null, sheet: null, gear: null, bracket: null, particles: null, laserMaterial: null, laserHalo: null };
const palette = { lime:0xc5f36b, cyan:0x68d9e8, orange:0xff9c55, steel:0x6d8795, dark:0x182631 };

function box(w,h,d,mat,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;}
function createScene(){
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,alpha:true,powerPreference:'high-performance'});}catch(e){document.documentElement.classList.add('webgl-fallback');boot.classList.add('done');return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.5:2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  scene=new THREE.Scene();scene.environment=createStudioEnvironment(renderer);scene.environmentIntensity=1.15;scene.fog=new THREE.FogExp2(0x090e14,.018);
  camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,180);camera.position.set(0,1.8,12);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xc4e7ef,0x101720,1.45));
  const key=new THREE.DirectionalLight(0xe4f4ff,4.2);key.position.set(-5,9,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.near=.5;key.shadow.camera.far=90;key.shadow.bias=-.00018;scene.add(key);
  const rim=new THREE.PointLight(palette.cyan,55,30);rim.position.set(5,4,-10);scene.add(rim);
  const warm=new THREE.PointLight(palette.orange,58,34);warm.position.set(-5,1,-28);scene.add(warm);scene.add(createLightShaft());
  scene.add(world);
  const steel=applyBrushedSteelShader(createBrushedSteelMaterial()), dark=new THREE.MeshStandardMaterial({color:0x182630,metalness:.82,roughness:.38}), edgeMat=new THREE.MeshStandardMaterial({color:0x9ab2bd,metalness:.9,roughness:.25});
  // Procedural extruded FORGEIQ wordmark: a seven-glyph cut-steel stencil.
  const logo=new THREE.Group();
  const frameMat=new THREE.MeshStandardMaterial({color:palette.lime,metalness:.65,roughness:.22,emissive:palette.lime,emissiveIntensity:.24});
  const hotMat=new THREE.MeshBasicMaterial({color:palette.orange});
  const glyphs=new THREE.Group();
  const stroke=(g,x1,y1,x2,y2)=>{const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);const mesh=box(len,.115,.2,frameMat,(x1+x2)/2,(y1+y2)/2,0);mesh.rotation.z=Math.atan2(dy,dx);g.add(mesh);};
  const ring=(g,x,y,r=.43)=>{const mesh=new THREE.Mesh(new THREE.TorusGeometry(r,.075,10,48),frameMat);mesh.position.set(x,y,0);g.add(mesh);};
  const glyph=(x,draw)=>{const g=new THREE.Group();draw(g);g.position.x=x;glyphs.add(g);};
  glyph(-3.65,g=>{stroke(g,-.42,0,-.42,1.35);stroke(g,-.42,1.3,.43,1.3);stroke(g,-.42,.73,.25,.73);});
  glyph(-2.55,g=>ring(g,0,.67));
  glyph(-1.45,g=>{stroke(g,-.42,0,-.42,1.35);stroke(g,-.42,1.3,.28,1.3);stroke(g,-.42,.73,.25,.73);stroke(g,.25,.73,.4,.98);stroke(g,.4,.98,.25,1.25);stroke(g,.25,.73,.48,0);});
  glyph(-.35,g=>{ring(g,0,.67);stroke(g,.02,.58,.43,.58);stroke(g,.43,.58,.43,.12);});
  glyph(.75,g=>{stroke(g,-.42,0,-.42,1.35);stroke(g,-.42,1.3,.42,1.3);stroke(g,-.42,.68,.3,.68);stroke(g,-.42,0,.42,0);});
  glyph(1.85,g=>{stroke(g,0,0,0,1.35);stroke(g,-.32,1.3,.32,1.3);stroke(g,-.32,0,.32,0);});
  glyph(2.95,g=>{ring(g,0,.67);stroke(g,.12,.2,.55,-.2);});
  logo.add(glyphs);logo.position.set(0,.15,0);logo.scale.setScalar(.92);world.add(logo);animated.logo=logo;
  const laserTrace=box(9,.025,.025,hotMat,-4.5,.1,.3);laserTrace.material.transparent=true;laserTrace.material.opacity=.85;logo.add(laserTrace);animated.laserTrace=laserTrace;
  const railMat=new THREE.MeshStandardMaterial({color:0x354955,metalness:.8,roughness:.4});
  for(let i=0;i<4;i++){const rail=box(7.4,.045,.08,railMat,0,-1.65-i*.15,-8);world.add(rail);}
  // Cutting bed and procedural steel sheet.
  const bed=new THREE.Group();bed.position.z=-13;world.add(bed);
  const base=box(8,.28,5,dark,0,-.75,0);bed.add(base);
  for(let x=-3.6;x<=3.6;x+=.36){const slat=box(.045,.15,4.5,edgeMat,x,-.52,0);bed.add(slat);}
  const sheet=createSheetMetalPanel(steel);sheet.position.y=-.39;bed.add(sheet);animated.sheet=sheet;
  const headGroup=new THREE.Group();headGroup.position.set(-2.8,.55,-1.2);bed.add(headGroup);
  const bridge=box(.65,.18,.55,edgeMat,0,.15,0);headGroup.add(bridge);
  const nozzle=new THREE.Mesh(new THREE.ConeGeometry(.17,.48,8),new THREE.MeshStandardMaterial({color:0x243640,metalness:.8,roughness:.2}));nozzle.position.y=-.18;headGroup.add(nozzle);animated.head=headGroup;
  const laser=new THREE.PointLight(palette.orange,45,4);laser.position.y=-.55;headGroup.add(laser);
  const laserMaterial=createLaserMaterial();const beam=new THREE.Mesh(new THREE.CylinderGeometry(.025,.075,1.22,20,1,true),laserMaterial);beam.position.set(0,-.78,0);headGroup.add(beam);animated.laserMaterial=laserMaterial;const laserHalo=createLaserHalo();laserHalo.position.set(0,-1.36,0);headGroup.add(laserHalo);animated.laserHalo=laserHalo;
  const sparksGeo=new THREE.BufferGeometry(),sparkCount=280,positions=new Float32Array(sparkCount*3),vel=new Float32Array(sparkCount*3);
  for(let i=0;i<sparkCount;i++){positions[i*3]=(Math.random()-.5)*.12;positions[i*3+1]=(Math.random()-.5)*.12;positions[i*3+2]=(Math.random()-.5)*.12;vel[i*3]=(Math.random()-.5)*.018;vel[i*3+1]=Math.random()*.045;vel[i*3+2]=(Math.random()-.5)*.035;}
  sparksGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const sparks=new THREE.Points(sparksGeo,new THREE.PointsMaterial({color:palette.orange,size:.055,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));headGroup.add(sparks);animated.sparks.push({geo:sparksGeo,vel,count:sparkCount});
  // Six precision parts arranged as an exploded service constellation.
  const parts=new THREE.Group();parts.position.set(0,0,-24);world.add(parts);
  for(let i=0;i<6;i++){const part=createPrecisionPart(i,steel);part.position.set((i%3-1)*2.1,((i/3|0)-.5)*1.9,0);part.rotation.z=(i-2.5)*.08;parts.add(part);animated.parts.push(part);}
  // Nesting scene: six parts converge onto a gridded sheet.
  const nest=new THREE.Group();nest.position.set(0,-.1,-36);world.add(nest);
  const nestBase=box(7.2,.12,4.8,dark,0,-.5,0);nest.add(nestBase);
  for(let i=0;i<6;i++){const p=createPrecisionPart(i,edgeMat);p.position.set((i%3-1)*1.65,-.38,((i/3|0)-.5)*1.35);p.rotation.y=(i%2)*.03;nest.add(p);}
  for(let x=-3.3;x<=3.3;x+=.3){const l=box(.012,.01,4.5,railMat,x,-.42,0);nest.add(l);}
  // Method path: part travels through four illuminated measurement gates.
  const method=new THREE.Group();method.position.set(0,0,-49);world.add(method);
  for(let i=0;i<4;i++){const gate=new THREE.Mesh(new THREE.TorusGeometry(1.15,.025,8,64),new THREE.MeshBasicMaterial({color:[palette.lime,palette.cyan,palette.orange,palette.lime][i]}));gate.position.set((i-1.5)*2.15,0,-i*.35);method.add(gate);}
  const traveller=createPrecisionPart(2,steel);traveller.position.set(-3.3,.0,0);method.add(traveller);animated.traveller=traveller;
  // Program: floating proposal slab.
  const program=new THREE.Group();program.position.set(0,0,-63);world.add(program);
  const slab=box(4.4,2.8,.18,dark);program.add(slab);
  const accent=box(3.6,.025,.03,frameMat,0,.92,.12);program.add(accent);
  for(let i=0;i<5;i++){const line=box(2.9-i*.2,.018,.025,edgeMat,-.25,.35-i*.38,.12);program.add(line);}
  // Contact: procedural gear + bracket with GPU particle halo.
  const contact=new THREE.Group();contact.position.set(0,0,-77);world.add(contact);
  const gear=createPrecisionGear(edgeMat);gear.position.set(-2.1,.1,0);contact.add(gear);
  const bracket=createMountingBracket(edgeMat);bracket.position.set(.5,-.65,0);contact.add(bracket);animated.gear=gear;animated.bracket=bracket;
  const pCount=1400,pGeo=new THREE.BufferGeometry(),pPos=new Float32Array(pCount*3),pCol=new Float32Array(pCount*3);
  for(let i=0;i<pCount;i++){const a=Math.random()*Math.PI*2,r=1.8+Math.random()*2.6;pPos[i*3]=Math.cos(a)*r;pPos[i*3+1]=Math.sin(a)*r;pPos[i*3+2]=(Math.random()-.5)*1.4;const c=new THREE.Color(Math.random()>.55?palette.orange:palette.cyan);pCol.set([c.r,c.g,c.b],i*3);}
  pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
  const particleMat=new THREE.PointsMaterial({size:.035,vertexColors:true,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});const particles=new THREE.Points(pGeo,particleMat);contact.add(particles);animated.particles=particles;
  // Floor grid and soft light shafts.
  const grid=new THREE.GridHelper(180,90,0x29404b,0x1b2a34);grid.position.set(0,-2.1,-37);scene.add(grid);
  window.addEventListener('resize',onResize,{passive:true});
  composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.48,.55,.78));composer.addPass(new OutputPass());
  initScrollExperience(camera, { reducedMotion: reduced });
  boot.classList.add('done');
  animate();
}
function onResize(){if(!renderer||!camera)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.25:1.8));renderer.setSize(innerWidth,innerHeight,false);if(composer)composer.setSize(innerWidth,innerHeight);}
function animate(){
  frame=requestAnimationFrame(animate);const elapsed=clock.getElapsedTime();
  if(animated.head){animated.head.position.x=-2.8+((elapsed*.7)%5.6);animated.head.position.z=-1.2+Math.sin(elapsed*1.2)*.7;}
  if(animated.logo){animated.logo.rotation.y=Math.sin(elapsed*.4)*.035;}if(animated.laserTrace){animated.laserTrace.position.x=-4.5+((elapsed*.8)%9);}
  if(animated.gear)animated.gear.rotation.z=elapsed*.08;
  if(animated.particles)animated.particles.rotation.z=-elapsed*.025;if(animated.laserMaterial)animated.laserMaterial.uniforms.uTime.value=elapsed;if(animated.laserHalo){animated.laserHalo.material.opacity=.55+.3*Math.sin(elapsed*16);animated.laserHalo.scale.setScalar(.85+.18*Math.sin(elapsed*11));}
  if(animated.sparks.length){for(const s of animated.sparks){const a=s.geo.attributes.position;for(let i=0;i<s.count;i++){let y=a.array[i*3+1];y+=s.vel[i*3+1];if(y>.9){y=-.15;a.array[i*3]=(Math.random()-.5)*.16;a.array[i*3+2]=(Math.random()-.5)*.16;}a.array[i*3+1]=y;}a.needsUpdate=true;}}
  composer ? composer.render() : renderer.render(scene,camera);
}
if(!reduced){
  document.querySelectorAll('.service').forEach(card=>{card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform=`perspective(900px) rotateY(${x*5}deg) rotateX(${-y*5}deg) translateY(-3px)`;});card.addEventListener('pointerleave',()=>card.style.transform='');});
}
if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)entry.target.classList.add('is-visible');}),{threshold:.18});document.querySelectorAll('.story').forEach(s=>observer.observe(s));}
try{createScene();}catch(error){console.error('ForgeIQ WebGL fallback:',error);document.documentElement.classList.add('webgl-fallback');boot.classList.add('done');}
