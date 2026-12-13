import type {Body} from './epoch.ts'
import type {Reading} from './observations.ts'

// Values and timings are shared. These shorter descriptions fit the same
// observation window as their Chinese counterparts.
type Description=Pick<Reading,'kind'|'gas'|'material'|'feature'>
export const englishReadings:Record<Body,Description>={
  earth:{kind:'Rocky planet',gas:['Atmosphere','78% nitrogen, 21% oxygen'],material:['Crust','Basalt and granite'],feature:'Oceans cover 71% of Earth'},
  moon:{kind:'Moon of Earth',gas:['Exosphere','Traces of helium, neon and argon'],material:['Rock','Basalt plains, anorthosite highlands'],feature:'One side always faces Earth'},
  sun:{kind:'Star',gas:['Elements','Hydrogen and helium'],material:['State','Hot plasma'],feature:'Hydrogen fusion powers the Sun'},
  mercury:{kind:'Rocky planet',gas:['Exosphere','Oxygen, sodium, hydrogen, helium, potassium'],material:['Crust','Magnesium-rich silicates'],feature:'Polar craters may hold water ice'},
  venus:{kind:'Rocky planet',gas:['Atmosphere','Carbon dioxide with nitrogen'],material:['Rock','Mostly basalt at landing sites'],feature:'One spin takes longer than one orbit'},
  mars:{kind:'Rocky planet',gas:['Atmosphere','Carbon dioxide, nitrogen, argon'],material:['Surface','Basalt and iron oxide dust'],feature:'Dry channels trace ancient rivers'},
  vesta:{kind:'Main-belt asteroid',gas:['Atmosphere','Negligible'],material:['Rock','Pyroxene-rich basalt'],feature:'South polar basin about 500 km wide'},
  ceres:{kind:'Dwarf planet',gas:['Atmosphere','Traces of water vapor'],material:['Surface','Hydrated minerals and carbonates'],feature:'Largest body in the asteroid belt'},
  jupiter:{kind:'Gas giant',gas:['Atmosphere','Mostly hydrogen and helium'],material:['Clouds','Ammonia ice and water'],feature:'The Great Red Spot is wider than Earth'},
  io:{kind:'Moon of Jupiter',gas:['Atmosphere','Thin, mostly sulfur dioxide'],material:['Surface','Sulfur, sulfur dioxide frost and lava'],feature:'Tidal heating fuels the volcanoes'},
  europa:{kind:'Moon of Jupiter',gas:['Atmosphere','Very thin, mostly oxygen'],material:['Surface','Water ice, possible salts in cracks'],feature:'A global ocean likely lies below the ice'},
  saturn:{kind:'Gas giant',gas:['Atmosphere','Mostly hydrogen and helium'],material:['Interior','Liquid and metallic hydrogen'],feature:'A hexagonal jet circles the north pole'},
  titan:{kind:'Moon of Saturn',gas:['Atmosphere','Mostly nitrogen, some methane'],material:['Surface','Water ice and organic matter'],feature:'Liquid methane falls as rain'},
  enceladus:{kind:'Moon of Saturn',gas:['Plumes','Water vapor, carbon dioxide, methane'],material:['Surface','Water ice and salty ice grains'],feature:'Polar cracks reach a buried ocean'},
  neptune:{kind:'Ice giant',gas:['Atmosphere','Hydrogen, helium and methane'],material:['Interior model','Hot water, ammonia and methane'],feature:'Winds can exceed 2,000 km/h'},
  triton:{kind:'Moon of Neptune',gas:['Atmosphere','Thin nitrogen, traces of methane'],material:['Surface','Nitrogen ice over an icy crust'],feature:'Orbits against Neptune’s spin'},
  uranus:{kind:'Ice giant',gas:['Atmosphere','Hydrogen, helium and methane'],material:['Interior model','Hot water, ammonia and methane'],feature:'Its spin axis tilts by about 97.77°'},
  pluto:{kind:'Dwarf planet',gas:['Atmosphere','Nitrogen, methane and CO'],material:['Surface','Nitrogen, methane and water ice'],feature:'Mountains made of water ice'},
  charon:{kind:'Moon of Pluto',gas:['Atmosphere','None detected'],material:['Surface','Mostly water ice'],feature:'Just over half as wide as Pluto'},
  arrokoth:{kind:'Kuiper belt object',gas:['Atmosphere','None detected'],material:['Surface','Methanol ice and organic matter'],feature:'Two flattened lobes joined together'}
}
