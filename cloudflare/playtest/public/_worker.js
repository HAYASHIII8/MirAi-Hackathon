export default {
 async fetch(request,env){
   const url=new URL(request.url)
   if(url.origin!=='https://mirai-5l-play.pages.dev'||request.headers.get('host')!==url.host)
     return new Response(null,{status:403})
   if(!env.WORKER)return new Response(null,{status:503})
   return env.WORKER.fetch(request)
 }
}
