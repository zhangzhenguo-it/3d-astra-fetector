import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync(name,'utf8')
const licenses=['Three','Manrope','Plex','NotoSansSC'].map(name=>'\n\n----- '+name+' -----\n\n'+read('public/credits/'+name+'.txt')).join('')
// The license texts remain verbatim in both downloads.
for(const en of [false,true]){
  const doc=name=>read('docs/'+name+(en?'.en.md':'.md'))
  const sources=en?doc('assets').replace('[Flight data](navigation.en.md)','The section “Astra’s route and distances” below'):
    doc('assets').replace('[航程数据说明](navigation.md)','下文《Astra 号的航线与距离》')
  const text=[sources,doc('navigation'),doc('observations')].join('\n\n')+licenses
  writeFileSync(en?'public/credits/Astra-en.txt':'public/credits/Astra.txt',text)
}
