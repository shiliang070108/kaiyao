import * as THREE from './vendor/three.module.js';

const source = {
  museum: { label: '金华市博物馆 · 八婺古韵', url: 'https://tidenews.com.cn/tmh_news.html?id=6a5f07f31be7450001087492' },
  collection: { label: '金华市博物馆馆藏资料', url: 'https://www.wuzhougucheng.com/news/show-1278.html' },
  kilnHistory: { label: '中国非物质文化遗产馆 · 婺州窑', url: 'https://www.gmfyg.org.cn/news/detail/594' },
  craft: { label: '中国非遗数字博物馆 · 婺州窑陶瓷烧制技艺', url: 'https://www.ihchina.cn/project_details/14737.html' },
  workshop: { label: '温州博物馆 · 金华地区制瓷工艺长廊', url: 'https://www.wzmuseum.cn/Art/Art_18/Art_18_13606.aspx' },
};

const chapters = [
  {
    title: '婺州窑的来路', tag: '历史',
    paragraphs: [
      ['东汉 · 金华青瓷', '金华市博物馆藏东汉婺州窑青瓷弦纹双系壶。'],
      ['六朝 · 釉下褐彩', '西晋时期的婺州窑已有在施釉前点绘褐彩的做法。'],
      ['唐宋 · 扬名与兴盛', '陆羽在《茶经》中提到婺州茶碗。婺州窑在唐宋时期兴盛。'],
      ['当代 · 窑火相传', '2014 年，婺州窑陶瓷烧制技艺列入国家级非遗代表性项目名录。'],
    ],
    references: [source.museum, source.collection, source.kilnHistory, source.craft],
  },
  {
    title: '从泥到瓷', tag: '制作',
    paragraphs: [
      ['备泥与拉坯', '本地红黏土是代表性坯料。练泥后扶正泥团，开孔、提壁，轮上做出器形。'],
      ['晾坯与修足', '待坯体略干、能承受修整时倒扣修坯，削出圈足，整理器壁。'],
      ['装饰、施釉与入窑', '按器物需要处理胎面、绘饰和施釉。装窑后看火烧成，待窑温下降后开窑。'],
    ],
    references: [source.craft, source.workshop],
  },
  {
    title: '看懂一件瓷器', tag: '工艺',
    paragraphs: [
      ['化妆土', '深色胎上可敷一层较浅的泥浆，遮盖部分胎色，再施釉。'],
      ['釉下褐彩与堆塑', '褐彩在釉下显色。堆塑是在器身上贴塑人物、禽兽或其他立体造型。'],
      ['乳浊釉', '釉面呈现柔和、半透明至不透明的外观，和透明青釉的观感不同。'],
    ],
    references: [source.craft],
  },
];

const cabinetFinish = new THREE.MeshStandardMaterial({ color: '#48372f', roughness: .76 });
const standFinish = new THREE.MeshStandardMaterial({ color: '#a59a84', roughness: .92 });
const bronze = new THREE.MeshStandardMaterial({ color: '#ae9061', metalness: .53, roughness: .43 });
const glass = new THREE.MeshStandardMaterial({ color: '#afd5d2', opacity: .095, transparent: true, depthWrite: false, roughness: .16, side: THREE.DoubleSide });
export function block(width, height, depth, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  return mesh;
}

export function sign(width, height, x, y, z, painter, density = 580) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / width, canvas.height / height);
  painter(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped:false }));
  mesh.position.set(x, y, z);
  return mesh;
}

function wrapped(ctx, text, x, y, width, spacing) {
  let line = '';
  for (const character of text) {
    if (line && ctx.measureText(line + character).width > width) {
      ctx.fillText(line, x, y);
      y += spacing;
      line = '';
    }
    line += character;
  }
  ctx.fillText(line, x, y);
  return y + spacing;
}

