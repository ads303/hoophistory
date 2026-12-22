'use strict';
const $=s=>document.getElementById(s);
const iconPaths={
 world:'<circle cx="12" cy="12" r="9.3"/><ellipse cx="12" cy="12" rx="4" ry="9.3"/><path d="M3 12h18"/>',
 flag:'<path d="M5 21V4c6-5 9 4 15 0v10c-6 4-9-5-15 0"/>',
 help:'<circle cx="12" cy="12" r="9.3"/><path d="M9.1 9a3 3 0 0 1 5.8.8c0 2-2.9 2-2.9 4.2m0 3v.15"/>',
 rewind:'<path d="m11 5-7 7 7 7V5zm9 0-7 7 7 7V5z"/>',
 fast:'<path d="m4 5 7 7-7 7V5zm9 0 7 7-7 7V5z"/>',
 sort:'<path d="M7 20V4L3 8m14-4v16l4-4"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/>',
 bookmark:'<path d="M6 3.7Q6 3 7 3h10q1 0 1 1v17l-6-4-6 4z"/>',
 book:'<path d="M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4Q17 2 12 5v15"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 share:'<path d="M5 10H3.8v10.5h16.4V10H19M12 15V2m-5 5 5-5 5 5"/>',
 fit:'<path d="M9 3H3v6M3 15v6h6m6 0h6v-6m0-6V3h-6"/>',
 shuffle:'<path d="M3 6h2c5 0 9 12 14 12h2M18 15l3 3-3 3M3 18h2c2 0 3-1.3 5-3.6M14 9q2-3 5-3h2m-3-3 3 3-3 3"/>',
 tree:'<circle cx="12" cy="4.5" r="2.1"/><circle cx="4.5" cy="19" r="2.1"/><circle cx="19.5" cy="19" r="2.1"/><circle cx="12" cy="19" r="2.1"/><path d="M12 6.6V17M4.5 16.9V13q0-2 2-2h11q2 0 2 2v3.9"/>',
 timeline:'<path d="M4 6h1m4 0h12M4 12h1m4 0h12M4 18h1m4 0h12"/>',
 down:'<path d="m6 9 6 6 6-6"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
 trade:'<path d="M3 8h17l-4-4m5 12H4l4 4"/>',
 check:'<path d="m4 12 5 5L20 6"/>', back:'<path d="m14.5 5-7 7 7 7"/>',
 next:'<path d="m9.5 5 7 7-7 7"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 people:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0m0-17a4 4 0 0 1 0 8m1 2q5 2 5 7"/>',
 ticket:'<path d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM16 5v2m0 4v2m0 4v2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
};
function icon(name,size=20){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+iconPaths[name]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
let state={id:null,forward:false,view:'tree',anchor:null,year:null};
let openNodes=new Set(),wideNodes=new Set(),nodeMap={},toastTimer,selectedTab='key';
const readList=k=>{try{return JSON.parse(localStorage.getItem('hoophistory:'+k)||localStorage.getItem('swishtory:'+k)||localStorage.getItem('hoopline:'+k)||'[]').filter(id=>names[id])}catch{return []}};
function putList(k,v){try{localStorage.setItem('hoophistory:'+k,JSON.stringify(v))}catch{}}
let saved=readList('saved'),recent=readList('recent');
function notice(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2200)}
function urlState(){
 const q=new URLSearchParams(location.hash.slice(1)),id=q.get('player');let a=q.has('trade')?Number(q.get('trade')):null;
 if(a!==null&&!T[a]?.assets.some(x=>x.id===id&&tradeAsset(x)))a=null;
 return {path:q.get('path')||'',id:Object.hasOwn(names,id)?id:null,day:q.get('day'),view:q.get('view')==='timeline'?'timeline':'tree',forward:q.get('dir')==='forward',anchor:a,year:draftedFor(id,Number(q.get('pick')))?.year||null}
}
function shareHash(){
 const s=new URLSearchParams({player:state.id});if(state.forward)s.set('dir','forward');if(state.view!=='tree')s.set('view',state.view);if(state.anchor!=null)s.set('trade',state.anchor);if(state.year)s.set('pick',state.year);if(!state.year&&state.path)s.set('path',state.path);return '#'+s.toString()
}
function updateSaved(){
 const active=saved.includes(state.id),b=$('bookmark');
 b.setAttribute('aria-pressed',active);b.title=active?'Remove from saved':'Save player';b.setAttribute('aria-label',b.title);
}
function toggleSave(id){
 const remove=saved.includes(id);saved=remove?saved.filter(x=>x!==id):[id,...saved];putList('saved',saved);updateSaved();notice(remove?'Removed from saved':names[id].name+' saved')
}

function branch(n,key){
 n.key=key;nodeMap[key]=n;n.children=[];
 const ownership=state.year&&!state.forward;
 if(ownership){
  const all=names[n.id].trades.filter(a=>a.year===state.year);
  const d=findDraft(n),path=d?.path;
  const index=n.ownerIndex??(path?.length-1);
  n.edge=null;
  if(path&&index>0){
   const [dest,date]=path[index],[src]=path[index-1];
   const match=(tm,nm)=>norm(nick(tm)).endsWith(norm(nm));
   const hit=all.find(a=>match(a.from,src)&&match(a.to,dest)&&T[a.ti].date===date)
     ||all.find(a=>match(a.from,src)&&match(a.to,dest)&&a.ti<(n.bound??T.length));
   const t=hit?T[hit.ti]:{date:date||String(d.year),clubs:[src,dest],i:null,ownershipKey:d.key};
   n.edge={hit,t,tm:hit?.to||dest,legs:[{id:n.id,year:n.year,owner:hit?.from||src,ownerIndex:index-1}]};
  }else if(!path){
   const hit=all.filter(a=>a.ti<(n.bound??T.length)&&(!n.owner||same(n.owner,a.to))).at(-1);
   n.edge=hit?{hit,t:T[hit.ti],tm:hit.to,legs:[{...hit,owner:hit.from}]}:null;
  }
  if(n.edge)openNodes.add(key);
 }else n.edge=chooseEdge(n,state.forward,n.root?(n.tradeIndex??state.anchor):null);
 n.open=openNodes.has(key);
 if(n.open){
  if(n.edge){
   let legs=n.edge.legs;
   n.more=0;
   if(!wideNodes.has(key)&&legs.length>4){n.more=legs.length-4;legs=legs.slice(0,4)}
   n.children=legs.map((a,i)=>branch({...a,single:legs.length===1,root:false,team:n.edge.tm,bound:n.edge.t.i},key+'-'+i));
  }else if(n.id&&!n.owner)n.end=stopFor(n,state.forward);
 }
 return n
}
const localFaces=new Set(['alexani01', 'avdijde01', 'daniedy01', 'garlada01', 'georgke01', 'giddejo01', 'harteis01', 'jokicni01', 'kesslwa01', 'moranja01', 'sabondo01', 'townska01', 'bookede01', 'bridgmi01', 'bryanko01', 'doncilu01', 'flaggco01', 'garneke01', 'gilgesh01', 'irvinky01', 'lillada01', 'murraja01', 'piercpa01', 'powelno01', 'randoza01', 'scolalu01', 'sengual01', 'suggsja01', 'tatumja01', 'terryja01', 'whitedj01']);
const clubColors={BOS:'#08764e',MIL:'#115030',PHI:'#1767bb',NYK:'#164b9b',BRK:'#353b42',LAL:'#5b358c',MIA:'#a11c3e',CLE:'#8d2143',DEN:'#235386',DET:'#215292',MEM:'#415787',GSW:'#2361ac',SAS:'#405160',OKC:'#1374aa',PHO:'#583d8d',ORL:'#1662a0',ATL:'#ae322b',CHI:'#b41132',POR:'#a5272d',LAC:'#1f3b66',HOU:'#b91237',UTA:'#572997',TOR:'#ae1434',SAC:'#62408c',MIN:'#285483',DAL:'#205698',IND:'#154575',NOP:'#1a4263',CHO:'#156470',WAS:'#254362'};

