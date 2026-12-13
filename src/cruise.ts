import {radius,legs,locationOf,parentBody,type Transit} from './voyage.ts'
import {type Body} from './epoch.ts'
import {ephemeris} from './orbits.ts'
import {clamp,halfH,mix,pulse,smooth} from './math.ts'

const arrivals=new Map(legs.map(l=>[l.to,l]))
const departures=new Map(legs.map(l=>[l.from,l]))
const positions=Object.fromEntries(Object.entries(radius).map(([id])=>[id,locationOf(id as Body)]))
const binarySize=positions.charon.distanceTo(positions.pluto)
export function apparentDiameter(id:Body,km:number){
  const r=radius[id]
  return r/(halfH*Math.sqrt(Math.max(.017*r*r,km*km-r*r)))
}
// During a satellite flyby the parent remains many radii away. Carry its
// angular size across both joins instead of zooming it back up on arrival.
const visits=legs.flatMap(l=>{
  if(!l.host)return []
  const next=legs[l.i+1],parent=positions[l.host]
  const start=l.point(l.last).distanceTo(parent)
  const end=next.point(next.first).distanceTo(parent)
  return [{host:l.host,a:l.b,b:next.a,start,end,exit:next}]
})
export function viewFromShip(cue:number,id:Body,flight:Transit|null){
  const shape=ephemeris(cue,id)
  const arrival=arrivals.get(id==='charon'?'pluto':id),leaving=departures.get(id==='charon'?'pluto':id)
  // Do not let the old close-up of a distant object leak into the previous
  // encounter. A moon already transiting its host is a near-field subject.
  if(arrival&&cue<arrival.a&&!arrival.host){
    shape.diameter=id==='sun'?Math.min(shape.diameter,apparentDiameter('sun',arrival.length)):0
    return shape
  }
  if(leaving&&cue>leaving.b&&leaving.host!==id){
    shape.diameter=0
    return shape
  }
  if(arrival?.host&&cue<arrival.b&&id!=='io'){
    const limit=apparentDiameter(id,arrival.length*(1-arrival.first))
    const near=flight?.leg===arrival?smooth(.12,.3,flight.u):0
    shape.diameter=mix(Math.min(shape.diameter,limit),shape.diameter,near)
  }
  const visit=visits.find(v=>v.host===id&&cue>=v.a&&(cue<=v.b||v.exit===flight?.leg))
  if(visit)shape.diameter=apparentDiameter(id,mix(visit.start,visit.end,smooth(visit.a,visit.b,cue)))
  if(!flight)return shape
  const {leg,u,position}=flight
  const {from,to,host}=leg
  const start=id===from,end=id===to
  const parent=(from!=='heliosphere'&&id===parentBody[from])||id===host||from==='pluto'&&id==='charon'
  if(to==='pluto'&&id==='charon'){
    // Resolve the Pluto–Charon pair only once the baseline between them
    // subtends a visible angle. Both shrink to a single point at range.
    const pluto=ephemeris(cue,'pluto')
    const split=smooth(0,1,1.48*binarySize/flight.toKm)
    shape.x=mix(pluto.x,shape.x,split)
    shape.y=mix(pluto.y,shape.y,split)
    const d=apparentDiameter(id,position.distanceTo(positions.charon))
    shape.diameter=mix(d,shape.diameter,smooth(.88,1,u))
    return shape
  }
  if(!start&&!end&&!parent)return shape
  const range=position.distanceTo(positions[id])
  const physical=apparentDiameter(id,range)
  const authored=shape.diameter
  if(host){
    // In local transfers the host stays in frame. Its apparent size follows
    // the actual line of sight between the two moon positions.
    if(id===host)shape.diameter=start?mix(authored,physical,smooth(0,.13,u)):physical
    if(end)shape.diameter=mix(authored,physical,pulse(0,id==='io'?.33:.12,.92,1,u))
    if(start&&from!==host)shape.diameter=mix(authored,physical,smooth(0,.1,u))*(1-smooth(.87,1,u))
    return shape
  }
  if(end){
    // For most of an interplanetary trip even Jupiter subtends less than
    // one pixel. Preserve that scale until the close approach begins.
    const visible=id==='sun'?1:smooth(.39,.62,u)
    shape.diameter=mix(physical,authored,smooth(.94,1,u))*visible
    if(id!=='sun'){
      shape.x+=Math.sign(ephemeris(leg.b,id).x||1)*.12*(1-smooth(.38,.89,u))
    }
  }else{
    const w=smooth(0,start?.085:.16,u)
    const away=smooth(.115,.55,u)
    const sign=from==='sun'?-1:Math.sign(ephemeris(leg.a,id).x||1)
    shape.x+=sign*.52*away
    shape.y+=.125*away
    shape.diameter=mix(authored,physical,w)*(1-smooth(.43,.58,u))
    if(id==='charon')shape.diameter=Math.min(shape.diameter,authored)
  }
  return shape
}
export function passage(flight:Transit|null){
  if(!flight)return 0
  const {leg,u}=flight
  return (leg.host?.17:1)*pulse(.06,.33,.66,.96,u)
}
export function transferImpulse(flight:Transit|null,base:number){
  if(!flight)return base
  const {u,leg}=flight
  const speed=pulse(.022,.25,.68,.982,u)
  return clamp(Math.max(base,speed*(leg.host?.81:1)),0,1)
}
