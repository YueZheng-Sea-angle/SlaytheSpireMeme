export const format=names=>names.map(n=>n.replace(/[！!。？?]+$/u,'')+'了！').join('')
export function pick(text, names, rules, alt=0){
 const story=text.toLowerCase(), hits=[]
 for(const line of rules){
   let [words,picks]=line.split('|')
   let positions=words.split(' ').map(w=>{
    const start=story.indexOf(w)
    if(start<0)return -1
    // 差点付出代价时，把逃过一劫留在该分句末尾。
    if(w.startsWith('差点')&&picks.startsWith('狂乱逃离'))return start+story.slice(start).split(/[，。！？；,!?]/)[0].length
    return start
   }).filter(i=>i>=0)
   if(!positions.length)continue
   const options=picks.split(' ')
   hits.push({i:Math.min(...positions),options:[...options.slice(alt%options.length),...options.slice(0,alt%options.length)]})
 }
 for(const n of names)if(story.includes(n.toLowerCase()))hits.push({i:story.indexOf(n.toLowerCase()),options:[n]})
 const out=[]
 for(const hit of hits.sort((x,y)=>x.i-y.i)){
  let n=hit.options.find(n=>names.includes(n)&&!out.includes(n))
  if(n&&!out.includes(hit.options[0]))out.push(n)
 }
 return out.length>6?[...out.slice(0,4),...out.slice(-2)]:out
}
export function check(arr,names){
 if(!Array.isArray(arr)||arr.length<2||arr.length>8||new Set(arr).size!==arr.length||!arr.every(n=>names.includes(n)))throw Error('模型返回的牌名不符合牌库或长度要求，请重抽。')
 return arr
}

// A pasted hand or finished meme should not be reinterpreted as a story.
export function readHand(text,names){
 const s=text.trim(),lookup=new Map(names.map(n=>[n,n]))
 for(const n of names)lookup.set(format([n]).slice(0,-1),n)
 if(lookup.has(s))return [lookup.get(s)]
 for(const parts of [s.split(/[！!\n、]+/u),s.split(/[！!\n、\s,，]+/u)]){
  let cards=parts.map(s=>s.trim()).filter(Boolean).map(s=>lookup.get(s))
  if(cards.length>0&&cards.length<=8&&cards.every(Boolean))return cards
 }
 return null
}

export const STYLES={
 faithful:{title:'精准还原',tip:'按事情发生的顺序，保留转折和结局。',prompt:'还原原情景，按真实时间顺序选牌，避免添油加醋。'},
 wild:{title:'抽象发疯',tip:'夸张联想，给结尾来个反转。',prompt:'用夸张的动作、字面双关和意外的自我辩解制造反转。让人能猜出原故事，不要堆同义词。'},
 short:{title:'极简暴击',tip:'只留两张牌，第一张铺垫，第二张收尾。',prompt:'严格只给两张牌。挑选矛盾最强的两个瞬间，如原本的决心和实际的下场。'}
}
export function tagHits(scene,tags,limit=8){
 const text=scene.toLowerCase(),hits=[]
 for(const [name,[category,...words]] of Object.entries(tags)){
  let best=null
  for(const word of words){
   const pos=text.indexOf(word.toLowerCase())
   if(pos!==-1&&(!best||word.length>best.word.length))best={name,pos,word,category}
  }
  if(best)hits.push(best)
 }
 hits.sort((a,b)=>a.pos-b.pos||b.word.length-a.word.length)
 return hits.filter((h,i)=>!hits.slice(0,i).some(p=>p.pos+p.word.length>=h.pos+h.word.length)).slice(0,limit)
}

export function findCards(query,category,names,tags,rules){
 const q=query.trim().toLowerCase()
 const hints=new Set(q?rules.filter(l=>l.split('|')[0].includes(q)).flatMap(l=>l.split('|')[1].split(' ')):[])
 const matches=[]
 for(const n of names){
  const [group,...words]=tags[n]
  if(category&&group!==category)continue
  const name=n.toLowerCase()
  const score=!q?1:name===q?9:name.includes(q)?8:words.includes(q)?7:words.some(w=>w.toLowerCase().includes(q))?6:hints.has(n)?5:group.includes(q)?4:0
  if(score)matches.push({n,score})
 }
 return matches.sort((a,b)=>b.score-a.score).map(x=>x.n)
}

