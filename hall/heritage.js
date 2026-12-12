'use strict';
// UV coordinates are shared by the wheel, fired ware and the museum renderer.
function reliefHeight(items,u,v){
  let depth=0;
  for(const f of items){
    const x=((u-f.u+1.5)%1-.5)*5/f.size,y=(v-f.v)*1.6/f.size;
    if(Math.abs(x)>.1||Math.abs(y)>.1)continue;
    const a=Math.atan2(y,x)-f.angle,r=Math.hypot(x,y);
    const edge=f.kind==='花叶'?.03+.058*Math.cos(a)**6:.052+.033*Math.cos(3*a)**2;
    if(r<edge)depth=Math.max(depth,.071*Math.sqrt(1-(r/edge)**2)+.03*Math.exp(-r*r*3700));
  }
  return depth;
}
function cloudGlaze(rgb,u,v,m){
  const t=u*2*Math.PI;
  const wave=Math.sin(t*3+Math.sin(v*10+m.seed)*1.8+m.air*.03)+.64*Math.sin(t*7+v*16+m.seed);
  const opacity=clamp((wave*.17+.35)*m.thick+(100-m.score)*.002,0,.84);
  return mix(rgb,[224,232,214],opacity);
}
const lessons=[
 ['化妆土','深色的胎怎么衬出明净的釉？','在胎上施一层细白泥浆，遮盖深色胎面，再施釉。试着只改变白泥覆盖量，看看同一种青釉的变化。','白泥|深色|衬底|化妆|遮盖'],
 ['釉下褐彩','褐斑为什么像藏在釉里？','先在坯上用褐料点染，再罩釉烧成。转动盏身，观察褐斑在透明釉下形成的节奏。','褐|彩|点染|图案|笔|绘'],
 ['堆塑','怎样让一朵花投下影子？','将泥料塑成纹饰，贴合器身。沿外壁转动看轮廓，浮起的纹饰和画出来的线条会有不同的明暗。','泥花|堆|立体|浮雕|贴塑|花叶'],
 ['乳浊釉','为什么每次开窑都有差别？','乳浊釉能呈现柔和、朦胧的光泽。游戏用釉层厚度、风门或功率、火候和每窑独立的随机值模拟云斑。数值不是烧制配方。','乳浊|火候|窑变|云斑|温度|气氛'],
 ['婺州窑','婺州在哪里？','古婺州在今天的金华一带。婺州窑历史上分布于金华、衢州等地，当地粉砂岩红色黏土是重要原料。2014 年，浙江金华婺城区申报的婺州窑陶瓷烧制技艺列入第四批国家级非遗代表性项目名录，编号 Ⅷ-214。','哪里|金华|婺州|历史|非遗|材料|原料|起源|年份|红土'],
 ['烧造次序','怎样从泥到盏？','先备料，再拉坯、晾坯和修坯，之后按所选工艺装饰、施釉、烧成。真实制瓷的等待和判断远比游戏复杂。','流程|工序|步骤|制作|拉坯|晾坯|修坯'],
 ['宋代卷草纹盏','复原时先看什么？','这件见于公开图录的宋代婺州窑青黄釉卷草刻划纹盏，高 5.5 厘米，口径 16 厘米，底径 5 厘米。敞口、斜弧壁、小圈足。内外纹样各有变化，刻划与褐彩是不同的装饰方式。','宋代|复原|卷草|古盏|器形|刻划|尺寸']
];
const refs=[['中国非遗网 · 婺州窑陶瓷烧制技艺','https://www.ihchina.cn/project_details/14737.html'],['浙江省现代陶瓷艺术博物馆 · 邵文礼','https://www.zjmcam.com/newsinfo/11113726.html'],['宋盏图录 · 图 5','https://collection.sina.com.cn/cqty/20110505/155425183.shtml']];
function techniques(s){
  return [s.slip>0,(s.pattern?.strokes??s.strokes??[]).some(a=>!a.carved&&a.points.some(Boolean)),(s.pattern?.reliefs??s.reliefs??[]).length>0,s.glaze==='milky'];
}
function descriptors(s){
  const names=techniques(s).flatMap((b,i)=>b?[lessons[i][0]]:[]);
  if((s.pattern?.strokes??s.strokes??[]).some(a=>a.carved))names.push('卷草刻划');
  return names.join('、')||'素面';
}
function reviewLine(s){
  const ratio=s.height/(s.radii.at(-1)*2);
  return (s.radii.at(-1)>s.radii[4]?'敞口':'收口')+(ratio<.4?'浅腹':'深腹')+'，'+catalogItem('glaze',s.glaze).name+'，'+descriptors(s)+'。'+(s.firingScore==null?'':('火候 '+s.firingScore+' 分。'))+(s.stamp?'落'+s.stamp+'纹款。':'');
}
function scores(s){
  const r=s.radii.at(-1);
  const closeness=(a,b)=>Math.max(0,1-Math.abs(a/b-1)*1.5);
  return [Math.round(23*closeness(s.height/r,5.5/8)+15*closeness(s.foot/r,5/16)+(s.radii[4]<r?7:0)),s.glaze==='olive'?30:s.glaze==='celadon'?12:0,(s.pattern?.strokes??s.strokes??[]).some(a=>a.carved)?25:0];
}
function recordLesson(){
  const s=state.shape;
  if(workshop.challenge){s.copyScore=scores(s).reduce((a,b)=>a+b,0);workshop.challenge=false}
  s.day=workshop.day;
  s.study=workshop.intent||'';workshop.intent='';
}
const book=id('heritage'),folio=id('folio');
let pageVersion=0;
function para(t,tag='p'){const e=document.createElement(tag);e.textContent=t;folio.append(e);return e}
function link(i){const a=para(refs[i][0],'a');a.href=refs[i][1];a.target='_blank';a.rel='noopener noreferrer';folio.append('　')}
function actBtn(t,f){const b=button(t,f);folio.append(b);return b}
function selectCraft(f){
  if(!atWorkstation(6,7))return;
  f(state.shape);book.close();renderUI();saveDraft()
}
function slide(label,value,min,max,fn){
 const p=para(label+'　','label'),range=document.createElement('input');range.type='range';range.min=min;range.max=max;range.value=value;
 const n=document.createElement('span');n.textContent=value;range.oninput=()=>{n.textContent=range.value;fn(+range.value)};p.append(range,n);folio.append(document.createElement('br'))
}
function outline(s,compare){
 const el=document.createElement('canvas');el.width=600;el.height=156;folio.append(el);
 const c=el.getContext('2d');
 function cup(x,r,h,foot,label,color){
  c.fillStyle=color;c.beginPath();c.moveTo(x-foot,120);
  for(let i=0;i<9;i++)c.lineTo(x-r[i],110-h*i/8);
  for(let i=8;i>=0;i--)c.lineTo(x+r[i],110-h*i/8);
  c.lineTo(x+foot,120);c.fill();
  c.fillStyle='#efe4cb';c.font='16px Microsoft YaHei';c.textAlign='center';c.fillText(label,x,146)
 }
 const factor=110/Math.max(...s.radii,s.height);
 cup(150,s.radii.map(r=>r*factor),s.height*factor-10,s.foot*factor,'你的器形','#85a595');
 if(compare)cup(445,[36,44,53,63,74,84,94,103,110],65.6,34.4,'宋盏比例示意','#c2ac6c')
}
function openHeritage(tab='journal'){
  if(!book.open){keys.clear();pads.clear();book.showModal()}
  const version=++pageVersion;
  folio.replaceChildren();
  for(const [t,k] of [['手记','journal'],['窑坊讲解','ask'],['宋盏复原','copy'],['模型设置','setup']]){
    const b=actBtn(t,()=>openHeritage(k));b.setAttribute('aria-pressed',String(k===tab))
  }
  if(state.mode==='result')actBtn('作品鉴赏',()=>openHeritage('review'));
  if(atWorkstation(6))actBtn('装饰工艺',()=>openHeritage('craft'));
  if(atWorkstation(7))actBtn('试釉',()=>openHeritage('milk'));
  const s=state.shape;
  if(tab==='journal'){
    const archive=workshop.archive??[];
    const known=lessons.slice(0,4).map((_,i)=>[...archive].reverse().find(p=>techniques(p.shape)[i]));
    para('第 '+workshop.day+' 日　·　亲手实践 '+known.filter(Boolean).length+' / 4　·　烧成 '+workshop.firings+' 件','h3');
    if(workshop.challenge)para('正在复原宋盏。拉坯时留意高与口径之比，绘饰时选卷草刻划，最后施青黄釉。','article');
    lessons.slice(0,4).forEach(([name,q,info],i)=>{
      const first=known[i];
      para((first?'◆ ':'◇ ')+name+'　'+q,'h3');
      para(info+'\n'+(first?'首次实践 · '+first.name+'　'+reviewLine(first.shape):'待实践 · '+(i===3?'在施釉时选试乳浊釉。':'在绘饰时打开化妆土与堆塑。')),'article').style.whiteSpace='pre-line';
    });
    actBtn('看青釉堆塑人物罐 · 正背面实物',()=>id('exhibit-photos').showModal());
    para('窑次记录','h3');
    for(const piece of archive.slice(0,12)){
      const sh=piece.shape;
      actBtn(piece.name+' · '+descriptors(sh),()=>{
        folio.replaceChildren();actBtn('回到手记',()=>openHeritage());
        para(piece.name,'h3');outline(sh,true);para(reviewLine(sh));
        para('火候观察　'+(sh.firingScore==null?'未记录':sh.firingScore>=90?'火势较稳。可以换一种釉层作对比。':'下次少量补柴，留意热量滞后。'));
        if(sh.copyScore!=null)para('宋盏复原 '+sh.copyScore+' / 100');
        if(sh.review)para(sh.review,'article');
        const input=para('','textarea');input.placeholder='给下一窑的自己留一句话';input.maxLength=240;input.value=workshop.notes?.[piece.id]||'';
        actBtn('保存手记',()=>{(workshop.notes??={})[piece.id]=input.value;rememberWorkshop();openHeritage()})
      })
    }
    para('史料与图录','h3');link(0);link(1);link(2)
  }else if(tab==='craft'){
    para('白泥衬底 · 先于彩绘','h3');para(lessons[0][2]);
    let slip=Math.round((s.slip??.7)*100);
    const demo=para('','article');
    const update=()=>{demo.style.background='linear-gradient(90deg,rgb('+catalogItem('clay',s.clay).color.join(',')+') 50%,rgb('+mix(catalogItem('clay',s.clay).color,[229,213,180],slip/100).join(',')+') 50%)';demo.textContent='原胎　　　　　　　　　浸涂后';demo.style.textShadow='0 1px 3px black'};
    slide('浸涂覆盖量 %',slip,0,100,n=>{slip=n;update()});update();
    actBtn('浸涂并回到工位',()=>selectCraft(sh=>{sh.slip=slip/100;sh.tool='brush'}));
    actBtn('浸满白泥',()=>selectCraft(sh=>{sh.slip=1;sh.tool='brush'}));
    slipStudy(s);
    para('装饰 · 选工具后在盏上操作','h3');
    actBtn('蘸褐料自由画',()=>selectCraft(sh=>{sh.tool='brush';state.brushSize=.017}));
    actBtn('刻一圈卷草纹',()=>selectCraft(sh=>{addPreset(sh.pattern,'grass',true);sh.pattern.strokes.at(-1).carved=true;sh.tool='brush';state.paintSide='inner'}));
    para('堆塑 · 外壁点按贴合，按住拖动。A / D 转盏。');
    let size=s.petalSize??1,angle=s.petalAngle??0;
    slide('大小 %',size*100,65,150,n=>size=n/100);slide('旋转角度',angle,0,180,n=>angle=n);
    for(const kind of ['莲花','花叶'])actBtn('贴塑'+kind,()=>selectCraft(sh=>{Object.assign(sh,{tool:'relief',petal:kind,petalSize:size,petalAngle:angle});state.paintSide='outer'}));
    actBtn('撤销一枚',()=>selectCraft(sh=>sh.pattern.reliefs?.pop()));
  }else if(tab==='milk'){
    para('试烧 · 乳浊釉','h3');para(lessons[3][2]);
    let layer=s.layer??1;
    slide('釉层厚度 %',layer*100,55,155,n=>layer=n/100);
    actBtn('本窑试用乳浊釉',()=>selectCraft(sh=>{sh.glaze='milky';sh.layer=layer;state.glaze={inner:0,outer:0};sh.glazed=false}));
    para('这次试用不扣窑币。重新刷完内外壁后，记得观察火候对釉面的影响。','small')
  }else if(tab==='copy'){
    para('宋 · 青黄釉卷草刻划纹盏','h3');para(lessons[6][2]);
    outline(s,true);link(2);
    const [a,b,c]=scores(s);
    para('器形 '+a+' / 45　　釉色 '+b+' / 30　　纹饰 '+c+' / 25','article');
    para('练习目标　高约为口径的 34%，足径约为口径的 31%。修坯时收圈足，绘饰时打开工艺页刻卷草纹，施青黄釉。只比三项特征，分数用于游戏练习。');
    actBtn(workshop.challenge?'取消本次挑战':'下一件开窑时评分',()=>{workshop.challenge=!workshop.challenge;rememberWorkshop();openHeritage('copy')});
    if(!museumView.hidden)para('沿博物馆出口回工坊，在拉坯台开始制作。');
  }else if(tab==='setup'){
    modelSettings()
  }else{
    const review=tab==='review';
    para(review?'开窑鉴赏 · '+cupName():'你想了解什么？','h3');
    if(review){para(reviewLine(s),'article');slipStudy(s)}
    const q=para('','input');q.maxLength=240;q.placeholder='例如，为什么要给瓷器上化妆土？';q.hidden=review;
    const go=actBtn(review?'生成鉴赏词':'请讲解',async()=>{
      const question=review?'请根据这件作品的数据写一段简短鉴赏。':q.value.trim();
      if(!question)return;
      const data=review?reviewLine(s)+'高口比 '+(s.height/(2*s.radii.at(-1))).toFixed(2)+'，化妆土 '+Math.round((s.slip??0)*100)+'%。'+(s.layer?'釉层 '+Math.round(s.layer*100)+'%':''):'';
      const matches=lessons.map((_,i)=>i).filter(i=>new RegExp(lessons[i][3]).test(question+data)).sort((a,b)=>Number(a===4)-Number(b===4)).slice(0,3);
      if(review&&!matches.length)matches.push(4);
      const passages=matches.map(i=>lessons[i][2]);
      const local=review?reviewLine(s)+(techniques(s)[2]?'转到侧面，贴塑使原本平顺的轮廓有了起伏。':s.glaze==='milky'?'迎光转盏，细看云斑的浓淡变化。':'不妨将口沿与圈足对照，看看两者的宽窄如何影响整件作品的观感。'):passages.join('\n')||'手头资料暂时不能回答。可以问化妆土、堆塑、褐彩、乳浊釉或宋盏。';
      go.disabled=true;out.textContent='正在查阅手记…';
      let response=local,mode='离线 · 本地资料与规则';
      try{
        if(modelConfig&&passages.length){
          response=await queryModel(question,data,passages);mode='AI 生成 · 请对照资料核实'
        }
      }catch{mode='模型未连接，已使用离线资料与规则'}
      go.disabled=false;
      if(version!==pageVersion||!book.open)return;
      out.textContent=mode+'\n'+response;
      sources.replaceChildren();
      for(const i of new Set(matches.map(k=>k===6?2:k<4?1:0))){const a=document.createElement('a');a.href=refs[i][1];a.textContent=refs[i][0];a.target='_blank';a.rel='noopener noreferrer';sources.append(a,'　')}
      if(review){s.review=response;const piece=workshop.archive.find(p=>p.id===state.pieceId);if(piece){piece.shape.review=response;rememberWorkshop()}}
    });
    const out=para(review?s.review||'生成后，鉴赏摘要会印到作品卡上。':'','output'),sources=para('','div');
    if(!review)for(const question of ['婺州窑在哪里？','为何施化妆土？','褐彩与堆塑有何不同？','窑变是什么？'])actBtn(question,()=>{q.value=question;go.click()});
    q.onkeydown=e=>{if(e.key==='Enter')go.click()}
  }
  book.scrollTop=0;
}
let modelConfig=null;
function modelSettings(){
  para('可选 · 接入兼容 Chat Completions 的模型','h3');
  para('默认离线。启用后只向你填写的地址发送问题、相关资料与作品参数。密钥仅在当前页面内存中保存。请使用支持浏览器跨域请求的可信代理或本机服务。');
  const fields=['完整接口地址，例如 http://127.0.0.1:11434/v1/chat/completions','模型名称','密钥（本机服务可留空）'].map((t,i)=>{let f=para('','input');f.placeholder=t;f.autocomplete='off';if(i===2)f.type='password';return f});
  const msg=para(modelConfig?'已启用 '+modelConfig.model:'目前离线');
  actBtn('本页启用',()=>{
    try{let url=new URL(fields[0].value);
      if(!(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))||!fields[1].value.trim())throw Error();
      modelConfig={url,model:fields[1].value.trim(),key:fields[2].value.trim()};fields[2].value='';msg.textContent='已启用 '+modelConfig.model
    }catch{msg.textContent='请检查接口地址和模型名。远程服务需 HTTPS。'}
  });actBtn('恢复离线',()=>{modelConfig=null;openHeritage('setup')})
}
async function queryModel(question,data,passages){
 const {url,key,model}=modelConfig;
 const res=await fetch(url,{method:'POST',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000),headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify({model,messages:[{role:'system',content:'你是金华婺州窑讲解员。只依据给定资料和作品参数，用中文回应，限100字。资料不足明确说明。区分游戏数值和史实，勿虚构年代、作者或鉴定结论。'},{role:'user',content:JSON.stringify({question,data,passages})}]})});
 if(!res.ok)throw Error();
 const answer=(await res.json()).choices?.[0]?.message?.content?.trim();if(!answer)throw Error();return answer.slice(0,600)
}
id('journal').onclick=()=>openHeritage();id('critique').onclick=()=>openHeritage('review');
id('docent').onclick=()=>{if(document.pointerLockElement)document.exitPointerLock();openHeritage('ask')};
new MutationObserver(()=>id('docent').hidden=museumView.hidden).observe(museumView,{attributes:true,attributeFilter:['hidden']});
book.addEventListener('close',()=>{if(!museumView.hidden)museumView.contentWindow.focus()});

