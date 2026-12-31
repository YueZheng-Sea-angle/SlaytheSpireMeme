// Optional development test. Requires playwright-core and an installed Chromium browser.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {join}=require('node:path')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {createServer}=require('node:http')
async function checkBrowser(){
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 const mock=createServer(async(req,res)=>{
  let text='';req.setEncoding('utf8');for await(let chunk of req)text+=chunk
  assert.equal(req.headers.authorization,'Bearer mock')
  assert.ok(JSON.parse(text).messages.length>1)
  res.end(JSON.stringify({choices:[{message:{content:'{"cards":["斋戒","狂宴","悔恨"]}'}}]}))
 })
 let child
 try{
 const p=await b.newPage({acceptDownloads:true,viewport:{width:1350,height:910}})
 const problems=[]
 p.on('pageerror',e=>problems.push(e.message))
 p.on('request',r=>{if(!/^(file:|blob:|data:|http:\/\/127\.0\.0\.1:)/.test(r.url()))problems.push(r.url().slice(0,110))})
 const wait=()=>p.waitForFunction(()=>typeof surface!=='undefined'&&surface&&!busy)
 await p.goto(pathToFileURL(join(__dirname,'index.html')).href)
 await wait()
 await p.click('#go');await wait()
 assert.equal(await p.textContent('#line'),'发掘了！狂宴了！疯狂进食了！精神过载了！狂乱逃离了！')
 assert.equal(await p.evaluate(()=>!!startAI&&window.localWeights===null),true)
 await p.fill('#scene','最信任的人偷偷将我的事告诉了别人，真希望能钻进地缝里。')
 await p.click('#go');await wait()
 console.log('语义检索',await p.textContent('#line'))
 assert.ok(await p.evaluate(()=>hand.length>0&&hand.every(n=>names.includes(n))))
 await p.getByRole('button',{name:'减肥夜宵'}).click();await wait()
 for(const [style,text] of [['faithful','斋戒了！狩猎了！狂宴了！悔恨了！'],['wild','坚定不移了！贪婪了！疯狂进食了！自我修复了！'],['short','斋戒了！狂宴了！']]){
  await p.click('[data-style="'+style+'"]');await wait()
  assert.equal(await p.textContent('#line'),text)
 }
 await p.click('#add');await p.fill('#filter','月底')
 assert.equal(await p.locator('#found button').count(),2)
 await p.selectOption('#tagSelect','钱包')
 assert.equal(await p.locator('#found button').count(),1)
 await p.click('#found button');await wait()
 assert.equal(await p.textContent('#line'),'斋戒了！狂宴了！虚空了！')
 await p.locator('#hand button').last().click()
 await p.locator('#lifeInfo button').filter({hasText:'月底'}).click()
 assert.equal(await p.textContent('#deckTitle'),'替换「虚空」')
 await p.click('#close')
 console.log('通过：三种本地风格、标签与类别联查、从牌库加牌及按标签换牌。')
 await p.fill('#scene','发掘了！狂宴了！疯狂进食了！精神过载了！狂乱逃离了！')
 await p.click('#go');await wait();assert.equal(await p.textContent('#dims'),'2020 × 2072 px')
 await p.click('#original');await wait();assert.equal(await p.textContent('#dims'),'2688 × 2072 px')
 for(const id of ['jpg','png']){
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)])
  assert.ok(dl.suggestedFilename().endsWith('.'+id));assert.equal(await dl.failure(),null)
 }
 await p.locator('#hand button').first().click();await p.click('#right');await wait()
 await p.click('#replace');await p.fill('#filter','击掌');await p.click('#found button');await wait()
 assert.match(await p.textContent('#line'),/^狩猎了！击掌了！/)
 await p.locator('#hand button').first().click();await p.click('#remove');await wait()
 await p.click('#add');await p.fill('#filter','执迷');await p.click('#found button');await wait()
 await p.selectOption('#cols','2');await wait();assert.equal(await p.textContent('#dims'),'1352 × 4144 px')
 await p.setViewportSize({width:375,height:830})
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 // A full-size green orb used to cover the entire illustration without affecting text metrics.
 const orbCheck=await p.evaluate(async()=>{
  const legacy=Object.entries(faces).filter(([,c])=>c.game===1&&c.pool==='silent'&&c.cost!==null)
  const sprite=await getImage('CardGreenOrb')
  const c=document.createElement('canvas');c.width=c.height=512
  const g=c.getContext('2d');g.translate(256,256);drawLegacyOrb(g,sprite)
  const data=g.getImageData(0,0,512,512).data
  let pixels=0,spill=0
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]<25)continue
   const x=(i/4)%512,y=Math.floor(i/2048)
   pixels++
   if(x<82||x>=162||y<22||y>=102)spill++
  }
  const pic=await poster(['内脏切除'])
  const ctx=pic.getContext('2d')
  const art=ctx.getImageData(190,255,290,165).data
  let red=0
  for(let j=0;j<art.length;j+=4)if(art[j]>125&&art[j]>art[j+1]*2)red++
  return {count:legacy.length,pixels,spill,red}
 })
 assert.equal(orbCheck.count,24);assert.ok(orbCheck.pixels>1800);assert.equal(orbCheck.spill,0)
 assert.ok(orbCheck.red>1000,JSON.stringify(orbCheck))
 console.log('通过：一代静默猎手费用图标边界与内脏切除插画像素检查。')
 const result=await p.evaluate(async()=>{
  let count=0,min=99
  const g=document.createElement('canvas').getContext('2d')
  for(let i=0;i<names.length;i+=8){
   const list=names.slice(i,i+8),image=await poster(list)
   for(let n of list){
    const {lines,size}=fitLines(g,n,faces[n].desc)
    const text=lines.map(l=>l.line.map(t=>t.char).join('')).join('')
    if(text!==faces[n].desc.replace(/[|\n]/g,''))throw Error(n+' 文本校验失败')
    if(lines.some(l=>l.sum>241))throw Error(n+' 效果越界')
    min=Math.min(min,size);count++
   }
   image.width=1;image.height=1
  }
  return {count,min}
 })
 console.log('牌面全量检查',result)
 assert.equal(result.count,890)
 mock.listen(0,'127.0.0.1');await once(mock,'listening')
 const free=createServer().listen(0,'127.0.0.1');await once(free,'listening');let port=free.address().port;free.close()
 child=spawn(process.execPath,['server.mjs'],{cwd:__dirname,env:{...process.env,PORT:String(port),MODEL:'mock',MODEL_KEY:'mock',MODEL_URL:'http://127.0.0.1:'+mock.address().port+'/v1/chat/completions'}})
 await once(child.stdout,'data',{signal:AbortSignal.timeout(5000)})
 await p.goto('http://127.0.0.1:'+port+'/');await wait()
 await p.click('#go');await wait();assert.equal(await p.evaluate(()=>window.localWeights===null),true)
 await p.selectOption('#mode','ai');await p.click('#go');await wait()
 assert.equal(await p.textContent('#line'),'斋戒了！狂宴了！悔恨了！')
 assert.equal(await p.textContent('#dims'),'2020 × 1036 px')
 assert.deepEqual(problems,[])
 console.log('通过：浏览器离线推理、文本校对、导出、换牌、移动、响应式布局、HTTP 本地推理与模拟 API 出图。')
 }finally{child?.kill();mock.close();await b.close()}
}
checkBrowser().catch(e=>{console.error(e);process.exitCode=1})