// Reinterpret actions as exaggerations, keeping the order of the original beats.
const overdrive={
 发掘:'探寻',发现:'洞见',狩猎:'贪婪之手',狂宴:'吞噬生命',疯狂进食:'突破极限',精神过载:'超临界态',狂乱逃离:'高速脱离',
 斋戒:'坚定不移',贪婪:'贪婪之手',悔恨:'自我修复',疼痛:'无尽苦痛',计划妥当:'深谋远虑',早有准备:'先见之明',
 休眠:'内心宁静',睡眠不佳:'夜魇',执迷:'心灵腐化',循环:'递归',午夜:'幽冥之界',当头棒喝:'末日降临',失忆:'内存清理',
 死亡行军:'征召上前',逃脱计划:'高速脱离',压制:'暴政',横祸:'陨石打击',预借时间:'死亡行军',重构:'改造现实',回环踢:'时之沙',
 懒惰:'融入暗影',拖延:'预借时间',倒数计时:'大限已至',潦草急就:'疯狂科学',华丽收场:'神化',破灭:'末日降临',
 部署:'创世纪',灾祸:'大爆炸',热修复:'机械降神',重启:'死者苏生',友谊:'命运同担',背刺:'千穿百刺',笨拙:'愚行',
 群星荟萃:'群起攻之',暴露:'闪亮登场',羞耻:'立地升天',幽魂形态:'化体为空',暴怒:'恶魔形态',坚韧:'永恒铠甲',
 乾坤一掷:'孤注一掷',大奖:'天选',富足:'王国资产',贪婪之手:'慷慨捐助',债务:'铃铛的诅咒',虚空:'黑洞',恋人:'灵魂绑定',
 心灵震慑:'心灵腐化',充电:'双倍能量',耗尽:'化体为空',死者苏生:'涅槃',放松:'立地升天',喜悦:'欣喜若狂',
 活动肌肉:'金刚臂',出击:'冲锋！！',无处可逃:'死亡之门',压扁:'压缩',雷暴:'雷霆打击',受伤:'碎骨',硬撑:'不死'
}
const twist={职场:'无尽苦痛',学习:'机械降神',社交:'幽魂形态',干饭:'自我修复',钱包:'斋戒',心情:'发泄',出行:'迫降',数码:'重启',娱乐:'执迷',作息:'死者苏生',运动:'突破极限',健康:'自我修复',感情:'心神不宁',日常:'混沌',意外:'惊逃'}
const distinct=arr=>[...new Set(arr.filter(Boolean))]
export function styleHand(scene,base,style,tags,alt=0){
 const valid=arr=>distinct(arr).filter(n=>Object.hasOwn(tags,n))
 let beats=valid(base)
 if(!beats.length)return []
 const contrast=/(减肥|控糖|节食|减脂|不吃|斋戒).*(烧烤|烤肉|火锅|自助餐|炸鸡|大餐|夜宵|宵夜|奶茶|蛋糕|烤串)/s.test(scene)&&!/(没吃|忍住了|拒绝了|戒掉了)/.test(scene)
 const closesOnFood=contrast&&!/(胃疼|肚子疼|吃撑|吃多|押金|住院|呕吐|拉肚子)/.test(scene)
 if(closesOnFood&&beats.length<=4){
  const suffix=/(甜品|奶茶|蛋糕)/.test(scene)?'贪婪':'狂宴'
  if(style==='short')return alt%2?['坚定不移','疯狂进食']:['斋戒',suffix]
  if(style==='wild')return alt%2?['节制','贪婪之手','吞噬生命','涅槃']:['坚定不移','贪婪','疯狂进食','自我修复']
  return alt%2?['节制','贪婪','疯狂进食','愧疚']:['斋戒','狩猎',suffix,'悔恨']
 }
 const last=beats.at(-1),end=twist[tags[last][0]]
 if(style==='short'){
  if(beats.length===1)return valid([beats[0],end,overdrive[last],'停顿']).slice(0,2)
  let first=beats.find(n=>['斋戒','计划妥当','富足','逃脱计划','休眠','狂宴','勤学精进'].includes(n)&&n!==last)||beats[0]
  if(alt%2&&beats.length>2)first=beats[0]===first?beats[1]:beats[0]
  return [first,last]
 }
 if(style==='wild'){
  let wild=valid(beats.map((n,i)=>overdrive[n]&&(!alt||i%2===0)?overdrive[n]:n))
  if(wild.length<3||wild.join()===beats.join())wild=valid([...wild,end,'混沌','神化']).slice(0,Math.max(3,wild.length+1))
  return wild.length>6?[...wild.slice(0,4),...wild.slice(-2)]:wild
 }
 return beats
}
export function fromKeywords(scene,names,rules,tags,style='faithful',alt=0){
 const base=pick(scene,names,rules,alt)
 const matches=base.length?base:tagHits(scene,tags,6).map(x=>x.name)
 return styleHand(scene,matches,style,tags,alt)
}
