function vectorWorker(){
 const bytes=b64=>Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0))
 let model,vectors,labels
 onmessage=async({data})=>{
  try{
   if(data.init){
    ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.simd=true
    const url=URL.createObjectURL(new Blob([bytes(data.wasm)],{type:'application/wasm'}))
    ort.env.wasm.wasmPaths={'ort-wasm-simd.wasm':url}
    labels=data.keys;vectors=new Int8Array(bytes(data.index).buffer)
    model=await createEncoder(ort,bytes(data.model),data.vocab)
    URL.revokeObjectURL(url);postMessage({ready:true});return
   }
   const rows=await model(data.texts)
   const lists=rows.map(row=>{
    let best=new Map()
    labels.forEach((name,i)=>{
     let sum=0
     for(let k=0;k<512;k++)sum+=row[k]*vectors[i*512+k]
     let score=sum/360
     if(score>(best.get(name)||-1))best.set(name,score)
    })
    return [...best].sort((a,b)=>b[1]-a[1]).slice(0,14)
   })
   postMessage({id:data.id,lists})
  }catch(e){postMessage({id:data.id,error:e.message})}
 }
}
let startAI,seq=0
const waiting=new Map()
async function startModel(){
 await loadAsset('weights')
 const {runtime,...weights}=window.localWeights
 const source=URL.createObjectURL(new Blob([runtime,'\n;',createEncoder.toString(),'\n;(',vectorWorker.toString(),')()'],{type:'text/javascript'}))
 const worker=new Worker(source)
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{worker.terminate();reject(Error('本地模型初始化超时'))},60000)
  worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message||'模型无法启动'));waiting.forEach(t=>t.reject(Error('模型运行中断')));waiting.clear()}
  worker.onmessage=({data})=>{
   if(data.ready){clearTimeout(timer);URL.revokeObjectURL(source);window.localWeights=null;resolve(worker)}
   else if(data.id){let item=waiting.get(data.id);waiting.delete(data.id);if(item)data.error?item.reject(Error(data.error)):item.resolve(data.lists)}
   else{clearTimeout(timer);reject(Error(data.error||'本地模型启动失败'))}
  }
  worker.postMessage({...weights,init:true})
 })
}
async function rank(texts){
 if(!startAI)startAI=startModel()
 const worker=await startAI
 return new Promise((resolve,reject)=>{
  const id=++seq
  waiting.set(id,{resolve,reject});worker.postMessage({id,texts})
 })
}
function splitStory(s){
 let chunks=s.split(/[，。；！？、,;!?\n]+|(?:结果|后来|接着|然后|可是|没想到|紧接着|但是|最后|于是|却发现|然而)/u).map(s=>s.trim()).filter(Boolean)
 if(!chunks.length)return [s]
 if(chunks.length>10)chunks=chunks.slice(0,5).concat(chunks.slice(-5))
 return chunks
}
async function semanticPick(story,alt=0){
 const chunks=splitStory(story)
 const ranks=await rank(chunks)
 const hand=[],offer=n=>{if(n&&faces[n]&&!hand.includes(n))hand.push(n)}
 const nearest=(list,skip=0)=>list.filter(([n])=>!hand.includes(n)&&faces[n])[skip]?.[0]
 for(let i=0;i<chunks.length;i++){
  const clause=chunks[i],list=ranks[i],scores=new Map(list)
  let matched=pick(clause,names,rules,alt)
  if(!matched.length)matched=tagHits(clause,tags,2).map(h=>h.name)
  if(matched.length){
   // Matched beats preserve narrative order. Use the encoder to resolve weak matches.
   for(let name of matched){
    const line=rules.find(r=>r.split('|')[1].split(' ').includes(name)&&r.split('|')[0].split(' ').some(word=>clause.toLowerCase().includes(word)))
    if(!line||alt||clause.includes(name)){offer(name);continue}
    const candidates=line.split('|')[1].split(' ')
    const stronger=candidates.find(n=>(scores.get(n)||0)>(scores.get(name)||.53)+.095)
    offer(stronger||name)
   }
  }else if(clause.length>=2&&!/^(今天|昨天|刚才|本来|我|我今天|第二天|有一天|这时候|一天)$/.test(clause)){
   offer(nearest(list,alt%3))
  }
 }
 if(hand.length===1){
   const second=ranks.at(-1).find(([n,score])=>n!==hand[0]&&score>.62)
   if(second)offer(second[0])
 }
 if(!hand.length)offer(nearest(ranks[0]))
 return hand.length>6?[...hand.slice(0,4),...hand.slice(-2)]:hand
}
