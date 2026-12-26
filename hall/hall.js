import {textile} from './surfaces.js';
import * as THREE from './vendor/three.module.js';
import { readings, mountExhibition, updateCollection, readChapter } from './exhibition.js?v=read15';
import { designGallery } from './hall-design.js?v=read15';
import { mountMasterGallery, placeMasterWorks } from './masters-gallery.js?v=read15';
import { buildCraftWing, craftExit, craftPassage, cutCraftOpening, wingBounds } from './craft-wing.js?v=read15';

const embedded = window.parent !== window && new URLSearchParams(location.search).has('in-game');
if (!embedded) location.replace('../#tour');
const tellWorkshop = data => window.parent.postMessage(data, location.origin);

const el = id => document.getElementById(id);
const stage = el('stage');
const controls = el('controls');
const enter = el('enter');
const stops = el('stops');
const focus = el('focus');
const detail = el('detail');
const status = el('status');
const progress = el('progress');
const loading = el('loading');
const keys = new Set();
const movementKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
const eye = 1.62;
const view = new THREE.Vector3();
const ray = new THREE.Raycaster();
const collisionRay = new THREE.Raycaster();
const collisionOrigin = new THREE.Vector3();
const collisionDirection = new THREE.Vector3();
const center = new THREE.Vector2();
const exhibitList = [];
const solid = [];
const panels = [];
const materialCache = new Map();
const colors = {
  SM_D0001: '#26201e', SM_QT0001: '#8c7461', SM_QT0009: '#907860', SM_QT0033: '#3c3632',
  SM_ZG0003: '#47322a', SM_ZG0004: '#a79170', SM_ZG0005: '#584339', SM_ZG0006: '#49372c',
  SM_ZG0010: '#b39a72', SM_ZG0013: '#d4cab1', SM_ZG0014: '#ae9679', SM_ZG0020: '#a8926d',
  SM_ZB0012: '#4d3e35', SM_ZB0016: '#382b23', SM_XP0020: '#665849',
};
const camera = new THREE.PerspectiveCamera(66, 1, .13, 65);
const inspectionCamera = new THREE.PerspectiveCamera(40, 1, .03, 90);
const scene = new THREE.Scene();
const inspection = new THREE.Scene();
const cameraTarget = new THREE.Vector3();
const {x:exitX,z:exitZ,threshold:exitThreshold}=craftExit;
const exitLeaves=[];
let exitOpened=false, exitAmount=0, exitCrossed=false;
let exitRoute=[];
function addReturnDoor() {
  const oak=new THREE.MeshStandardMaterial({color:'#49312a',roughness:.82});
  const raised=new THREE.MeshStandardMaterial({color:'#684332',roughness:.77});
  const brass=new THREE.MeshStandardMaterial({color:'#bd8d4f',roughness:.53,metalness:.3});
  const attach=(parent,material,position,size)=>{
    const item=new THREE.Mesh(new THREE.BoxGeometry(...size),material);
    item.position.set(...position);parent.add(item);
  };
  for(const side of [-1,1]){
    const hinge=new THREE.Group();
    hinge.position.set(exitX+side*.72,0,exitZ);scene.add(hinge);
    exitLeaves.push({hinge,side});
    attach(hinge,oak,[-side*.35,1.13,0],[.69,2.25,.084]);
    for(const y of [.57,1.60]) attach(hinge,raised,[-side*.35,y,.045],[.51,.80,.035]);
    attach(hinge,brass,[-side*.56,1.15,.061],[.072,.12,.09]);
    attach(scene,oak,[exitX+side*.85,1.14,exitZ],[.25,2.28,.17]);
  }
  attach(scene,oak,[exitX,2.34,exitZ],[1.94,.20,.18]);
}
function nearReturnDoor() {
  return Math.abs(camera.position.x-exitX)<.92&&Math.abs(camera.position.z-exitZ)<1.02;
}
function interact() {
  if(!inspected&&!chapter.open&&!collectionDialog.open&&nearReturnDoor()){
    if(!exitOpened){
      yaw=Math.atan2(camera.position.x-exitX,camera.position.z-exitThreshold);
      pitch=0;applyView();
    }
    exitRoute=[];exitOpened=true;return;
  }
  openInspection();
}
let renderer, level, exhibition, selected, inspected, pointer, yaw, pitch, zoom, orbitYaw, orbitPitch, lastStop;
let savedCollection = {}, activeSlot = null, masterWorks = [], masterCabinets;
const chapter = el('chapter');
const collectionDialog = el('collection');
const collectionButton = el('collectionButton');
const matches = (name, category) => name.startsWith('SM_' + category);
const sourceUrl = (kind, file) => './' + kind + '/' + encodeURIComponent(file);
const legacySignage = name => ['ZB','DT','TS'].some(category => matches(name, category));
const wingMeshes = new Set(['SM_ZG0028','SM_ZG0009','SM_ZG0010','SM_ZG0011','SM_XP0009','SM_XP0010','SM_XP0015','SM_XP0016','SM_XP0019','SM_XP0020','SM_XP0021','SM_XP0022']);

