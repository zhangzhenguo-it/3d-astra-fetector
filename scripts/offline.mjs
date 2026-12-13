import {readFileSync,writeFileSync,renameSync,readdirSync,statSync} from 'node:fs'
import {extname} from 'node:path'

// Browsers treat file: URLs as opaque origins. Carry each resource as a
// data URL so WebGL texture uploads, mesh decoding and audio need no server.
const mime={'.woff2':'font/woff2','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.txt':'text/plain;charset=utf-8','.bin':'application/octet-stream'}
const embedded=file=>{
  const type=mime[extname(file)]
  if(!type)throw new Error('Unknown format '+file)
  return 'data:'+type+';base64,'+readFileSync('dist/'+file).toString('base64')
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
if(!bundle['media/score.mp3'])throw Error('Missing public/media/score.mp3')
let html=readFileSync('dist/index.html','utf8')
const main=html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
const styles=html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
if(!main||!styles)throw Error('Vite entry point missing')
const js=readFileSync('dist/'+main[1],'utf8').replaceAll('</script','<\\/script')
const css=readFileSync('dist/'+styles[1],'utf8').replace(/url\((?:["']?)[^)]*?(fonts\/[\w-]+\.woff2)["']?\)/g,(_,file)=>'url('+embedded(file)+')')
if(/url\((?!data:)/.test(css))throw Error('Unresolved stylesheet asset')
html=html.replace(main[0],'').replace(styles[0],()=>'<style>'+css+'</style>')
const scripts='<script>window.__astra='+JSON.stringify(bundle)+'</script>\n<script type="module">'+js+'</script>\n'
html=html.replace('</body>',()=>scripts+'</body>')
writeFileSync('Astra.tmp',html)
renameSync('Astra.tmp','Astra.html')
console.log('Astra.html • '+Object.keys(bundle).length+' embedded assets • '+(statSync('Astra.html').size/1048576).toFixed(1)+' MiB')
