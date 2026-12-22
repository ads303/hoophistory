'use strict';
const dailyHome=(()=>{
 const storeKey='hoophistory:scoreDays';
 const days=new Map(Object.entries(savedScores)),calendar=new Set();
 const offline=location.protocol==='file:';
 let session=0,activeDate='',newest='',browsing=false,lastCheck=0,refreshTimer,verified=false;
 // Small, dated local cache makes reopening the archive instant.
 try{
  const data=JSON.parse(localStorage.getItem(storeKey)||'{}');
  for(const [day,rows] of Object.entries(data)){
   if(Scoring.validDay(day)&&Array.isArray(rows)&&rows.length&&rows.every(r=>typeof r?.name==='string'&&Number.isInteger(r.points)&&/^\d+$/.test(r.game)&&/^[A-Z]{2,4}$/.test(r.tm)&&/^[A-Z]{2,4}$/.test(r.opp))){
    days.set(day,rows);
   }
  }
 }catch{}
 const today=()=>Scoring.gameDay();
 const available=()=>[...days.keys()].filter(d=>d<=today()).sort();
 function remember(result){
  days.set(result.day,result.leaders);
  calendar.add(result.day);result.calendar.forEach(d=>calendar.add(d));
  if(result.incomplete)return;
  try{localStorage.setItem(storeKey,JSON.stringify(Object.fromEntries(available().slice(-12).map(d=>[d,days.get(d)]))))}catch{}
 }
 function scoreLine(v,label){
  return Number.isInteger(v)?'<span><b>'+v+'</b> '+label+'</span>':'';
 }
 function leaderCard(row){
  const tm=Scoring.code(row.tm),player=Scoring.match(row.name,row.tm);
  const name=player?.name||row.name,parts=name.trim().split(' '),first=parts.length>1?parts.shift():'',last=parts.join(' ');
  const accent=clubColors[tm]||'#086948',length=Math.max(7,first.length,last.length);
  const url='https://www.espn.com/nba/boxscore/_/gameId/'+row.game;
  const result=Number.isInteger(row.score)&&Number.isInteger(row.against)?esc(row.tm)+' '+row.score+' – '+esc(row.opp)+' '+row.against:'Box score';
  const art=player?portrait(player,true):badge(tm);
  const accentAbove=/[\u0300-\u030c]/.test(last.normalize('NFD'));
  const title='<span>'+esc(first)+'</span><span'+(accentAbove?' class="withAccent"':'')+'>'+esc(last)+'</span>';
  const action=player?'data-select="'+player.id+'"':'data-find="1" data-name="'+esc(row.name)+'"';
  return '<article class="leader" style="--club:'+accent+';--longest:'+length+'">'+
   '<div class="leaderArt" aria-hidden="true"><div class="court"></div><div class="heroHalftone"></div>'+art+'</div>'+
   '<div class="leadCopy"><div class="leadTeam">'+badge(tm)+esc(team(tm))+'</div>'+
   '<h2>'+(player?'<button '+action+' aria-label="'+esc(name)+' trade tree">'+title+'</button>':title)+'</h2>'+
   '<div class="lineScore">'+scoreLine(row.points,'PTS')+scoreLine(row.reb,'REB')+scoreLine(row.ast,'AST')+'</div>'+
   '<a class="matchup" href="'+url+'" aria-label="Box score on ESPN, '+result+'" target="_blank" rel="noopener noreferrer">'+result+'</a>'+
   '<div class="leadActions"><button class="leadTree" '+action+'>'+icon(player?'tree':'search',17)+(player?'Trade tree':'Find a player')+'</button>'+
    (player?'<button class="leadLine" aria-label="Timeline" title="Timeline" data-line="'+player.id+'">'+icon('timeline',18)+'<span>Timeline</span></button>':'')+
   '</div></div></article>';
 }
 function message(copy,retry=false){
  $('dailyStatus').hidden=!copy;
  $('dailyStatus').innerHTML=esc(copy)+(retry?' <button id="retryScores">Retry</button>':'');
  if(retry)$('retryScores').onclick=()=>load(browsing?activeDate:null,true);
 }
 function previous(){
  if(offline)return available().filter(d=>d<activeDate).at(-1);
  const prev=[...calendar].filter(d=>d<activeDate).sort().at(-1);
  return prev&&prev>=Scoring.offset(activeDate,-14)?prev:Scoring.offset(activeDate,-1);
 }
 function following(){
  const followingDates=offline?available():[...calendar].sort();
  return followingDates.find(d=>d>activeDate&&d<=newest)||newest;
 }
 function nav(){
  $('prevGame').disabled=!activeDate||activeDate<='2002-10-29'||(offline&&activeDate===available()[0]);
  $('nextGame').disabled=!activeDate||!browsing||activeDate>=newest;
  $('toLatest').hidden=!browsing;
 }
 function paint(day,animate=false){
  const rows=days.get(day);
  if(!rows?.length)return;
  activeDate=day;
  const title=rows.length===1?'Daily scoring leader':'Daily scoring leaders';
  $('dailyTitle').textContent=title;
  const stamp=$('gameDate');
  stamp.dateTime=day;stamp.textContent=fullDate(day,true);
  $('scoreSource').href='https://www.espn.com/nba/scoreboard/_/date/'+day.replaceAll('-','');
  const board=$('dailyBoard'),key=day+JSON.stringify(rows);
  if(board.dataset.drawn!==key){
   board.dataset.drawn=key;board.className=rows.length===1?'oneLeader':'';
   board.innerHTML=rows.map(leaderCard).join('');
   if(animate)fade(board,5);
  }
  nav();
 }
 function locationDay(day){
  const fragment=day?'#day='+day:'';
  if(location.hash!==fragment)history.replaceState({},'',location.pathname+location.search+fragment);
  state.day=day||null;
 }
 async function load(target=null,force=false){
  const token=++session,day=target||today(),historic=!!target;
  browsing=historic;
  const board=$('dailyBoard');
  const prior=activeDate;
  if(!newest)newest=available().at(-1)||'';
  if(historic&&!verified&&!offline&&newest<today())newest=today();
  const cached=historic?(days.has(day)?day:null):(days.has(newest)?newest:available().at(-1));
  if(cached)paint(cached,cached!==prior);
  board.setAttribute('aria-busy','false');
  if(offline){
   if(!cached&&newest){browsing=false;paint(newest);locationDay(null)}
   message('Offline edition · Saved game days');return
  }
  if(!force&&cached&&verified&&(historic||Date.now()-lastCheck<180000)){
   message('');return
  }
  if(!cached||(!historic&&cached<Scoring.offset(today(),-1)&&!verified))message('Checking completed games…');
  else message('');
  board.setAttribute('aria-busy','true');
  if(!cached){$('prevGame').disabled=true;$('nextGame').disabled=true;$('toLatest').hidden=!historic}
  try{
   const result=await Scoring.latest(day);
   if(token!==session)return;
   remember(result);
   if(!historic){
    newest=result.day;lastCheck=Date.now();verified=!result.incomplete;
   }else if(result.day>newest)newest=result.day;
   browsing=historic&&result.day<newest;
   if(historic)locationDay(browsing?result.day:null);
   paint(result.day,true);
   message(result.incomplete?'Box scores are delayed. Showing reported scoring leaders.':'',result.incomplete);
  }catch{
   if(token!==session)return;
   verified=false;
   if(!cached&&prior){browsing=prior!==newest;paint(prior);locationDay(browsing?prior:null)}
   if(!activeDate){browsing=false;paint(available().at(-1));locationDay(null)}
   message(cached?'Scores are unavailable. Showing saved results.':'Couldn’t load that game day.',true);
   if(!cached)$('retryScores').onclick=()=>load(target,true);
  }finally{
   if(token===session){board.setAttribute('aria-busy','false');nav()}
  }
 }
 // Date changes use the current history entry, so Back returns to the
 // same game day after exploring a player's tree.
 function select(day){
  locationDay(day);load(day);
 }
 function refresh(){
  if(!state.id&&!document.hidden&&!browsing&&Date.now()-lastCheck>=180000)load(null,true);
 }
 function start(day){
  $('prevGame').onclick=()=>select(previous());
  $('nextGame').onclick=()=>select(following()===newest?null:following());
  $('toLatest').onclick=()=>select(null);
  const when=Scoring.validDay(day)&&day>= '2002-10-29'&&day<=today()?day:null;
  load(when);clearInterval(refreshTimer);
  if(!offline){
   refreshTimer=setInterval(refresh,180000);
   document.addEventListener('visibilitychange',refresh);
   window.addEventListener('online',refresh);
  }
 }
 function stop(){
  ++session;clearInterval(refreshTimer);
  document.removeEventListener('visibilitychange',refresh);
  window.removeEventListener('online',refresh);
 }
 return {start,stop};
})();