const tour = [
  { title: '展厅入口', from: [3.84, eye, -4.19], to: [3.84, 1.78, 7.58] },
  { title: '中央展柜', from: [3.95, eye, 1.55], to: [2.79, 1.18, .59] },
  { title: '壁龛展柜', from: [6.2, eye, -7.14], to: [7.66, 1.21, -6.8] },
  { title: '婺州窑序厅', from: [3.85, eye, -5.57], to: [3.85, 1.82, -8.54] },
  { title: '婺州窑展墙', from: [-4.17, eye, 1.94], to: [-4.17, 1.78, 4.76] },
  { title: '大师作品厅', from: [3.85, eye, 10.52], to: [3.85, 1.54, 13.26] },
  { title: '我的作品', from: [-4.80, eye, -2.03], to: [-4.80, 1.31, -3.92] },
  { title: '婺州窑工艺厅', from: [10.27, eye, -1.81], to: [14.57, 1.88, -1.26] },
];

function readingZoom(value) {
  camera.zoom = THREE.MathUtils.clamp(value, 1, 3.5);
  camera.updateProjectionMatrix();
}

function chooseStop(index) {
  readingZoom(1);
  closeInspection();
  exitRoute=[];
  const stop = tour[index];
  camera.position.fromArray(stop.from);
  cameraTarget.fromArray(stop.to).sub(camera.position).normalize();
  yaw = Math.atan2(-cameraTarget.x, -cameraTarget.z);
  pitch = Math.asin(cameraTarget.y);
  if (lastStop) lastStop.removeAttribute('aria-current');
  lastStop = stops.children[index];
  lastStop.setAttribute('aria-current', 'true');
  applyView();
}

function applyView() {
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
}

