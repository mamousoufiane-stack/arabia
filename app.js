const $=id=>document.getElementById(id), main=$('main'),modal=$('modal')
const titles=['Les noms','Les pronoms','Les verbes','Les particules'], labels=['Partie 1','Bonus','Partie 2','Partie 3'], colors=['#ff6869','#28abe6','#24bc91','#a273ff']
const sets=titles.map((_,g)=>cards.filter(c=>c.g===g)),id=c=>cards.indexOf(c),key='arabia-v2'
let state={known:{},miss:{},right:0,total:0,days:{},xp:0},pool=[],queue=[],at=0,mode=0,wrong=[],answered=false,from=0,lastButton,timer,lessonTest=null,playId=0
try{Object.assign(state,JSON.parse(localStorage.getItem(key)||localStorage.getItem('kalima-85-v1')))}catch{}
const dayKey=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
function activity(gain){let today=dayKey(new Date());state.days[today]=(state.days[today]||0)+1;state.xp+=gain}
const art=i=>`<i class="art a${i}" aria-hidden="true"></i>`
const lessonName=(g,j)=>g===1?['Pronoms détachés','Pronoms attachés'][j]:'Leçon '+(j+1)
const numberInChapter=c=>Math.floor((c.n-1)/(c.g===1?12:10))
function flash(t){$('notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',3800)}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{flash('Sauvegarde locale indisponible dans ce navigateur.')}}
const known=c=>!!state.known[id(c)],count=l=>l.filter(known).length,missed=()=>cards.filter(c=>state.miss[id(c)])
const icons=[
'M3 10L12 3L21 10V20Q21 21 20 21H15V14H9V21H4Q3 21 3 20Z',
'M9 5H5V21H19V5H15M9 3H15V7H9ZM8 14L11 17L16 11',
'M4 10V4M4 10H10M4 10A8.5 8.5 0 1 1 5 17M12 8V13L15 15',
'M10 3A7 7 0 1 0 10 17A7 7 0 1 0 10 3M15 15L21 21',
'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
'M4 12H20M14 6L20 12L14 18','M20 12H4M10 6L4 12L10 18',
'M3 4Q8 3 12 6Q16 3 21 4V20Q16 19 12 21Q8 19 3 20ZM12 6V21',
'M9 5L16 12L9 19','M5 19V13M12 19V5M19 19V9','M5 12L10 17L20 6',
'M4 15V11A8 8 0 0 1 20 11V15M4 12H8V20H6Q4 20 4 18ZM20 12H16V20H18Q20 20 20 18Z',
'M3 6H21M3 12H21M3 18H21M8 4V8M16 10V14M10 16V20',
'M4 7H20V21H4ZM8 4V9M16 4V9M4 12H20',
'M12 2L15 8.5L22 9.5L17 14.5L18 22L12 18.5L5.5 22L7 14.5L2 9.5L9 8.5Z',
'M5 5L19 19M5 19L19 5','M8 4V20L21 12Z']
const icon=n=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[n]+'"/></svg>'
const btn=(t,fn,cl='')=>`<button class="btn ${cl}" onclick="${fn}">${t}</button>`
const track=(n,t)=>`<div class="track"><b style="width:${100*n/t}%"></b></div>`
const ar=(s,cl='ar')=>`<span class="${cl}" lang="ar" dir="rtl">${s}</span>`
const sound=(f,t='',cl='speaker')=>`<button class="${cl}" aria-label="${t||'Écouter'}" onclick="play('${f}',this)">${icon(4)}${cl==='hit'?'':t}</button>`
const player=new Audio()
function stop(){playId++;player.pause();lastButton?.classList.remove('playing')}
async function play(f,b){
 stop();const token=playId;lastButton=b;b.classList.add('playing')
 try{const src=await resolveMedia(f);if(token!==playId)return;player.src=src;player.onended=stop;await player.play()}
 catch(e){if(token===playId){stop();flash(e.name==='NotAllowedError'?'Appuie sur le bouton audio pour écouter.':'Lecture impossible. Vérifie ta connexion et réessaie.')}}
}
function hydrateImages(){
 document.querySelectorAll('[data-file]').forEach(async el=>{
  const f=el.dataset.file
  try{
   const url=await resolveMedia(f)
   if(el.tagName==='IMG')el.src=url
   else el.style.backgroundImage='url("'+url+'")'
  }catch{if(el.isConnected)flash('Impossible de charger la page. Vérifie ta connexion.')}
 })
}
modal.onclose=stop
function navigation(active){
 $('nav').innerHTML=['Parcours','Tests','À revoir','Lexique','Livre'].map((t,i)=>`<button class="${i===active?'active':''}" onclick="${['home()','setup()','review()','lex()','reader()'][i]}">${icon(i===4?7:i)}${t}${i===2&&missed().length?'<sup>'+missed().length+'</sup>':''}</button>`).join('')
 $('profile').innerHTML=`<span class="xp">${icon(14)}${state.xp} pts</span><span class="avatar">${art(0)}</span>`
}
function render(html,active=0){
 stop();navigation(active);main.innerHTML=html;hydrateImages();window.scrollTo(0,0)
}
const back=(fn='home()',title='Parcours')=>`<button class="text tools back" onclick="${fn}">${icon(6)}${title}</button>`
const title=(t,r='')=>`<div class="section row"><h2>${t}</h2>${r}</div>`
function week(){
 const now=new Date(),start=new Date(now),index=(now.getDay()+6)%7
 start.setDate(now.getDate()-index)
 const days=Array.from({length:7},(_,i)=>{let d=new Date(start);d.setDate(start.getDate()+i);return d})
 const active=days.filter(d=>state.days[dayKey(d)]).length
 return `<div class="row"><h3>Ma semaine</h3><span class="weekCount">${icon(13)}${active} / 7 j</span></div>
 <div class="week">${days.map((d,i)=>`<div class="${i===index?'today ':''}${state.days[dayKey(d)]?'done':''}"><small>${['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'][i]}</small><b>${state.days[dayKey(d)]?icon(10):d.getDate()}</b></div>`).join('')}</div>
 <div class="row goal"><span>Objectif du jour</span><strong>${Math.min(10,state.days[dayKey(now)]||0)} / 10 mots</strong></div>${track(Math.min(10,state.days[dayKey(now)]||0),10)}`
}
function home(){
 let c=cards[state.resume]||cards.find(c=>!known(c))||cards[0],j=numberInChapter(c),l=units(c.g)[j]
 render(`<div class="dashboard">
 <section class="hero"><div class="heroText"><div class="eyebrow">${icon(7)} Vocabulaire coranique</div>
 <h1>${titles[c.g]}</h1><p>${lessonName(c.g,j)} <span>•</span> ${l.length} mots</p>
 <div class="tools">${btn((state.resume==null?'Apprendre':'Reprendre')+icon(5),'resume('+id(c)+')','primary')}${btn(icon(16)+'Test','quick('+c.g+','+j+')','white')}</div></div>
 <div class="mascot">${art(0)}<span class="spark s1">✦</span><span class="spark s2">✦</span><span class="bubble b1" lang="ar">ض</span><span class="bubble b2" lang="ar">ع</span></div></section>
 <button class="calendar" onclick="stats()">${week()}</button></div>
 ${title('Mon parcours',`<button class="pair text overall" onclick="stats()">${icon(9)} ${count(cards)} / 322 maîtrisés</button>`)}
 <div class="grid">${sets.map((list,g)=>`<button class="deck theme${g}" style="--tone:${colors[g]}" onclick="chapter(${g})">
 <div class="cover"><span class="part">${labels[g]}</span>${art(g+1)}</div><div class="details"><div class="row"><strong>${titles[g]}</strong>${icon(8)}</div>
 <div class="row"><small>${units(g).length} leçons</small><small>${count(list)} / ${list.length}</small></div>${track(count(list),list.length)}</div></button>`).join('')}</div>
 ${title('Entraînement')}
 <div class="shortcuts">${[['Test d’écoute','10 mots à reconnaître',11,'quick(-1,-1,2)'],['À revoir',missed().length+' mot'+(missed().length===1?'':'s')+' à réviser',2,'review()'],['Test sur mesure','Choisis tes leçons',12,'setup()']].map(([t,s,n,fn],i)=>`<button class="shortcut" onclick="${fn}"><span class="colorIcon i${i}">${icon(n)}</span><span><strong>${t}</strong><small>${s}</small></span>${icon(8)}</button>`).join('')}</div>`)
}
function units(g){let k=g===1?12:10;return Array.from({length:Math.ceil(sets[g].length/k)},(_,i)=>sets[g].slice(i*k,(i+1)*k))}
function chapter(g){
 const u=units(g)
 render(back()+`<section class="chapter theme${g}">${art(g+1)}<div><div class="tag">${labels[g]} · ${u.length} leçons</div><h1>${titles[g]}</h1></div>${btn('Test de la partie','quick('+g+',-1)','white')}</section>
 <div class="units" style="--tone:${colors[g]}">${u.map((l,i)=>`<article class="unit theme${g}"><div class="row"><strong>${lessonName(g,i)}</strong><small>${count(l)}/${l.length}</small></div>
 <div class="samples" lang="ar">${l.slice(0,3).map(c=>c.ar.split(' ')[0]).join('　·　')}</div>${track(count(l),l.length)}
 <div class="row">${btn('Apprendre','learn('+g+','+i+')','soft')}<button class="btn" aria-label="Test de la leçon ${i+1}" onclick="quick(${g},${i})">${icon(16)} Test</button></div></article>`).join('')}</div>`+(g===1?'<p class="hint">Les sens des pronoms attachés sont illustrés avec la possession. Consulte les exemples pour les autres emplois.</p>':''))
}
function quick(g,u,m=0){
 lessonTest={g,u};mode=m;pool=g<0?cards:u<0?sets[g]:units(g)[u]
 start(shuffle(pool).slice(0,u<0?10:pool.length))
}
function leaveTest(){
 if(!lessonTest)return setup()
 if(lessonTest.g<0)home();else chapter(lessonTest.g)
}

