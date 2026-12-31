const setupId='spire-ai-settings-1',modeId=setupId+'-mode'
let apiSession=null,preferences=null,localRelay=false,envReady=false,activeCall=null,testCall=null
function readSettings(){
 try{preferences=JSON.parse(localStorage.getItem(setupId))}catch{}
 try{
  const data=JSON.parse(sessionStorage.getItem(setupId))
  if(data)apiSession=apiConfig(data)
 }catch{}
}
function saveSettings(config){
 const {provider,base,model}=config
 apiSession=config;preferences={provider,base,model}
 try{localStorage.setItem(setupId,JSON.stringify(preferences))}catch{}
 try{sessionStorage.setItem(setupId,JSON.stringify(config))}catch{}
}
function clearSettings(){
 cancel();stopTest();preferences=null;apiSession=null
 try{sessionStorage.removeItem(setupId);sessionStorage.removeItem(modeId)}catch{}
 try{localStorage.removeItem(setupId)}catch{}
 $('mode').value='semantic';displayMode()
 $('apiDialog').close()
 message('已清除网页中的 API 设置，已切回本地 AI。')
}
function displayMode(){
 const provider=apiSession?.provider==='deepseek'?'DeepSeek':'自定义 API'
 $('remote').textContent=apiSession?provider:envReady?'服务端 API':'配置 API…'
 $('envMode').hidden=!(envReady&&apiSession)
 $('envMode').disabled=$('envMode').hidden
 const mode=$('mode').value
 const service=mode==='ai'&&apiSession?new URL(apiSession.endpoint).host:'服务端配置的模型'
 $('privacy').textContent=['ai','env'].includes(mode)?'出牌时将情景和牌名发送至 '+service:'本地处理，情景不会上传'
 $('settingsBtn').classList.toggle('configured',!!apiSession||envReady)
}
function feedback(text='',kind=''){
 $('connection').textContent=text;$('connection').dataset.state=kind
}
function stopTest(){
 testCall?.abort();testCall=null
 $('testApi').disabled=false;$('saveApi').disabled=false;$('testApi').textContent='测试连接'
}
function setProvider(provider){
 stopTest()
 const deep=provider==='deepseek'
 const existing=[apiSession,preferences].find(x=>x?.provider===provider)
 const init=existing||(deep?DEEPSEEK:{base:'',model:''})
 $('provider').value=provider
 $('apiBase').readOnly=deep
 $('apiBase').value=deep?DEEPSEEK.base:init.base
 $('apiModel').value=init.model
 $('apiModel').placeholder=deep?DEEPSEEK.model:'输入服务商提供的模型 ID'
 $('apiModel').setAttribute('list',deep?'modelHints':'')
 $('apiKey').type='password';$('reveal').textContent='显示'
 $('apiKey').value=existing?.key||''
 $('apiKey').placeholder=deep?'输入 DeepSeek API Key':'无需认证的服务可留空'
 $('apiLink').hidden=!deep
 $('baseHelp').textContent=deep?'使用 DeepSeek 官方接口。':'可填基础地址或完整的 /chat/completions 地址。'
 feedback()
}
function showSettings(){
 setProvider((apiSession||preferences||DEEPSEEK).provider)
 $('resetApi').hidden=!apiSession&&!preferences
 $('apiDialog').showModal()
 if($('provider').value==='deepseek')$('apiKey').focus()
 else $('apiBase').focus()
}
function draft(){
 return apiConfig({provider:$('provider').value,base:$('apiBase').value,model:$('apiModel').value,key:$('apiKey').value})
}
async function online(config,scene,previous,test,signal,style='faithful'){
 if(config&&!localRelay)return askModel(config,names,{scene,previous,test,signal,style,tags})
 if(!localRelay)throw Error('请打开 API 设置配置接口。')
 const path=test?'/api/test':'/api/meme'
 let res,data
 try{
  res=await fetch(path,{method:'POST',redirect:'error',signal,headers:{'Content-Type':'application/json'},
   body:JSON.stringify({config:config||undefined,ai:true,scene,previous,style})})
  data=await res.json()
 }catch{throw Error('本地服务连接中断，请重新启动服务。')}
 if(!res.ok)throw Error(data.error||'本地 API 请求失败。')
 if(test){if(!data.ok)throw Error('连接测试失败。');return}
 return check(data.cards,names)
}
async function testApi(){
 let config
 try{config=draft()}catch(e){return feedback(e.message,'bad')}
 const controller=testCall=new AbortController()
 $('testApi').disabled=true;$('testApi').textContent='测试中…';$('saveApi').disabled=true
 feedback('正在验证模型能否返回有效牌名…')
 try{
  await online(config,undefined,[],true,controller.signal)
  if(testCall===controller)feedback('连接成功，模型已返回有效牌名。','ok')
 }catch(e){if(testCall===controller)feedback(e.message,'bad')}
 finally{if(testCall===controller)stopTest()}
}
async function chooseRemote(mode,story,previous,style){
 const config=mode==='env'?null:apiSession
 if(!config&&!envReady)throw Error('请先填写 API 设置。')
 const controller=activeCall=new AbortController()
 try{return await online(config,story,previous,false,controller.signal,style)}
 finally{if(activeCall===controller)activeCall=null}
}
function initSettings(){
 readSettings()
 if(apiSession){
  let savedMode
  try{savedMode=sessionStorage.getItem(modeId)}catch{}
  $('mode').value=['semantic','local'].includes(savedMode)?savedMode:'ai'
 }
 displayMode()
 $('settingsBtn').onclick=showSettings
 $('apiClose').onclick=()=>$('apiDialog').close()
 $('apiDialog').onclose=()=>{stopTest();$('apiKey').value='';feedback()}
 $('provider').onchange=()=>setProvider($('provider').value)
 for(const id of ['apiBase','apiModel','apiKey'])$(id).oninput=()=>{
  stopTest();feedback()
  if(id==='apiBase'&&$('apiKey').value){
   $('apiKey').value=''
   feedback('接口地址已改变，请重新填写该服务的密钥。')
  }
 }
 $('reveal').onclick=()=>{
  const hidden=$('apiKey').type==='password'
  $('apiKey').type=hidden?'text':'password';$('reveal').textContent=hidden?'隐藏':'显示'
 }
 $('testApi').onclick=testApi
 $('resetApi').onclick=clearSettings
 $('apiForm').onsubmit=e=>{
  e.preventDefault()
  if(testCall)return
  let config
  try{config=draft()}catch(e){feedback(e.message,'bad');return}
  cancel();saveSettings(config)
  try{sessionStorage.setItem(modeId,'ai')}catch{}
  $('mode').value='ai';displayMode();$('apiDialog').close()
  message('已启用 '+config.model+'，点击「生成表情包」开始选牌。')
 }
 let previous=$('mode').value
 $('mode').onchange=()=>{
  cancel()
  if($('mode').value==='ai'&&!apiSession&&!envReady){$('mode').value=previous;showSettings();return}
  previous=$('mode').value
  try{sessionStorage.setItem(modeId,previous==='env'?'semantic':previous)}catch{}
  displayMode();message('已切换选牌模式。')
 }
 if(location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname))
  fetch('/api/status').then(r=>r.json()).then(j=>{localRelay=j.settings===true;envReady=localRelay&&j.ready===true;displayMode()}).catch(()=>{})
}