// Rectangular softbox reflections on glaze, independent of gallery navigation.
let glazeEnvironment;
function studioReflection(){
 const W=512,H=256,data=new Uint16Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const u=x/W,v=y/H;
   const strip=(a,b,w,h)=>Math.exp(-Math.pow((u-a)/w,6)-Math.pow((v-b)/h,6));
   const intensity=.027+.07*v+strip(.11,.62,.014,.148)*1.82+strip(.66,.625,.028,.156)*1.45+strip(.43,.83,.23,.026)*1.8+strip(.85,.56,.008,.15)*1.13;
   const k=4*(y*W+x);
   for(const [i,c] of [intensity,intensity*.942,intensity*.835,1].entries())data[k+i]=THREE.DataUtils.toHalfFloat(c);
 }
 const tex=new THREE.DataTexture(data,W,H,THREE.RGBAFormat,THREE.HalfFloatType);
 tex.mapping=THREE.EquirectangularReflectionMapping;tex.needsUpdate=true;
 return tex;
}
function material(section, override, name) {
  const definition = override ?? section;
  const materialName = definition.material ?? '';
  const glass = /glass/i.test(materialName) || (name === 'SM_ZG0008' && !glassFrame(section, override));
  const exhibit = matches(name, 'XP');
  const isFloor = name === 'SM_QT0081' || name === '对象001';
  const suitableTexture = key => key.startsWith('SM_XP') && level.textures[key];
  const textureName = exhibit
    ? definition.textureNames.find(suitableTexture) ?? section.textureNames.find(suitableTexture)
    : null;
  const lime=matches(name,'QT')&&!isFloor;
  const key = [materialName, textureName, glass, exhibit, isFloor,lime].join(':');
  if (materialCache.has(key)) return materialCache.get(key);
  const color = isFloor ? '#403831' : colors[materialName] ?? (exhibit ? '#a38d70' : '#665446');
  let appearance;
  if (glass) {
    appearance = new THREE.MeshStandardMaterial({
      color: '#d6d6c9', transparent: true, opacity: .072, depthWrite: false,
      roughness: .2, metalness: .14, side: THREE.DoubleSide,
    });
  } else if (textureName) {
    const texture = new THREE.TextureLoader().load(sourceUrl('web-textures', textureName + '.jpg'));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = false;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    appearance = new THREE.MeshStandardMaterial({ map: texture, roughness: exhibit ? .29 : .61, side: THREE.DoubleSide });
  } else {
    appearance = new THREE.MeshStandardMaterial({ color, roughness: exhibit ? .31 : .84, side: THREE.DoubleSide });
  }
  if(lime&&!glass){
    appearance.color.set('#e2dac7');
    appearance.roughness=.93;
    appearance.emissive.set('#393932');
  }
  if(exhibit){
    glazeEnvironment??=studioReflection();
    appearance.envMap=glazeEnvironment;appearance.envMapIntensity=.53;
    appearance.roughness=.235;
  }
  if(glass){appearance.opacity=.045;appearance.side=THREE.FrontSide;}
  appearance.vertexColors=true;appearance.name = materialName;
  materialCache.set(key, appearance);
  return appearance;
}

function glassFrame(section, override) {
  return !override && section.material === 'SM_ZG0014';
}

// Reverse a lossless byte-plane shuffle, preserving all float and index bits.
function restoreBytes(src,start,size,vertices,indices){
  const bytes=new Uint8Array(src,start,size), out=new Uint8Array(size);
  let offset=0;
  for(const [count,stride] of [[vertices,12],[vertices,12],[vertices,8],[indices,4]]){
    for(let j=0;j<stride;j++){
      let i=offset+j*count;
      for(let k=offset+j,end=offset+count*stride;k<end;k+=stride)out[k]=bytes[i++];
    }
    offset+=count*stride;
  }
  out.set(bytes.subarray(offset),offset);
  return out.buffer;
}
function loadGeometry(data,meta) {
  if(data.byteLength!==33*meta.vertices+4*meta.indices)throw Error('展品数据不完整');
  const geometry = new THREE.BufferGeometry();
  const { vertices, indices, sections, bounds } = meta;
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(data, 0, vertices * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(data, vertices * 12, vertices * 3), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(data, vertices * 24, vertices * 2), 2));
  const ao=new Uint8Array(data,vertices*32+indices*4,vertices);
  const colors=new Uint8Array(vertices*3);
  for(let i=0;i<vertices;i++){const v=ao[i];colors[3*i]=v;colors[3*i+1]=v;colors[3*i+2]=v;}
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(data, vertices * 32, indices), 1));
  sections.forEach(({ start, count }, section) => geometry.addGroup(start, count, section));
  geometry.boundingBox = new THREE.Box3(new THREE.Vector3(...bounds.min), new THREE.Vector3(...bounds.max));
  geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
  return geometry;
}

function setupInspectionLights() {
  inspection.background = new THREE.Color('#302823');
  inspection.add(new THREE.HemisphereLight('#fff3e4', '#7d7062', 2.15));
  const key = new THREE.DirectionalLight('#fff0da', 2.1);
  key.position.set(3, 4, 2);
  const rim = new THREE.DirectionalLight('#d6e6e5', 1.25);
  rim.position.set(-3, 1, -2);
  inspection.add(key, rim);
}