// Same profile and glaze, with a movable boundary between the two surfaces.
function slipStudy(s){
 const c=para('','canvas');c.width=600;c.height=172;
 const ctx=c.getContext('2d');
 const base=firedFinish({...s,fuel:s.fuel||3,slip:0}),light=firedFinish({...s,fuel:s.fuel||3,slip:1});
 const factor=120/Math.max(...s.radii,s.height);
 function draw(n){
   ctx.fillStyle='#171e1a';ctx.fillRect(0,0,600,172);
   for(let i=0;i<2;i++){
     ctx.save();ctx.beginPath();ctx.rect(i?n*6:0,0,i?600-n*6:n*6,172);ctx.clip();
     const g=ctx.createLinearGradient(175,0,425,0),rgb=(i?light:base).color;
     for(const [x,k] of [[0,.48],[.22,1.20],[.31,1.06],[.65,.94],[1,.4]])g.addColorStop(x,'rgb('+rgb.map(v=>Math.round(v*k)).join(',')+')');
     ctx.fillStyle=g;ctx.beginPath();
     for(let j=0;j<9;j++)ctx.lineTo(300-factor*s.radii[j],139-j*(s.height*factor-10)/8);
     for(let j=8;j>=0;j--)ctx.lineTo(300+factor*s.radii[j],139-j*(s.height*factor-10)/8);
     ctx.fill();ctx.fillRect(300-s.foot*factor,139,2*s.foot*factor,9);ctx.restore();
   }
   ctx.fillStyle='#f6dfaf';ctx.fillRect(n*6,0,1,172);ctx.font='17px Microsoft YaHei';ctx.fillText('原胎',28,34);ctx.fillText('施白泥',509,34);
 }
 draw(50);slide('同釉对照 · 左右拖动',50,0,100,draw);
 para('仅比较衬底对颜色的影响，省略纹样与窑变。','small');
}
