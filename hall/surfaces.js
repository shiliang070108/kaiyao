import * as THREE from './vendor/three.module.js';
const maps=new Map();
export function textile(name){
 if(!maps.has(name)){
  const tex=new THREE.TextureLoader().load('./'+name+'.webp');
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  tex.wrapS=tex.wrapT=THREE.MirroredRepeatWrapping;
  maps.set(name,tex);
 }
 return maps.get(name);
}
export function finish(name,color,roughness=.84){
 if(name==='lime')return new THREE.MeshStandardMaterial({color:'#d5cbb7',roughness:.92});
 const map=textile(name);
 return new THREE.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:name==='elm'?.006:.012,roughness});
}
export function renderRug(scene,x,z,w,d,y=.065){
 const ratio=Math.max(w,d)/Math.min(w,d);
 const map=textile(ratio>5?'runner':ratio>3.55?'bloom':'lotus');
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(Math.min(w,d),.014,Math.max(w,d)),new THREE.MeshStandardMaterial({map,roughness:.96,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:.068}));
 if(w>d)mesh.rotation.y=Math.PI/2;
 mesh.position.set(x,y,z);scene.add(mesh);
}
