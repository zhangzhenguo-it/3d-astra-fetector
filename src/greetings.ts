import type {Language} from './language.ts'
// Seconds from the start of the encounter, language, then the in/out
// points in NASA's 55-language recording. Keep the voices at natural speed.
// The last field names the same recording in the English interface.
export const greetings=[
  [13.50,'韩语',    139.04,140.32,'Korean'],
  [14.95,'德语',     84.29, 85.75,'German'],
  [16.55,'印地语',  108.04,110.96,'Hindi'],
  [19.62,'西班牙语', 50.51, 52.33,'Spanish'],
  [21.63,'法语',     41.89, 43.33,'French'],
  [23.35,'普通话',  149.36,154.37,'Mandarin'],
  [28.62,'英语',    258.45,261.25,'English'],
  [31.52,'日语',    105.16,106.94,'Japanese'],
  [33.42,'俄语',     22.26, 24.98,'Russian'],
  [36.26,'葡萄牙语', 10.82, 13.19,'Portuguese']
] as const
const [last,,begin,end]=greetings[greetings.length-1]
export const greetingEnd=last+(end-begin)

// Hold the label through the breath between voices. This also works when
// seeking backwards, without scheduling timeouts or firing a second sound.
export function greetingAt(age:number,language:Language='zh'){
  // Subtracting the chapter offset can leave the boundary a fraction of
  // a sample early. Resolve it on the score's 44.1 kHz clock.
  const t=Math.round(age*44100)/44100
  if(t<greetings[0][0]||t>=greetingEnd)return ''
  let index=greetings.length-1
  while(index>0&&t<greetings[index][0])index--
  return greetings[index][language==='en'?4:1]
}