function badge(tm){return clubColors[tm]?'<img alt="" class="badge" src="media/'+tm+'.svg">':'<span class="abbr">'+esc(tm?.length>4?tm.slice(0,3).toUpperCase():tm||'NBA')+'</span>'}
function logos(t){return '<span class="logos">'+t.clubs.slice(0,3).map(badge).join('')+'</span>'}
function faceURL(p,big=false){return localFaces.has(p.id)?'media/'+p.id+'.png':p.nba&&(!p.history.length||p.history.at(-1)[1]>=1997)?'https://cdn.nba.com/headshots/nba/latest/'+(big?'1040x760':'260x190')+'/'+p.nba+'.png':''}
function initials(p){return p.name.split(' ').filter(x=>!['Jr.','Sr.','III','II','IV'].includes(x)).map(s=>s[0]).filter((_,i,l)=>!i||i===l.length-1).join('')}
function portrait(p,big=false){
 const url=faceURL(p,big);
 return '<span aria-hidden="true" class="portrait"><span class="monogram">'+esc(initials(p))+'</span>'+(url?'<img class="headshot" '+(big?'fetchpriority="high"':localFaces.has(p.id)?'loading="eager"':'loading="lazy"')+' alt="" referrerpolicy="no-referrer" src="'+url+'">':'')+'</span>'
}
document.addEventListener('load',e=>{if(e.target.matches?.('.headshot'))e.target.parentElement.classList.add('loaded')},true);
function ticket(n){return '<span class="stamp" aria-hidden="true">'+(n?'#'+n:icon('ticket',23))+'</span>'}
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease='cubic-bezier(.2,.75,.25,1)';
const fade=(el,dy=9)=>{if(motion()&&el)el.animate([{opacity:.1,transform:'translateY('+dy+'px)'},{opacity:1,transform:'none'}],{duration:320,easing:ease})};
let rootTree,orderNewest=false,viewScroll={tree:0,timeline:0};
function renderBio(p){
 const bestStint=p.history.reduce((chosen,item)=>!chosen||item[1]-item[0]>chosen[1]-chosen[0]?item:chosen,null);
 const d=p.d,tm=p.active?p.current:bestStint?.[2]||d?.code||p.moves.find(m=>m.team)?.team;
 document.documentElement.style.setProperty('--accent',clubColors[tm]||'#16614a');
 const org=tm?badge(tm)+'<span>'+esc(team(tm))+'</span>':'NBA archive';
 const draft=d?'<button class="bioDraft" data-draft="'+d.key+'"><b>'+d.year+' NBA Draft</b><em></em>'+(d.pick?'No. '+d.pick+' overall':d.round?'Round '+d.round:'Unnumbered pick')+' '+icon('next',15)+'</button>':'<button class="bioDraft" data-line="'+p.id+'">'+(p.history.length?'First season · '+(p.history[0][0]-1)+'–'+String(p.history[0][0]).slice(-2):'Player history')+icon('next',15)+'</button>';
 $('playerBio').innerHTML='<div class="clubLine">'+org+(p.active&&d&&!same(tm,d.code)?'<i>Current team</i>':'')+'</div><h1><button data-player="'+p.id+'" style="--letters:'+Math.max(11,p.name.length)+'" aria-label="View '+esc(p.name)+' details">'+esc(p.name)+'</button></h1>'+draft;
 const art=p.id==='tatumja01'?'<img class="action" fetchpriority="high" src="media/tatum.png" alt="">':portrait(p,true);
 $('heroPhoto').innerHTML='<div class="heroHalftone"></div><div class="court"></div><div class="playerArt">'+art+'</div>';
 fade($('playerBio'));fade($('heroPhoto'),16);
}
function go(opts,push=true){
 const old=state;closeSearch();closePanel();$('directions').hidden=true;$('direction').setAttribute('aria-expanded','false');
 state={id:old.id,view:'tree',forward:false,year:null,anchor:null,...opts};
 const atHome=!state.id;
 $('landing').hidden=!atHome;$('explorer').hidden=atHome;
 if(atHome){
  document.title='hoophistory · NBA Trade Trees';
  document.documentElement.style.removeProperty('--accent');
  document.body.classList.remove('reading');
  if(push&&location.hash)history.pushState({},'',location.pathname+location.search);
  showHome(state.day);window.scrollTo({top:0,behavior:'instant'});return;
 }
 leaveHome();
 const switching=state.view!==old.view&&state.id===old.id,changed=state.id!==old.id||!rootTree;
 if(switching)viewScroll[old.view]=window.scrollY;
 if(changed)viewScroll={tree:0,timeline:0};
 if(old.forward!==state.forward || old.anchor!==state.anchor || old.year!==state.year){if(push)state.path=''}
 if(push&&location.hash!==shareHash())history.pushState({},'',shareHash());
 const p=names[state.id];recent=[p.id,...recent.filter(x=>x!==p.id)].slice(0,6);putList('recent',recent);
 document.title=p.name+' · hoophistory';if(changed){renderBio(p);selectedTab='key';orderNewest=false}
 const reading=state.view==='timeline';
 for(const v of ['tree','timeline']){$(v).classList.toggle('on',state.view===v);$(v).setAttribute('aria-pressed',state.view===v)}
 $('direction').querySelector('span').textContent=state.year?'Pick history':state.forward?'Trace forward':'Trace back';
 $('direction').querySelector('i').innerHTML=icon(state.year?'ticket':state.forward?'fast':'rewind',17);
 $('pickMode').hidden=!p.d;$('pickMode').classList.toggle('chosen',!!state.year);
 document.querySelectorAll('[data-dir]').forEach(b=>b.classList.toggle('chosen',!state.year&&b.dataset.dir===(state.forward?'forward':'back')));
 $('direction').parentElement.hidden=reading;document.body.classList.toggle('reading',reading);
 $('ledger').hidden=!reading;$('canvas').hidden=reading;updateSaved();
 const reset=changed||state.path!==old.path||state.anchor!==old.anchor||state.year!==old.year||state.forward!==old.forward;
 if(reset){
  openNodes=new Set(['r']);wideNodes=new Set();nodeMap={};
  const edge=chooseEdge({id:state.id,root:true,year:state.year},state.forward,state.anchor);
  if((state.anchor!=null||playerDeals(p).length<2)&&edge?.legs.length===1&&edge.legs[0].id&&chooseEdge({...edge.legs[0],team:edge.tm,bound:edge.t.i},state.forward,null))openNodes.add('r-0');
  restoreBranches(state.path)
  renderTree()
 }
 if(reading)renderTimeline();
 if(switching||reset)fade($('content'));
 if(changed||!switching)window.scrollTo({top:changed?0:Math.min(window.scrollY,$('profile').offsetHeight+$('profile').offsetTop),behavior:'instant'});
 else window.scrollTo({top:(!reset&&viewScroll[state.view])||Math.min(window.scrollY,$('toolbar').offsetTop),behavior:'instant'})
}
function rightsDeal(a){
 if(a.year||!a.id)return false;
 if(a.rights)return true;
 const p=names[a.id],d=p?.d,t=T[a.ti];
 if(!d||!same(d.code,a.from)||t.date<d.date||t.date>d.year+'-09-30')return false;
 return !p.moves.some(m=>m.date>=d.date&&m.date<t.date&&['Signed','Claimed'].includes(m.type))
}
function listWords(arr){return new Intl.ListFormat('en',{style:'long',type:'conjunction'}).format(arr)}
function describeLegs(list){
 if(!list.length)return 'a return that is only partly documented';
 if(list.length<=2)return listWords(list.map(a=>a.year?pickLabel(a).replace(/^(\d{4}) No. (\d+) pick$/,'the No. $2 pick in $1').replace(/^(\d{4}) /,'a $1 '):a.id?names[a.id].name:(a.label||'other terms').toLowerCase()));
 const picks=list.filter(a=>a.year).length,players=list.filter(a=>!a.year&&a.id).length,other=list.length-picks-players;
 return listWords([players?players+' player'+(players===1?'':'s'):'',picks?picks+' pick'+(picks===1?'':'s'):'',other?'other terms':''].filter(Boolean))
}
function dealCopy(n){
 const {t,tm,hit,legs}=n.edge,a=hit,forward=state.forward;
 if(state.year){
  const wanted=findDraft(n),src=team(a?.from||legs[0].owner),to=team(a?.to||t.clubs[1]);
  const swap=a?.swap||(wanted.year===2017&&((wanted.pick===1&&t.date==='2013-07-12')||(wanted.pick===3&&t.date==='2015-07-09')));
  return [nick(a?.to||to)+(swap?' secured swap rights':' acquired the pick'),to+(swap?' gained swap rights in a deal with ':' received the pick from ')+src+'. The pick became '+(wanted.pick?'No. '+wanted.pick+' in '+wanted.year:'a '+wanted.year+' selection')+'.']
 }
 if(n.id==='scolalu01'&&t.date==='2007-07-12')return [forward?'San Antonio traded Scola’s rights':'Houston acquired Scola’s rights',t.note];
 if(n.id==='scolalu01'&&t.date==='2013-07-27')return [forward?'Phoenix traded Scola to Indiana':'Indiana acquired Scola from Phoenix',t.note];
 if(t.date==='2017-06-19'&&tm==='BOS'&&!forward&&n.id==='tatumja01')return ['Boston traded down to No. 3','The Celtics sent Philadelphia the No. 1 pick for No. 3 and a future first. Three days later, Boston drafted Tatum.'];
 if(t.date==='2013-07-12'&&tm==='BOS'&&!forward&&n.id==='fultzma01')return ['The Brooklyn pick swap','Boston sent four players to Brooklyn and secured the right to swap picks in 2017. That moved the Celtics from No. 27 to No. 1.'];
 if(t.date==='2007-07-31'&&tm==='BOS'&&!forward&&n.id==='garneke01')return ['Garnett came to Boston','The Celtics sent five players and two first-round picks to Minnesota for Kevin Garnett.'];
 const club=nick(tm),subject=a.year?pickLabel(a):names[a.id]?.name||assetLabel(a);
 const out=forward?(a.year?'the '+subject:subject):describeLegs(legs);
 const incoming=forward?describeLegs(legs):a.year?'the '+subject:subject;
 let title=forward?club+' traded '+(a.year?'the pick':subject):club+' acquired '+(a.year?'the pick':subject);
 if(rightsDeal(a))title=forward?club+' traded draft rights':club+' acquired draft rights';
 if(t.type==='Sale')title=club+(forward?' sold player rights':' bought player rights');
 if(t.type==='Compensation')title='Free-agent compensation';
 const packageCount=t.assets.filter(leg=>same(leg[forward?'from':'to'],tm)).length;
 if(packageCount>1||t.clubs.length>2){
  const main=forward?'sent '+out:'received '+incoming;
  const scope=t.clubs.length>2?'a '+t.clubs.length+'-team trade':'a larger deal with the '+nick(forward?a.to:a.from);
  return [title,'The '+club+' '+main+' as part of '+scope+'. They '+(forward?'received '+incoming:'sent '+out)+'.']
 }
 const detail='The '+club+' sent '+out+' to the '+nick(forward?a.to:a.from)+' for '+incoming+'.';
 return [title,detail]
}
function itemButton(a){
 const d=findDraft(a),title=a.year&&d?.pick?d.year+' No. '+d.pick+' pick':assetLabel(a);
 const sub=a.year?[names[a.id]?.name||a.label||(a.year>2026?'Future pick':'Unconfirmed outcome')]:[];
 const act=d?'data-draft="'+d.key+'"':a.id?'data-player="'+a.id+'"':'';
 const label='<span>'+esc(title)+(sub.length?'<small>'+esc(sub[0])+'</small>':'')+'</span>';
 return act?'<button class="miniItem" '+act+'>'+label+icon('next',14)+'</button>':'<div class="miniItem">'+label+'</div>'
}
function insideTrade(t){
 return '<div class="inside">'+t.clubs.map(tm=>{
  const incoming=t.assets.filter(a=>a.to===tm);return incoming.length?'<div class="package"><div class="received">'+badge(tm)+esc(nick(tm))+' received</div>'+incoming.map(itemButton).join('')+'</div>':''
 }).join('')+'<button data-trade="'+t.i+'" class="recordLink">Trade notes & source '+icon('next',14)+'</button></div>'
}
function disclosure(label,t,id){
 if(t.i==null)return '<button class="showDeal" data-draft="'+t.ownershipKey+'">Pick details '+icon('next',14)+'</button>';
 return '<button class="showDeal" data-reveal="'+id+'" aria-expanded="false" aria-controls="'+id+'"><span>'+label+'</span>'+icon('down',15)+'</button><div class="reveal" id="'+id+'" inert><div>'+insideTrade(t)+'</div></div>'
}
function story(n){
 const {t}=n.edge,[title,desc]=dealCopy(n);
 return '<article class="story"><div class="dateline">'+logos(t)+'<time>'+fullDate(t.date,true)+'</time></div><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p>'+disclosure('Full trade',t,'deal-'+n.key)+'</article>'
}
function rootChip(n){
 const p=names[n.id],a=n.edge?.hit,d=n.year?findDraft(n):findDraft(a)||p.d;
 const asPick=!!(a?.year||n.year);
 const cap=asPick?(d?.pick?d.year+' · No. '+d.pick+' pick':draftLabel(d)):n.edge?.tm?team(n.edge.tm):draftLabel(d);
 return '<button class="rootChip" '+(asPick&&d?'data-draft="'+d.key+'"':'data-player="'+p.id+'"')+'>'+portrait(p)+'<span><b>'+esc(p.name)+'</b><small>'+esc(cap)+'</small></span>'+icon('next',16)+'</button>'
}
function childChip(c,group){
 const d=findDraft(c),p=names[c.id],single=group===1;
 let label=assetLabel(c),extra='',art='',act='',btn='';
 if(c.owner){label=team(c.owner);extra=c.edge?draftLabel(d):d.path?'Original pick':'Earliest known team';art=badge(c.owner);act='data-draft="'+d.key+'"'}
 else if(c.year){label=pickLabel(c);extra=p?'Became '+p.name:c.label||(c.year>2026?'Future pick':'Outcome unconfirmed');art=ticket(d?.pick);act=d?'data-draft="'+d.key+'"':'data-trade="'+c.ti+'"'}
 else if(p){label=p.name;extra=p.d?draftLabel(p.d):'Player details';art=portrait(p);act='data-player="'+p.id+'"'}
 else{art='<span class="termsArt">'+icon('trade',24)+'</span>';extra='Trade terms';act='data-trade="'+c.ti+'"'}
 if(c.id&&!c.owner&&(c.edge||stopFor(c,state.forward)?.draft)){
  const text=c.open?'Collapse':c.edge?'Keep tracing':state.forward?'Show outcome':'View origin';
  btn='<button class="continue" aria-expanded="'+!!c.open+'" title="'+text+'" data-open="'+c.key+'" aria-label="'+(c.open?'Collapse ':'Expand ')+esc(label)+'">'+icon(c.open?'minus':'plus',14)+'<span>'+(c.open?'Close':c.edge?'Trace':state.forward?'Outcome':'Origin')+'</span></button>'
 }
 return '<div class="child '+(c.open?'selected ':'')+(c.year?'childPick':'')+'"><button class="chip" '+act+'>'+art+'<span><b>'+esc(label)+'</b><small>'+esc(extra)+'</small></span>'+(single?icon('next',16):'')+'</button>'+btn+'</div>'
}
function stopRow(n){
 const e=n.end;if(!e)return '';
 const p=names[n.id],d=e.draft;
 if(!d){
  const heading=n.root&&!playerDeals(p).length?'No trades recorded':state.forward?'No later trade recorded':'No earlier trade recorded';
  return '<article class="story emptyTrade" data-key="'+n.key+'"><h2>'+heading+'</h2><button class="showDeal" data-line="'+p.id+'">View '+esc(p.name)+'’s timeline'+icon('next',15)+'</button></article>'
 }
 const attr='data-draft="'+d.key+'"';
 const heading=n.year?(state.forward?'The pick became '+p.name:'Where the pick started'):'Drafted by '+team(d.code);
 const summary=n.year&&!state.forward?e.heading+' held this pick before the recorded exchanges.':team(d.code)+' selected '+p.name+(d.pick?' at No. '+d.pick:'')+' in '+d.year+'.';
 return '<div class="step stop" data-key="'+n.key+'"><article class="story">'+(e.date?'<div class="dateline">'+fullDate(e.date,true)+'</div>':'')+'<h2>'+esc(heading)+'</h2><p>'+esc(summary)+'</p><button class="showDeal" '+attr+'>Pick history'+icon('next',15)+'</button></article><div class="map">'+(n.root?rootChip(n):'')+'<div class="stem">'+icon('ticket',16)+'</div><button class="terminal" '+attr+'>'+badge(d.code)+'<strong>'+esc(e.heading)+'</strong></button></div></div>'
}
function layer(n){
 if(!n.open)return '';
 if(!n.edge)return stopRow(n);
 const multi=n.children.length>1;const {t,legs}=n.edge;
 const more=n.more||wideNodes.has(n.key)?'<button class="moreAssets" data-more="'+n.key+'">'+(n.more?'Show '+n.more+' more '+(legs.slice(4).every(a=>a.year)?'pick'+(n.more===1?'':'s'):'assets'):'Show fewer')+icon(n.more?'plus':'minus',14)+'</button>':'';
 let ctx='';
 if(!n.root&&!n.single&&!n.owner)ctx='<div class="context"><button data-open="'+n.key+'">'+icon('minus',15)+' '+esc(assetLabel(n))+'</button></div>';
 const line='<div class="stem"><button '+(t.i==null?'data-draft="'+t.ownershipKey+'"':'data-trade="'+t.i+'"')+' aria-label="Trade details, '+fullDate(t.date)+'">'+icon('trade',16)+'</button></div>';
 return '<div class="step '+(n.root?'first ':'')+(multi?'many':'one')+'" data-key="'+n.key+'">'+story(n)+'<div class="map">'+(n.root?rootChip(n):ctx)+line+'<div class="group '+(multi?'fan':'solo')+'" style="--count:'+n.children.length+'">'+n.children.map(c=>childChip(c,n.children.length)).join('')+'</div>'+more+'</div></div>'+n.children.map(layer).join('')
}