let contactMap;
function baseShadow(x,y,z,rx,rz){
  if(!contactMap){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,64);
    grad.addColorStop(0,'#130a04d9');grad.addColorStop(.43,'#170d0784');grad.addColorStop(.72,'#140c0524');grad.addColorStop(1,'#10090000');
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
    contactMap=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  }
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(rx,rz),contactMap);
  shade.rotation.x=-Math.PI/2;shade.position.set(x,y,z);scene.add(shade);
}
function placeObject(geometry, item) {
  const meta = level.meshes[item.mesh];
  const mesh = new THREE.Mesh(geometry, meta.sections.map((section, i) => material(section, item.overrides[i], item.mesh)));
  mesh.name = item.mesh;
  mesh.matrix.fromArray(item.matrix);
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  const bounds = geometry.boundingBox.clone().applyMatrix4(mesh.matrix);
  const exhibit = matches(mesh.name, 'XP');
  if (exhibit) {
    const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
    if(size.x<.75&&size.z<.75)baseShadow(center.x,bounds.min.y+.0015,center.z,size.x*1.36,size.z*1.36);
    mesh.userData.focusLabel = '参考器物 ' + mesh.name.slice(-4);
    mesh.userData.focusBounds = bounds.clone().expandByScalar(.055);
    exhibitList.push(mesh);
  }
  if ((matches(mesh.name, 'QT') && mesh.name !== 'SM_QT0081') || matches(mesh.name, 'ZG')) {
    const size = bounds.getSize(new THREE.Vector3());
    const isSolid = bounds.min.y < eye && bounds.max.y > .36 && (size.x < 2 || size.z < 2);
    if (isSolid) solid.push(mesh);
  }
}

function placeGalleryMeshes(geometries) {
  for(const item of level.placements) {
    const geometry=geometries.get(item.mesh);
    if(!geometry) continue;
    if(item.mesh==='SM_QT0080') {
      placeObject(cutCraftOpening(geometry,new THREE.Matrix4().fromArray(item.matrix)),item);
      continue;
    }
    if(item.mesh==='SM_QT0016') {
      const matrix=item.matrix.slice();
      matrix[14]+=9.10;
      placeObject(geometry,{...item,matrix});
      continue;
    }
    placeObject(geometry,item);
    if(wingMeshes.has(item.mesh)||item.mesh==='SM_ZG0002'&&item.matrix[14]>0) {
      const matrix=item.matrix.slice();
      matrix[12]+=matrix[12]<3?.40:-.39;
      matrix[14]+=6.63;
      placeObject(geometry,{...item,matrix});
    }
  }
}

function addExhibition() {
  exhibition = mountExhibition(scene);
  const craftWing=buildCraftWing(scene);
  solid.push(exhibition.wall,...craftWing.solid);
  for (const item of exhibition.cases) {
    const { x, z } = item.group.position;
    item.group.userData.focusBounds = new THREE.Box3(new THREE.Vector3(x-.40,.10,z-.40), new THREE.Vector3(x+.40,1.67,z+.40));
    item.group.userData.caseNumber = item.number;
    solid.push(item.base);
  }
  for (const target of [...exhibition.wallTargets,...craftWing.wallTargets]) {
    target.mesh.updateMatrixWorld(true);
    target.mesh.userData.focusBounds = new THREE.Box3().setFromObject(target.mesh).expandByScalar(.015);
    target.mesh.userData.chapter = target.chapter;
    panels.push(target.mesh);
  }
  masterCabinets=mountMasterGallery(scene);
  solid.push(...masterCabinets.map(item=>item.base));
  exhibitList.push(...placeMasterWorks(masterCabinets,masterWorks));
  refreshCollection();
}