function resume(i){let c=cards[i];learn(c.g,Math.floor((c.n-1)/(c.g===1?12:10)),i)}
function learn(g,j,i){pool=units(g)[j];queue=pool.slice();from=0;at=i==null?0:queue.indexOf(cards[i]);study()}
function study(){
 let c=queue[at]
 if(!c){let g=queue[0].g,j=units(g).findIndex(l=>l.includes(queue[0])),next=units(g)[j+1]?.[0]||sets[g+1]?.[0]
 render(`<div class="focus panel"><h2>Leçon terminée</h2><p class="answer">${count(queue)} / ${queue.length} fiches maîtrisées</p><div class="tools center">${btn('Tester cette leçon','quick('+g+','+j+')')}${next?btn('Suite du parcours','resume('+id(next)+')','soft'):''}${btn('À revoir','review()','soft')}</div></div>`);return}
 if(!from){state.resume=id(c);save()}
 render(back(from?'review()':'chapter('+c.g+')',from?'À revoir':titles[c.g])+`<section class="focus" style="--tone:${colors[c.g]}"><div class="row"><span class="tag">${labels[c.g]} · Fiche ${c.n}</span><small>${at+1} / ${queue.length}</small></div>${track(at+1,queue.length)}
 <div class="panel"><div class="big" lang="ar">${c.ar.split(' ').map((w,j)=>c.g===2?`<button style="font:inherit" onclick="play('${c.clips[j]}',this)">${w}</button>`:w).join(c.g===2?' – ':' ')}</div>
 <div class="tools center">${c.g===2&&c.clips.length>1?c.clips.map((f,j)=>sound(f,j?'Inaccompli':'Accompli','btn soft')).join(''):sound(c.clips[0],'Écouter','btn soft')}</div>
 <div id="reveal" class="answer">${btn('Voir le sens','reveal()')}</div></div>
 <div class="row section"><button class="text" onclick="at--;study()" ${at?'':'disabled'}>← Précédente</button><button class="text" onclick="at++;study()">Passer →</button></div></section>`,from?2:0)
}
function reveal(){
 let c=queue[at]
 $('reveal').innerHTML=c.fr+`<div class="tools center">${btn('À revoir','grade(false)','soft')}${btn('Je sais ✓','grade(true)')}</div><div class="tools center">${c.verse?sound(c.verse,'Verset','btn soft'):''}${btn('Fiche originale','original('+id(c)+')','soft')}</div>`
}
function mark(c,ok){activity(ok?10:2);if(ok){state.known[id(c)]=1;delete state.miss[id(c)]}else{delete state.known[id(c)];state.miss[id(c)]=1}save()}
function grade(ok){mark(queue[at],ok);at++;if(!from)state.resume=queue[at]?id(queue[at]):(id(queue[at-1])+1)%cards.length;save();if(from&&at===queue.length)review();else study()}
function original(i,example=false){
 stop();let c=cards[i],p=c.p+Number(example),full=c.g===1,all=full?bonus[p]:c.pos.map(([x,y],j)=>[x,y,c.clips[j]||c.verse])
 modal.innerHTML=`<div class="row"><strong>${titles[c.g]} · ${full?'Pronoms':'Fiche '+c.n}</strong><button class="close" aria-label="Fermer" onclick="modal.close()">×</button></div><p class="hint">Touche un haut-parleur pour écouter le passage associé.</p>${full?btn(example?'Tableau':'Exemples','original('+i+','+!example+')','soft'):''}
 <div class="sheet ${full?'full':c.row?'bottom':''}"><img data-file="${p}.webp" alt="Fiche du livre sur ${c.ar}">${overlays(p,full?null:c.row)}${all.map(([x,y,f],j)=>`<div style="position:absolute;inset:0;pointer-events:none"><button class="hit" style="pointer-events:auto;left:${(x+13)/583*100}%;top:${(y+13-(full?0:c.row?410:56))/(full?825:348)*100}%;transform:translate(-50%,-50%)" onclick="play('${f}',this)" aria-label="Écouter ${j+1}">${icon(4)}</button></div>`).join('')}</div>`
 modal.innerHTML+=`<div class="tools center"><button class="text" onclick="modal.close();reader(${p})">Voir la page entière →</button></div>`;if(!modal.open)modal.showModal();modal.scrollTop=0;hydrateImages()
}
const opt=(v,s,sel)=>`<option value="${v}" ${v===sel?'selected':''}>${s}</option>`
function setup(g=-1,m=0,u=-1){
 render(`<div class="focus">${title('Choisir un test')}<div class="panel">
 <div class="tools center"><select aria-label="Partie" id="group" onchange="setup(+this.value,+$('mode').value)">${opt(-1,'Tout le parcours',g)+titles.map((s,i)=>opt(i,s,g)).join('')+(missed().length?opt(-2,'À revoir',g):'')}</select>
 <select aria-label="Leçon" id="unit">${opt(-1,'Toutes les leçons',u)+(g>=0?units(g).map((l,i)=>opt(i,g===1?['Détachés','Attachés'][i]:'Leçon '+(i+1),u)).join(''):'')}</select></div>
 <div class="tools center"><select id="mode" aria-label="Type de test">${['Arabe → Français','Français → Arabe','Écoute → Français'].map((s,i)=>opt(i,s,m)).join('')}</select>
 <select aria-label="Nombre de questions" id="limit"><option value="10">10 questions</option><option value="20">20 questions</option><option value="500">Toute la sélection</option></select></div>
 <p class="hint">Chaque fiche apparaît une seule fois, dans un ordre aléatoire. Les erreurs sont ajoutées à « À revoir ».</p>${btn('Lancer le test '+icon(5),'launch()')}</div></div>`,1)
}
function shuffle(l){let a=l.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function launch(){
 let g=+$('group').value,u=+$('unit').value
 pool=g===-1?cards:g===-2?missed():u===-1?sets[g]:units(g)[u]
 lessonTest=null;mode=+$('mode').value;start(shuffle(pool).slice(0,+$('limit').value))
}
function start(l){queue=l;at=0;wrong=[];question()}
let options
function question(){
 answered=false;let c=queue[at]
 if(!c){render(`<section class="focus"><div class="panel">${art(5)}<div class="tag">Résultat du test</div><h1>${at-wrong.length} / ${at}</h1><p>${wrong.length?'Retrouve tes erreurs ci-dessous.':'Bravo, toutes tes réponses sont justes !'}</p><div class="tools center">${wrong.length?btn('Refaire mes erreurs','start(shuffle(wrong))'):''}${btn('Rejouer','start(shuffle(queue))','soft')}${btn(lessonTest?'Retour au parcours':'Nouveau test','leaveTest()','soft')}</div></div>${entries(wrong)}</section>`,1);return}
 let candidates=shuffle(sets[c.g]).filter(t=>t!==c&&t.fr!==c.fr&&!(c.g===0&&[[7,107],[16,99],[26,143],[99,132],[55,150],[120,163],[121,39],[138,53],[97,98],[132,16]].some(pair=>pair.includes(t.n)&&pair.includes(c.n)))&&!(c.g===2&&[[11,7],[12,19],[14,54],[21,67],[50,92],[17,94],[34,94],[79,93],[33,69],[46,67],[30,91]].some(a=>a.includes(t.n)&&a.includes(c.n))))
 candidates.sort((a,b)=>Number(pool.includes(b))-Number(pool.includes(a)));options=shuffle([c,...candidates.slice(0,3)])
 render(`<section class="focus quiz"><div class="row"><button class="text pair" onclick="leaveTest()">${icon(15)} Quitter</button><small>Question ${at+1} / ${queue.length}</small></div>${track(at+1,queue.length)}<div class="panel"><div class="tag">${['Quel est le sens de ce mot ?','Quel mot correspond ?','Que signifie ce que tu entends ?'][mode]}</div>
 ${mode===1?'<p class="answer">'+c.fr+'</p>':mode===0?'<div class="big" lang="ar">'+c.ar+'</div>':''}
 <div class="sounds">${(c.g===2?c.clips:c.clips.slice(0,1)).map((f,i)=>sound(f,c.g===2&&c.clips.length>1?i?'Inaccompli':'Accompli':'Écouter le mot','btn listen')).join('')}</div>
 <div class="options">${options.map((v,j)=>`<div class="option"><button class="choice" onclick="answer(${j})"><span class="letter">${'ABCD'[j]}</span>${mode===1?ar(v.ar):v.fr}</button>${mode===1?sound(v.clips[0],'','speaker'):''}</div>`).join('')}</div><div id="feedback" aria-live="polite"></div></div></section>`,1)
 if(mode!==1)document.querySelector('.listen').click()
}
function answer(j){
 if(answered)return;answered=true;let c=queue[at],ok=options[j]===c
 state.total++;if(ok)state.right++;else wrong.push(c);mark(c,ok);navigation(1)
 document.querySelectorAll('.choice').forEach((b,k)=>{b.disabled=true;if(options[k]===c)b.classList.add('good');else if(k===j)b.classList.add('bad')})
 $('feedback').innerHTML=`<div class="status ${ok?'good':'bad'}">${ok?'Bonne réponse !':'À revoir'}　${ar(c.ar)} · ${c.fr}</div><div class="tools center">${sound(c.clips[0])}${btn('Fiche originale','original('+id(c)+')','soft')}${btn(at+1===queue.length?'Résultat':'Suivante →','at++;question()')}</div>` 
 $('feedback').scrollIntoView({block:'nearest'})
}
function entries(l){return l.map(c=>`<div class="entry">${sound(c.clips[0])}<button class="ar" lang="ar" onclick="original(${id(c)})">${c.ar}</button><button onclick="original(${id(c)})">${c.fr}<br><small>${titles[c.g]} · ${c.n}</small></button><button aria-label="${state.miss[id(c)]?'Retirer des révisions':'Ajouter aux révisions'}" class="text" onclick="toggle(${id(c)},this)">${state.miss[id(c)]?'★':'☆'}</button></div>`).join('')}
function toggle(i,b){if(state.miss[i])delete state.miss[i];else{state.miss[i]=1;delete state.known[i]}save();if($('query')){b.textContent=state.miss[i]?'★':'☆';b.setAttribute('aria-label',state.miss[i]?'Retirer des révisions':'Ajouter aux révisions');$('nav').children[2].innerHTML=icon(2)+'À revoir ('+missed().length+')'}else if($('revisions'))review();else b.textContent=state.miss[i]?'★':'☆'}
function review(){let l=missed();render(title('À revoir',l.length?`<div class="tools">${btn('Réviser','from=1;queue=missed();at=0;study()')}${btn('Test','lessonTest=null;pool=missed();mode=0;start(shuffle(pool))','soft')}</div>`:'')+`<div id="revisions" class="panel">${l.length?entries(l):'Aucune fiche à revoir. Les erreurs de test et les mots marqués d’une étoile apparaîtront ici.<div class="tools center">'+btn('Parcourir le lexique','lex()')+'</div>'}</div>`,2)}
function lex(){render(title('Lexique','<span id="found" class="badge"></span>')+`<div class="tools"><input type="search" aria-label="Rechercher" id="query" placeholder="Français ou arabe…" oninput="filterList()"><select aria-label="Partie" id="scope" onchange="filterList()">${opt(-1,'Tout le parcours',-1)+titles.map((s,i)=>opt(i,s)).join('')}</select></div><p class="hint">Ouvre un mot pour consulter sa fiche. L’étoile l’ajoute aux révisions.</p><div id="list"></div>`,3);filterList()}
function filterList(){const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\p{M}ـ]/gu,'').replace(/ى/g,'ي');let g=+$('scope').value,l=(g<0?cards:sets[g]).filter(c=>norm(c.ar+' '+c.fr).includes(norm($('query').value.trim())));$('found').textContent=l.length+' résultat'+(l.length===1?'':'s');$('list').innerHTML=entries(l)||'Aucun mot trouvé.'}
function stats(){render(back()+title('Ma progression')+`<div class="statsTop">${art(5)}<div><h2>${state.xp} points</h2><p>10 points par bonne réponse, 2 pour chaque essai à revoir.</p></div></div><div class="calendar statsWeek">${week()}</div>`+`<div class="tools">${[[count(cards),'Fiches maîtrisées'],[missed().length,'À revoir'],[state.total,'Réponses'],[state.total?Math.round(state.right/state.total*100)+' %':'—','Réussite aux tests']].map(([n,t])=>'<div class="stat"><b>'+n+'</b>'+t+'</div>').join('')}</div><div class="panel">${sets.map((l,g)=>`<p class="section row"><strong>${titles[g]}</strong>${count(l)} / ${l.length}</p>${track(count(l),l.length)}`).join('')}<p class="hint">« Je sais » et les réponses justes comptent comme maîtrisées. Une erreur replace la fiche dans les révisions. Progression enregistrée dans ce navigateur.</p></div>`,5)}
function reader(p=state.page||29,zoom=false){
 p=Math.max(29,Math.min(247,Math.trunc(+p)||29))
 if(state.page!==p) shown.clear();state.page=p;save()
 render(`<div class="section row"><h2>Le livre</h2><select aria-label="Aller à une partie" onchange="reader(this.value)">${[29,148,153,224,246].map((n,i)=>opt(n,[...titles,'Conclusion'][i],p>=n&&p<([148,153,224,246,248][i])?n:0)).join('')}</select></div>
 <div class="tools center pager">
 <button class="speaker" aria-label="Page précédente" onclick="reader(${p-1})" ${p===29?'disabled':''}>${icon(6)}</button>
 <input aria-label="Page" type="number" min="29" max="247" value="${p}" onchange="reader(this.value)" style="width:82px"> / 247
 <button class="speaker" aria-label="Page suivante" onclick="reader(${p+1})" ${p===247?'disabled':''}>${icon(5)}</button>
 ${btn(zoom?'Réduire':'Zoom +','reader('+p+','+!zoom+')','soft')}</div>
 ${layers[p]?.some(a=>a[5])?`<div class="tools center">${btn('Tout révéler','displayAll(true)','soft')}${btn('Tout masquer','displayAll(false)','soft')}</div>`:''}
 <div class="book"><div class="sheet full" style="${zoom?'width:1050px;max-width:none':''}"><img data-file="${p}.webp" alt="Page ${p} du livre interactif">${overlays(p,null)}${book[p].map(([x,y,f],j)=>`<button class="hit" style="left:${(x+13)/583*100}%;top:${(y+13)/825*100}%;transform:translate(-50%,-50%)" onclick="play('${f}',this)" aria-label="Écouter ${j+1}">${icon(4)}</button>`).join('')}</div></div>
 <div class="tools center">${p>29?btn('← Précédente','reader('+(p-1)+')','soft'):''}${p<247?btn('Suivante →','reader('+(p+1)+')'):''}</div>`,4)
}


