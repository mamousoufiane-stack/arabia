let cards,book,bonus,layers,index,mediaKey
const chunks=new Map(), readyURLs=new Map(), unbox=(buf,key)=>crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12))
const importKey=b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['decrypt'])
const msg=document.getElementById('msg')
function chunk(n){
 if(!chunks.has(n)){
   const pending=fetch('audio-'+(n+1)+'.bin',{cache:'force-cache'}).then(response=>{
     if(!response.ok)throw Error('Indisponible')
     return response.arrayBuffer()
   }).then(buf=>unbox(buf,mediaKey)).catch(error=>{chunks.delete(n);throw error})
   chunks.set(n,pending)
   if(chunks.size>8)chunks.delete(chunks.keys().next().value)
 }
 return chunks.get(n)
}
async function resolveMedia(name){
 if(!readyURLs.has(name)){
   const [start,end]=index[name],size=2000000
   const parts=[]
   for(let p=start;p<end;){
     const n=Math.floor(p/size),z=Math.min((n+1)*size,end)
     parts.push((await chunk(n)).slice(p%size,z-n*size))
     p=z
   }
   const type=name.endsWith('.mp3')?'audio/mpeg':name.endsWith('.png')?'image/png':'image/webp'
   if(!readyURLs.has(name))readyURLs.set(name,URL.createObjectURL(new Blob(parts,{type})))
 }
 return readyURLs.get(name)
}
async function openCourse(){
 const match=location.hash.match(/^#\/cours\/([A-Za-z0-9_-]{22})$/)
 if(!match){msg.textContent='Ouvre le lien complet du cours pour commencer.';return}
 try{
   const key=await importKey(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(match[1])))
   const buf=await unbox(Uint8Array.from(atob(courseData),c=>c.charCodeAt(0)),key)
   const source=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
   const data=await new Response(source).json()
   mediaKey=await importKey(Uint8Array.from(data.key.match(/../g),b=>parseInt(b,16)))
   ;({cards,book,bonus,layers,index}=data)
   const script=document.createElement('script')
   script.src='app.js'
   script.onerror=()=>msg.textContent='Connexion interrompue. Actualise cette page.'
   document.body.appendChild(script)
 }catch{msg.textContent='Vérifie le lien du cours et ouvre-le dans un navigateur récent.'}
}
window.addEventListener('hashchange',()=>location.reload())
openCourse()
