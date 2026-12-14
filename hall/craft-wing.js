import {renderRug,finish} from './surfaces.js?v=garden6';
import * as THREE from './vendor/three.module.js';
import {block, sign} from './exhibition.js?v=garden6';

export const craftPassage={from:-2.94,to:-.69,ceiling:2.72};
export const craftExit={x:11.22,z:-5.59,threshold:-6.80};
export const wingBounds={left:8.67,right:14.76,near:-7.04,far:3.16};

const registry={label:'中国非遗数字博物馆 · 婺州窑陶瓷烧制技艺',url:'https://www.ihchina.cn/project_details/14737.html'};
const science={label:'唐、宋、元浙江婺州窑系分相釉的研究 · 表 1',url:'https://www.junci360.com/uploadfile/2013/0817/20130817044511325.pdf#page=2'};
const ware={label:'《文物研究》 · 东晋婺州窑青瓷褐彩双系壶',url:'https://wwj.beijing.gov.cn/bjww/resource/cms/article/362762/515652/2018052316252975445.pdf#page=72'};

const topics=[
  {title:'泥料与胎釉',tag:'原料',diagram:['红黏土','化妆土','青釉'],caption:['当地粉砂岩红黏土含铁，烧后可见深色胎。','浅色细泥盖住深胎，衬托上方的青釉。','胎与釉分别配料，部分样品为高钙釉。'],summary:'从器壁的断面，看见泥、土与釉的三层。',
    paragraphs:[
      ['胎体','传统制坯以当地粉砂岩红黏土为代表。部分出土瓷片的胎含二氧化硅、氧化铝和一定量的氧化铁，样品间比例有差异。'],
      ['化妆土','细浅的泥浆敷在深色胎上，成为胎与釉之间的一层，可以减弱深色胎对釉面观感的影响。'],
      ['釉层','胎料与釉料分别配制。有研究检验的两件分相釉样品属高钙、低钾的钙釉。展板中的样品颜色用于辨认层次。'],
    ],references:[registry,science]},
  {title:'从备泥到开窑',tag:'工艺',diagram:['轮上成形','修坯绘饰','施釉烧成'],caption:['扶正泥团，开孔提壁，逐步拉出茶盏轮廓。','坯略干再修足，可刻划、贴塑或点褐彩。','施釉后装窑，烧成并冷却，才能开窑。'],summary:'口、腹和圈足，分别在哪一步成形？',
    paragraphs:[
      ['备泥与成形','配制坯料，在轮上定心、开孔与提壁，控制器物的口、腹和底。'],
      ['修坯与装饰','坯体略干后可修整器壁、削出圈足。装饰可采用刻划、堆塑或釉下点褐彩等手法。'],
      ['施釉与烧成','施釉、装窑、烧成和冷却都影响器物的最终外观。工坊中的计时为游戏演示所用。'],
    ],references:[registry]},
  {title:'看懂一圈纹样',tag:'装饰',diagram:['弦纹','点褐彩','堆塑'],caption:['肩部有绕器一周的弦纹，远看像成束的细线。','东晋双系壶的口沿，能找到四处酱褐色斑点。','半环形双系与小耳凸起，可观察贴塑的形态。'],summary:'以东晋青瓷褐彩双系壶为例，从口沿读到壶肩。',
    paragraphs:[
      ['弦纹','绕器身的一道或多道平行线。东晋婺州窑青瓷褐彩双系壶的肩部可见弦纹带。'],
      ['点褐彩','该壶口沿有四处酱褐色斑点。先点绘再施釉，可从釉面看见釉下色斑。'],
      ['堆塑','在坯体上贴塑出凸起的形状。该双系壶的一对半环形系和一对小耳，也可用于观察立体装饰的做法。'],
    ],references:[registry,ware]},
];