const shown=new Set()
function displayAll(visible){
 document.querySelectorAll('.mask').forEach(el=>setMask(el,visible))
}
function setMask(el,on){
 if(on)shown.add(el.dataset.key)
 else shown.delete(el.dataset.key)
 el.setAttribute('aria-pressed',String(on))
 el.setAttribute('aria-label',(on?'Masquer':'Révéler')+' la réponse '+el.dataset.num)
}
function overlays(p,row){
 const full=row===null, start=full?0:row?410:56, height=full?825:348
 if(p===247)return '<a class="method" href="https://www.arabacademie.com/essai-niveau-2" target="_blank" rel="noopener noreferrer">JE TESTE LA MÉTHODE</a>'
 return (layers[p]||[]).map(([f,x,y,w,h,mask],index)=>{
   if(!full && (y<start||y>=start+height))return ''
   const pos=`left:${100*x/583}%;top:${100*(y-start)/height}%;width:${100*w/583}%;height:${100*h/height}%`
   if(!mask)return `<span data-file="${f}" class="overlay" style="${pos}" aria-hidden="true"></span>`
   const k=p+'-'+index, open=shown.has(k)
   return `<button data-file="${f}" class="overlay mask" style="${pos}" data-num="${index+1}" data-key="${k}" aria-pressed="${open}" aria-label="${open?'Masquer':'Révéler'} la réponse ${index+1}" onclick="setMask(this,this.getAttribute('aria-pressed')!=='true')"></button>`
 }).join('')
}

document.querySelectorAll('header button').forEach(b=>b.disabled=false)
home()
