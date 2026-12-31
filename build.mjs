import {readFileSync,writeFileSync} from 'node:fs'
const file=p=>new URL(p,import.meta.url),read=p=>readFileSync(file(p),'utf8')
const db=read('data/cards.jsonl').trim().split('\n').map(l=>JSON.parse(l)),index={}
for(const x of db)index[x.name]=(index[x.name]||0)|x.game
const tags=JSON.parse(read('data/life-tags.json'))
const faces=JSON.parse(read('data/faces.json')),rules=read('beats.txt').trim().split('\n')
for(const l of rules)for(const name of l.split('|')[1].split(' '))if(!index[name])throw Error('牌名不存在 '+name)
for(const name in index)if(!faces[name]||!tags[name]?.[1])throw Error('缺少牌面 '+name)
const scripts=['core.mjs','api.mjs','settings.js','encoder.js','painter.js','semantic.js'].map(f=>read(f).replace(/^import \{check,STYLES,tagHits\} from '\.\/core\.mjs'$/m,'').replaceAll('export ','')).join('\n')
writeFileSync(file('index.html'),read('ui.html').replace('/*CORE*/',()=>scripts).replace('/*DATA*/',()=>JSON.stringify({index,rules,faces,tags})))
