import * as THREE from 'three';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './style.css';
import { siteConfig } from './config/site.config.js';

gsap.registerPlugin(ScrollTrigger);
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

let renderer, scene, camera, frame = 0, lenis;
const clock = new THREE.Clock();
const world = new THREE.Group();
const animated = { parts: [], sparks: [], logo: null, head: null, sheet: null, gear: null, bracket: null, particles: null };
const palette = { lime:0xc5f36b, cyan:0x68d9e8, orange:0xff9c55, steel:0x6d8795, dark:0x182631 };

function makeSteelMaterial(){
  return new THREE.ShaderMaterial({
    uniforms:{uTime:{value:0},uTint:{value:new THREE.Color(0x78909c)}},
    vertexShader:`varying vec3 vPos; varying vec3 vNormal; void main(){vPos=position;vNormal=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float uTime;uniform vec3 uTint;varying vec3 vPos;varying vec3 vNormal;void main(){float brush=sin(vPos.x*165.0+sin(vPos.y*8.0)*1.5)*0.035;float bands=sin(vPos.y*2.2+uTime*.15)*.025;vec3 n=normalize(vNormal);float light=.28+.55*max(dot(n,normalize(vec3(-.4,.8,.7))),0.0);float rim=pow(1.0-abs(n.z),2.0)*.25;vec3 col=uTint*(light+brush+bands+rim);gl_FragColor=vec4(col,1.0);}`
  });
}
function box(w,h,d,mat,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;}
function makePart(index,material){
  const group=new THREE.Group();
  const w=1.05+(index%3)*.28,h=.68+((index+1)%3)*.19;
  const shape=new THREE.Shape();shape.moveTo(-w/2,-h/2);shape.lineTo(w/2,-h/2);shape.lineTo(w/2,h*.12);shape.lineTo(w*.18,h/2);shape.lineTo(-w/2,h/2);shape.closePath();
  const hole=new THREE.Path();hole.absellipse(0,0,.12,.12,0,Math.PI*2,true);shape.holes.push(hole);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.018,bevelThickness:.012});
  const mesh=new THREE.Mesh(geo,material);mesh.rotation.x=-Math.PI/2;group.add(mesh);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:0xc5f36b,transparent:true,opacity:.4}));
  edge.rotation.copy(mesh.rotation);group.add(edge);
  return group;
}
function createScene(){
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,alpha:true,powerPreference:'high-performance'});}catch(e){document.documentElement.classList.add('webgl-fallback');boot.classList.add('done');return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.35:1.8));
  renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x090e14,.018);
  camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,180);camera.position.set(0,1.8,12);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xc4e7ef,0x101720,1.45));
  const key=new THREE.DirectionalLight(0xe4f4ff,3.2);key.position.set(-5,9,8);scene.add(key);
  const rim=new THREE.PointLight(palette.cyan,55,30);rim.position.set(5,4,-10);scene.add(rim);
  const warm=new THREE.PointLight(palette.orange,42,28);warm.position.set(-5,1,-28);scene.add(warm);
  scene.add(world);
  const steel=makeSteelMaterial(), dark=new THREE.MeshStandardMaterial({color:0x182630,metalness:.82,roughness:.38}), edgeMat=new THREE.MeshStandardMaterial({color:0x9ab2bd,metalness:.9,roughness:.25});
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
  const sheet=new THREE.Mesh(new THREE.BoxGeometry(6.6,.065,4.1,64,1,40),steel);sheet.position.y=-.39;bed.add(sheet);animated.sheet=sheet;
  const headGroup=new THREE.Group();headGroup.position.set(-2.8,.55,-1.2);bed.add(headGroup);
  const bridge=box(.65,.18,.55,edgeMat,0,.15,0);headGroup.add(bridge);
  const nozzle=new THREE.Mesh(new THREE.ConeGeometry(.17,.48,8),new THREE.MeshStandardMaterial({color:0x243640,metalness:.8,roughness:.2}));nozzle.position.y=-.18;headGroup.add(nozzle);animated.head=headGroup;
  const laser=new THREE.PointLight(palette.orange,45,4);laser.position.y=-.55;headGroup.add(laser);
  const beam=box(.025,.025,2.4,new THREE.MeshBasicMaterial({color:palette.orange}),0,-.48,0);beam.rotation.y=Math.PI/2;headGroup.add(beam);
  const sparksGeo=new THREE.BufferGeometry(),sparkCount=280,positions=new Float32Array(sparkCount*3),vel=new Float32Array(sparkCount*3);
  for(let i=0;i<sparkCount;i++){positions[i*3]=(Math.random()-.5)*.12;positions[i*3+1]=(Math.random()-.5)*.12;positions[i*3+2]=(Math.random()-.5)*.12;vel[i*3]=(Math.random()-.5)*.018;vel[i*3+1]=Math.random()*.045;vel[i*3+2]=(Math.random()-.5)*.035;}
  sparksGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const sparks=new THREE.Points(sparksGeo,new THREE.PointsMaterial({color:palette.orange,size:.055,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));headGroup.add(sparks);animated.sparks.push({geo:sparksGeo,vel,count:sparkCount});
  // Six precision parts arranged as an exploded service constellation.
  const parts=new THREE.Group();parts.position.set(0,0,-24);world.add(parts);
  for(let i=0;i<6;i++){const part=makePart(i,steel);part.position.set((i%3-1)*2.1,((i/3|0)-.5)*1.9,0);part.rotation.z=(i-2.5)*.08;parts.add(part);animated.parts.push(part);}
  // Nesting scene: six parts converge onto a gridded sheet.
  const nest=new THREE.Group();nest.position.set(0,-.1,-36);world.add(nest);
  const nestBase=box(7.2,.12,4.8,dark,0,-.5,0);nest.add(nestBase);
  for(let i=0;i<6;i++){const p=makePart(i,edgeMat);p.position.set((i%3-1)*1.65,-.38,((i/3|0)-.5)*1.35);p.rotation.y=(i%2)*.03;nest.add(p);}
  for(let x=-3.3;x<=3.3;x+=.3){const l=box(.012,.01,4.5,railMat,x,-.42,0);nest.add(l);}
  // Method path: part travels through four illuminated measurement gates.
  const method=new THREE.Group();method.position.set(0,0,-49);world.add(method);
  for(let i=0;i<4;i++){const gate=new THREE.Mesh(new THREE.TorusGeometry(1.15,.025,8,64),new THREE.MeshBasicMaterial({color:[palette.lime,palette.cyan,palette.orange,palette.lime][i]}));gate.position.set((i-1.5)*2.15,0,-i*.35);method.add(gate);}
  const traveller=makePart(2,steel);traveller.position.set(-3.3,.0,0);method.add(traveller);animated.traveller=traveller;
  // Program: floating proposal slab.
  const program=new THREE.Group();program.position.set(0,0,-63);world.add(program);
  const slab=box(4.4,2.8,.18,dark);program.add(slab);
  const accent=box(3.6,.025,.03,frameMat,0,.92,.12);program.add(accent);
  for(let i=0;i<5;i++){const line=box(2.9-i*.2,.018,.025,edgeMat,-.25,.35-i*.38,.12);program.add(line);}
  // Contact: procedural gear + bracket with GPU particle halo.
  const contact=new THREE.Group();contact.position.set(0,0,-77);world.add(contact);
  const gear=new THREE.Mesh(new THREE.TorusGeometry(1.35,.22,14,48),edgeMat);gear.position.set(-2.1,.1,0);contact.add(gear);
  for(let i=0;i<12;i++){const tooth=box(.32,.42,.24,edgeMat,-2.1+Math.cos(i*Math.PI/6)*1.48,.1+Math.sin(i*Math.PI/6)*1.48,0);tooth.rotation.z=i*Math.PI/6;contact.add(tooth);}
  const bracketShape=new THREE.Shape();bracketShape.moveTo(0,0);bracketShape.lineTo(2.1,0);bracketShape.lineTo(2.1,.3);bracketShape.lineTo(.38,.3);bracketShape.lineTo(.38,1.55);bracketShape.lineTo(0,1.55);bracketShape.closePath();
  const bracket=new THREE.Mesh(new THREE.ExtrudeGeometry(bracketShape,{depth:.16,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2}),edgeMat);bracket.position.set(.5,-.65,0);contact.add(bracket);animated.gear=gear;animated.bracket=bracket;
  const pCount=1400,pGeo=new THREE.BufferGeometry(),pPos=new Float32Array(pCount*3),pCol=new Float32Array(pCount*3);
  for(let i=0;i<pCount;i++){const a=Math.random()*Math.PI*2,r=1.8+Math.random()*2.6;pPos[i*3]=Math.cos(a)*r;pPos[i*3+1]=Math.sin(a)*r;pPos[i*3+2]=(Math.random()-.5)*1.4;const c=new THREE.Color(Math.random()>.55?palette.orange:palette.cyan);pCol.set([c.r,c.g,c.b],i*3);}
  pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
  const particleMat=new THREE.PointsMaterial({size:.035,vertexColors:true,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});const particles=new THREE.Points(pGeo,particleMat);contact.add(particles);animated.particles=particles;
  // Floor grid and soft light shafts.
  const grid=new THREE.GridHelper(180,90,0x29404b,0x1b2a34);grid.position.set(0,-2.1,-37);scene.add(grid);
  window.addEventListener('resize',onResize,{passive:true});
  initScroll();
  boot.classList.add('done');
  animate();
}
function onResize(){if(!renderer||!camera)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.25:1.8));renderer.setSize(innerWidth,innerHeight,false);}
function initScroll(){
  if(!reduced){lenis=new Lenis({duration:1.05,smoothWheel:true,touchMultiplier:1.15});lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);}
  const cameraStops=[{z:12,x:0,y:1.8},{z:-8,x:0,y:1.1},{z:-19,x:0,y:1.0},{z:-32,x:0,y:1.4},{z:-45,x:0,y:1.1},{z:-58,x:0,y:1.1},{z:-70,x:0,y:1.2}];
  const timeline=gsap.timeline({scrollTrigger:{trigger:'main',start:'top top',end:'bottom bottom',scrub:reduced?false:1.2}});
  timeline.to(cameraStops.map((_,i)=>({i})),{duration:1,ease:'none',onUpdate(){const p=this.progress()*6,idx=Math.min(5,Math.floor(p)),f=p-idx,a=cameraStops[idx],b=cameraStops[idx+1];camera.position.set(THREE.MathUtils.lerp(a.x,b.x,f),THREE.MathUtils.lerp(a.y,b.y,f),THREE.MathUtils.lerp(a.z,b.z,f));camera.lookAt(0,0,camera.position.z-8);}});
  if(!reduced){
    gsap.fromTo(animated.logo.scale,{x:.25,y:.25,z:.25},{x:1,y:1,z:1,duration:1,scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
    gsap.to(animated.parts.children.map(p=>p.position),{x:(i)=>((i%3)-1)*1.9,y:(i)=>((i/3|0)-.5)*1.7,duration:1,stagger:.05,scrollTrigger:{trigger:'.capability-section',start:'top 75%',end:'bottom 30%',scrub:true}});
    gsap.to(animated.traveller.position,{x:3.2,duration:1,scrollTrigger:{trigger:'.method-section',start:'top 70%',end:'bottom 30%',scrub:true}});
  }
  ScrollTrigger.refresh();
}
function animate(){
  frame=requestAnimationFrame(animate);const elapsed=clock.getElapsedTime();
  if(animated.head){animated.head.position.x=-2.8+((elapsed*.7)%5.6);animated.head.position.z=-1.2+Math.sin(elapsed*1.2)*.7;}
  if(animated.logo){animated.logo.rotation.y=Math.sin(elapsed*.4)*.035;}if(animated.laserTrace){animated.laserTrace.position.x=-4.5+((elapsed*.8)%9);}
  if(animated.gear)animated.gear.rotation.z=elapsed*.08;
  if(animated.particles)animated.particles.rotation.z=-elapsed*.025;
  if(animated.sparks.length){for(const s of animated.sparks){const a=s.geo.attributes.position;for(let i=0;i<s.count;i++){let y=a.array[i*3+1];y+=s.vel[i*3+1];if(y>.9){y=-.15;a.array[i*3]=(Math.random()-.5)*.16;a.array[i*3+2]=(Math.random()-.5)*.16;}a.array[i*3+1]=y;}a.needsUpdate=true;}}
  renderer.render(scene,camera);
}
if(!reduced){
  document.querySelectorAll('.service').forEach(card=>{card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform=`perspective(900px) rotateY(${x*5}deg) rotateX(${-y*5}deg) translateY(-3px)`;});card.addEventListener('pointerleave',()=>card.style.transform='');});
}
if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)entry.target.classList.add('is-visible');}),{threshold:.18});document.querySelectorAll('.story').forEach(s=>observer.observe(s));}
try{createScene();}catch(error){console.error('ForgeIQ WebGL fallback:',error);document.documentElement.classList.add('webgl-fallback');boot.classList.add('done');}
