import * as THREE from './vendor/three.module.js';
import {sign} from './exhibition.js';

const brass = new THREE.MeshStandardMaterial({color:'#b19357',metalness:.63,roughness:.30});
const darkOak = new THREE.MeshStandardMaterial({color:'#3c2520',roughness:.74});
const redOak = new THREE.MeshStandardMaterial({color:'#603b2c',roughness:.74});
const eggshell = new THREE.MeshStandardMaterial({color:'#7a6150',roughness:.92});
const brassLine = new THREE.MeshStandardMaterial({color:'#987745',metalness:.28,roughness:.53});
const fixture = new THREE.MeshStandardMaterial({color:'#292321',metalness:.64,roughness:.48});
const bulb = new THREE.MeshBasicMaterial({color:'#f1c585',toneMapped:false});
const carving = new THREE.MeshStandardMaterial({color:'#594030',roughness:.85});

function box(scene,w,h,d,material,x,y,z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);
  scene.add(mesh);
  return mesh;
}

function petals(ctx,x,y,r,count,aspect) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,aspect);
  for(let i=0;i<count;i++) {
    ctx.rotate(Math.PI*2/count);
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.quadraticCurveTo(r*.67,-r*.18,r,0);
    ctx.quadraticCurveTo(r*.55,r*.21,0,0);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function rugTexture(field,width,depth) {
  const canvas=document.createElement('canvas');
  const density=165;
  canvas.width=Math.round(width*density);
  canvas.height=Math.round(depth*density);
  const ctx=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height;
  const hem=Math.max(11,Math.min(w,h)*.045);
  ctx.fillStyle='#281a1a';ctx.fillRect(0,0,w,h);
  ctx.fillStyle=field;ctx.fillRect(hem,hem,w-hem*2,h-hem*2);
  ctx.strokeStyle='#a8844e';ctx.lineWidth=1.8;
  for(const offset of [hem*.44,hem*.77,hem*1.39,hem*2.43]) ctx.strokeRect(offset,offset,w-2*offset,h-2*offset);
  const count=Math.max(3,Math.round((h-hem*4)/(hem*2.1)));
  const across=Math.max(2,Math.round((w-hem*4)/(hem*2.1)));
  ctx.fillStyle='#997549';ctx.strokeStyle='#563027';ctx.lineWidth=.8;
  for(let i=0;i<count;i++) for(const x of [hem*1.92,w-hem*1.92]) {
    petals(ctx,x,hem*2.9+(i+.5)*(h-hem*5.8)/count,hem*.42,5,1.21);
  }
  for(let i=0;i<across;i++) for(const y of [hem*1.92,h-hem*1.92]) {
    petals(ctx,hem*2.9+(i+.5)*(w-hem*5.8)/across,y,hem*.42,5,.85);
  }
  const cols=Math.max(1,Math.round(w/(density*1.54)));
  const rows=Math.max(1,Math.round(h/(density*1.42)));
  const spacingX=(w-hem*5.9)/cols, spacingY=(h-hem*5.9)/rows;
  for(let col=0;col<cols;col++) for(let row=0;row<rows;row++) {
    const x=hem*2.95+(col+.5)*spacingX,y=hem*2.95+(row+.5)*spacingY;
    const r=Math.min(spacingX,spacingY)*.33;
    ctx.strokeStyle='#a57648';ctx.lineWidth=1.3;
    ctx.beginPath();ctx.moveTo(x-r*1.16,y);ctx.lineTo(x,y-r*1.25);ctx.lineTo(x+r*1.16,y);ctx.lineTo(x,y+r*1.25);ctx.closePath();ctx.stroke();
    ctx.fillStyle='#aa8551';ctx.strokeStyle='#6c472e';
    petals(ctx,x,y,r*.78,8,.91);
    ctx.fillStyle='#c1a16c';ctx.beginPath();ctx.arc(x,y,r*.17,0,Math.PI*2);ctx.fill();
  }
  const fabric=ctx.getImageData(0,0,w,h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const grain=((x*311+y*227+(x*y%71)*7)%17-8)*.64+(x%2===0?1.6:-1.6);
    const i=(y*w+x)*4;
    for(let c=0;c<3;c++) fabric.data[i+c]+=grain;
  }
  ctx.putImageData(fabric,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

function rug(scene,x,z,w,d,color) {
  const textile=rugTexture(color,w,d);
  const carpet=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({
    map:textile,emissiveMap:textile,emissive:'#ffffff',emissiveIntensity:.075,roughness:.99,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  }));
  carpet.rotation.x=-Math.PI/2;
  carpet.position.set(x,.064,z);
  scene.add(carpet);
}

function wallLining(scene) {
  for(const side of [-1,1]) {
    const x=side===1?7.376:-7.83;
    const z=side===1?-1.91:-1.70;
    box(scene,.08,.13,13.11,darkOak,x,.121,z);
    box(scene,.09,.033,13.11,brassLine,x,.201,z);
    for(const end of [-7.01,-3.94,-.95,2.14,4.67]) {
      box(scene,.13,.49,.84,redOak,x,.45,end);
      box(scene,.154,.018,.88,brassLine,x,.697,end);
    }
  }
  const end=13.85;
  box(scene,7.05,.12,.13,darkOak,3.84,.125,end);
  box(scene,7.05,.036,.155,brassLine,3.84,.195,end);
  box(scene,7.05,.17,.25,darkOak,3.84,3.51,end);
  box(scene,7.05,.021,.27,brassLine,3.84,3.412,end);
  for(const x of [.71,2.71,5.01,7.02]) {
    box(scene,.16,3.16,.13,darkOak,x,1.79,13.865);
    box(scene,.024,2.92,.15,brassLine,x,1.79,13.857);
    box(scene,.235,.14,.158,redOak,x,.33,end);
  }
  for(const x of [1.7,3.85,6.0]) {
    box(scene,1.66,1.81,.070,eggshell,x,1.557,13.906);
    box(scene,1.73,.026,.095,brassLine,x,2.479,13.877);
    for(const side of [-1,1]) box(scene,.022,1.82,.097,brassLine,x+side*.86,1.568,13.874);
  }
  for(const [x,z,w] of [[3.94,-8.52,6.25],[-4.15,4.823,6.8],[-4.16,-8.54,6.45]]) {
    box(scene,w,.052,.09,brassLine,x,3.19,z);
    box(scene,w,.046,.12,darkOak,x,3.23,z);
  }
}

function masterWing(scene) {
  const limestone=new THREE.MeshStandardMaterial({color:'#998875',roughness:.88});
  const stone=new THREE.MeshStandardMaterial({color:'#5b5147',roughness:.88});
  const ceiling=new THREE.MeshStandardMaterial({color:'#4b4038',roughness:.90});
  const trim=new THREE.MeshStandardMaterial({color:'#8e6447',roughness:.63});
  const start=4.95,end=14.04,mid=(start+end)/2;
  box(scene,7.27,.09,end-start,stone,3.85,.008,mid);
  box(scene,7.43,.10,end-start,ceiling,3.85,3.73,mid);
  const walls=[
    box(scene,.15,3.70,end-start,limestone,.238,1.85,mid),
    box(scene,.15,3.70,end-start,limestone,7.47,1.85,mid),
    box(scene,2.16,3.70,.26,limestone,1.38,1.85,5.04),
    box(scene,2.16,3.70,.26,limestone,6.32,1.85,5.04),
  ];
  for(const x of [2.43,5.27]) {
    box(scene,.165,2.79,.32,redOak,x,1.395,4.96);
    box(scene,.027,2.77,.34,brassLine,x,1.385,4.945);
  }
  box(scene,3.0,.43,.32,redOak,3.85,2.97,4.96);
  box(scene,3.0,.027,.35,brassLine,3.85,2.74,4.95);
  scene.add(sign(2.72,.33,3.85,2.96,4.784,(ctx,w,h)=>{
    ctx.fillStyle='#53382a';ctx.fillRect(0,0,w,h);
    ctx.scale(-1,1);ctx.translate(-w,0);
    ctx.fillStyle='#f5ddb0';ctx.font='bold .123px SimSun, serif';ctx.textAlign='center';
    ctx.fillText('大师作品厅',w/2,.195);
  }));
  for(let index=0;index<6;index++){
    const z=5.58+index*1.46;
    box(scene,7.14,.15,.16,trim,3.85,3.60,z);
    box(scene,7.12,.021,.025,brassLine,3.85,3.518,z);
    for(const x of [.37,7.34]) {
      box(scene,.14,3.37,.12,redOak,x,1.81,z);
      box(scene,.154,.038,.147,brassLine,x,.35,z);
    }
  }
  for(const x of [.64,7.02]) {
    box(scene,.13,.045,8.79,brassLine,x,.052,mid);
    box(scene,.041,.026,8.47,trim,x+(x<3?.17:-.17),.055,mid);
  }
  rug(scene,3.85,8.68,2.18,6.35,'#674035');
  rug(scene,3.85,12.67,5.90,1.34,'#5e342e');
  return walls;
}

function carvedRoundel(scene,x,y,z,side) {
  const frame=new THREE.Group();
  frame.position.set(x,y,z);
  frame.rotation.y=-side*Math.PI/2;
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(.278,.278,.036,56),carving);
  disc.rotation.x=Math.PI/2;
  frame.add(disc);
  for(const [radius,tube] of [[.26,.012],[.202,.007]]) {
    const trim=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,9,50),brassLine);
    trim.position.z=.026;
    frame.add(trim);
  }
  for(let i=0;i<8;i++) {
    const phi=i*Math.PI/4;
    const border=new THREE.Mesh(new THREE.TorusGeometry(.070,.0052,8,26),brassLine);
    border.scale.set(.73,1.36,1);
    border.rotation.z=phi-Math.PI/2;
    border.position.set(Math.cos(phi)*.097,Math.sin(phi)*.097,.030);
    frame.add(border);
  }
  scene.add(frame);
}

