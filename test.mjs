import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {pick,format,check} from './core.mjs'
const lines=f=>readFileSync(new URL(f,import.meta.url),'utf8').trim().split('\n')
const names=lines('data/names.txt'),rules=lines('beats.txt'),cards=lines('data/cards.jsonl').map(x=>JSON.parse(x))
assert.deepEqual([...new Set(cards.map(x=>x.name))],names)
assert.equal(new Set(cards.map(c=>c.key)).size,cards.length)
const scene='我今天找到一家好吃自助餐，结果不小心吃多了，差点交押金。'
const expected='发掘了！狂宴了！疯狂进食了！精神过载了！狂乱逃离了！'
assert.equal(format(pick(scene,names,rules)),expected)
assert.equal(format(['护驾！！！']),'护驾了！')
assert.throws(()=>check(['发掘','押金危机'],names))
assert.throws(()=>check(['狩猎','狩猎'],names))
let fake=false
const mock=createServer(async(req,res)=>{
 let body='';req.setEncoding('utf8');for await(const chunk of req)body+=chunk
 assert.equal(req.headers.authorization,'Bearer mock')
 assert.ok(JSON.parse(body).messages[0].content.includes('精神过载'))
 res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({cards:['发掘',fake?'押金危机':'狂宴']})}}]}))
})
mock.listen(0,'127.0.0.1');await once(mock,'listening')
const free=createServer().listen(0,'127.0.0.1');await once(free,'listening');let port=free.address().port;free.close()
const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('.',import.meta.url),env:{...process.env,PORT:String(port),MODEL:'mock',MODEL_KEY:'mock',MODEL_URL:'http://127.0.0.1:'+mock.address().port+'/v1/chat/completions'}})
try{
 await once(child.stdout,'data',{signal:AbortSignal.timeout(4000)})
 const base='http://127.0.0.1:'+port+'/api/'
 const query=(ai,style)=>fetch(base+'meme',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({scene,ai,style})})
 assert.deepEqual(await (await fetch(base+'cards')).json(),names)
 assert.deepEqual(await (await fetch(base+'cards?q=月底&category=钱包')).json(),['虚空'])
 assert.equal((await (await query(false,'short')).json()).cards.length,2)
 assert.equal((await query(false,'unknown')).status,400)
 assert.equal((await (await query(false)).json()).text,expected)
 assert.equal((await (await query(true)).json()).text,'发掘了！狂宴了！')
 fake=true;assert.equal((await query(true)).status,502)
 console.log('通过：牌名索引、原句、标点、假牌、重复牌、本地服务、模拟模型请求与拒绝无效输出。')
}finally{child.kill();mock.close()}
const {readHand}=await import('./core.mjs')
assert.equal(format(readHand(expected,names)),expected)
assert.deepEqual(readHand('发掘 狩猎 狂宴 疯狂进食 斋戒 潦草急就 逃脱计划 狂乱逃离',names),['发掘','狩猎','狂宴','疯狂进食','斋戒','潦草急就','逃脱计划','狂乱逃离'])
assert.equal(readHand('我今天没钱了！',names),null)
const faces=JSON.parse(readFileSync(new URL('data/faces.json',import.meta.url)))
for(const name of names){
 const f=faces[name]
 assert.equal(f.game,Math.max(...cards.filter(x=>x.name===name).map(x=>x.game)))
 assert.ok(f.desc.length&&f.desc.split('|').length%2)
}
console.log('通过：指定牌序、牌面完整性与二代优先。')

const {DEEPSEEK,apiConfig,endpointOf,messageBody,responseCards}=await import('./api.mjs')
const dc=apiConfig({...DEEPSEEK,key:'placeholder'})
assert.equal(dc.endpoint,'https://api.deepseek.com/chat/completions')
assert.equal(dc.model,'deepseek-flash')
assert.throws(()=>apiConfig({...DEEPSEEK,key:''}),/密钥|API Key/)
assert.throws(()=>endpointOf('http://example.com/v1'),/HTTPS/)
assert.throws(()=>endpointOf('https://example.org/v1?key=abc'))
assert.throws(()=>endpointOf('https://abc@example.org/v1'))
assert.equal(endpointOf('http://localhost:8111/v1/'),'http://localhost:8111/v1/chat/completions')
assert.equal(endpointOf('https://example.com/v2/chat/completions/'),'https://example.com/v2/chat/completions')
assert.equal(apiConfig({provider:'deepseek',base:'https://example.com/',model:'deepseek-flash',key:'test'}).endpoint,dc.endpoint)
let probe=messageBody(dc,names,scene,['狂宴'],true)
assert.equal(JSON.stringify(probe).includes(scene),false)
assert.equal(probe.response_format.type,'json_object')
assert.equal(probe.thinking.type,'disabled')
assert.deepEqual(responseCards({choices:[{message:{content:'```json\n{"cards":["内脏切除","逃脱计划"]}\n```'}}]},names),['内脏切除','逃脱计划'])
console.log('通过：DeepSeek 默认参数、自定义地址、固定测试样例与模型回复解析。')
const {fromKeywords,findCards,styleHand,STYLES}=await import('./core.mjs')
const tags=JSON.parse(readFileSync(new URL('data/life-tags.json',import.meta.url)))
assert.equal(Object.keys(tags).length,names.length)
for(const n of names)assert.ok(tags[n][0]&&tags[n][1])
assert.equal(new Set(names.map(n=>tags[n][0])).size,15)
assert.deepEqual(findCards('月底','钱包',names,tags,rules),['虚空'])
assert.ok(findCards('透支明天','',names,tags,rules).includes('预借时间'))
const prompt='准备减肥，但是晚上又吃了烧烤。'
assert.deepEqual(fromKeywords(prompt,names,rules,tags,'faithful'),['斋戒','狩猎','狂宴','悔恨'])
assert.deepEqual(fromKeywords(prompt,names,rules,tags,'wild'),['坚定不移','贪婪','疯狂进食','自我修复'])
assert.deepEqual(fromKeywords(prompt,names,rules,tags,'short'),['斋戒','狂宴'])
for(const n of names)for(const style of Object.keys(STYLES)){
 const cards=styleHand('单张牌', [n], style, tags)
 assert.ok(cards.every(c=>names.includes(c)))
 if(style==='short')assert.equal(cards.length,2)
}
console.log('通过：全库 890 张牌的标签覆盖、分类筛选、三种风格与极简张数校验。')
