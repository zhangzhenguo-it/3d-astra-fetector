// One encoded stream, with one seek table and one encoder delay. Keep
// the source in Git-sized blocks. The tiny first block contains the
// duration and seek table, which change when a new movement is added.
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,renameSync,statSync,writeFileSync} from 'node:fs'

const dir='scripts/assets/earthlight'
const index=dir+'/index.json'
const file='public/media/earthlight.mp3'
const sha=data=>createHash('sha256').update(data).digest('hex')
const part=i=>dir+'/'+String(i).padStart(3,'0')+'.bin'

export function storeScore(source){
  const data=readFileSync(source)
  if(!data.length)throw Error('Empty score')
  mkdirSync(dir,{recursive:true})
  let parts=0
  for(let pos=0;pos<data.length;){
    const block=data.subarray(pos,pos+(pos?48*1024*1024:128*1024))
    writeFileSync(part(parts++),block)
    pos+=block.length
  }
  writeFileSync(index,JSON.stringify({bytes:data.length,parts,sha256:sha(data)},null,2)+'\n')
}

// Dev, offline, Pages and decoder checks all consume identical bytes.
// Replace the local cache only after verifying the complete stream.
export function scoreFile(){
  const {bytes,parts,sha256}=JSON.parse(readFileSync(index,'utf8'))
  if(existsSync(file)&&statSync(file).size===bytes&&sha(readFileSync(file))===sha256)return file
  const data=Buffer.concat(Array.from({length:parts},(_,i)=>readFileSync(part(i))))
  if(data.length!==bytes||sha(data)!==sha256)throw Error('Incomplete Earthlight source. Check '+dir)
  mkdirSync('.work',{recursive:true})
  const temp='.work/earthlight-'+process.pid+'.mp3'
  writeFileSync(temp,data)
  renameSync(temp,file)
  return file
}
