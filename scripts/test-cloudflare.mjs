import assert from 'node:assert/strict'
import {scoreFile} from './assets/earthlight.mjs'
import {execFileSync} from 'node:child_process'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {lstatSync,readFileSync,readdirSync} from 'node:fs'
import {extname,resolve} from 'node:path'
import {createHash} from 'node:crypto'

// Expose only the built files over loopback. In particular, do not
// let Vite's dev server supply missing assets or respond to Range with 206.
export async function servePagesArchive(dir){
  const zip='Astra-Cloudflare-Pages.zip'
  const paths=execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).trim().split('\n')
  validate(paths)
  execFileSync('unzip',['-q',zip,'-d',dir])
  return serve(dir,paths)
}
export function servePagesDirectory(onBlock){
  const dir=resolve('dist-pages')
  const paths=readdirSync(dir,{recursive:true}).filter(name=>lstatSync(resolve(dir,name)).isFile())
  validate(paths)
  return serve(dir,paths,onBlock)
}
function validate(paths){
  assert.ok(paths.length<=1000&&new Set(paths).size===paths.length)
  for(const name of ['index.html','_headers','404.html','score-worker.js'])assert.ok(paths.includes(name))
  assert.ok(paths.every(p=>/^(?:404\.html|index\.html|_headers|score-worker\.js|(?:assets|fonts)\/(?:[\w-]+\/)*[\w-]+\.(?:js|css|jpg|png|mp3|bin|webp|woff2|txt))$/.test(p)))
}
async function serve(dir,paths,onBlock){
  const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
    '.mp3':'audio/mpeg','.jpg':'image/jpeg','.png':'image/png','.bin':'application/octet-stream',
    '.webp':'image/webp','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'}
  const assets=new Map()
  for(const path of paths){
    const file=resolve(dir,path)
    assert.ok(lstatSync(file).isFile())
    const data=readFileSync(file)
    assert.ok(data.length>0&&data.length<=25*1048576,path)
    if(path==='_headers'){
      assert.match(data.toString(),/\/assets\/\*\s+Cache-Control: public, max-age=31536000, immutable/)
      continue
    }
    const hash=path.match(/-([a-f0-9]{16})\.[^.]+$/)
    if(hash)assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),hash[1])
    assets.set('/'+path,{mime:mime[extname(path)],data})
  }
  const hash=data=>createHash('sha256').update(data).digest('hex').slice(0,16)
  const source=readFileSync(scoreFile())
  const track='/assets/score/track-'+hash(source)+'.mp3'
  const js=assets.get('/'+paths.find(p=>/^assets\/index-.*\.js$/.test(p))).data.toString()
  assert.ok(js.includes(track))
  const blocks=new Map(),requests=[]
  let position=0
  for(let start=0;start<source.length;){
    const part=source.subarray(start,start+(start?256:128)*1024)
    const id=hash(part),path='/assets/score/'+id+'.bin'
    assert.ok(assets.get(path)?.data.equals(part),'Score differs at byte '+start)
    position=js.indexOf(id,position)
    assert.ok(position>=0,'Missing or reordered audio block at '+start)
    position+=id.length
    blocks.set(path,{start,size:part.length})
    start+=part.length
  }
  assert.equal(paths.filter(p=>p.startsWith('assets/score/')).length,blocks.size)
  assert.ok(!paths.some(p=>p.endsWith('.mp3')))
  const server=createServer((req,res)=>{
    const pathname=req.url.split('?')[0]
    const target=assets.get(pathname==='/'?'/index.html':pathname)
    const {mime,data}=target??assets.get('/404.html')
    const block=blocks.get(pathname)
    if(block){
      requests.push(block)
      if(onBlock?.(block,res,data))return
    }
    res.writeHead(target?200:404,{'Content-Type':mime,'Content-Length':data.length,
      'X-Content-Type-Options':'nosniff','Cache-Control':pathname.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache'})
    res.end(data)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return {
    url:'http://127.0.0.1:'+server.address().port+'/',
    requests,track,blockCount:blocks.size,
    check(continuous){
      assert.equal(requests[0]?.start,0)
      const seen=new Set(requests.map(b=>b.start))
      if(continuous)assert.equal(seen.size,blocks.size,'Skipped part of the score in continuous playback')
      else assert.ok(seen.size>1,'Only the opening audio played')
    },
    close(){server.closeAllConnections();server.close()}
  }
}
