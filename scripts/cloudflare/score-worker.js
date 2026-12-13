// Only the virtual MP3 belongs to this worker. Pages serves all actual
// assets (including each immutable byte block) as ordinary static files.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  const {request}=event,scope=self.registration.scope
  if(request.method!=='GET'||!request.url.startsWith(scope)||
    !/^assets\/score\/track-[a-f0-9]{16}\.mp3$/.test(request.url.slice(scope.length)))return
  event.respondWith(serve(event))
})

async function serve({request,clientId}){
  // The requesting tab owns its build's block index and playback position.
  // No mutable song state to lose on worker restart or share between tabs.
  const client=await self.clients.get(clientId)
  if(!client)return Response.error()
  const {port1,port2}=new MessageChannel()
  const reply=await new Promise(resolve=>{
    const timer=setTimeout(()=>resolve(null),45000)
    port1.onmessage=e=>{clearTimeout(timer);resolve(e.data)}
    client.postMessage({track:request.url,range:request.headers.get('Range')},[port2])
  })
  port1.close()
  if(!reply)return Response.error()
  const {data,offset,total}=reply
  if(!data)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}})
  const headers={
    'Content-Type':'audio/mpeg','Content-Length':String(data.byteLength),
    'Accept-Ranges':'bytes','Cache-Control':'no-store'
  }
  if(data.byteLength===total&&!request.headers.has('Range'))return new Response(data,{headers})
  headers['Content-Range']='bytes '+offset+'-'+(offset+data.byteLength-1)+'/'+total
  return new Response(data,{status:206,headers})
}
