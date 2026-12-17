// A single, short two-tone return. G and D echo the launch countdown.
// Synthesize once at the output sample rate so speed changes leave it intact.
export function fillObservationTone(rate:number,channels:Float32Array[]){
  const strike=(t:number,hz:number,decay:number)=>{
    if(t<=0)return 0
    const envelope=(1-Math.exp(-t/.0028))*Math.exp(-t/decay)
    const phase=Math.PI*2*(hz*t+.075*(1-Math.exp(-t/.006)))
    return envelope*(Math.sin(phase)+.19*Math.exp(-t/.017)*Math.sin(phase*2.013))
  }
  for(let c=0;c<2;c++){
    const samples=channels[c]
    for(let i=0;i<samples.length;i++){
      const t=i/rate
      const ping=.064*strike(t,783.99,.03)+.074*strike(t-.067,1174.66,.049)
      const echo=.011*strike(t-(c ? .105 : .119),1174.66,.059)
      const fade=Math.min(1,(samples.length-1-i)/(.028*rate))
      samples[i]=((c?1:.91)*ping+echo)*fade*fade
    }
  }
}
