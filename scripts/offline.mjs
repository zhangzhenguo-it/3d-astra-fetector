import {readFileSync,writeFileSync,renameSync,readdirSync,statSync} from 'node:fs'
import {extname} from 'node:path'
import {longApproaches} from '../src/approach.ts'

// Browsers treat file: URLs as opaque origins. Carry each resource as a
// data URL so WebGL texture uploads, mesh decoding and audio need no server.
const mime={'.woff2':'font/woff2','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.txt':'text/plain;charset=utf-8','.bin':'application/octet-stream'}
// WebKit can report EOF when seeking far into a large data: MP3. Index
// overlapping windows in the same string, without copying the music.
// score.sh writes 44.1 kHz, 160 kb/s MPEG-1 Layer III with a LAME Info tag.
function scoreCue(data){
  const info=data.indexOf('Info')
  if(info<0||data.readUInt32BE(info+4)!==15)return
  const frames=data.readUInt32BE(info+8)
  const delay=(data.readUInt16BE(info+141)>>4)+529 // encoder + decoder delay
  // A seek to 29:05 can hit a false EOF in a 32-minute window. Keep
  // windows near 21 minutes. Prefer the opening of a long crossing so
  // an automatic skip selects the new window, away from readings.
  const seconds=frames*1152/44100
  const count=Math.ceil(seconds/1320),cuts=[]
  for(let i=1;i<count;i++){
    const ideal=seconds*i/count
    const targets=longApproaches.map(l=>l.start+2).filter(t=>Math.abs(t-ideal)<72)
    cuts.push(targets.sort((a,b)=>Math.abs(a-ideal)-Math.abs(b-ideal))[0]??ideal)
  }
  let first,previous
  let pos=data.length-data.readUInt32BE(info+12)
  for(let n=-1;n<frames;n++){ // the Info frame carries no audio
    if(pos<0||pos+4>data.length||data.readUInt16BE(pos)!==0xfffb||(data[pos+2]&0xfc)!==0xa0)return
    // A multiple of three bytes also begins a complete base64 quartet.
    const start=(n*1152-delay)/44100
    if(start>=cuts[0]&&pos%3===0){
      const cue={start,base64:pos/3*4}
      if(previous)previous.next=cue
      else first=cue
      previous=cue
      cuts.shift()
      if(!cuts.length)return first
    }
    pos+=Math.floor(144*160000/44100)+((data[pos+2]>>1)&1)
  }
}
let cue
const embedded=file=>{
  const type=mime[extname(file)]
  if(!type)throw new Error('Unknown format '+file)
  const bytes=readFileSync('dist/'+file)
  if(file==='media/earthlight.mp3')cue=scoreCue(bytes)
  return 'data:'+type+';base64,'+bytes.toString('base64')
}
const bundle={}
for(const dir of ['media','media/lite','planets']){
  for(const entry of readdirSync('dist/'+dir,{withFileTypes:true})){
    if(entry.isFile()&&!entry.name.startsWith('.')){
      const file=dir+'/'+entry.name
      // The original panorama used this atlas. Keep it out of the new
      // standalone file, which samples each world's own observation maps.
      if(file==='media/family.jpg')continue
      bundle[file]=embedded(file)
    }
  }
}
for(const file of ['credits/Astra.txt','credits/Astra-en.txt'])bundle[file]=embedded(file)
for(const name of ['media/earthlight.mp3','media/cassiopeia.bin','media/crab.bin','media/eagle.bin','media/eagle-light.bin']){
  if(!bundle[name])throw Error('Missing public/'+name)
}
let html=readFileSync('dist/index.html','utf8')
const main=html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
const styles=html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
if(!main||!styles)throw Error('Vite entry point missing')
const js=readFileSync('dist/'+main[1],'utf8').replaceAll('</script','<\\/script')
const css=readFileSync('dist/'+styles[1],'utf8').replace(/url\((?:["']?)[^)]*?(fonts\/[\w-]+\.woff2)["']?\)/g,(_,file)=>'url('+embedded(file)+')')
if(/url\((?!data:)/.test(css))throw Error('Unresolved stylesheet asset')
html=html.replace(main[0],'').replace(styles[0],()=>'<style>'+css+'</style>')
const scripts='<script>window.__astraScoreCue='+JSON.stringify(cue)+';window.__astra='+JSON.stringify(bundle)+'</script>\n<script type="module">'+js+'</script>\n'
html=html.replace('</body>',()=>scripts+'</body>')
writeFileSync('Astra.tmp',html)
renameSync('Astra.tmp','Astra.html')
console.log('Astra.html • '+Object.keys(bundle).length+' embedded assets • '+(statSync('Astra.html').size/1048576).toFixed(1)+' MiB')