// Preserve the UVs and the existing wall around the opening.
export function cutCraftOpening(geometry,matrix) {
  const attributes=['position','normal','uv','color'].map(name=>geometry.getAttribute(name));
  const position=new THREE.Vector3();
  const kept=[[],[],[],[]];
  function split(vertices, axis, sort, limit) {
    const side=p=>sort*(p.world[axis]-limit);
    const result=[];
    for(let i=0;i<vertices.length;i++){
      const a=vertices[i],b=vertices[(i+1)%vertices.length],d=side(a),e=side(b);
      if(d>=0) result.push(a);
      if((d<0)!==(e<0)){
        const t=d/(d-e);
        const mix=(u,v)=>u.map((x,j)=>THREE.MathUtils.lerp(x,v[j],t));
        result.push({world:mix(a.world,b.world),fields:a.fields.map((u,j)=>mix(u,b.fields[j]))});
      }
    }
    return result;
  }
  function emit(polygon){
    for(let i=1;i+1<polygon.length;i++) for(const v of [polygon[0],polygon[i],polygon[i+1]]) {
      v.fields.forEach((values,j)=>kept[j].push(...values));
    }
  }
  const {from,to,ceiling}=craftPassage;
  const index=geometry.index;
  for(let i=0;i<index.count;i+=3) {
    const triangle=[0,1,2].map(j=>{
      const n=index.getX(i+j);
      const fields=attributes.map(a=>Array.from(a.array.subarray(n*a.itemSize,(n+1)*a.itemSize)));
      return {fields,world:position.fromArray(fields[0]).applyMatrix4(matrix).toArray()};
    });
    if(triangle.some(v=>v.world[0]<8.17)){emit(triangle);continue;}
    emit(split(triangle,2,-1,from));
    emit(split(triangle,2,1,to));
    const span=split(split(triangle,2,1,from),2,-1,to);
    emit(split(span,1,1,ceiling));
  }
  const result=new THREE.BufferGeometry();
  ['position','normal','uv','color'].forEach((name,j)=>result.setAttribute(name,new THREE.Float32BufferAttribute(j===3?kept[j].map(v=>v/255):kept[j],attributes[j].itemSize)));
  result.addGroup(0,result.attributes.position.count,0);
  result.computeBoundingBox();
  return result;
}

const oak=finish('elm','#b6937b',.64);
const wall=finish('lime','#c2ae95');
const plaster=finish('lime','#dfd0bd');
const bronze=new THREE.MeshStandardMaterial({color:'#ae8b55',metalness:.48,roughness:.42});
const floor=new THREE.MeshStandardMaterial({color:'#3d3d35',roughness:.88});
const green=new THREE.MeshStandardMaterial({color:'#385047',roughness:.79});
const wine=new THREE.MeshStandardMaterial({color:'#6d292f',roughness:.97});
const darkWine=new THREE.MeshStandardMaterial({color:'#3c1820',roughness:.98});
const warmLight=new THREE.MeshBasicMaterial({color:'#e6bd7c',toneMapped:false});
const redClay=new THREE.MeshStandardMaterial({color:'#9a5436',roughness:.95});
const paleSlip=new THREE.MeshStandardMaterial({color:'#d6c49f',roughness:.85});
const celadon=new THREE.MeshStandardMaterial({color:'#739577',roughness:.27});
const brown=new THREE.MeshStandardMaterial({color:'#754331',roughness:.55});