function refreshCollection() {
  if (!exhibition) return;
  updateCollection(exhibition.cases, savedCollection);
  for (const item of exhibition.cases) {
    item.group.userData.focusLabel = item.number + ' 号展柜' + (item.piece ? ' · ' + item.piece.name : ' · 空位');
  }
  el('counts').textContent = (activeSlot ? '存档 ' + activeSlot + ' · ' : '') + '我的作品 ' + Object.keys(savedCollection).length + '/12';
}

function askForCase(number) {
  if (document.pointerLockElement) document.exitPointerLock();
  tellWorkshop({ type: 'museum-case', number });
}

function showCollection() {
  keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
  const list = el('caseList');
  list.replaceChildren();
  for (const item of exhibition.cases) {
    const button = document.createElement('button');
    button.textContent = item.group.userData.focusLabel;
    button.addEventListener('click', () => {
      collectionDialog.close();
      askForCase(item.number);
    });
    list.append(button);
  }
  collectionDialog.showModal();
}

window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin) return;
  if (event.data?.type === 'museum-open') {
    exitOpened=false;exitAmount=0;exitCrossed=false;keys.clear();
    if(stops.children.length) chooseStop(0);
  }
  if (event.data?.type !== 'museum-collection') return;
  savedCollection = event.data.collection;
  activeSlot = event.data.slot;
  masterWorks = event.data.masters ?? masterWorks;
  if(masterCabinets) exhibitList.push(...placeMasterWorks(masterCabinets,masterWorks));
  refreshCollection();
});

function walkAxis(dx, dz) {
  const { x, z } = camera.position;
  const nextX=x+dx,nextZ=z+dz;
  const connector=nextX>7.25&&nextX<wingBounds.left+.15&&nextZ>craftPassage.from+.20&&nextZ<craftPassage.to-.20;
  const craftWing=nextX>=wingBounds.left&&nextX<=wingBounds.right&&nextZ>=wingBounds.near&&nextZ<=wingBounds.far;
  const mainHall=nextX>=-7.82&&nextX<=7.28&&nextZ>=-8.58&&nextZ<=13.77;
  if(!mainHall&&!connector&&!craftWing) return;
  if(nextZ>5.16&&(nextX<.41||nextX>7.27)) return;
  const exitOffset=Math.abs(nextX-exitX);
  if(craftWing&&((nextZ<exitZ+.42&&exitAmount<.91)||(nextZ<exitZ+.18&&exitOffset>.66))) return;
  const distance = Math.hypot(dx, dz);
  if (distance < .0001) return;
  collisionDirection.set(dx / distance, 0, dz / distance);
  collisionRay.far = distance + .19;
  for (const height of [.56, 1.42]) {
    collisionRay.set(collisionOrigin.set(x, height, z), collisionDirection);
    if (collisionRay.intersectObjects(solid, false).length) return;
  }
  camera.position.x += dx;
  camera.position.z += dz;
}

function move(dt) {
  exitAmount=THREE.MathUtils.clamp(exitAmount+(exitOpened?dt*1.85:-dt*1.85),0,1);
  const swing=exitAmount*exitAmount*(3-2*exitAmount);
  for(const {hinge,side} of exitLeaves) hinge.rotation.y=-side*swing*1.54;
  if (inspected || chapter.open || collectionDialog.open || exitCrossed) return;
  const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
  const right = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
  if (!forward && !right) return;
  if (lastStop) lastStop.removeAttribute('aria-current');
  if(exitRoute.length&&forward>0&&!right){
    const target=exitRoute[0];
    if(Math.hypot(camera.position.x-target[0],camera.position.z-target[1])<.20){
      exitRoute.shift();
      if(exitRoute.length) aimAt(exitRoute[0]);
    }
  }

  const step = 2.65 * 2.2 * dt / Math.hypot(forward, right);
  walkAxis((-Math.sin(yaw) * forward + Math.cos(yaw) * right) * step, 0);
  walkAxis(0, (-Math.cos(yaw) * forward - Math.sin(yaw) * right) * step);
  if(exitOpened&&Math.abs(camera.position.x-exitX)<.64&&camera.position.z<=exitThreshold){
    exitCrossed=true;keys.clear();
    if(document.pointerLockElement) document.exitPointerLock();
    tellWorkshop({type:'museum-exit'});
  }
}