const features=[
 ['sengual01','sikmaja01','OKC','1977–2021',11],
 ['tatumja01','brownde01','BOS','1998–2017',6],
 ['doncilu01','vanexni01','LAL','1998–2025',11],
 ['irvinky01','pricema01','CLE','1995–2011',10],
 ['randoza01','gianejo01','NYK','1976–2007',8],
 ['gilgesh01','jacksbo01','OKC','1997–2019',6],
 ['bridgmi01','martike01','BRK','2004–2023',8],
 ['lillada01','willide01','POR','2005–2012',6],
 ['bryanko01','divacvl01','LAL','1996',1]
];
let pathStart=0;
function drawFeatures(){
 const html=features.slice(pathStart,pathStart+3).map(([end,start,club,span,count])=>{
  const attr=end==='sengual01'?'data-route="1"':'data-path="'+end+'|'+start+'"';
  return '<button class="featuredPath" '+attr+' style="--club:'+clubColors[club]+'">'+
   '<span class="pathArt">'+portrait(names[end])+badge(club)+'</span>'+
   '<span class="pathCopy"><span class="pathNames">'+esc(names[start].name)+' <span>to</span> '+esc(names[end].name)+'</span>'+
    '<span class="pathInfo">'+span+' · '+count+(count===1?' trade':' trades')+'</span></span></button>'
 }).join('');
 $('pathList').innerHTML=html;
}
function showHome(day){
 dailyHome.start(day);drawFeatures();
 $('mixPaths').onclick=()=>{pathStart=(pathStart+3)%features.length;drawFeatures();fade($('pathList'),4)};
 $('homeRecent').hidden=!recent.length;
 $('recentList').innerHTML=recent.slice(0,6).map(id=>'<button data-select="'+id+'">'+portrait(names[id])+'<span>'+esc(names[id].name)+'</span></button>').join('');
}
function leaveHome(){dailyHome.stop()}