function trackHead(scene,origin,target) {
  const up=new THREE.Vector3(0,1,0);
  const direction=new THREE.Vector3(...target).sub(new THREE.Vector3(...origin)).normalize();
  const housing=new THREE.Mesh(new THREE.CylinderGeometry(.068,.060,.147,20),fixture);
  housing.quaternion.setFromUnitVectors(up,direction);
  housing.position.fromArray(origin);
  const lens=new THREE.Mesh(new THREE.CylinderGeometry(.050,.050,.008,24),bulb);
  lens.quaternion.copy(housing.quaternion);
  lens.position.copy(housing.position).addScaledVector(direction,.079);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.059,.009,9,30),brass);
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction);
  ring.position.copy(housing.position).addScaledVector(direction,.083);
  scene.add(housing,lens,ring);
}

export function designGallery(scene) {
  wallLining(scene);
  const contour=new THREE.MeshStandardMaterial({color:'#c59a59',roughness:.31,metalness:.44});
  const insert=new THREE.MeshStandardMaterial({color:'#362520',roughness:.54});
  const edgeLight=new THREE.MeshBasicMaterial({color:'#f3ce9d',toneMapped:false});
  for(const [x,z] of [[2.786566,.587286],[5.142375,-3.610647]]){
    for(const side of [-1,1]){
      for(const end of [-1,1]){
        box(scene,.014,1.288,.014,contour,x+side*.306,1.551,z+end*.994);
        box(scene,.033,.052,.035,brassLine,x+side*.303,.941,z+end*.985);
      }
      for(const y of [.171,.836,.874,2.188]){
        box(scene,.017,.012,2.014,contour,x+side*.307,y,z);
        box(scene,.616,.012,.017,contour,x,y,z+side*1.003);
      }
      box(scene,.036,.074,2.026,insert,x+side*.31,2.223,z);
      box(scene,.024,.011,1.91,edgeLight,x+side*.261,2.174,z);
      box(scene,.621,.069,.038,insert,x,2.219,z+side*.991);
    }
    for(const offset of [-.619,0,.619]){
      const trim=new THREE.Mesh(new THREE.RingGeometry(.124,.128,56),contour);
      trim.position.set(x,offset===0?.936:.899,z+offset);
      trim.rotation.x=-Math.PI/2;scene.add(trim);
    }
  }
  const wingWalls=masterWing(scene);
  for(const z of [-7.0,-4.28,-1.91,1.53,4.2]) {
    if(Math.abs(z+1.81)>2.0) carvedRoundel(scene,7.35,2.69,z,1);
    carvedRoundel(scene,.35,2.69,z,-1);
  }
  for(const z of [-6.61,-4.42,-1.94,2.44]) carvedRoundel(scene,-7.79,2.72,z,-1);
  rug(scene,3.84,-2.69,1.65,9.34,'#5c302a');
  rug(scene,3.84,3.24,5.59,1.75,'#552c28');
  rug(scene,-4.16,-1.28,6.47,1.69,'#53312d');
  rug(scene,-4.16,3.25,6.16,1.36,'#543029');

  scene.add(new THREE.HemisphereLight('#fffbf0','#b5937a',.91));
  const lighting=[
    [[3.84,3.39,-6.1],[3.84,1.84,-8.55],66,46],
    [[3.84,3.39,-3.0],[3.84,.04,-3.05],55,41],
    [[3.84,3.39,.24],[3.84,.20,.44],43,42],
    [[2.94,3.23,-.14],[2.79,1.28,.48],53,34],
    [[5.81,3.22,-2.94],[5.15,1.18,-3.59],53,35],
    [[6.65,3.30,-6.61],[7.61,1.18,-6.77],50,34],
    [[6.63,3.28,3.02],[7.62,1.20,3.02],48,36],
    [[3.85,3.29,3.66],[3.85,2.55,5.24],47,44],
    [[3.85,3.30,6.60],[3.85,.13,7.70],62,51],
    [[3.85,3.39,10.02],[3.85,.22,10.24],52,47],
    [[1.65,3.34,8.91],[.63,1.17,9.16],56,37],
    [[6.15,3.34,8.91],[7.10,1.17,9.16],56,37],
    [[1.80,3.28,12.15],[1.70,1.37,13.20],71,32],
    [[3.85,3.28,12.15],[3.85,1.48,13.20],72,31],
    [[5.95,3.28,12.15],[6.00,1.37,13.20],71,32],
    [[-7.03,3.34,-2.65],[-6.61,1.03,-3.92],51,40],
    [[-4.80,3.34,-2.65],[-4.80,1.03,-3.92],56,43],
    [[-2.46,3.34,-2.65],[-2.54,1.03,-3.92],49,40],
    [[-6.05,3.34,.13],[-6.05,1.02,1.18],56,45],
    [[-2.63,3.34,.13],[-2.63,1.02,1.18],55,43],
    [[-4.21,3.36,2.92],[-4.17,1.73,4.79],60,50],
    [[-4.17,3.36,-6.71],[-4.17,1.68,-8.5],55,50],
  ];
  for(const [position,target,intensity,angle] of lighting) {
    trackHead(scene,position,target);
    const lamp=new THREE.SpotLight(target[1]>1&&target[1]<1.6?'#fff0da':'#ffdfb1',intensity*.94,8,THREE.MathUtils.degToRad(angle),.68,2);
    lamp.position.fromArray(position);
    lamp.target.position.fromArray(target);
    scene.add(lamp,lamp.target);
  }
  const fill=new THREE.PointLight('#eddabd',4.8,4,2);
  fill.position.set(3.85,1.46,11.65);
  scene.add(fill);
  return wingWalls;
}