function mark(ctx,index,x,y) {
  ctx.save();ctx.translate(x,y);
  const tones=['#b76d52','#e5d1a5','#94b096'];
  ctx.strokeStyle='#e8c98e';ctx.lineWidth=.015;
  if(index<3){
    ctx.fillStyle=tones[index];
    ctx.beginPath();ctx.roundRect(-.17,-.095,.34,.19,.025);ctx.fill();ctx.stroke();
  } else if(index<6) {
    ctx.beginPath();
    if(index===5){
      ctx.moveTo(-.16,.10);ctx.lineTo(-.16,0);ctx.bezierCurveTo(-.16,-.145,.16,-.145,.16,0);ctx.lineTo(.16,.10);ctx.closePath();
    } else {
      ctx.moveTo(-.17,-.085);ctx.quadraticCurveTo(-.13,.058,0,.077);ctx.quadraticCurveTo(.13,.058,.17,-.085);
      ctx.moveTo(-.09,.103);ctx.lineTo(.09,.103);
      if(index===4) {ctx.moveTo(-.04,.025);ctx.lineTo(.13,-.11);}
    }
    ctx.stroke();
  } else if(index===6) {
    for(const line of [-.061,0,.061]){
      ctx.beginPath();ctx.moveTo(-.17,line);ctx.quadraticCurveTo(0,line+.042,.17,line);ctx.stroke();
    }
  } else {
    ctx.fillStyle=index===7?'#a26d52':'#9fbd9a';
    for(let n=0;n<4;n++){
      ctx.beginPath();ctx.ellipse(-.13+n*.087,Math.sin(n*1.57)*.034,.028,index===7?.032:.08,n*.46,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}

function drawTopic(ctx,w,h,topic,index) {
  const paper=ctx.createLinearGradient(0,0,w,h);
  paper.addColorStop(0,'#f2e5cb');paper.addColorStop(1,'#ded0af');
  ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#54272b';ctx.fillRect(0,0,w,.50);
  ctx.strokeStyle='#a88953';ctx.lineWidth=.008;ctx.strokeRect(.024,.024,w-.048,h-.048);
  ctx.fillStyle='#d9b77b';ctx.font='.067px "Microsoft YaHei",sans-serif';ctx.fillText(topic.tag,.15,.17);
  ctx.fillStyle='#f7e8cf';ctx.font='bold .174px SimSun,serif';ctx.fillText(topic.title,.15,.39);
  ctx.fillStyle='#aa8650';ctx.fillRect(.14,.488,w-.28,.010);
  const write=(text,x,y,width,lineHeight)=>{
    let line='';
    for(const character of text){
      if(ctx.measureText(line+character).width>width){ctx.fillText(line,x,y);line='';y+=lineHeight;}
      line+=character;
    }
    if(line)ctx.fillText(line,x,y);
  };
  ctx.fillStyle='#664b34';ctx.font='.063px "Microsoft YaHei",sans-serif';write(topic.summary,.16,.625,w-.32,.094);
  topic.diagram.forEach((label,j)=>{
    const x=.43+j*.69;
    ctx.fillStyle='#35473b';ctx.beginPath();ctx.roundRect(x-.246,.705,.492,.247,.029);ctx.fill();
    mark(ctx,index*3+j,x,.828);
    ctx.textAlign='center';ctx.font='bold .069px "Microsoft YaHei",sans-serif';ctx.fillStyle='#532c2b';ctx.fillText(label,x,1.078);
    ctx.textAlign='left';ctx.font='.054px "Microsoft YaHei",sans-serif';ctx.fillStyle='#493a2d';
    write(topic.caption[j],x-.271,1.176,.542,.087);
    if(j<2){ctx.fillStyle='#b79d6c';ctx.fillRect(x+.342,.736,.005,.678);}
  });
  ctx.fillStyle='#a88953';ctx.fillRect(.14,1.465,w-.28,.006);
}
function mountSamples(scene,index,z) {
  const x=14.28,base=.638,pitch=.48;
  const add=(geometry,material,dx,y,dz)=>{
    const sample=new THREE.Mesh(geometry,material);
    sample.position.set(x+dx,base+y,z+dz);scene.add(sample);
    return sample;
  };
  const bowl=(shape,material,dz,upside=false)=>{
    const profile=shape.map(([r,y])=>new THREE.Vector2(r,y));
    const sample=add(new THREE.LatheGeometry(profile,36),material,0,upside?shape.at(-1)[1]+.012:0,dz);
    if(upside) sample.rotation.z=Math.PI;
  };
  const cup=[[0,0],[.056,0],[.075,.028],[.114,.106],[.113,.136],[.104,.136],[.101,.105],[.063,.032],[0,.028]];
  if(index===0){
    const clay=add(new THREE.DodecahedronGeometry(.110,0),redClay,0,.084,-pitch);
    clay.scale.set(1,.82,1.25);clay.rotation.set(.19,.39,.12);
    add(new THREE.BoxGeometry(.20,.069,.23),redClay,0,.035,0);
    add(new THREE.BoxGeometry(.204,.034,.234),paleSlip,0,.086,0);
    add(new THREE.BoxGeometry(.207,.017,.24),celadon,0,.112,0);
    bowl(cup,celadon,pitch);
  } else if(index===1) {
    bowl([[0,0],[.08,0],[.109,.046],[.105,.146],[.095,.149],[.090,.068],[.059,.043],[0,.041]],redClay,-pitch);
    bowl(cup,redClay,0,true);
    bowl(cup,celadon,pitch);
  } else {
    for(let step=-1;step<=1;step++){
      const dz=step*pitch;
      const tile=add(new THREE.BoxGeometry(.065,.19,.29),celadon,0,.106,dz);
      tile.rotation.z=.18;
      if(step===-1){
        for(const y of [.075,.119,.164])add(new THREE.BoxGeometry(.012,.010,.24),paleSlip,-.043,y,dz);
      } else if(step===0){
        for(let j=0;j<4;j++){
          const spot=add(new THREE.SphereGeometry(.026,10,7),brown,-.040,.111+Math.sin(j*1.8)*.038,dz-.091+j*.061);
          spot.scale.x=.30;
        }
      } else {
        const relief=add(new THREE.TorusGeometry(.052,.017,9,24,Math.PI*1.42),celadon,-.054,.120,dz);
        relief.rotation.y=Math.PI/2;
      }
    }
  }
}

export function buildCraftWing(scene) {
  const solid=[],wallTargets=[];
  const place=(w,h,d,material,x,y,z)=>{const mesh=block(w,h,d,material,x,y,z);scene.add(mesh);return mesh;};
  const {from,to,ceiling}=craftPassage;
  const middle=(from+to)/2;
  place(7.57,.12,10.6,floor,11.19,-.004,-1.84);
  place(6.46,.12,10.39,oak,11.81,3.57,-1.84);
  solid.push(place(.24,3.53,10.39,wall,14.85,1.79,-1.84));
  solid.push(place(6.39,3.53,.25,wall,11.70,1.79,3.27));
  for (const [a,b] of [[8.58,craftExit.x-.83],[craftExit.x+.83,14.87]]){
    solid.push(place(b-a,3.53,.24,wall,(a+b)/2,1.79,-5.69));
  }
  place(1.73,1.05,.24,wall,craftExit.x,2.99,-5.69);
  for(const offset of [-.84,.84]) solid.push(place(.15,2.53,1.54,oak,craftExit.x+offset,1.29,-6.43));
  place(1.85,.19,1.48,oak,craftExit.x,2.55,-6.42);
  place(1.87,2.45,.14,green,craftExit.x,1.23,-7.11);
  const signText=(w,h,x,y,z,text,rotation=0)=>{
    const label=sign(w,h,x,y,z,(ctx,W,H)=>{
      ctx.fillStyle='#44342a';ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='#a68a56';ctx.lineWidth=.009;ctx.strokeRect(.017,.017,W-.034,H-.034);
      ctx.textAlign='center';ctx.fillStyle='#f3d4a0';ctx.font=`bold ${H*.46}px SimSun, serif`;ctx.fillText(text,W*.5,H*.67);
    },480);
    label.rotation.y=rotation;scene.add(label);
  };
  for(const z of [from-.07,to+.07]){
    place(1.35,2.90,.16,oak,8.02,1.48,z);
    place(1.31,.085,.032,bronze,8.02,2.63,z);
  }
  for(const x of [7.53,8.70]) place(.17,.30,to-from+.23,oak,x,ceiling+.066,middle);
  signText(2.08,.33,7.22,3.00,middle,'婺州窑工艺厅',-Math.PI/2);
  signText(1.62,.28,craftExit.x,2.63,-5.544,'正门 · 回窑坊');
  renderRug(scene,11.45,-1.06,1.98,8.17,.076);
  for(const side of [-1,1]) for(const inset of [.83,.91]) place(.022,.008,8.06,bronze,11.45+side*inset,.094,-1.06);
  for(const z of [-4.06,-1.15,1.79]){
    place(6.17,.115,.154,oak,11.70,3.449,z);
    place(5.94,.018,.077,bronze,11.70,3.384,z);
  }

  for(const [index,topic] of topics.entries()){
    const z=-3.98+index*2.72;
    place(.070,2.95,2.61,darkWine,14.69,1.78,z);
    for(let fold=0;fold<11;fold++) place(.049+(fold%3)*.023,2.86,.11,fold%2?darkWine:wine,14.64,1.78,z-1.23+fold*.243);
    place(.103,1.76,2.39,bronze,14.59,1.96,z);
    place(.106,1.71,2.34,oak,14.568,1.96,z);
    const panel=sign(2.24,1.60,14.508,1.96,z,(ctx,w,h)=>drawTopic(ctx,w,h,topic,index),570);
    panel.rotation.y=-Math.PI/2;scene.add(panel);
    wallTargets.push({mesh:panel,chapter:topic});
    place(.035,.022,2.32,bronze,14.49,1.095,z);
    const pedestal=place(.60,.56,1.70,oak,14.32,.32,z);
    solid.push(pedestal);place(.67,.035,1.76,bronze,14.28,.617,z);
    mountSamples(scene,index,z);
    const lamp=new THREE.SpotLight('#ffddb2',48,7,.60,.65,2);
    lamp.position.set(12.90,3.40,z);
    lamp.target.position.set(14.57,1.86,z);
    scene.add(lamp,lamp.target);
    place(.17,.13,.17,oak,12.90,3.42,z);place(.125,.012,.125,warmLight,12.90,3.348,z);
  }
  for(const y of [.24,2.96]) place(.075,.043,9.91,bronze,14.702,y,-1.40);
  for(const z of [-5.34,-2.62,.10,2.82]){
    place(.16,3.39,.105,oak,14.68,1.74,z);
    place(.052,3.12,.019,bronze,14.592,1.74,z);
  }
  for(const z of [-4.45,.89]){
    const lamp=new THREE.PointLight('#f1cc99',11,7,2);
    lamp.position.set(10.23,2.73,z);scene.add(lamp);
    place(.15,.38,.15,bronze,10.20,3.289,z);
  }
  for(const x of [9.30,10.13,12.44,13.30,14.15]){
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(.214,.214,.042,32),green);
    disc.rotation.x=Math.PI/2;
    disc.position.set(x,2.00,3.122);scene.add(disc);
    for(const radius of [.186,.128]){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.007,6,28),bronze);
      ring.position.set(x,2.00,3.095);scene.add(ring);
    }
  }
  return {solid,wallTargets};
}
