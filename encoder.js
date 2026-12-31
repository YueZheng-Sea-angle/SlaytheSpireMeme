// The same WordPiece + CLS pipeline is used to build the index and encode new scenes.
async function createEncoder(runtime, model, vocab) {
 const session=await runtime.InferenceSession.create(model,{executionProviders:['wasm']})
 const lookup=new Map(vocab.split(/\r?\n/).map((w,i)=>[w,i]))
 function tokenize(str){
  let ids=[101]
  for(let word of str.normalize('NFKC').toLowerCase().match(/[a-z0-9]+|[^\s]/gu)||[]){
   let i=0
   while(i<word.length){
    let j=word.length,t
    while(j>i){t=lookup.get((i?'##':'')+word.slice(i,j));if(t!=null)break;j--}
    if(t==null){ids.push(100);break}
    ids.push(t);i=j
   }
   if(ids.length>=95)break
  }
  return [...ids.slice(0,95),102]
 }
 return async function encode(texts){
  let rows=texts.map(tokenize),width=Math.max(...rows.map(r=>r.length)),dim=[rows.length,width],n=width*rows.length
  const ids=new BigInt64Array(n),mask=new BigInt64Array(n)
  rows.forEach((r,i)=>r.forEach((v,j)=>{ids[i*width+j]=BigInt(v);mask[i*width+j]=1n}))
  const tensor=a=>new runtime.Tensor('int64',a,dim)
  const result=await session.run({input_ids:tensor(ids),attention_mask:tensor(mask),token_type_ids:tensor(new BigInt64Array(n))})
  const data=result.last_hidden_state.data
  return rows.map((_,i)=>{
   const vec=data.slice(i*width*512,i*width*512+512)
   const norm=Math.hypot(...vec)||1
   return vec.map(v=>v/norm)
  })
 }
}