function aimAt([x,z]) {
  yaw=Math.atan2(camera.position.x-x,camera.position.z-z);
  pitch=0;applyView();
}

function updateFocus() {
  if (inspected || chapter.open || collectionDialog.open) return;
  if(nearReturnDoor()&&!exitOpened){
    selected=null;focus.hidden=false;focus.classList.remove('reading');focus.textContent='推开木门 · E';return;
  }
  ray.setFromCamera(center, camera);
  const candidates = [...exhibitList, ...panels, ...exhibition.cases.map(item=>item.group)]
    .map(object => {
      const point = ray.ray.intersectBox(object.userData.focusBounds, view);
      return point && { object, distance: point.distanceTo(camera.position) };
    })
    .filter(hit => hit && hit.distance <= 3.2)
    .sort((a, b) => a.distance - b.distance);
  let target = candidates[0]?.object;
  if (target) {
    ray.far = candidates[0].distance;
    const obscuringWall = ray.intersectObjects(solid, false).some(hit => matches(hit.object.name, 'QT'));
    if (obscuringWall) target = null;
  }
  selected = target;
  focus.hidden = !target;
  focus.classList.toggle('reading',Boolean(target?.userData.chapter));
  if (target) {
    const data = target.userData;
    focus.textContent = (data.caseNumber ? '打开 ' + data.focusLabel : data.chapter ? '阅读 ' + data.chapter.title : '近看' + data.focusLabel) + ' · E';
  }
}

function openInspection() {
  if (!selected || inspected || chapter.open || collectionDialog.open) return;
  if (document.pointerLockElement) document.exitPointerLock();
  if (selected.userData.caseNumber) {askForCase(selected.userData.caseNumber);return;}
  if (selected.userData.chapter) {keys.clear();readChapter(chapter, selected.userData.chapter);return;}
  selected.updateWorldMatrix(true,true);
  const mesh = selected.clone();
  mesh.matrixAutoUpdate = false;
  mesh.matrix.copy(selected.matrixWorld);
  const bounds = new THREE.Box3().setFromObject(selected);
  const mid = bounds.getCenter(new THREE.Vector3());
  mesh.matrix.elements[12] -= mid.x;
  mesh.matrix.elements[13] -= mid.y;
  mesh.matrix.elements[14] -= mid.z;
  mesh.matrixWorldNeedsUpdate = true;
  inspection.add(mesh);
  inspected = mesh;
  zoom = Math.max(bounds.getSize(view).length() * 1.58, .45);
  orbitYaw = Math.atan2(camera.position.x - mid.x, camera.position.z - mid.z);
  orbitPitch = .06;
  el('objectTitle').textContent = selected.userData.focusLabel;
  const work=selected.userData.master;
  const note=el('objectNote'),source=el('objectSource');
  note.hidden=!work;
  source.hidden=!work;
  if(work) {
    note.textContent=work.artist+' · 造型示意。'+work.notes;
    source.href=work.photo;
  }
  detail.hidden = false;
  focus.hidden = true;
  el('reticle').hidden = true;
  stops.hidden = true;
  enter.disabled = true;
}

function closeInspection() {
  if (!inspected) return;
  inspection.remove(inspected);
  inspected = null;
  detail.hidden = true;
  el('reticle').hidden = false;
  stops.hidden = false;
  enter.disabled = false;
}

function rotate(dx, dy) {
  if (inspected) {
    orbitYaw -= dx * .008;
    orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * .006, -1.25, 1.25);
  } else {
    yaw -= dx * .0031 / camera.zoom;
    pitch = THREE.MathUtils.clamp(pitch - dy * .0031 / camera.zoom, -1.32, 1.32);
    applyView();
  }
}