function wallContent(ctx, width, height, chapter) {
  const left = .17;
  const paper = ctx.createLinearGradient(0,0,0,height);
  paper.addColorStop(0,'#f0e5d2');
  paper.addColorStop(1,'#dfceb3');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#754433';
  ctx.fillRect(0, 0, width, .038);
  ctx.fillStyle = '#754433';
  ctx.font = '.067px "Microsoft YaHei", sans-serif';
  ctx.fillText(chapter.tag, left, .20);
  ctx.font = 'bold .145px SimSun, serif';
  ctx.fillText(chapter.title, left, .42);
  ctx.strokeStyle = '#9a7854';
  ctx.lineWidth = .004;
  ctx.beginPath();
  ctx.moveTo(left, .53);
  ctx.lineTo(width - left, .53);
  ctx.stroke();
  let y = .66;
  for (const [title, body] of chapter.paragraphs) {
    ctx.fillStyle = '#574731';
    ctx.font = 'bold .071px "Microsoft YaHei", sans-serif';
    ctx.fillText(title, left, y);
    ctx.fillStyle = '#242c27';
    ctx.font = '.060px "Microsoft YaHei", sans-serif';
    y = wrapped(ctx, body, left, y + .099, width - left * 2, .088) + .080;
  }
}

function ceramicOutline(ctx, x, y, size, outline) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  const glaze=ctx.createLinearGradient(-.39,0,.40,.57);
  glaze.addColorStop(0,'#666c53');glaze.addColorStop(.45,'#a7a584');glaze.addColorStop(1,'#777b62');
  ctx.strokeStyle='#cbb496';
  ctx.lineWidth=.009;
  ctx.beginPath();
  const symmetric=[...outline, ...outline.slice().reverse().map(([r,z])=>[-r,z])];
  const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  ctx.moveTo(...midpoint(symmetric.at(-1),symmetric[0]));
  symmetric.forEach(([r,z],i)=>ctx.quadraticCurveTo(r,z,...midpoint(symmetric[i],symmetric[(i+1)%symmetric.length])));
  ctx.closePath();
  ctx.fillStyle=glaze;
  ctx.fill();
  ctx.stroke();
  ctx.clip();
  ctx.strokeStyle='#d0bd92aa';
  for(const height of [.35,.39,.43]) {
    ctx.beginPath();ctx.ellipse(0,height,.245,.036,0,0,Math.PI);ctx.stroke();
  }
  ctx.restore();
}

function portalPanel(ctx,width,height,collection) {
  const background=ctx.createLinearGradient(0,0,width,height);
  background.addColorStop(0,'#3d2b23');background.addColorStop(1,'#70483a');
  ctx.fillStyle=background;
  ctx.fillRect(0,0,width,height);
  ctx.strokeStyle='#9c7c54';ctx.lineWidth=.009;
  ctx.strokeRect(.065,.065,width-.13,height-.13);
  ctx.fillStyle='#b79161';ctx.fillRect(.22,.28,.06,.95);
  ctx.fillStyle='#d7b88f';ctx.font='.10px "Microsoft YaHei",sans-serif';
  ctx.fillText(collection ? '婺州窑瓷器博物馆' : '浙中窑火',.39,.42);
  ctx.fillStyle='#f4e4c9';ctx.font='bold .32px SimSun,serif';
  ctx.fillText(collection ? '器物与工艺' : '婺州窑',.38,.85);
  ctx.fillStyle='#e1caad';ctx.font='.089px "Microsoft YaHei",sans-serif';
  ctx.fillText(collection ? '观器形、看釉色、辨纹样' : '金华一带的千年制瓷传统',.40,1.12);
  ctx.strokeStyle='#8f6e4a';ctx.lineWidth=.006;
  ctx.beginPath();ctx.moveTo(.38,1.31);ctx.lineTo(width-.26,1.31);ctx.stroke();
  ctx.fillStyle='#c4ac89';ctx.font='.072px "Microsoft YaHei",sans-serif';
  ctx.fillText(collection ? '器形线描为展陈示意' : '东汉青瓷　·　六朝褐彩　·　唐宋名窑　·　当代传承',.40,1.51);
  ceramicOutline(ctx,width-.82,.40,1.05,collection
    ? [[.39,.22],[.35,.30],[.31,.42],[.24,.53],[.13,.65],[.17,.69],[.17,.72]]
    : [[.20,.04],[.15,.10],[.13,.18],[.15,.29],[.28,.37],[.30,.50],[.24,.61],[.17,.67],[.13,.68]]);
  ctx.fillStyle='#edd9b4';ctx.font='.058px "Microsoft YaHei",sans-serif';ctx.textAlign='center';
  ctx.fillText(collection?'茶盏器形示意':'壶形示意',width-.82,1.23);
}

