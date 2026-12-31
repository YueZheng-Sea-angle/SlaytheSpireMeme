const fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const ort=require('onnxruntime-web')
const dist=path.dirname(require.resolve('onnxruntime-web'))
const base=process.argv[2]||'model'
const src=read('encoder.js'),encoder=new Function(src+';return createEncoder')()
ort.env.wasm.numThreads=1
async function build(){
 const model=fs.readFileSync(base+'/model_quantized.onnx'),vocab=read(base+'/vocab.txt')
 const encode=await encoder(ort,model,vocab)
 const names=read('data/names.txt').trim().split('\n')
 const records=names.map(n=>[n,n])
 for(let line of read('data/scenes.txt').trim().split('\n')){
  let [name,text]=line.split('|');if(!names.includes(name))throw Error(name); records.push([name,text])
 }
 for(let line of read('beats.txt').trim().split('\n')){
  let [words,cards]=line.split('|')
  records.push([cards.split(' ')[0],words.replaceAll(' ','，')])
 }
 for(const [name,[category,...words]] of Object.entries(JSON.parse(read('data/life-tags.json')))){
  if(!names.includes(name))throw Error(name)
  records.push([name,words.join('，')])
 }
 const buffer=Buffer.alloc(records.length*512)
 for(let i=0;i<records.length;i+=16){
  let rows=await encode(records.slice(i,i+16).map(r=>r[1]))
  rows.forEach((r,j)=>r.forEach((v,k)=>buffer.writeInt8(Math.max(-127,Math.min(127,Math.round(v*360))),(i+j)*512+k)))
 }
 let weights={model:model.toString('base64'),vocab,wasm:fs.readFileSync(dist+'/ort-wasm-simd.wasm').toString('base64'),runtime:read(dist+'/ort.wasm.min.js'),index:buffer.toString('base64'),keys:records.map(r=>r[0])}
 fs.writeFileSync('assets/weights.js','window.localWeights='+JSON.stringify(weights)+';')
 console.log(records.length,'vectors ready')
}
build()