// Build one independent tree per exchange. A pick's earlier owners remain
// reachable through Pick history, without repeating them as player trades.
let tradeRoots=[];
function playerDeals(p){
 const pick=p.trades.filter(a=>a.year&&same(a.to,draftedFor(p.id,a.year)?.code)).at(-1);
 const byDeal=new Map();
 for(const a of p.trades){
  if(!tradeAsset(a)||(a.year&&a!==pick))continue;
  if(!byDeal.has(a.ti)||!a.year)byDeal.set(a.ti,{a,t:T[a.ti]})
 }
 const trades=[...byDeal.values()].sort((a,b)=>a.t.i-b.t.i);
 return state.forward?trades:trades.reverse()
}
function moveText(e){
 const info=e.info,org=team(e.team);
 if(e.type==='Overseas'){
  const subtitle=info.description.startsWith(info.country+' · ')?info.description.slice(info.country.length+3):info.description;
  return ['Overseas',info.club+(info.country?' · '+info.country:''),subtitle]
 }
 if(e.type==='Retired')return ['Retirement',info?.title||'Retired'+(org?' with '+org:''),info?.description||''];
 if(e.type==='Buyout talks'||e.type==='Qualifying offer'||e.type==='National team')return [e.type,info.title,info.description];
 const label=({Waived:'Waived',Released:'Released',Claimed:'Waiver claim',Signed:'Signing','Re-signed':'New contract','Not re-signed':'Contract ended'})[e.type]||'Roster move';
 const head=({Signed:e.detail==='Extension'?'Signed an extension with ':'Signed with ',Waived:'Waived by ','Re-signed':'Re-signed with ',Claimed:'Claimed by ',Released:'Released by ',Recalled:'Recalled by ',Assigned:'Assigned by ','Not re-signed':'Not re-signed by '})[e.type];
 const title=head&&org?head+org:[e.type,org].filter(Boolean).join(' · ');
 const detail=info?.description||[e.detail==='Extension'?'':e.detail,e.from?'From '+team(e.from):''].filter(Boolean).join(' · ');
 return [label,e.detail==='Amnesty waivers'&&e.type==='Waived'?'Houston waived Scola under amnesty':info?.title||title,detail]
}
function moveArt(e){
 return e.team?badge(e.team):'<span class="symbol">'+icon(e.type==='Retired'?'flag':e.type==='Overseas'?'world':'calendar',20)+'</span>'
}
function tradeTrees(p){
 tradeRoots=[];
 const trades=state.year||state.anchor!=null?[]:playerDeals(p);
 if(trades.length<2)return layer(rootTree);
 const nav=trades.length>2?'<label class="tradeJump">'+icon('trade',16)+'<select aria-label="Jump to a trade" data-jump><option value="">Jump to a trade</option>'+trades.map(e=>'<option value="'+e.t.i+'">'+e.t.date.slice(0,4)+' · '+esc(nick(e.a.from))+' to '+esc(nick(e.a.to))+(e.a.year?' (pick)':rightsDeal(e.a)?' (rights)':'')+'</option>').join('')+'</select>'+icon('down',15)+'</label>':'';
 const heading=nav?'<div class="tradeNav"><strong>'+trades.length+' trades</strong>'+nav+'</div>':'';
 const rows=trades.map(({a,t})=>{
  const key=rootTree.edge?.t.i===t.i?'r':'b'+t.i;
  openNodes.add(key);
  const n=key==='r'?rootTree:branch({root:true,id:p.id,year:a.year,tradeIndex:t.i},key);
  tradeRoots.push(n);
  return '<section class="tradeRound" id="trade-'+t.i+'" tabindex="-1" aria-label="'+esc(fullDate(t.date)+' · '+nick(a.from)+' to '+nick(a.to))+'">'+layer(n)+'</section>'
 }).join('');
 return heading+rows
}
function restoreBranches(path){
 if(!path||state.year)return;
 if(path==='root'){openNodes.delete('r-0');return}
 for(let k of path.split('.').slice(0,64)){
  if(!/^(?:b\d{1,6}-)?\d{1,2}(-\d{1,2}){0,70}$/.test(k))continue;
  const parts=k.split('-');let key=k.startsWith('b')?parts.shift():'r';
  for(const i of parts){if(Number(i)>3)wideNodes.add(key);key+='-'+i;openNodes.add(key)}
 }
}
function branchPath(){
 const keys=Object.keys(nodeMap).filter(k=>k.includes('-')&&nodeMap[k].open);
 return keys.filter(k=>!keys.some(child=>child.startsWith(k+'-'))).map(k=>k.replace(/^r-/,'')).join('.')
}