export function mountExhibition(scene) {
  const wallFinish = new THREE.MeshStandardMaterial({color:'#483b2e',roughness:.89});
  const wall = block(6.74, 2.51, .05, wallFinish, -4.17, 1.89, 4.79);
  scene.add(wall);
  const heading = sign(6.32, .42, -4.17, 2.99, 4.755, (ctx, width, height) => {
    ctx.fillStyle = '#392f26'; ctx.fillRect(0, 0, width, height);
    ctx.scale(-1, 1); ctx.translate(-width, 0);
    ctx.fillStyle = '#ebd8b0'; ctx.textAlign = 'center';
    ctx.font = 'bold .185px SimSun, serif'; ctx.fillText('婺州窑', width / 2, .204);
    ctx.font = '.065px "Microsoft YaHei", sans-serif'; ctx.fillText('金华的瓷与窑火', width / 2, .333);
  });
  scene.add(heading);
  for (const [x,z,width,collection] of [[3.86,-8.57,5.32,false],[-4.21,-8.55,4.88,true]]) {
    scene.add(block(width+.15,1.88,.065,wallFinish,x,1.94,z-.035));
    scene.add(sign(width,1.76,x,1.94,z,(ctx,w,h)=>portalPanel(ctx,w,h,collection)));
  }
  const wallTargets = chapters.map((chapter, index) => {
    const signMesh = sign(2.03, 1.93, -2.02 - index * 2.15, 1.81, 4.755, (ctx, width, height) => {
      ctx.scale(-1, 1); ctx.translate(-width, 0);
      wallContent(ctx, width, height, chapter);
    });
    scene.add(signMesh);
    return { mesh: signMesh, chapter };
  });

  const cases = Array.from({ length: 12 }, (_, index) => {
    const number = index + 1;
    const x = -7.02 + index % 6 * 1.11;
    const z = index < 6 ? -3.92 : 1.18;
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const base = block(.80, .92, .80, cabinetFinish, 0, .46, 0);
    group.add(base);
    group.add(block(.76, .045, .76, standFinish, 0, .935, 0));
    group.add(block(.787, .014, .787, bronze, 0, .89, 0));
    group.add(block(.79, .030, .79, bronze, 0, 1.66, 0));
    group.add(block(.78, .71, .007, glass, 0, 1.30, .386));
    group.add(block(.78, .71, .007, glass, 0, 1.30, -.386));
    group.add(block(.007, .71, .78, glass, .386, 1.30, 0));
    group.add(block(.007, .71, .78, glass, -.386, 1.30, 0));
    group.add(block(.78, .007, .78, glass, 0, 1.64, 0));
    for (const px of [-.386, .386]) for (const pz of [-.386, .386]) group.add(block(.011, .72, .011, bronze, px, 1.29, pz));
    const label = sign(.59, .15, 0, .75, .403, (ctx, width, height) => {
      ctx.fillStyle = '#676151'; ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#f5e5c5'; ctx.font = 'bold .050px "Microsoft YaHei", sans-serif'; 
      ctx.fillText('作品展位 ' + String(number).padStart(2, '0'), .06, .102);
    });
    group.add(label);
    const shapeMount = new THREE.Group();
    shapeMount.position.y = .961;
    group.add(shapeMount);
    scene.add(group);
    return { number, group, base, shapeMount, piece: null };
  });
  return { cases, wallTargets, wall };
}

