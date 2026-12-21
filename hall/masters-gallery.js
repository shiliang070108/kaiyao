import * as THREE from './vendor/three.module.js';
import { block, sign } from './exhibition.js?v=read15';

const walnut = new THREE.MeshStandardMaterial({color:'#4c2c24',roughness:.67});
const stone = new THREE.MeshStandardMaterial({color:'#867257',roughness:.86});
const edge = new THREE.MeshStandardMaterial({color:'#a4864e',metalness:.53,roughness:.32});
const glass = new THREE.MeshStandardMaterial({color:'#d9ded4',roughness:.16,transparent:true,opacity:.058,depthWrite:false,side:THREE.DoubleSide});
const frame = new THREE.MeshStandardMaterial({color:'#30241d',roughness:.87});

function wallSign(width,height,x,y,z,paint) {
  return sign(width,height,x,y,z,(ctx,w,h)=>{
    ctx.scale(-1,1);
    ctx.translate(-w,0);
    paint(ctx,w,h);
  });
}

export function mountMasterGallery(scene) {
  const wingOffset=9;
  const collectionName=wallSign(5.36,.50,3.85,2.94,4.789,(ctx,w,h)=>{
    const surface=ctx.createLinearGradient(0,0,w,0);
    surface.addColorStop(0,'#322520');surface.addColorStop(.5,'#56372a');surface.addColorStop(1,'#322520');
    ctx.fillStyle=surface;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#b08f59';ctx.lineWidth=.006;ctx.strokeRect(.02,.02,w-.04,h-.04);
    ctx.fillStyle='#ead3aa';ctx.textAlign='center';
    ctx.font='bold .203px SimSun,serif';ctx.fillText('大师展',w/2,.236);
    ctx.font='.060px "Microsoft YaHei",sans-serif';ctx.fillText('当代婺州窑 · 作品示意模型',w/2,.386);
  });
  collectionName.position.z+=wingOffset;
  scene.add(block(5.49,.62,.071,frame,3.85,2.94,4.833+wingOffset),collectionName);
  return [1.70,3.85,6.00].map(x=>{
    const cabinet=new THREE.Group();
    cabinet.position.set(x,0,4.24+wingOffset);
    const base=block(1.34,1.00,.93,walnut,0,.50,0);
    cabinet.add(
      base,
      block(1.42,.052,.98,edge,0,.955,0),
      block(1.38,.078,.95,stone,0,1.012,0),
      block(1.35,.038,.923,edge,0,2.146,0),
      block(1.328,.010,.909,glass,0,2.124,0),
      block(1.328,1.08,.008,glass,0,1.584,-.454),
      block(1.328,1.08,.008,glass,0,1.584,.454),
      block(.008,1.08,.909,glass,-.664,1.584,0),
      block(.008,1.08,.909,glass,.664,1.584,0),
    );
    for(const xx of [-.665,.665]) for(const zz of [-.454,.454]) {
      cabinet.add(block(.014,1.09,.014,edge,xx,1.585,zz));
    }
    scene.add(cabinet);
    return { cabinet, base };
  });
}

function glazeMaterial(work) {
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=256;
  const ctx=canvas.getContext('2d');
  const image=ctx.createImageData(canvas.width,canvas.height);
  const jar=work.style==='pomegranate';
  const blue=work.style==='blue';
  for(let y=0;y<canvas.height;y++) for(let x=0;x<canvas.width;x++) {
    const i=(y*canvas.width+x)*4;
    const a=x*Math.PI*2/canvas.width;
    const v=y/canvas.height;
    const mineral=(blue?9:5)*(Math.cos(a*5+v*21)+Math.sin(a*9-v*16)*.50);
    const vine=jar&&v>.23&&v<.66&&Math.abs(v-.45-.085*Math.sin(a*5))<.014;
    const cut=work.style==='wash'&&v>.24&&v<.55&&Math.sin(a*34+v*29)>.83;
    const fleck=((x*33+y*79+x*y*5)%39===0)?5:0;
    for(let c=0;c<3;c++) image.data[i+c]=work.color[c]+mineral+fleck-(vine?41:cut?17:0);
    image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.flipY=false;
  return new THREE.MeshPhysicalMaterial({map,roughness:blue?.31:.37,clearcoat:.48,clearcoatRoughness:.22,side:THREE.DoubleSide});
}

export function placeMasterWorks(cabinets, works) {
  return cabinets.flatMap((slot,index)=>{
    const work=works[index];
    if(!work||slot.model) return [];
    const group=new THREE.Group();
    const points=work.outline.map(([x,y])=>new THREE.Vector2(x*.76,y*.71));
    group.add(new THREE.Mesh(new THREE.LatheGeometry(points,104),glazeMaterial(work)));
    if(work.style==='wash'){
      const tint=new THREE.Color().setRGB(...work.color.map(value=>value/255),THREE.SRGBColorSpace);
      const ringMaterial=new THREE.MeshPhysicalMaterial({color:tint,roughness:.31,clearcoat:.40});
      for(const side of [-1,1]) {
        const ring=new THREE.Mesh(new THREE.TorusGeometry(.078,.017,12,62),ringMaterial);
        ring.position.set(side*.38,.143,-.013);
        group.add(ring);
      }
    }
    group.position.set(0,1.058,0);
    slot.cabinet.add(group);
    const title=wallSign(1.16,.22,0,.743,-.471,(ctx,w,h)=>{
      ctx.fillStyle='#393028';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#eddaa9';ctx.font='bold .067px SimSun,serif';ctx.fillText(work.name,.059,.096);
      ctx.fillStyle='#d1b78d';ctx.font='.053px "Microsoft YaHei",sans-serif';ctx.fillText(work.artist+' · 造型示意',.059,.175);
    });
    slot.cabinet.add(title);
    group.updateWorldMatrix(true,true);
    group.userData.focusBounds=new THREE.Box3().setFromObject(group).expandByScalar(.12);
    group.userData.focusLabel=work.name;
    group.userData.master=work;
    slot.model=group;
    return [group];
  });
}