function renderTree(focus,keepReveals=false){
 nodeMap={};rootTree=branch({root:true,id:state.id,year:state.year},'r');
 const intro=state.year?'<div class="viewNote">Following the same draft pick through each team.<button data-dir="back">Back to trades</button></div>':state.anchor!=null?'<div class="viewNote">Starting on '+fullDate(T[state.anchor].date)+'.<button data-dir="'+(state.forward?'forward':'back')+'">All trades</button></div>':'';
 const revealed=(focus||keepReveals)?[...document.querySelectorAll('#stage .reveal.show')].map(area=>area.id):[];
 $('stage').innerHTML=intro+tradeTrees(names[state.id]);
 for(const id of revealed){const trigger=document.querySelector('[data-reveal="'+id+'"]');if(trigger)reveal(trigger)}
 const jump=$('stage').querySelector('[data-jump]');
 if(jump)jump.onchange=()=>{
  if(!jump.value)return;
  const section=$('trade-'+jump.value);jump.value='';
  section?.focus({preventScroll:true});section?.scrollIntoView({behavior:motion()?'smooth':'instant',block:'start'})
 };
 if(focus){
  const target=document.querySelector('[data-key="'+focus+'"]'),trigger=document.querySelector('[data-open="'+focus+'"]');
  trigger?.focus({preventScroll:true});
  if(target){fade(target,14);const r=target.getBoundingClientRect();if(r.bottom>innerHeight-40||r.top<75)window.scrollBy({top:r.top-Math.min(210,innerHeight*.25),behavior:motion()?'smooth':'instant'})}
 }
}