function colorTexture(piece) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(canvas.width, canvas.height);
  for (let v = 0; v < canvas.height; v++) {
    const bare = v / (canvas.height - 1) < 4 / (piece.points.length - 1);
    for (let u = 0; u < canvas.width; u++) {
      const index = v * canvas.width + u;
      let finish = bare ? piece.finish.clay : piece.finish.color;
      const m=piece.finish.mist;
      if(m&&!bare){
        const t=u/256*Math.PI*2;
        const wave=Math.sin(t*3+Math.sin(v/159*10+m.seed)*1.8+m.air*.03)+.64*Math.sin(t*7+v/159*16+m.seed);
        const k=Math.min(.84,Math.max(0,(wave*.17+.35)*m.thick+(100-m.score)*.002));
        finish=finish.map((c,i)=>c*(1-k)+[224,232,214][i]*k);
      }
      const angle = u * Math.PI * 2 / canvas.width;
      let ink = (piece.mask?.[index] ?? 0) / 255;
      if (piece.stamp && v < 9 && Math.sin(angle * (piece.stamp === '叶' ? 5 : piece.stamp === '云' ? 3 : 8)) > .35) ink = 1;
      const grain = bare ? 0 : piece.finish.variation * (4 * Math.sin(angle * 4 + v * .034) + 3 * Math.cos(angle * 7 - v * .04));
      const pigment = piece.carved?finish.map(c=>c*.68):finish[0] < 90 ? [165,109,61] : [70,45,29];
      for (let channel = 0; channel < 3; channel++) image.data[index * 4 + channel] = finish[channel] * (1 - ink) + pigment[channel] * ink + grain;
      image.data[index * 4 + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function bowl(piece) {
  const points = piece.points.map(([r,y])=>new THREE.Vector2(r,y));
  if(piece.reliefs?.length){
    for(let j=points.length-2;j>=0;j--){
      const a=points[j],b=points[j+1];
      points.splice(j+1,0,...[.25,.5,.75].map(k=>a.clone().lerp(b,k)));
    }
  }
  const segments = 84;
  const geometry = new THREE.LatheGeometry(points, segments);
  const positions = geometry.getAttribute('position');
  const rim = Math.max(...points.map(point => point.y));
  const width = Math.max(...points.map(point => point.x)) * 2;
  const scale = Math.min(.65 / width, .52 / rim);
  for (let i = 0; i < positions.count; i++) {
    const angle = Math.floor(i / points.length) * Math.PI * 2 / segments;
    const radius = points[i % points.length].x;
    const y = positions.getY(i);
    const weight = Math.min(1, Math.max(0, (y / rim - .60) / .39)) ** 1.35;
    const deformation = (piece.notches ?? []).reduce((sum, notch) => {
      const delta = Math.atan2(Math.sin(angle - notch.angle), Math.cos(angle - notch.angle));
      return sum + notch.depth * Math.exp(-.5 * (delta / .17) ** 2);
    }, 0);
    const dip = Math.min(rim * .43, deformation * weight);
    let lift=0;
    for(const f of piece.reliefs??[]){
      const x=((angle/(2*Math.PI)-f.u+1.5)%1-.5)*5/f.size;
      const dy=(i%points.length/(points.length-1)-f.v)*1.6/f.size;
      const a=Math.atan2(dy,x)-f.angle,d=Math.hypot(x,dy);
      const edge=f.kind==='花叶'?.03+.058*Math.cos(a)**6:.052+.033*Math.cos(3*a)**2;
      if(d<edge)lift=Math.max(lift,.071*Math.sqrt(1-(d/edge)**2)+.03*Math.exp(-d*d*3700));
    }
    const r = (radius + rim*lift - dip * .27) * scale;
    positions.setXYZ(i, Math.cos(angle) * r, (y - dip) * scale, Math.sin(angle) * r);
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const material = new THREE.MeshStandardMaterial({ map: colorTexture(piece), roughness: Math.max(.17, .83 - piece.finish.shine * .62), side: THREE.DoubleSide });
  const model = new THREE.Mesh(geometry, material);
  model.rotation.y = Math.PI;
  return model;
}

export function updateCollection(cases, collection) {
  for (const item of cases) {
    const piece = collection[item.number];
    if (item.piece?.id === piece?.id && !piece) continue;
    for (const mesh of [...item.shapeMount.children]) {
      mesh.geometry.dispose();
      mesh.material.map.dispose();
      mesh.material.dispose();
      item.shapeMount.remove(mesh);
    }
    item.piece = piece;
    if (piece) item.shapeMount.add(bowl(piece));
  }
}

export function readChapter(dialog, chapter) {
  const heading = dialog.querySelector('h2');
  const articles = dialog.querySelector('.chapter-body');
  const links = dialog.querySelector('.chapter-sources');
  const tabs = dialog.querySelector('.chapter-tabs');
  if (!tabs.children.length) {
    for (const topic of chapters) {
      const button = document.createElement('button');
      button.textContent = topic.tag;
      button.addEventListener('click', () => readChapter(dialog, topic));
      tabs.append(button);
    }
  }
  for (const [index, button] of Array.from(tabs.children).entries()) {
    button.setAttribute('aria-pressed', String(chapters[index] === chapter));
  }
  heading.textContent = chapter.title;
  articles.replaceChildren();
  links.replaceChildren();
  for (const [label, text] of chapter.paragraphs) {
    const title = document.createElement('h3');
    const body = document.createElement('p');
    title.textContent = label;
    body.textContent = text;
    articles.append(title, body);
  }
  for (const reference of chapter.references) {
    const link = document.createElement('a');
    link.href = reference.url;
    link.textContent = reference.label;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    links.append(link);
  }
  if (!dialog.open) dialog.showModal();
}
