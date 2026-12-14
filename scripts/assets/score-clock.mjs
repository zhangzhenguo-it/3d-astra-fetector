// Synthesize the expanded score at its native sample rate. The same clock
// used by the camera determines cue starts, accents and harmonic durations.
import {writeFileSync} from 'node:fs'
import {duration, clockSegments, voyagerStart} from '../../src/voyage.ts'
import {barnardPlanets,barnardStops,barnardWorlds} from '../../src/barnard.ts'
import {cco} from '../../src/cassiopeia.ts'
import {stops} from '../../src/centauri.ts'
import {siriusStops} from '../../src/sirius.ts'
import {giantStops,giantDayRate,periodDays} from '../../src/arcturus.ts'
import {passTimes} from '../../src/belt.ts'
writeFileSync('.work/voyage-clock.h', [
'constexpr float planetDays[]={'+barnardWorlds.map(id=>barnardPlanets[id].days+'f').join(',')+'};',
'constexpr float planetArrivals[]={'+barnardWorlds.map(id=>barnardStops[id]).join(',')+'};',
'constexpr float proximaTurn='+stops.proximaFlight+',proximaTime='+stops.proxima+',tripleTime='+stops.triad+';',
'constexpr float barnardStart='+barnardStops.outbound+',barnardTurn='+barnardStops.transfer+',barnardTime='+barnardStops.barnard+',quartetTime='+barnardStops.quartet+';',
'constexpr float primaryTime='+siriusStops.siriusA+',dwarfTime='+siriusStops.siriusB+',alignmentTime='+siriusStops.alignment+';',
'constexpr double duration='+duration+';',
'constexpr float siriusStart='+siriusStops.toSirius+',siriusTurn='+siriusStops.siriusFlight+',dwarfTransfer='+siriusStops.toDwarf+',binaryView='+siriusStops.siriusPair+';',
'constexpr float giantStart='+siriusStops.toArcturus+',giantTurn='+siriusStops.arcturusFlight+';',
'constexpr float giantTime='+giantStops.arcturus+',giantDeparture='+giantStops.toCygnus+',giantBeat='+periodDays/giantDayRate+'f;',
'constexpr float binaryTime='+stops.cygnus+',blueTime='+stops.hde+',windTime='+stops.cygnusWind+',diskTurn='+stops.x1Flight+';',
'constexpr float diskTime='+stops.x1+',lensTime='+stops.cygnusLens+',jetTime='+stops.cygnusJets+',outwardTime='+stops.toCassiopeia+';',
'constexpr float shellTime='+stops.cassiopeia+',echoTime='+stops.casEcho+',shockTime='+stops.casShock+',ejectaTime='+stops.casEjecta+';',
'constexpr float webTime='+stops.casWeb+',coreFlight='+stops.neutronFlight+',coreTime='+stops.neutron+',carbonTime='+stops.neutronCarbon+';',
'constexpr float bendingTime='+stops.neutronLens+',returnTime='+stops.casReturn+',starTime='+stops.interstellar+',frequencyRatio='+cco.lapse+'f;',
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
