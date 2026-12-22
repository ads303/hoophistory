'use strict';
const {P,D,M,T,teams,dates,rosters}=ARCHIVE;
const names = {}, drafts=[], byYear={}, future=[], rosterOf={};
const norm=s=>String(s??'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/ø/g,'o').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nick=t=>teams[t]?.split(' ').at(-1)||t||'';
const team=t=>teams[t]||t||'';
const number=n=>n?'No. '+n:'Unnumbered';
const ordinal=n=>n+(n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'));
const fullDate=(date,short=false)=>{if(!date)return '';if(date.length===4)return date;
 if(date.length===7)return new Date(+date.slice(0,4),+date.slice(5)-1,1).toLocaleDateString('en-US',{year:'numeric',month:short?'short':'long'});
 const parts=date.split('-').map(Number);return new Date(parts[0],parts[1]-1,parts[2]||1).toLocaleDateString('en-US',{year:'numeric',month:short?'short':'long',...(parts[2]?{day:'numeric'}:{})})};
const franchise={SEA:'OKC',BRK:'NJN',NYN:'NJN',PHW:'GSW',SFW:'GSW',KCO:'SAC',KCK:'SAC',CIN:'SAC',ROC:'SAC',WSB:'WAS',CAP:'WAS',BAL:'WAS',CHP:'WAS',CHZ:'WAS',SYR:'PHI',STL:'ATL',MLH:'ATL',TRI:'ATL',FTW:'DET',MNL:'LAL',BUF:'LAC',SDC:'LAC',SDR:'HOU',VAN:'MEM',NOJ:'UTA',NOH:'NOP',NOK:'NOP',CHH:'NOP',CHA:'CHO'};
const same=(a,b)=>(franchise[a]||a)===(franchise[b]||b);
for (const [tm,players] of Object.entries(rosters)) for (const id of players) rosterOf[id]=tm;
for(const [id,[name,nba,history,active]] of Object.entries(P)){
 names[id]={id,name,nba,history,active,current:rosterOf[id]||history.at(-1)?.[2],moves:[],trades:[],drafts:[],key:norm(name)};
}
for(const [id,year,round,pick,code,path] of D){
 const date=dates[year]?.[year>=2024&&round===2||year===1966&&round>=9?1:0]||String(year);
 const d={id,year,round,pick,code,path,date,key:drafts.length};
 if(path){
  const last=norm(path.at(-1)[0]),club=norm(nick(code));
  d.disputed=!(club.endsWith(last)||last.endsWith(club)||(['KCO','KCK','SAC'].includes(code)&&last==='royals')||(code==='OKC'&&last==='sonicsthunder'));
 }
 drafts.push(d);(byYear[year]??=[]).push(d);names[id].drafts.push(d);names[id].d=d
}
for(const [id,date,tm,type,detail,season,from,info] of M)names[id]?.moves.push({id,date,team:tm,type,detail,season,from,info,source:info?.url});
const overseasPlayers=new Set(M.filter(row=>row[3]==='Overseas').map(row=>row[0])).size;
const cutTypes=new Set(['Waived','Released','Not re-signed','Rights renounced']);
T.forEach((t,i)=>{
 t.i=i;t.clubs=[...new Set(t.assets.flatMap(a=>[a.from,a.to]))].filter(Boolean);
 t.assets.forEach((a,k)=>{a.ti=i;a.k=k;if(a.id&&names[a.id])names[a.id].trades.push(a);if(a.year&&!a.id)future.push(a)})
});
const people=Object.values(names);
const findDraft=a=>a?.id?names[a.id]?.drafts.find(d=>d.year===a.year):null;
const draftLabel=d=>d?(d.pick?d.year+' · No. '+d.pick:d.year+' · '+(d.round?'Round '+d.round:'Draft')):'No draft record';
const pickLabel=a=>{const d=findDraft(a);return a.year+' '+(d?.pick?'No. '+d.pick:(a.round?ordinal(a.round)+'-round':'draft'))+' pick'+(a.swap?' swap':'')};
const assetLabel=a=>a.year?pickLabel(a):names[a.id]?.name||a.label||'Other terms';
const otherTeam=(t,tm)=>t.clubs.filter(c=>!same(c,tm));
const tranUrl=t=>t.source||'https://www.basketball-reference.com/leagues/'+(t.season<1950?'BAA':'NBA')+'_'+t.season+'_transactions.html';
const draftUrl=y=>'https://www.basketball-reference.com/draft/'+(y<1950?'BAA':'NBA')+'_'+y+'.html';
const pathUrl=y=>'https://www.prosportstransactions.com/basketball/DraftTrades/Years/'+y+(y<1950?'-baa':y===1966?'-traditional':'')+'.htm';
const longIds=['sikmaja01','listeal01','paytoga01','allenra02','greenje02','perkike01','kanteen01','anthoca01','schrode01','greenda02','horfoal01','sengual01'];
const route=longIds.slice(1).map((id,k)=>T.find(t=>t.assets.some(a=>a.id===id&&same(a.to,'OKC'))&&t.assets.some(a=>a.id===longIds[k]&&same(a.from,'OKC'))));
const aliases={kanteen01:'eneskanter',abdulka01:'lew alcindor',worldme01:'ron artest',onealsh01:'shaq',curryst01:'steph curry',gilgesh01:'sga',johnsma02:'magic johnson',jamesle01:'kingjames'};
for(const [id,v] of Object.entries(aliases))if(names[id])names[id].alias=norm(v);
const draftedFor=(id,year)=>names[id]?.drafts.find(d=>d.year===year);
// A free-agent compensatory pick has an ownership trail, but the signing
// itself is not a player trade. Sales of draft rights for cash are exchanges.
const tradeAsset=a=>!!a.year||T[a.ti].type!=='Compensation';
function chooseEdge(n,forward,anchor){
 const p=names[n.id];if(!p||n.stop)return null;
 const side=forward?'from':'to', before=n.bound??(forward?-1:T.length);
 const matches=p.trades.filter(a=>{
  if(!tradeAsset(a))return false;
  if(forward?a.ti<=before:a.ti>=before)return false;
  if(n.team&&!same(n.team,a[side]))return false;
  if(n.year&&a.year&&a.year!==n.year)return false;
  if(!n.root&&forward&&!n.year&&a.year)return false;
  if(n.year&&!forward&&!a.year)return false;
  if(anchor!=null&&a.ti!==anchor)return false;
  return true
 });
 const sorted=forward?matches:matches.reverse();
 let hit=sorted[0];
 if(n.root&&anchor==null&&!n.year&&forward)hit=sorted.find(a=>!a.year)||null;
 if(n.root&&anchor==null&&!n.year&&!forward)hit=sorted.find(a=>!a.year)||sorted.find(a=>a.year&&same(a.to,draftedFor(n.id,a.year)?.code));
 if(hit){
  const t=T[hit.ti], tm=hit[side];
  if(!n.root&&!n.year&&!forward&&n.team){
   const from=T[before]?.date||'9999';
   const away=p.trades.some(a=>!a.year&&a.ti>hit.ti&&a.ti<before&&same(a.from,tm))||p.moves.some(m=>m.date>t.date&&m.date<from&&m.team&&!same(m.team,tm)&&['Signed','Claimed'].includes(m.type));
   const returned=p.moves.some(m=>m.date>t.date&&m.date<from&&same(m.team,tm)&&['Claimed','Expansion draft','Dispersal draft'].includes(m.type));
   const lost=p.moves.some(m=>m.date>t.date&&m.date<from&&same(m.team,tm)&&['Waived','Released','Rights renounced'].includes(m.type));
   if(away||returned||lost)return null;
  }
  if(!n.root&&forward&&n.team){
   const prev=T[before]?.date||'0000';
   if(p.moves.some(m=>m.date>prev&&m.date<t.date&&m.team&&!same(m.team,tm)&&['Signed','Claimed'].includes(m.type))||p.trades.some(a=>!a.year&&a.ti>before&&a.ti<hit.ti&&same(a.to,tm))||p.moves.some(m=>m.date>prev&&m.date<t.date&&same(m.team,tm)&&['Waived','Released','Rights renounced'].includes(m.type)))return null;
  }
  const legs=t.assets.filter(a=>same(a[forward?'to':'from'],tm));
  if(!legs.length)return {t,tm,hit,legs:[{label:'Partial trade record',ti:t.i,k:-1}]};
  if(t.date==='2013-07-12'&&tm==='BOS'&&!forward)legs.sort((a,b)=>Number(b.id==='piercpa01')-Number(a.id==='piercpa01'));
  return {t,tm,hit,legs};
 }
 return null
}
function stopFor(n,forward){
 const p=names[n.id];if(!p)return null;
 const d=n.year?findDraft(n):p.d;
 const bound=T[n.bound]?.date||(forward?'0000':'9999');
 if(forward){
  if(n.year&&d)return {date:d.date,heading:p.name,caption:team(d.code)+' · '+number(d.pick),draft:d,player:n.id};
  return {heading:'No later trade recorded',caption:n.team?team(n.team):'View player timeline',player:n.id};
 }
 if(n.year&&d)return {heading:(d.path?.[0]?.[0]||team(d.code)),caption:'Original pick · '+d.year,draft:d};
 if(d?.path&&n.root&&!n.year)return {date:d.date,heading:team(d.code),caption:'View earlier pick transfers',draft:d};
 if(d&&(!n.team||same(d.code,n.team))&&d.date<=bound&&!(!n.root&&p.moves.some(m=>m.date>=d.date&&m.date<bound&&cutTypes.has(m.type)&&same(m.team,n.team))))return {date:d.date,heading:team(d.code),caption:draftLabel(d)+' · Draft selection',draft:d};
 return {heading:'No earlier trade recorded',player:n.id};
}
function historyFor(p){
 const all=p.moves.map((m,moveIndex)=>({...m,moveIndex,kind:'move'}));
 for(const d of p.drafts)all.push({date:d.date,kind:'draft',d});
 for(const a of p.trades)all.push({date:T[a.ti].date,kind:a.year?'pick':'trade',a,t:T[a.ti]});
 return all.sort((a,b)=>a.date.localeCompare(b.date)||({pick:0,draft:1,trade:2,move:3}[a.kind]-{pick:0,draft:1,trade:2,move:3}[b.kind]))
}

/* Walk only the assets given up or obtained by the same franchise in a deal.
   The state is an individual transfer, so a reacquired pick can occur twice. */
function connectionsFor(id,forward){
 const p=names[id],paths=new Map(),seen=new Set(),queue=[];
 const add=(edge,trail)=>{
  if(!edge)return;
  for(const a of edge.legs){
   if(!a.id||!names[a.id])continue;
   const key=edge.t.i+':'+a.k;
   if(seen.has(key))continue;
   seen.add(key);
   const row={a,hit:edge.hit,team:edge.tm,trade:edge.t},next=trail.concat(row);
   if(a.id!==id&&!paths.has(a.id))paths.set(a.id,next);
   queue.push({n:{...a,team:edge.tm,bound:edge.t.i},trail:next})
  }
 };
 for(const a of p.trades){
  if(a.year&&(forward||!same(draftedFor(id,a.year)?.code,a.to)))continue;
  add(chooseEdge({root:true,id,year:a.year},forward,a.ti),[])
 }
 for(let i=0;i<queue.length;i++)add(chooseEdge(queue[i].n,forward,null),queue[i].trail);
 return paths
}
