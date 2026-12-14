// Le paquet reste local, sous forme de Blob. Son empreinte est vérifiée avant lecture.
const fingerprint='526905b2db359ce264cf544c151439d081710103f57a7e23d870036310f1a8b5'
const expectedBytes=76190338
let cards,bonus,book,layers,archive,mediaIndex
const urls=new Map()
function mediaUrl(name){
 if(!urls.has(name)){
   const [start,end]=mediaIndex[name]
   const type=name.endsWith('.mp3')?'audio/mpeg':name.endsWith('.png')?'image/png':'image/webp'
   urls.set(name,URL.createObjectURL(archive.slice(start,end,type)))
 }
 return urls.get(name)
}
const message=document.querySelector('#message')
const picker=document.querySelector('#picker')
function cacheZip(file){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('kalima-'+fingerprint.slice(0,12),1)
  req.onupgradeneeded=()=>req.result.createObjectStore('course')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result
   const tx=db.transaction('course',file?'readwrite':'readonly')
   const store=tx.objectStore('course')
   const op=file?store.put(file,'zip'):store.get('zip')
   tx.oncomplete=()=>{db.close();resolve(op.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
async function loadCourse(file,remember){
 picker.disabled=true
 try{
  message.textContent='Vérification du livre…'
  if(file.size!==expectedBytes)throw new Error('Choisis le fichier Kalima.zip original, sans le décompresser.')
  const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
  const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
  if(hash!==fingerprint)throw new Error('Cette archive ne correspond pas à cette édition de Kalima.')
  archive=file
  const getText=(start,end)=>file.slice(start,end).text()
  mediaIndex=JSON.parse(await getText(76034057,76094054))
  const course=(await getText(67168,150049)).slice('const cards='.length,-1).split(', bonus=')
  cards=JSON.parse(course[0]);bonus=JSON.parse(course[1])
  book=JSON.parse((await getText(151384,224242)).slice('const book='.length,-1))
  layers=JSON.parse((await getText(18191,67123)).slice('const layers='.length,-1))
  let local=true
  if(remember){
    message.textContent='Enregistrement sur cet appareil…'
    try{await cacheZip(file.slice(0))}catch{local=false}
  }
  const script=document.createElement('script')
  script.src='app.js'
  script.onload=()=>{
   document.querySelectorAll('header button').forEach(b=>b.disabled=false)
   if(!local)flash('Espace insuffisant pour conserver le livre. Tu peux pratiquer pendant cette session.')
  }
  script.onerror=()=>{message.textContent='Impossible de charger app.js. Recharge la page.'}
  document.body.append(script)
 }catch(error){message.textContent=error.message;picker.disabled=false;picker.value=''}
}
picker.onchange=()=>{if(picker.files[0])loadCourse(picker.files[0],document.getElementById('remember').checked)}

async function fromGitHub(secret){
 const bytes=Uint8Array.from(secret.match(/../g),part=>parseInt(part,16))
 const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt'])
 const pieces=[]
 for(let i=1;i<=39;i++){
   message.textContent='Ouverture du cours · '+i+' / 39'
   const response=await fetch('kalima.zip.'+i+'.enc',{referrerPolicy:'no-referrer'})
   if(!response.ok)throw Error('Archive indisponible')
   const encrypted=new Uint8Array(await response.arrayBuffer())
   pieces.push(await crypto.subtle.decrypt({name:'AES-GCM',iv:encrypted.subarray(0,12)},key,encrypted.subarray(12)))
 }
 return new Blob(pieces,{type:'application/zip'})
}
;(async()=>{
 const secret=new URLSearchParams(location.hash.slice(1)).get('k')
 if(secret) history.replaceState(null,'',location.pathname)
 const saved=await cacheZip().catch(()=>null)
 if(saved)return loadCourse(saved,false)
 if(secret){
  try{
   if(!/^[a-f0-9]{64}$/.test(secret))throw Error()
   return await loadCourse(await fromGitHub(secret),document.getElementById('remember').checked)
  }catch{
   message.textContent='Impossible de charger le cours. Vérifie ta connexion et rouvre ton lien privé.'
  }
 }else message.textContent='Ouvre ton lien privé pour démarrer automatiquement.'
 picker.disabled=false
})()

