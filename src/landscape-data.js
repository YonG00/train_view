import * as T from './three.module.min.js'

// Shared between trips. A failed load can be retried from the route menu.
let dome
export function daylight(){
 if(!dome)dome=new T.TextureLoader().loadAsync(new URL('../assets/lake/light.jpg',import.meta.url).href)
  .catch(err=>{dome=null;throw err})
 return dome
}

export async function dataFile(name,bytes){
 const url=new URL('../assets/'+name,import.meta.url)
 // Static hosts differ in whether they transparently unpack .gz files.
 if(typeof DecompressionStream==='function'){
  try{
   const res=await fetch(url.href+'.gz')
   if(res.ok){
    const data=await res.blob()
    if(data.size===bytes)return data.arrayBuffer()
    const decoded=await new Response(data.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    if(decoded.byteLength===bytes)return decoded
   }
  }catch{ /* Fall through to the original for older browsers or partial uploads. */ }
 }
 if(name==='east/valley.bin')url.searchParams.set('v','bay2')
 const res=await fetch(url)
 if(!res.ok)throw Error('资源加载失败 '+name+' '+res.status)
 const raw=await res.arrayBuffer()
 if(raw.byteLength!==bytes)throw Error('资源数据不完整 '+name)
 return raw
}
