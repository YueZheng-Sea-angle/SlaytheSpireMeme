const pictures={}, loaded=new Map(), bitmaps=new Map()
function loadAsset(file){
 if(!loaded.has(file))loaded.set(file,new Promise((yes,no)=>{
  let tag=document.createElement('script');tag.src='assets/'+file+'.js'
  tag.onload=()=>{tag.remove();yes()}
  tag.onerror=()=>{tag.remove();loaded.delete(file);no(Error('资源未加载，请保留 index.html 旁的 assets 目录。'))}
  document.head.append(tag)
 }))
 return loaded.get(file)
}
async function getImage(key){
 if(bitmaps.has(key))return bitmaps.get(key)
 const img=new Image();if(!pictures[key])throw Error('缺少素材 '+key)
 img.src=pictures[key];await img.decode();bitmaps.set(key,img)
 if(bitmaps.size>96)bitmaps.delete(bitmaps.keys().next().value)
 return img
}
let fontReady
async function prepare(names){
 await Promise.all([loadAsset('frames'),...names.map(n=>loadAsset('art'+Math.floor(faces[n].art/16)))])
 if(!fontReady)fontReady=new FontFace('Spire','url('+window.spireFont+')').load().then(f=>document.fonts.add(f))
 await fontReady
 return Promise.all(names.map(n=>getImage(faces[n].art)))
}
const tintTable={ironclad:[.025,.85,1],silent:[.32,.45,1.2],colorless:[1,0,1.2],defect:[.55,.9,1],necrobinder:[.965,.55,1.2],regent:[.12,1.5,1.2],fool:[.16,.4,1.3],black:[.85,.05,.55],rare:[.563,1.198,1.14],event:[.875,.85,.9],status:[.634,.35,.8],uncommon:[1,1,1],common:[1,0,.85],curse:[.27,1.1,.9],ancient:[0,.2,.9],quest:[.515,1.727,.9]}
const tinted=new Map()
async function material(key,tint){
 if(!tint||tint==='uncommon')return getImage(key)
 if(tinted.has(key+tint))return tinted.get(key+tint)
 const src=await getImage(key),c=document.createElement('canvas');c.width=src.width;c.height=src.height
 let g=c.getContext('2d');g.drawImage(src,0,0)
 let p=g.getImageData(0,0,c.width,c.height),d=p.data,[h,s,v]=tintTable[tint],a=(1-h)*Math.PI*2,co=Math.cos(a)*s,si=Math.sin(a)*s
 for(let n=0;n<d.length;n+=4){
  let r=d[n],g=d[n+1],b=d[n+2],y=.2989*r+.587*g+.114*b,i=.5959*r-.2774*g-.3216*b,q=.2115*r-.5229*g+.3114*b,I=i*co-q*si,Q=i*si+q*co
  d[n]=v*(y+.956*I+.621*Q);d[n+1]=v*(y-.272*I-.647*Q);d[n+2]=v*(y-1.107*I+1.705*Q)
 }
 g.putImageData(p,0,0);tinted.set(key+tint,c);return c
}
function letter(g,text,x,y,sz,max,outline,fill='#fff9e9',edge='#211914',font='Spire'){
 g.save();g.textAlign='center';g.textBaseline='alphabetic';g.font=sz+'px '+font
 const width=g.measureText(text).width
 if(width>max)g.font=(max*sz/width)+'px '+font
 let m=g.measureText(text);y+=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
 g.fillStyle=fill;g.strokeStyle=edge;g.lineWidth=outline;g.lineJoin='round'
 if(outline){g.shadowColor='#10091480';g.shadowBlur=3;g.shadowOffsetY=3;g.strokeText(text,x,y);g.shadowColor='transparent'}
 g.fillText(text,x,y);g.restore()
}
const cuts={'发掘':'选择一张已|消耗|的牌，\n将其放入你的手牌。\n|消耗|。','狩猎':'造成10点伤害。\n|斩杀|时，额外获得\n一次卡牌奖励。\n|消耗|。','狂宴':'造成10点伤害。\n|斩杀|时，永久获得\n3点最大生命值。\n|消耗|。','疯狂进食':'在本回合内\n获得5点|力量|。','斋戒':'获得3点|力量|。\n获得3|敏捷|。\n每回合开始时\n少获得1@。','逃脱计划':'抽1张牌。\n如果抽到的是技能牌，\n则获得3点|格挡|。','精神过载':'获得◆◆◆。\n抽2张牌。\n在你的回合开始时，\n给予自身3层|灾厄|。'}
function fitLines(g,name,desc){
 const raw=cuts[name]||desc
 const icons='◆@★',punct='，。、！？；：）'
 let best,penalty=Infinity
 const initial=({'发掘':24.5,'逃脱计划':24.7,'狩猎':25,'狂宴':25,'斋戒':25,'疯狂进食':27,'狂乱逃离':25.5,'精神过载':25})[name]||26;for(let size=initial;size>=10;size-=.5){
  g.font=size+'px Spire'
  let gold=false,lines=[],widows=0,broken=0
  for(const para of raw.split('\n')){
   const glyphs=[]
   for(let char of para){
    if(char==='|'){gold=!gold;continue}
    let width=icons.includes(char)?size*1.13:punct.includes(char)?size*.5:g.measureText(char).width
    glyphs.push({char,gold,width})
   }
   // Minimise ragged edges while keeping punctuation, numbers and highlighted words together.
   const m=glyphs.length,dp=Array(m+1);dp[m]={cost:0}
   for(let i=m-1;i>=0;i--){
    let sum=0
    for(let j=i;j<m;j++){
     sum+=glyphs[j].width;if(sum>240)break
     const t=glyphs[j],next=glyphs[j+1]
     if(next&&(punct.includes(next.char)||(/\d/.test(t.char)&&/\d/.test(next.char))))continue
     if(!dp[j+1])continue
     const split=next&&t.gold&&next.gold?1:0
     let cost=dp[j+1].cost+10+split*5+((240-sum)/100)**2
     if(next&&punct.includes(t.char))cost-=3
     if(!dp[i]||cost<dp[i].cost)dp[i]={cost,end:j+1,sum,split}
    }
   }
   if(!dp[0])throw Error('排版失败 '+name)
   for(let i=0;i<m;i=dp[i].end){
    let {end,sum,split}=dp[i]
    if((i>0||end<m)&&sum<size*2.6)widows++
    broken+=split
    lines.push({line:glyphs.slice(i,end),sum})
   }
  }
  const step=size*(lines.length>4?1.22:1.32)
  if((lines.length-1)*step+size>129)continue
  const score=26-size+lines.length*1.2+widows*4+broken*1.25
  if(score<penalty){penalty=score;best={lines,step,size}}
  if(26-size>=penalty)break
 }
 if(!best)throw Error('无法排版 '+name)
 g.font=best.size+'px Spire'
 return best
}
function body(g,name,card,orb){
 g.save();const {size,step,lines}=fitLines(g,name,card.desc)
 let ref=g.measureText('国'),dy=(ref.actualBoundingBoxAscent-ref.actualBoundingBoxDescent)/2
 g.textAlign='left';g.textBaseline='alphabetic';g.lineJoin='round';g.strokeStyle='#170f17cc';g.lineWidth=1.65
 lines.forEach(({sum,line},i)=>{
  let x=-sum/2+('。，'.includes(line.at(-1).char)?size*.11:0),y=110+(i-(lines.length-1)/2)*step
  for(let {char,gold,width} of line){
   if(char==='◆'||char==='@')g.drawImage(orb,x,y-width/2,width,width)
   else if(char==='★')star(g,x+width/2,y,width*.51)
   else{g.fillStyle=gold?'#ffd76b':'#fffaf1';g.strokeText(char,x,y+dy);g.fillText(char,x,y+dy)}
   x+=width
  }
 })
 g.restore()
}
function star(g,x,y,r){
 g.save();g.translate(x,y);g.beginPath()
 for(let i=0;i<10;i++){let a=i*Math.PI/5,rad=r*(i%2?.53:1);g.lineTo(Math.sin(a)*rad,-Math.cos(a)*rad)}
 g.closePath();g.lineJoin='round';g.lineWidth=r*.11;g.strokeStyle='#6c3d15';g.stroke();g.fillStyle='#ffcd47';g.fill();g.restore()
}
function drawLegacyOrb(g,icon){
 // Most first-game icons are positioned on a transparent card-sized sheet.
 // CardGreenOrb is a standalone 164px sprite with no card margins.
 g.save()
 g.beginPath();g.rect(-174,-234,80,80);g.clip()
 if(icon.naturalWidth===164)g.drawImage(icon,-174,-234,80,80)
 else g.drawImage(icon,-256,-256,512,512)
 g.restore()
}
async function drawFace(g,name,img){
 const card=faces[name],{game,kind,cost,star:stars,pool,rarity}=card
 const old=game===1,role=kind==='攻击'?'Attack':kind==='能力'?'Power':'Skill',frame=role.toLowerCase()
 const colors={watcher:'Purple',ironclad:'Red',silent:'Green',defect:'Blue',colorless:'Colorless',curse:'Curse'}
 const deck=['ironclad','silent','regent','defect','necrobinder','fool'].includes(pool)?pool:'colorless'
 let orb=await getImage(pool==='watcher'?'PurpleEnergy':'energy_'+deck)
 if(old){
  let rarity1=['Rare','Uncommon'].includes(rarity)?rarity:'Common'
  const base=async n=>g.drawImage(await getImage(n),-256,-256,512,512)
  await base('Bg'+role+colors[pool]);g.drawImage(img,-124,-163,248,188)
  await base('Frame'+role+rarity1);await base('Banner'+rarity1)
  if(cost!==null)drawLegacyOrb(g,await getImage('Card'+(pool==='curse'?'Colorless':colors[pool])+'Orb'))
 }else{
  let banner=rarity==='Token'?'common':rarity==='Basic'?'common':rarity.toLowerCase()
  if(card.tall)g.drawImage(img,0,0,img.width,img.width*.76,-125,-168,250,190)
  else g.drawImage(img,-125,-168,250,190)
  g.drawImage(await material('card_frame_'+frame+'_s',pool==='curse'?'black':deck),-150,-211,300,422)
  g.drawImage(await material('card_portrait_border_'+frame+'_s',banner),-137.5,-164,275,210)
  g.drawImage(await material('card_banner',banner),-163,-207,327,83)
  g.drawImage(await material('card_portrait_border_plaque_s',banner),-34,1,68,37)
  if(cost!==null)g.drawImage(orb,-166,-227,64,64)
 }
 letter(g,name,0,old?-175:-176,27,205,4.3)
 if(cost!==null)letter(g,String(cost),-134,-194,39,47,5,'#fff','#221b20','"Arial Black", Spire')
 if(stars!==null){star(g,-134,-133,32);letter(g,String(stars),-134,-132,29,35,4)}
 letter(g,kind,0,old?21:18,old?16.5:18,48,0,'#241923')
 body(g,name,card,orb)
 letter(g,format([name]),8,242,42,305,4.5,'#ffe185','#241609')
}
async function poster(names,columns=0){
 if(!names.length)throw Error('请先选牌。')
 const imgs=await prepare(names),n=names.length
 const cols=Math.min(n,columns||[0,1,2,3,2,3,3,4,4][n]),rows=Math.ceil(n/cols)
 const canvas=document.createElement('canvas')
 canvas.width=(cols*334+8)*2;canvas.height=1036*rows
 const g=canvas.getContext('2d');g.fillStyle='#14141c';g.fillRect(0,0,canvas.width,canvas.height);g.scale(2,2);g.imageSmoothingQuality='high'
 for(let i=0;i<n;i++){
  const r=Math.floor(i/cols),rowLen=Math.min(cols,n-r*cols)
  g.save();g.translate(171+334*((i%cols)+(cols-rowLen)/2),236+518*r)
  await drawFace(g,names[i],imgs[i]);g.restore()
 }
 return canvas
}
