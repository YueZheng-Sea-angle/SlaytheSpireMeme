import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {format,fromKeywords,readHand,STYLES,findCards} from './core.mjs'
import {DEEPSEEK,apiConfig,askModel} from './api.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const tags=JSON.parse(read('data/life-tags.json'))
const names=read('data/names.txt').trim().split('\n'),rules=read('beats.txt').trim().split('\n')
const {MODEL_URL,MODEL_KEY,MODEL,DEEPSEEK_API_KEY,PORT='4176'}=process.env
// Never combine credentials from the environment with an address supplied by the browser.
const envConfig=MODEL_URL&&MODEL_KEY&&MODEL?apiConfig({provider:'custom',base:MODEL_URL,key:MODEL_KEY,model:MODEL}):
 DEEPSEEK_API_KEY?apiConfig({...DEEPSEEK,key:DEEPSEEK_API_KEY}):null
const ready=!!envConfig
createServer(async(req,res)=>{
 const send=(status,data,type='application/json; charset=utf-8')=>{
  if(res.destroyed)return
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'})
  res.end(typeof data==='string'?data:JSON.stringify(data))
 }
 if(!['localhost:'+PORT,'127.0.0.1:'+PORT].includes(req.headers.host))return send(403,{error:'仅限本机'})
 try{
 if(req.method==='GET'&&req.url==='/')return send(200,read('index.html'),'text/html; charset=utf-8')
 if(req.method==='GET'&&/^\/assets\/(?:art[0-9]{1,2}|frames|weights)\.js$/.test(req.url))return send(200,read(req.url.slice(1)),'text/javascript; charset=utf-8')
 if(req.method==='GET'&&req.url==='/api/status')return send(200,{ready,settings:true})
 if(req.method==='GET'&&(req.url==='/api/cards'||req.url.startsWith('/api/cards?'))){
  const p=new URL(req.url,'http://localhost').searchParams
  return send(200,findCards(p.get('q')||'',p.get('category')||'',names,tags,rules))
 }
 if(req.method!=='POST'||!['/api/meme','/api/test'].includes(req.url))return send(404,{error:'未找到该接口'})
 const sameOrigin=req.headers.origin==='http://'+req.headers.host
 if((req.headers.origin&&!sameOrigin)||!req.headers['content-type']?.startsWith('application/json'))return send(403,{error:'仅支持同源 JSON 请求'})
 let raw='';req.setEncoding('utf8');for await(const chunk of req){raw+=chunk;if(raw.length>12000)return send(413,{error:'内容过长'})}
 let input
 try{input=JSON.parse(raw)}catch{return send(400,{error:'无效的 JSON。'})}
 const {scene,previous=[],ai=false,config,style='faithful'}=input||{}
 if(!Object.hasOwn(STYLES,style))return send(400,{error:'未知的玩梗风格。'})
 const test=req.url==='/api/test'
 if(!test&&(typeof scene!=='string'||!scene.trim()||scene.length>500))return send(400,{error:'请输入 1–500 字的情景。'})
 const manual=!test&&readHand(scene,names)
 if(manual||(!test&&!ai)){
  const cards=manual||fromKeywords(scene,names,rules,tags,style)
  return send(200,{cards,text:format(cards),mode:'local'})
 }
 if(config!==undefined&&!sameOrigin)return send(403,{error:'请从本地网页配置接口。'})
 let settings
 try{settings=config===undefined?envConfig:apiConfig(config)}catch(e){return send(400,{error:e.message})}
 if(!settings)return send(503,{error:'模型尚未配置。'})
 const abort=new AbortController()
 res.on('close',()=>abort.abort())
 try{
  const cards=await askModel(settings,names,{scene,style,tags,previous:Array.isArray(previous)?previous.filter(x=>names.includes(x)).slice(0,8):[],test,signal:abort.signal})
  return send(200,test?{ok:true}:{cards,text:format(cards),mode:'ai'})
 }catch(e){return send(502,{error:e.message})}
 }catch{send(500,{error:'请求失败，请检查输入或模型连接。'})}
}).listen(Number(PORT),'127.0.0.1',function(){
 const url='http://127.0.0.1:'+this.address().port+'/'
 console.log('尖塔梗大王 '+url+'  '+(ready?'已配置服务端模型':'可在网页配置 API'))
 if(process.argv.includes('--open')&&process.platform==='darwin'){
  console.log('请保留此窗口。按 Control+C 关闭服务。')
  spawn('/usr/bin/open',[url],{stdio:'ignore'}).on('error',()=>console.log('请手动打开 '+url))
 }
})
