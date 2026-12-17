// Run the existing PCM score builder in isolation from local export files.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,renameSync,rmSync,symlinkSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {addCues} from '../film-sound.mjs'

const dir=resolve(process.argv[2])
const tmp=mkdtempSync(join(dir,'score-'))
try{
  symlinkSync(resolve('scripts'),join(tmp,'scripts'),'dir')
  execFileSync('sh',['scripts/assets/score.sh','--pcm'],{cwd:tmp,stdio:'inherit'})
  addCues(join(tmp,'mix.f32'),join(tmp,'.work/score.f32'))
  renameSync(join(tmp,'mix.f32'),join(dir,'mix.f32'))
}finally{rmSync(tmp,{recursive:true,force:true})}
