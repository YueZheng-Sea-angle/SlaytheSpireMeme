import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
const loc=file=>new URL('data/'+file,import.meta.url)
const tags=JSON.parse(readFileSync(loc('life-tags.json'),'utf8'))
const db=new DatabaseSync(fileURLToPath(loc('cards.sqlite')))
try{
 const names=db.prepare('SELECT name FROM preferred').all()
 if(names.length!==Object.keys(tags).length)throw Error('标签与牌名数量不符')
 db.exec('BEGIN; DROP TABLE IF EXISTS life_tags; CREATE TABLE life_tags (name TEXT NOT NULL, category TEXT NOT NULL, tag TEXT NOT NULL, PRIMARY KEY (name,tag)); CREATE INDEX by_tag ON life_tags(tag); CREATE INDEX by_category ON life_tags(category);')
 const insert=db.prepare('INSERT INTO life_tags VALUES(?,?,?)')
 for(const {name} of names){
  const [category,...words]=tags[name]
  if(!category||!words.length||words.some(w=>!w.trim()))throw Error('缺少标签 '+name)
  for(const tag of words)insert.run(name,category,tag)
 }
 db.exec('COMMIT; VACUUM')
 console.log(db.prepare('SELECT count(distinct name) as cards,count(distinct category) as categories,count(*) as links FROM life_tags').get())
}finally{db.close()}