function bindControls() {
  const canvas = renderer.domElement;
  window.addEventListener('keydown', event => {
    if(event.code==='KeyH'&&!event.repeat&&!chapter.open&&!collectionDialog.open&&window.parent!==window){
      if(document.pointerLockElement)document.exitPointerLock();
      window.dispatchEvent(new Event('blur'));
      tellWorkshop({type:'docent'});return;
    }
    if (movementKeys.includes(event.code) && !chapter.open && !collectionDialog.open) {
      event.preventDefault();
      keys.add(event.code);
    }
    if (event.code === 'KeyE' && !event.repeat) interact();
    if (event.code === 'Escape') { readingZoom(1); closeInspection(); }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    enter.textContent = locked ? '退出沉浸（Esc）' : '沉浸参观';
    controls.textContent = locked ? 'WASD 移动 · 鼠标看向 · 滚轮放大 · E 近看展品 · Esc 退出沉浸' : 'WASD 移动 · 拖动查看 · 滚轮放大 · E 近看展品';
  });
  enter.addEventListener('click', () => {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    else {
      const action = canvas.requestPointerLock?.();
      action?.catch(() => { controls.textContent = 'WASD 移动 · 拖动查看 · 滚轮放大 · E 近看展品'; });
    }
  });
  canvas.addEventListener('pointerdown', event => {
    if (document.pointerLockElement) return;
    pointer = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (document.pointerLockElement === canvas) rotate(event.movementX, event.movementY);
    else if (pointer) {
      rotate(event.clientX - pointer.x, event.clientY - pointer.y);
      pointer = { x: event.clientX, y: event.clientY };
    }
  });
  const release = () => { pointer = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!inspected) {
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      readingZoom(camera.zoom * Math.exp(-event.deltaY * units * .0016));
      return;
    }
    zoom = THREE.MathUtils.clamp(zoom * Math.exp(event.deltaY * .001), .16, 15);
  }, { passive: false });
  el('closeDetail').addEventListener('click', closeInspection);
  el('open-masters').addEventListener('click',()=>chooseStop(tour.findIndex(stop=>stop.title==='大师作品厅')));
  focus.addEventListener('click', interact);
  collectionButton.addEventListener('click', showCollection);
}

function resize() {
  const { clientWidth: width, clientHeight: height } = stage;
  if (!width || !height) return;
  renderer.setPixelRatio(Math.min(Math.max(1.25,devicePixelRatio), 2, 3200/width, Math.sqrt(5500000/(width*height))));
  renderer.setSize(width, height);
  for (const viewCamera of [camera, inspectionCamera]) {
    viewCamera.aspect = width / height;
    viewCamera.updateProjectionMatrix();
  }
}