function linkedHistory(p){
 const events=historyFor(p),known=new Set(events.filter(e=>e.t).map(e=>e.t.i));
 const add=n=>{
  if(!n?.open||!n.edge)return;const {t,hit,tm}=n.edge;
  if(t.i!=null&&!known.has(t.i)&&hit){known.add(t.i);events.push({kind:'linked',date:t.date,t,a:hit,tm})}
  n.children.forEach(add)
 };
 if(tradeRoots.length)tradeRoots.forEach(add);else add(rootTree);
 return events.sort((a,b)=>a.date.localeCompare(b.date))
}
function timelineInfo(e,p){
 const a=e.a,d=e.d,t=e.t;
 if(d)return ['Draft',team(d.code)+' drafted '+p.name,(d.pick?number(d.pick)+' overall':'Unnumbered pick')+(d.round?' · Round '+d.round:'')+(ARCHIVE.draftNotes?.[p.id]?' · '+ARCHIVE.draftNotes[p.id].description:''),badge(d.code)];
 if(e.kind==='move')return [...moveText(e),moveArt(e)];
 if(p.id==='scolalu01'&&t.date==='2013-07-27')return ['Trade','Phoenix traded Scola to Indiana',t.note,logos(t)];
 if(p.id==='scolalu01'&&t.date==='2007-07-12')return ['Draft rights','San Antonio traded Scola’s rights to Houston',t.note,logos(t)];
 if(e.kind==='linked'){
  if(t.date==='2013-07-12'&&a.id==='fultzma01')return ['Earlier deal','Boston secured Brooklyn’s 2017 swap rights','In 2017, the Celtics used the swap to move from No. 27 to No. 1. They sent that pick to Philadelphia.',logos(t)];
  if(t.date==='2007-07-31'&&a.id==='garneke01'&&p.id==='tatumja01')return ['Earlier deal','Boston acquired Kevin Garnett','Six years later, Boston included Garnett in the deal for Brooklyn’s pick swap.',logos(t)];
  return ['Linked deal',nick(a.from)+' sent '+(a.year?pickLabel(a):names[a.id].name)+' to '+nick(a.to),'This deal helped set up a later trade in '+p.name+'’s tree.',logos(t)]
 }
 if(t.date==='2015-07-09'&&p.id==='tatumja01')return ['Pick swap','Philadelphia got swap rights from Sacramento','In 2017, Philadelphia used those rights to move from No. 5 to No. 3.',logos(t)];
 if(t.date==='2017-06-19'&&p.id==='tatumja01')return ['Pick trade','Boston traded down to No. 3','The 76ers took No. 1. Boston received No. 3 and the future first used on Romeo Langford.',logos(t)];
 if(!tradeAsset(a))return ['Compensation',nick(a.to)+' signed '+p.name,t.note||'Free-agent compensation',logos(t)];
 if(a.year)return ['Pick trade',nick(a.from)+' sent the '+pickLabel(a)+' to '+nick(a.to),'This pick was eventually used to draft '+p.name+'.',logos(t)];
 return [rightsDeal(a)?'Draft rights':t.type||'Trade',nick(a.from)+' traded '+(rightsDeal(a)?'the rights to ':'')+p.name+' to '+nick(a.to),'The '+nick(a.from)+' received '+describeLegs(t.assets.filter(leg=>leg.to===a.from))+'.',logos(t)]
}
function timelineRow(e,p,index){
 const [type,heading,sub,art]=timelineInfo(e,p);
 const act=e.t?'data-reveal="row-'+index+'" aria-controls="row-'+index+'" aria-expanded="false"':e.d?'data-draft="'+e.d.key+'"':'data-move="'+e.id+'|'+e.moveIndex+'"';
 return '<li class="moment"><div class="track"><span></span></div><div class="momentBody"><button class="momentTop" '+act+'><span class="momentText"><span class="momentLabel">'+esc(type)+'<em></em>'+fullDate(e.date,true)+'</span><b>'+esc(heading)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+art+icon(e.t?'down':'next',17)+'</button>'+(e.t?'<div id="row-'+index+'" class="reveal" inert><div>'+insideTrade(e.t)+(e.kind!=='linked'&&tradeAsset(e.a)?'<div class="actionrow"><button data-anchor="'+e.t.i+'">Trace this deal back</button><button data-forward="'+e.t.i+'">Trace forward</button></div>':'')+'</div></div>':'')+'</div></li>'
}
function renderTimeline(){
 const p=names[state.id],all=linkedHistory(p);

 let list=all.filter(e=>selectedTab==='all'||selectedTab==='key'&&(e.kind!=='move'||!['Recalled','Assigned','Suspended','Rights renounced'].includes(e.type))||selectedTab==='deals'&&!!e.t&&tradeAsset(e.a)||selectedTab==='picks'&&(e.d||e.a?.year||(e.a&&rightsDeal(e.a)))||selectedTab==='moves'&&e.kind==='move'||selectedTab==='abroad'&&e.type==='Overseas');
 if(orderNewest)list.reverse();
 let year='',html='';
 list.forEach((e,i)=>{
  const y=e.date.slice(0,4);
  if(y!==year){html+=(year?'</ol></section>':'')+'<section class="year"><h2>'+y+'</h2><ol>';year=y}
  html+=timelineRow(e,p,i)
 });
 const filters=[['key','Highlights'],['deals','Trades'],['picks','Draft & picks'],['moves','Other moves'],...(p.moves.some(m=>m.type==='Overseas')?[['abroad','Overseas']]:[]),['all','All events']];
 const menu='<label class="filterMenu"><select aria-label="Filter timeline">'+filters.map(([k,v])=>'<option value="'+k+'" '+(selectedTab===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+icon('down',14)+'</label>';
 $('ledger').innerHTML='<div class="filters">'+menu+filters.map(([k,v])=>'<button data-filter="'+k+'" aria-pressed="'+(k===selectedTab)+'" class="'+(k===selectedTab?'active':'')+'">'+v+'</button>').join('')+'<button id="sort" data-sort="1">'+icon('sort',16)+(orderNewest?'Newest first':'Oldest first')+'</button></div><div class="chronology">'+(html?html+'</ol></section>':'<p class="textHint">No matching events are recorded for this player.</p>')+'</div>'+(p.history.length?'<h3 class="miniHeading">Team history</h3><div class="stints">'+p.history.map(([a,b,tm])=>'<span>'+esc(team(tm))+' · '+(a-1)+'–'+String(b).slice(-2)+'</span>').join('')+'</div>':'')+'<p class="footnote">Older records can be incomplete. <button data-guide="1">Archive coverage</button></p>';
 $('ledger').querySelector('select').onchange=e=>{selectedTab=e.target.value;renderTimeline();$('ledger').querySelector('select').focus({preventScroll:true})};
 fade($('ledger').querySelector('.chronology'))
}
function reveal(el){
 const area=$(el.dataset.reveal);const isOpen=el.getAttribute('aria-expanded')==='true';
 el.setAttribute('aria-expanded',!isOpen);area.inert=isOpen;area.classList.toggle('show',!isOpen);
 if(el.classList.contains('showDeal'))el.querySelector('span').textContent=isOpen?'Full trade':'Hide trade'
}

const panel=$('details');let panelStack=[],searchMode='all',searchIndex=-1;
function closePanel(){if(panel.open)panel.close();panelStack=[]}
function showPanel(kind,id,back=false){
 closeSearch();const previous=panelStack.at(-1);
 if(!back){
  if(previous){previous.scroll=panel.scrollTop;previous.query=$('connectionQuery')?.value;previous.focusIndex=[...panel.querySelectorAll('button')].indexOf(document.activeElement)}
  panelStack.push([kind,id])
 }
 let body='',tag='';
 switch(kind){
  case 'connect':{const [pid,target]=id.split('|');tag='Trade paths';body=connectionBody(pid,target);break}
  case 'trade':{const t=T[id];tag=t.type||'Trade details';
   body='<div class="miniHeading">'+fullDate(t.date)+'</div><h2 id="paneltitle">'+esc(t.clubs.map(nick).join(' & '))+'</h2>';
   if(t.note)body+='<p>'+esc(t.note.replace(/^\((.*)\)$/,'$1'))+'</p>';
   for(const tm of t.clubs){
    let legs=t.assets.filter(a=>a.to===tm);if(!legs.length)continue;
    body+='<h3>'+esc(team(tm))+' received</h3>'+legs.map(a=>{
     const d=findDraft(a),p=names[a.id],click=d?'data-draft="'+d.key+'"':p?'data-player="'+a.id+'"':null;
     const summary=[a.year&&p?p.name:'',a.year&&a.label?a.label:'',t.clubs.length>2?'From '+team(a.from):'',a.year&&!p&&!a.label?(a.year>2026?'Future selection':'Outcome unconfirmed'):''].filter(Boolean).join(' · ');
     return (click?'<button class="asset" '+click+'>':'<div class="asset">')+'<span>'+esc(assetLabel(a))+(summary?'<small>'+esc(summary)+'</small>':'')+'</span>'+(click?icon('next',14)+'</button>':'</div>')
    }).join('')
   }
   const active=t.assets.find(a=>a.id===state.id&&tradeAsset(a));
   if(active)body+='<div class="actionrow"><button data-anchor="'+t.i+'">Trace this deal back</button><button data-forward="'+t.i+'">Trace forward</button></div>';
   body+=sourceLinks([[tranUrl(t),'Transaction record']]);break
  }
  case 'draft':{const d=drafts[id],p=names[d.id];tag='Draft pick';
   const legs=p.trades.filter(a=>a.year===d.year);
   body=ticket(d.pick)+'<h2 id="paneltitle">'+d.year+' Draft · '+(d.pick?number(d.pick):'Unnumbered pick')+'</h2><p>'+esc(team(d.code))+' selected '+esc(p.name)+(d.round?' in round '+d.round:'')+' on '+fullDate(d.date)+'.</p><h3>Pick ownership</h3>';
   if(ARCHIVE.draftNotes?.[d.id])body=body.replace('<h3>Pick ownership</h3>','<p>'+esc(ARCHIVE.draftNotes[d.id].description)+'</p><h3>Pick ownership</h3>');
   if(d.path){
    if(d.disputed)body+='<p class="note">The ownership ledger and the draft results list different final teams. This can happen with a draft-night trade. Both records are linked below.</p>';
    body+=d.path.map(([club,date],i)=>{
     const a=legs.find(a=>T[a.ti].date===date&&norm(nick(a.to)).includes(norm(club)))||legs.find(a=>T[a.ti].date===date);
     const row='<time>'+(i===0?'Original pick':fullDate(date,true)||'Acquired')+'</time><b>'+esc(club)+'</b>';
     return a?'<button class="pathrow" data-trade="'+a.ti+'">'+row+icon('next',16)+'</button>':'<div class="pathrow">'+row+'</div>'
    }).join('')
   }else if(legs.length)body+=legs.map(a=>eventHTML({a,t:T[a.ti],date:T[a.ti].date,kind:'pick'})).join('');
   else body+='<p class="note">No earlier pick transfer is recorded in this archive.</p>';
   body+='<div class="miniHeading">Selected player</div>'+playerResult(p);
   if(legs.length&&d.path&&legs.some(a=>!d.path.some(step=>step[1]===T[a.ti].date)))body+='<h3>Deals involving this pick</h3>'+legs.map(a=>eventHTML({a,t:T[a.ti],date:T[a.ti].date,kind:'pick'})).join('');
   body+='<div class="actionrow"><button data-picktree="'+d.key+'">Trace pick back</button><button data-line="'+p.id+'">Player timeline</button></div>';
   body+=sourceLinks([[draftUrl(d.year),'Draft results'],[pathUrl(d.year),'Pick transactions']]);break
  }
  case 'player':{const p=names[id];tag='Player history';
   const events=historyFor(p);
   body=portrait(p)+'<h2 id="paneltitle">'+esc(p.name)+'</h2><p>'+esc(p.d?'Drafted by '+team(p.d.code)+' · '+draftLabel(p.d):p.history.length?'No draft selection on file':'Transaction record')+'</p><div class="actionrow"><button data-select="'+p.id+'">View tree</button><button data-line="'+p.id+'">Timeline</button><button data-save="'+p.id+'" aria-label="'+(saved.includes(id)?'Remove from saved':'Save player')+'" aria-pressed="'+saved.includes(id)+'" class="'+(saved.includes(id)?'marked':'')+'">'+icon('bookmark',17)+'</button></div>';
   body+='<button class="connectLink" data-connect="'+id+'">'+icon('tree',17)+' Find connections</button>';
   if(p.history.length)body+='<h3>Teams</h3><div class="stints">'+p.history.map(([a,b,tm])=>'<span title="'+esc(team(tm))+'">'+tm+' · '+(a-1)+'–'+String(b).slice(-2)+'</span>').join('')+'</div>';
   if(p.drafts.length)body+='<h3>Draft history</h3>'+p.drafts.map(d=>eventHTML({kind:'draft',d,date:d.date})).join('');
   const trades=events.filter(e=>e.t);
   if(trades.length)body+='<h3>Trades & picks</h3>'+trades.map(eventHTML).join('');
   if(!trades.length)body+='<p class="note">No trades are linked to this player. Check the timeline for recorded signings and other moves.</p>';
   body+=sourceLinks([['https://www.basketball-reference.com/players/'+p.id[0]+'/'+p.id+'.html','Player record']]);break
  }
  case 'move':{const [pid,k]=id.split('|'),p=names[pid],m=p.moves[k];
   const [label,title,desc]=moveText(m);tag=label;
   body='<div class="miniHeading">'+fullDate(m.date)+'</div><h2 id="paneltitle">'+esc(title)+'</h2>'+(desc?'<p>'+esc(desc)+'</p>':'')+playerResult(p)+'<div class="actionrow"><button data-select="'+pid+'">Trade tree</button><button data-line="'+pid+'">Timeline</button></div>'+sourceLinks([[tranUrl(m),m.info?'Source record':'Transaction record']]);break
  }
  case 'saved':tag='Your archive';body='<h2 id="paneltitle">Saved players</h2>'+(saved.length?saved.map(k=>'<div class="savedrow">'+playerResult(names[k])+'<button data-save="'+k+'" class="toolicon marked" aria-label="Remove '+esc(names[k].name)+' from saved">'+icon('bookmark',18)+'</button></div>').join(''):'<p>Use the bookmark on a player’s profile to keep a player here.</p>'+(state.id?'<button class="primary" data-save="'+state.id+'">Save '+esc(names[state.id].name)+'</button>':'<button class="primary" data-find="1">Find a player</button>'))+'<p class="note">Saved on this browser.</p>';break;
  case 'route':tag='Featured trade history';body='<div class="miniHeading">Seattle & Oklahoma City · 1977–2021</div><h2 id="paneltitle">From Jack Sikma to Alperen Şengün</h2><p>Seattle drafted Sikma eighth in 1977. Across 11 deals, one branch of the franchise’s returns led to the pick Oklahoma City used on Şengün. Open a deal to see the full exchange.</p><button class="route" data-draft="'+names[longIds[0]].d.key+'"><time>1977</time><span><strong>Jack Sikma</strong><small>Seattle drafts No. 8</small></span>'+icon('next',16)+'</button>'+route.map((t,k)=>{
   const p=names[longIds[k+1]],prev=names[longIds[k]],pick=k===1||k===10;
   return '<button class="route" data-trade="'+t.i+'"><time>'+t.date.slice(0,4)+'</time><span><strong>'+esc(p.name)+'</strong><small>'+esc(pick?draftLabel(p.d)+' pick acquired for '+prev.name:'In the return for '+prev.name)+'</small></span>'+icon('next',16)+'</button>'
  }).join('')+'<p>Oklahoma City traded Şengün’s draft rights to Houston. His timeline continues from there.</p><div class="actionrow"><button data-sengun="1">Şengün’s tree</button><button data-trace="sikmaja01">Start with Sikma</button></div>'+sourceLinks([['https://www.theringer.com/2019/01/30/nba/nba-transaction-trees','The Ringer'],['https://www.nba.com/thunder/news/release-walker-210618','Thunder trade release']]);break;
  case 'guide':tag='Site guide';body='<h2 id="paneltitle">How to use hoophistory</h2><p>The home page shows the top two players in points, rebounds and assists for the latest completed NBA game day. A player can lead in more than one category. Ties follow game and box score order. Use the date controls for earlier game days. Select a name to see the trade tree, or select the score for the box score on ESPN. The hoophistory logo takes you home.</p><p>Search for a name, a draft year or a pick such as “2017 #3”. You can browse current players by team in search.</p><h3>Follow a deal</h3><p><b>Trace back</b> shows what a team gave up to acquire the player or pick. <b>Trace forward</b> shows what the team got in return. Select a player to see their draft and team history.</p><p>Use <b>Connections</b> to see which players are linked. Use <b>Trace</b> to go one deal deeper. <b>Origin</b> shows where that player or pick came from. Open <b>Full trade</b> to see the entire exchange without leaving the tree. Open any pick to check its owners and eventual selection. Choose <b>Trace pick back</b> to follow that same pick through each team.</p><p>Each trade has its own tree. Scroll to see the other trades, or use <b>Jump to a trade</b> for longer lists. Switching the trace direction also reverses the order.</p><button class="primary" data-select="scolalu01">See Luis Scola’s two trades</button><h3>See events by date</h3><p>Open <b>Timeline</b> for signings, waivers, overseas teams and retirement. The timeline also includes deals from the paths you expanded. Choose a trade to follow it in either direction.</p><button class="primary" data-route="1">Explore Sikma to Şengün</button><h3>Archive coverage</h3><p>'+D.length.toLocaleString('en-US')+' selections across 80 drafts, '+T.length.toLocaleString('en-US')+' trades, rights sales and compensation deals, and '+M.length.toLocaleString('en-US')+' other moves. The roster snapshot covers '+Object.keys(rosterOf).length+' players on 30 teams.</p><p class="note">This is a December 2026 snapshot. The latest trade is dated '+fullDate(T.at(-1).date)+'. Earlier transactions, especially signings before 1994, can be incomplete. Overseas club records cover '+overseasPlayers.toLocaleString('en-US')+' players and are partial. Some dates refer to a competition roster or season. When only a year is known, the order within it is uncertain. Some early picks lack an overall number. A missing branch means there is no matching record. It does not rule out an earlier transaction.</p><p class="note">Pick outcomes are attached to the original deal once identified. A swap date is the date the right was acquired. Conditions may be settled years later. Draft rights and multi-team packages can involve several separate moves.</p><p class="note">Draft and career data come from the historical NBA archive and Basketball Reference. Other sources include Pro Sports Transactions, Box Score Database, NBA.com and ESPN. Overseas clubs are drawn from Wikidata, EuroLeague, EuroCup and individual reports. Open a move for its source. The Jayson Tatum feature image is AI-generated. Player headshots and team marks are from the NBA and ESPN.</p>'+sourceLinks([['https://www.basketball-reference.com/draft/','Basketball Reference'],['https://www.prosportstransactions.com/basketball/DraftTrades/Years/','Pro Sports Transactions'],['https://www.boxscoredatabase.com/nba-trades','Box Score Database'],['https://github.com/cmuchina3/nba-stats-1947-present-curated/tree/main/data/raw','Historical archive'],['https://www.nba.com/news/2026-27-nba-trade-tracker','NBA trade tracker'],['https://www.espn.com/nba/teams','ESPN rosters']]);break;
 }
 panel.innerHTML='<div class="panelbar">'+(panelStack.length>1?'<button id="backpanel">'+icon('back',17)+' Back</button>':'<div class="miniHeading">'+tag+'</div>')+'<button id="closepanel" aria-label="Close panel" class="toolicon">'+icon('close')+'</button></div><div class="panelbody">'+body+'</div>';
 if(!panel.open)panel.showModal();
 if(back&&previous?.query&&$('connectionQuery')){$('connectionQuery').value=previous.query;$('connectionQuery').dispatchEvent(new Event('input',{bubbles:true}))}
 fade(panel.querySelector('.panelbody'));panel.scrollTop=back?previous?.scroll||0:0;
 const focusTarget=back&&previous?.focusIndex>=0?panel.querySelectorAll('button')[previous.focusIndex]:null;
 (focusTarget||$('closepanel')).focus({preventScroll:true})
}
function sourceLinks(list){return '<div class="sourcelinks">'+list.map(([url,title])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+title+'</a>').join('')+'</div>'}
function eventHTML(e){
 const {d,a,t,kind}=e;let title,sub,act,sym;
 if(kind==='draft'){title='Drafted by '+team(d.code);sub=(d.round?'Round '+d.round+' · ':'')+number(d.pick);act='data-draft="'+d.key+'"';sym='ticket'}
 else if(kind==='move'){title=moveText(e)[1];sub=e.type==='Overseas'?'Overseas':moveText(e)[2];act='data-move="'+e.id+'|'+e.moveIndex+'"';sym=e.type==='Overseas'?'world':'calendar'}
 else{title=nick(a.from)+' to '+nick(a.to);sub=kind==='pick'?pickLabel(a)+' · '+(t.type||'Pick trade'):(t.type||((rightsDeal(a))?'Draft rights trade':'Player trade'));act='data-trade="'+t.i+'"';sym='trade'}
 return '<button class="event" '+act+'><time>'+fullDate(e.date,true)+'</time>'+icon(sym,18)+'<span><b>'+esc(title)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+icon('next',16)+'</button>'
}
function playerResult(p){
 return '<button class="result" data-select="'+p.id+'">'+portrait(p)+'<span><b>'+esc(p.name)+'</b><small>'+esc([p.active?team(p.current):p.d?'Drafted by '+nick(p.d.code):team(p.current),p.d?draftLabel(p.d):p.history.length?(p.history[0][0]-1)+'–'+p.history.at(-1)[1]:'Player history'].filter(Boolean).join(' · '))+'</small></span>'+icon('next',15)+'</button>'
}
function draftResult(d){return '<button class="result" data-draft="'+d.key+'">'+ticket(d.pick)+'<span><b>'+esc(draftLabel(d))+'</b><small>'+esc(names[d.id].name)+' · '+esc(team(d.code))+'</small></span>'+icon('next',15)+'</button>'}
function heading(s){return '<div class="miniHeading">'+esc(s)+'</div>'}
function openSearch(){
 if(!$('suggestions').hidden)return;
 if(document.querySelector('header').getBoundingClientRect().top<0)window.scrollTo({top:0,behavior:'instant'});
 closePanel();document.body.classList.add('finding');$('shade').hidden=false;$('clear').hidden=false;$('finder').querySelector('kbd').hidden=true;$('suggestions').hidden=false;$('query').setAttribute('aria-expanded','true');$('query').focus();searchMode='all';searchResults()
}
function closeSearch(){
 document.body.classList.remove('finding');$('shade').hidden=true;$('suggestions').hidden=true;$('query').value='';$('query').blur();$('query').setAttribute('aria-expanded','false');$('clear').hidden=true;$('finder').querySelector('kbd').hidden=false
}
function searchResults(){
 searchIndex=-1;let raw=$('query').value.trim(),q=norm(raw),result='';
 const tabs='<div class="searchTabs">'+[['all','All'],['players','Players'],['picks','Picks'],['teams','Rosters']].map(([k,v])=>'<button data-searchtab="'+k+'" aria-pressed="'+(searchMode===k)+'" class="'+(searchMode===k?'active':'')+'">'+v+'</button>').join('')+'</div>';
 const yr=raw.match(/\b(19[4-9]\d|20[0-3]\d)/)?.[0],rest=raw.replace(yr||'','').trim();
 const no=rest.match(/\d+/)?.[0],num=no?Number(no):null;
 if(searchMode==='teams'){
  const teamList=Object.keys(rosters).filter(key=>!q||norm(team(key)).includes(q)||norm(key)===q);
  if(teamList.length===1){let tm=teamList[0];result=heading(team(tm)+' · '+rosters[tm].length+' players')+rosters[tm].map(id=>playerResult(names[id])).join('')}
  else result=teamList.map(tm=>'<button class="result" data-team="'+tm+'">'+icon('people')+'<span>'+team(tm)+'</span>'+icon('next',15)+'</button>').join('')
 }else if(!q&&searchMode==='all'){
  result=(state.id?'<button class="result" data-connect="current">'+icon('tree')+'<span>Connections to '+esc(names[state.id].name)+'</span>'+icon('next',15)+'</button>':'')+heading('Featured trade history')+'<button class="result" data-trades data-select="scolalu01">'+icon('trade')+'<span><b>Luis Scola</b><small>2007 and 2013 · Two trades</small></span>'+icon('next',15)+'</button><button class="result" data-route="1">'+icon('tree')+'<span><b>Jack Sikma to Alperen Şengün</b><small>1977–2021 · 11 trades</small></span>'+icon('next',15)+'</button>'+heading('Explore players')+[...new Set([...recent.slice(0,3),'tatumja01','doncilu01','bryanko01','brownja02','jamesle01','jordami01'])].slice(0,6).map(k=>playerResult(names[k])).join('');
 }else if(searchMode==='picks'||(searchMode==='all'&&(yr||num!==null))){
  const list=yr?byYear[yr]||[]:!q?byYear[2026]:[...drafts].reverse();
  const found=list.filter(d=>(num==null||d.pick===num)&&(yr||num!=null||!q||norm(names[d.id].name).includes(q)||norm(team(d.code)).includes(q)));
  const unmapped=future.filter(a=>yr&&a.year===Number(yr)&&!num);
  result=found.length?heading((yr||(!q?'2026':'Matching'))+' draft picks')+found.slice(0,260).map(draftResult).join(''):'';
  if(unmapped.length)result+=heading('Picks without a confirmed selection')+unmapped.map(a=>'<button class="result" data-trade="'+a.ti+'">'+icon('ticket')+'<span>'+pickLabel(a)+'<small>'+nick(a.from)+' to '+nick(a.to)+' · '+fullDate(T[a.ti].date,true)+'</small></span>'+icon('next',15)+'</button>').join('');
  if(!q)result='<p class="textHint">Enter a year or pick, like 2017 #3.</p>'+result
 }else{
  const terms=raw.split(/\s+/).map(norm);
  let items=people.filter(p=>!q?p.active:p.key.includes(q)||p.alias?.includes(q)||terms.length>1&&terms.every(t=>p.key.includes(t)));
  const score=p=>100*(p.key===q)+20*!!p.active+6*(p.key.startsWith(q)||norm(p.name.split(' ').at(-1)).startsWith(q))+3*!!p.history.length+(p.history.at(-1)?.[1]||0)/10000;
  items.sort((a,b)=>q?score(b)-score(a):a.name.localeCompare(b.name));
  if(items.length)result=heading(q?'Players':'Active players')+items.slice(0,q?80:530).map(playerResult).join('');
  if(searchMode==='all'&&q){const ts=Object.keys(rosters).filter(k=>norm(team(k)).includes(q)||norm(k)===q);if(ts.length)result=heading('Rosters')+ts.map(tm=>'<button class="result" data-team="'+tm+'">'+icon('people')+'<span>'+team(tm)+'</span>'+icon('next',15)+'</button>').join('')+result}
 }
 $('suggestions').innerHTML=tabs+(result||'<p class="textHint">No matches. Try a last name, team, or a draft year and pick number.</p>');$('suggestions').scrollTop=0
}

$('home').onclick=()=>go({id:null});
$('query').onfocus=openSearch;$('searchMobile').onclick=openSearch;$('query').oninput=searchResults;
$('shade').onclick=closeSearch;$('clear').onclick=closeSearch;
$('query').onkeydown=e=>{
 const opts=[...$('suggestions').querySelectorAll('.result')];
 if(!opts.length)return;
 if(e.key==='Enter'){e.preventDefault();opts[Math.max(0,searchIndex)]?.click()}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();opts[searchIndex]?.classList.remove('highlight');searchIndex=searchIndex<0?(e.key==='ArrowDown'?0:opts.length-1):(searchIndex+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length;opts[searchIndex].classList.add('highlight');opts[searchIndex].scrollIntoView({block:'nearest'})}
};
$('direction').onclick=()=>{$('directions').hidden=!$('directions').hidden;$('direction').setAttribute('aria-expanded',!$('directions').hidden)};
$('tree').onclick=()=>{if(state.view!=='tree')go({...state,view:'tree'})};
$('timeline').onclick=()=>{if(state.view!=='timeline')go({...state,view:'timeline'})};
$('saved').onclick=()=>showPanel('saved');$('about').onclick=()=>showPanel('guide');
$('bookmark').onclick=()=>toggleSave(state.id);
$('share').onclick=async()=>{
 const link=location.href.split('#')[0]+shareHash();
 try{await navigator.clipboard.writeText(link);notice('Link copied')}catch{
  const input=document.createElement('input');input.value=link;document.body.appendChild(input);input.select();
  if(document.execCommand('copy'))notice('Link copied');else window.prompt('Copy this link',link);
  input.remove()
 }
};
$('surprise').onclick=()=>{const pool=people.filter(p=>p.id!==state.id&&p.history.length&&playerDeals(p).length);go({id:pool[Math.floor(Math.random()*pool.length)].id})};
panel.oncancel=()=>{panelStack=[]};
panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)closePanel()};
document.addEventListener('click',e=>{
 if(!e.target.closest('.popbox')){$('directions').hidden=true;$('direction').setAttribute('aria-expanded','false')}

 const el=e.target.closest('button');if(!el)return;const d=el.dataset;
 if(el.id==='closepanel')return closePanel();
 if(el.id==='backpanel'){panelStack.pop();return showPanel(...panelStack.at(-1),true)}
 if(d.find){if(d.name)$('query').value=d.name;return openSearch()}
 if(d.sengun)return go({id:'sengual01',anchor:route.at(-1).i});
 if(d.connect||d.path){$('directions').hidden=true;$('direction').setAttribute('aria-expanded','false');return showPanel('connect',d.path||(d.connect==='current'?state.id:d.connect))}
 if(d.dir)return go({...state,forward:d.dir==='forward',anchor:null,year:null,path:''});
 if(d.searchtab){searchMode=d.searchtab;$('query').focus();return searchResults()}
 if(d.team){searchMode='teams';$('query').value=team(d.team);$('query').focus();return searchResults()}
 if(d.select)return go({id:d.select,view:panel.open||el.hasAttribute('data-trades')?'tree':state.view});
 if(d.line)return go({id:d.line,view:'timeline'});
 if(d.trace)return go({id:d.trace,forward:true});
 if(d.anchor!=null||d.forward!=null)return go({id:state.id,forward:d.forward!=null,anchor:Number(d.forward??d.anchor)});
 if(d.picktree!=null){const dr=drafts[d.picktree];return go({id:dr.id,year:dr.year})}
 if(d.save){
  toggleSave(d.save);
  if(el.hasAttribute('aria-pressed')){
   const on=saved.includes(d.save);el.setAttribute('aria-pressed',on);el.setAttribute('aria-label',on?'Remove from saved':'Save player');el.classList.toggle('marked',on);
   el.title=on?'Saved':'Save player'
  }else{const last=panelStack.at(-1);if(last){last.scroll=panel.scrollTop;showPanel(...last,true)}}return
 }
 if(d.filter){selectedTab=d.filter;renderTimeline();const active=$('ledger').querySelector('.filters .active');active.focus({preventScroll:true});active.scrollIntoView({block:'nearest',inline:'nearest',behavior:motion()?'smooth':'instant'});return}

 if(d.open||d.more){
  const oldTop=el.getBoundingClientRect().top;
  const key=d.open||d.more,set=d.open?openNodes:wideNodes;
  if(set.has(key))set.delete(key);
  else{
   if(d.open){const parent=key.slice(0,key.lastIndexOf('-'));for(const other of [...openNodes])if(other!==key&&other.startsWith(parent+'-')&&!other.startsWith(key+'-'))openNodes.delete(other)}
   set.add(key);
  }
  renderTree(d.more?null:key,true);
  if(d.more){
   const fresh=document.querySelector('[data-more="'+key+'"]');fresh?.focus({preventScroll:true});
   const group=fresh?.previousElementSibling;
   if(group){const r=group.getBoundingClientRect();if(r.top<70||r.top>innerHeight-70)group.scrollIntoView({behavior:motion()?'smooth':'instant',block:'start'})}
  }else if(!set.has(key)){
   const fresh=document.querySelector('[data-open="'+key+'"]');if(fresh)window.scrollBy({top:fresh.getBoundingClientRect().top-oldTop,behavior:'instant'})
  }
  state.path=branchPath()||(!openNodes.has('r-0')&&rootTree.children.length===1?'root':'');
  history.replaceState({},'',shareHash());return
 }
 if(d.reveal)return reveal(el);
 if(d.sort){orderNewest=!orderNewest;renderTimeline();$('sort').focus({preventScroll:true});return}
 for(const val of ['trade','player','draft','move','route','guide'])if(d[val]!=null)return showPanel(val,d[val])
});
document.addEventListener('keydown',e=>{
 if(panel.open)return;
 if(e.key==='Escape'){if(!$('directions').hidden)$('direction').focus({preventScroll:true});closeSearch();$('directions').hidden=true;$('direction').setAttribute('aria-expanded','false');return}
 if(e.target.tagName==='INPUT')return;
 if(e.key==='/'||(e.key==='k'&&(e.metaKey||e.ctrlKey))){e.preventDefault();openSearch()}
});
$('pickMode').onclick=()=>go({year:names[state.id].d.year});
window.onpopstate=()=>go(urlState(),false);
history.scrollRestoration='manual';
go(urlState(),false);
$('opening').remove();
function connectionBody(id,target){
 const p=names[id],forward=connectionsFor(id,true),back=connectionsFor(id,false);
 let intro='<div class="miniHeading">Player connections</div><h2 id="paneltitle">'+esc(p.name)+'</h2>';
 if(target){
  const later=forward.has(target),trail=later?forward.get(target):back.get(target);
  if(!trail)return intro+'<p>No linked path is recorded.</p>';
  const order=later?trail:[...trail].reverse();
  const start=later?p:names[target],finish=later?names[target]:p;
  const stepLabel=leg=>leg.year?pickLabel(leg)+' ('+names[leg.id].name+')':names[leg.id].name;
  return '<div class="miniHeading">'+trail.length+' '+(trail.length>1?'deals':'deal')+' · '+order[0].trade.date.slice(0,4)+(trail.length>1?'–'+order.at(-1).trade.date.slice(0,4):'')+'</div><h2 id="paneltitle">'+esc(start.name)+' to '+esc(finish.name)+'</h2><p>One path through the '+esc(team(order[0].team))+' franchise. Open each date to see the complete recorded package.</p>'+
   order.map(({a,hit,trade,team:tm})=>'<button class="pathdeal" data-trade="'+trade.i+'"><time>'+fullDate(trade.date,true)+' · '+esc(nick(tm))+'</time><span>Sent '+esc(stepLabel(later?hit:a))+'</span><strong>Received '+esc(stepLabel(later?a:hit))+'</strong></button>').join('')+
   '<p class="note">Names in parentheses identify the eventual draft selection. A pick may have changed hands again before draft night.</p><div class="actionrow"><button data-select="'+start.id+'">'+esc(start.name)+'</button><button data-select="'+finish.id+'">'+esc(finish.name)+'</button></div>'
 }
 const entries=[...new Set([...forward.keys(),...back.keys()])];
 if(!entries.length)return intro+'<p>No exchange connects this player to another recorded asset. Try a player who was traded or drafted with a traded pick.</p><button class="primary" data-connect="sikmaja01">Explore Jack Sikma’s connections</button>';
 entries.sort((a,b)=>(back.get(b)||forward.get(b)).length-(back.get(a)||forward.get(a)).length||names[a].name.localeCompare(names[b].name));
 return intro+'<p>Find a player or a pick connected to '+esc(p.name)+' through a team’s trades. Longer paths appear first.</p><label class="searchbox">'+icon('search',18)+'<input id="connectionQuery" autocomplete="off" aria-label="Filter connected players" placeholder="Filter '+entries.length+' connections"></label><div id="connectionList">'+entries.map(k=>{
   const path=forward.get(k)||back.get(k),when=path.at(-1).trade.date;
   return '<button class="asset" data-path="'+id+'|'+k+'" data-key="'+esc(names[k].key+' '+(names[k].alias||''))+'"><span>'+esc(names[k].name)+'<small>'+(forward.has(k)?'Later return':'Earlier asset')+' · '+path.length+(path.length===1?' deal':' deals')+' · '+when.slice(0,4)+'</small></span>'+icon('next',15)+'</button>'
 }).join('')+'</div><p id="noPaths" hidden>No matching connection was found in the recorded deals.</p>'
}
document.addEventListener('input',e=>{
 if(e.target.id!=='connectionQuery')return;
 let count=0;const value=norm(e.target.value);
 document.querySelectorAll('#connectionList button').forEach(b=>{b.hidden=!b.dataset.key.includes(value);if(!b.hidden)count++});
 $('noPaths').hidden=count>0
});
