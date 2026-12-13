// Build the same allowlisted site for Wrangler and the optional upload ZIP.
// Stage it first so an incomplete build cannot be sent by the deploy script.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,statSync} from 'node:fs'
import {dirname,extname,resolve} from 'node:path'
import {build} from 'vite'

const filename='Astra-Cloudflare-Pages.zip'
const output=resolve('dist-pages')
const directoryOnly=process.argv.includes('--directory-only')
const mib=bytes=>(bytes/1048576).toFixed(2)+' MiB'
mkdirSync('.work',{recursive:true})
const work=mkdtempSync(resolve('.work/pages-'))
const root=resolve(work,'site'),zip=resolve(work,filename)
const manifest={}
const files=new Map()
function collect(folder,pattern){
  for(const entry of readdirSync('public/'+folder,{withFileTypes:true})){
    if(!entry.isFile()||!pattern.test(entry.name))continue
    const src=folder+'/'+entry.name
    if(src==='media/family.jpg')continue // unused atlas from the original edition
    let path=src
    if(folder!=='fonts'){
      const digest=createHash('sha256').update(readFileSync('public/'+src)).digest('hex').slice(0,16)
      const ext=extname(src)
      path='assets/'+src.slice(0,-ext.length)+'-'+digest+ext
      manifest[src]='./'+path
    }
    files.set(path,'public/'+src)
  }
}
try{
  collect('media',/^[\w-]+\.(jpg|png|mp3|bin)$/)
  collect('media/lite',/^[\w-]+\.jpg$/)
  collect('planets',/^[\w-]+\.(webp|png)$/)
  collect('fonts',/^[\w-]+\.woff2$/)
  collect('credits',/^Astra(?:-en)?\.txt$/) // includes the complete license texts
  for(const key of ['media/score.mp3','media/vesta.bin','media/arrokoth.bin',
    'media/proxima-b.jpg','media/proxima-d.jpg','planets/proxima-b.png','planets/proxima-d.png','credits/Astra.txt','credits/Astra-en.txt']){
    if(!manifest[key])throw Error('Missing release asset: '+key)
  }
  // Reuse the same asset lookup as the single-file export. Only immutable,
  // content-addressed files go under /assets/. CSS resolves the font URLs.
  const define={
    'window.__astra':JSON.stringify(manifest),
    'import.meta.env.ASTRA_SCORE_BYTES':String(statSync('public/media/score.mp3').size)
  }
  await build({mode:'cloudflare',define,
    build:{outDir:root,copyPublicDir:false,emptyOutDir:true}})
  for(const name of ['404.html','_headers'])files.set(name,'scripts/cloudflare/'+name)
  for(const [dest,src] of files){
    const path=resolve(root,dest)
    mkdirSync(dirname(path),{recursive:true})
    copyFileSync(src,path)
  }
  const entries=readdirSync(root,{recursive:true}).filter(f=>statSync(resolve(root,f)).isFile()).sort()
  const sizes=entries.map(f=>statSync(resolve(root,f)).size)
  if(!entries.includes('index.html')||entries.length>1000)throw Error('Invalid Pages entry point or file count')
  for(const [i,path] of entries.entries()){
    if(!files.has(path)&&path!=='index.html'&&!/^assets\/index-[\w-]+\.(js|css)$/.test(path))
      throw Error('Unexpected file: '+path)
    if(!sizes[i]||sizes[i]>25*1048576)throw Error('Invalid Pages file size: '+path)
  }
  if(!directoryOnly){
    // Omit extended attributes, macOS resource forks and enclosing folders.
    execFileSync('zip',['-X','-q','-6',zip,...entries],{cwd:root,env:{...process.env,COPYFILE_DISABLE:'1',ZIPOPT:''}})
    execFileSync('unzip',['-tqq',zip])
    const listing=execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).trim().split('\n')
    if(listing.join('\n')!==entries.join('\n'))throw Error('ZIP contents changed')
    renameSync(zip,resolve(filename))
    console.log(filename,mib(statSync(filename).size))
  }
  rmSync(output,{recursive:true,force:true})
  renameSync(root,output)
  const largest=Math.max(...sizes)
  console.log('dist-pages/',entries.length+' files. Largest:',
    entries[sizes.indexOf(largest)],mib(largest))
}finally{
  rmSync(work,{recursive:true,force:true})
}