async function start() {
  const manager=THREE.DefaultLoadingManager;
  let pending=0,badTexture=false;
  const begin=manager.itemStart.bind(manager),end=manager.itemEnd.bind(manager);
  manager.itemStart=url=>{pending++;begin(url)};
  manager.itemEnd=url=>{end(url);pending--};
  manager.onError=()=>{badTexture=true};
  renderer = new THREE.WebGLRenderer({ antialias: true });

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .96;
  stage.prepend(renderer.domElement);
  resize();
  window.addEventListener('resize', resize);
  scene.background = new THREE.Color('#251c19');
  const json=async url=>{
    const response=await fetch(url);
    if(!response.ok)throw Error('展厅目录暂未载入');
    return response.json();
  };
  const [manifest,index]=await Promise.all([json('./gallery.json?v=garden6'),json('./stream17.json')]);
  level=manifest;
  solid.push(...designGallery(scene));
  setupInspectionLights();
  const entries=Object.entries(level.meshes).filter(([name])=>!legacySignage(name));
  async function unpack(i){
    let src=await window.entrancePacks?.[i];
    if(window.entrancePacks)window.entrancePacks[i]=null;
    if(!src){
      const r=await fetch('./stream17-'+i+'.bin');
      if(!r.ok)throw Error('展柜暂未载入');
      src=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    const geometries=new Map();
    for(const [name,meta] of entries){
      const [pack,start,size]=index[name];
      if(pack!==i)continue;
      geometries.set(name,loadGeometry(restoreBytes(src,start,size,meta.vertices,meta.indices),meta));
    }
    return geometries;
  }
  const entrance=await Promise.all([unpack(0),unpack(1)]);
  loading.textContent='正在布置入口展柜…';
  placeGalleryMeshes(new Map([...entrance[0],...entrance[1]]));
  addExhibition();
  addReturnDoor();
  for (const [index, stop] of tour.entries()) {
    const button = document.createElement('button');
    button.textContent = stop.title;
    button.addEventListener('click', () => chooseStop(index));
    stops.append(button);
  }
  chooseStop(0);
  bindControls();
  let previous = 0;
  let nextSelection = 0,lastDraw=0,previousPose='';
  renderer.setAnimationLoop(time => {
    if(document.hidden||window.frameElement?.hidden)return;
    const motion=keys.size||exitOpened&&exitAmount<1||!exitOpened&&exitAmount>0;
    const pose=[camera.position.x,camera.position.z,yaw,pitch,camera.zoom,orbitYaw,orbitPitch,zoom,!!inspected,stage.clientWidth,stage.clientHeight,exitAmount].join(',');
    if(!motion&&pose===previousPose&&time-lastDraw<300)return;
    previousPose=pose;
    lastDraw=time;
    const dt = Math.min(.045, (time - previous) / 1000);
    previous = time;
    if (inspected) {
      inspectionCamera.position.set(
        Math.sin(orbitYaw) * Math.cos(orbitPitch) * zoom,
        Math.sin(orbitPitch) * zoom,
        Math.cos(orbitYaw) * Math.cos(orbitPitch) * zoom,
      );
      inspectionCamera.lookAt(0, 0, 0);
      renderer.render(inspection, inspectionCamera);
    } else {
      move(dt);
      renderer.render(scene, camera);
      if (time > nextSelection) {
        updateFocus();
        nextSelection = time + 125;
      }
    }
  });
  const deadline=performance.now()+1200;
  while(pending>0&&performance.now()<deadline)await new Promise(resolve=>setTimeout(resolve,40));
  resize();
  renderer.render(scene,camera);
  // Signal readiness after the loading overlay is closed.
  enter.disabled = false;
  el('learn').disabled=false;
  el('learn').onclick=()=>{
    keys.clear();if(document.pointerLockElement)document.exitPointerLock();
    readChapter(chapter,readings[0]);
  };
  el('open-masters').disabled=false;
  collectionButton.disabled = false;
  stops.hidden = false;
  el('reticle').hidden = false;
  status.hidden = true;
  const note=el('stream-note');
  note.hidden=false;
  note.textContent='正在布置其余展柜…';
  let count=0;
  async function fill(i){
    let group;
    try{group=await unpack(i)}
    catch{await new Promise(resolve=>setTimeout(resolve,600));group=await unpack(i)}
    placeGalleryMeshes(group);
    previousPose='';
    note.textContent='其余展柜 · '+(++count)+'/4';
    await new Promise(resolve=>setTimeout(resolve,16));
  }
  const results=await Promise.allSettled([2,3,4,5].map(fill));
  const incomplete=results.some(r=>r.status==='rejected');
  note.textContent='正在载入展品贴图…';
  while(pending>0)await new Promise(resolve=>setTimeout(resolve,40));
  if(incomplete||badTexture)note.textContent='部分展品或贴图未载入，请刷新重试';
  else note.hidden=true;
  if(!inspected)renderer.render(scene,camera);
  tellWorkshop({type:'gallery-warm',badTexture:badTexture||incomplete});
}

if (embedded) {
  el('exit').addEventListener('click', () => {
    if (document.pointerLockElement) document.exitPointerLock();
    keys.clear();
    closeInspection();
    exitRoute=[];exitCrossed=true;
    tellWorkshop({type:'museum-exit'});
  });
  tellWorkshop({ type: 'museum-ready' });
  start().catch(error => {
    tellWorkshop({type:'gallery-failed'});console.error(error);
    loading.textContent = '暂时无法打开展厅 · ' + error.message;
    progress.hidden = true;
  });
}
