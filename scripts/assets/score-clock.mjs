// Synthesize the expanded score at its native sample rate. The same clock
// used by the camera determines cue starts, accents and harmonic durations.
import {writeFileSync} from 'node:fs'
import {duration, clockSegments, voyagerStart} from '../../src/voyage.ts'
import {barnardPlanets,barnardStops,barnardWorlds} from '../../src/barnard.ts'
import {passTimes} from '../../src/belt.ts'
writeFileSync('.work/voyage-clock.h', [
'constexpr float planetDays[]={'+barnardWorlds.map(id=>barnardPlanets[id].days+'f').join(',')+'};',
'constexpr float planetArrivals[]={'+barnardWorlds.map(id=>barnardStops[id]).join(',')+'};',
'constexpr int duration='+duration+';',
'constexpr float voyagerStart='+voyagerStart+';',
'constexpr float beltPasses[]={'+passTimes.map(t=>t.toFixed(6)+'f').join(',')+'};',
'constexpr double segments[][3]={'+clockSegments.map(l=>JSON.stringify([l.a,l.b,l.extra]).replace('[','{').replace(']','}')).join(',')+'};',
'float timeline(float t){',
'  double sec=t;',
'  for(const auto &leg:segments){',
'    if(t<=leg[0])break;',
'    if(t>=leg[1])sec+=leg[2];',
'    else{const double x=(t-leg[0])/(leg[1]-leg[0]);sec+=leg[2]*x*x*x*(10+x*(-15+6*x));break;}',
'  }',
'  return float(sec);',
'}',''
].join('\n'))
