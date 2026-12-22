'use strict';
// Game dates follow the NBA's Eastern calendar. Until 5 am, the last
// evening's slate is the first one worth checking, even after a late tip.
const Scoring=(()=>{
 const base='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/';
 const zone=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
 function gameDay(ms=Date.now()){
  const parts=Object.fromEntries(zone.formatToParts(new Date(ms-5*36e5)).map(v=>[v.type,v.value]));
  return [parts.year,parts.month,parts.day].join('-');
 }
 const offset=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+864e5*n).toISOString().slice(0,10);
 const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&offset(d,0)===d;
 const teamCodes={PHX:'PHO',BKN:'BRK',CHA:'CHO',GS:'GSW',NO:'NOP',NY:'NYK',SA:'SAS',UTAH:'UTA',WSH:'WAS'};
 const code=tm=>teamCodes[tm]||tm;
 const cleanName=s=>norm(String(s).replace(/\s+(?:[JS]r\.?|II|III|IV|V)$/i,''));
 function match(name,tm){
  const key=cleanName(name);
  if(!key)return;
  const matches=people.filter(p=>cleanName(p.name)===key||p.alias===key);
  return matches.find(p=>p.active&&p.current===code(tm))||
   matches.find(p=>p.key===norm(name)&&p.active)||
   matches.find(p=>p.key===norm(name))||(matches.length===1?matches[0]:undefined);
 }
 async function request(path){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
  try{
   const response=await fetch(base+path,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error('Score feed unavailable');
   return await response.json();
  }finally{clearTimeout(timer)}
 }
 const num=v=>v!=null&&v!==''&&Number.isFinite(+v)?+v:null;
 function scorer(e,tm,athlete,pts,reb=null,ast=null){
  const sides=e.competitions[0].competitors;
  const us=sides.find(t=>t.team.abbreviation===tm),them=sides.find(t=>t!==us);
  const name=athlete.displayName||athlete.fullName;
  if(!us||!them||!name||!pts||!athlete.id||!/^\d+$/.test(e.id))return;
  return {name,espn:String(athlete.id),tm,opp:them.team.abbreviation,points:pts,reb,ast,
   score:num(us.score),against:num(them.score),game:String(e.id)};
 }
 function teamLeaders(e){
  return e.competitions[0].competitors.flatMap(t=>{
   const group=t.leaders?.find(g=>g.name==='points');
   return (group?.leaders||[]).map(l=>scorer(e,t.team.abbreviation,l.athlete,num(l.value))).filter(Boolean);
  });
 }
 function playersInBox(e,box){
  const players=[];
  for(const club of box?.boxscore?.players||[]){
   for(const group of club.statistics||[]){
    const pts=group.labels?.indexOf('PTS'),reb=group.labels?.indexOf('REB'),ast=group.labels?.indexOf('AST');
    if(!(pts>=0))continue;
    for(const a of group.athletes||[]){
     if(a.didNotPlay||!a.stats?.length)continue;
     const row=scorer(e,club.team.abbreviation,a.athlete,num(a.stats[pts]),num(a.stats[reb]),num(a.stats[ast]));
     if(row)players.push(row);
    }
   }
  }
  return players;
 }
 function maxRows(rows){
  const highest=Math.max(...rows.map(row=>row.points));
  return [...new Map(rows.filter(v=>v.points===highest).map(v=>[v.espn,v])).values()];
 }
 // ESPN can show only one player per team on its scoreboard. Check every
 // game that reached the league high for co-leaders on the same team.
 async function scoreSlate(board,readBox){
  if(!Array.isArray(board?.events))throw Error('Invalid scoreboard');
  const games=board.events.filter(e=>!/(POSTPONED|CANCEL|SUSPENDED_INDEFINITELY)/i.test(e.status?.type?.name||''));
  if(!games.length||games.some(e=>!e.status?.type?.completed))return null;
  const rows=games.map(teamLeaders);
  const high=Math.max(0,...rows.flat().map(r=>r.points));
  let incomplete=false;
  const results=await Promise.all(games.map(async(e,i)=>{
   const listed=rows[i],missing=e.competitions[0].competitors.some(t=>!listed.some(r=>r.tm===t.team.abbreviation));
   if(!missing&&!listed.some(r=>r.points===high))return listed;
   try{
    const box=playersInBox(e,await readBox(e.id));
    if(new Set(box.map(r=>r.tm)).size!==2||listed.some(r=>!box.some(b=>b.espn===r.espn&&b.points===r.points)))throw Error('Incomplete box');
    return box;
   }catch(err){
    if(missing)throw err;
    incomplete=true;return listed;
   }
  }));
  const leaders=maxRows(results.flat());
  if(!leaders.length)throw Error('No stats');
  return {leaders,incomplete};
 }
 function dates(board){
  return (board.leagues?.[0]?.calendar||[]).map(v=>String(v).slice(0,10)).filter(validDay).sort();
 }
 async function latest(start,read=request){
  let day=start;const games=new Set();
  for(let i=0;i<6;i++){
   const board=await read('scoreboard?dates='+day.replaceAll('-',''));
   const calendar=dates(board);
   calendar.forEach(d=>games.add(d));
   const result=await scoreSlate(board,id=>read('summary?event='+id));
   if(result)return {...result,day,calendar:[...games].sort()};
   const prev=calendar.filter(d=>d<day).at(-1);
   // A new season's preseason calendar can begin after the last Finals.
   day=prev||offset(day,day.slice(5,7)>='08'&&day.slice(5,7)<='10'?-30:-1);
  }
  throw Error('No completed slate');
 }
 return {gameDay,offset,validDay,code,match,scoreSlate,latest};
})();


// Dated fallback for offline use. The live edition requests the latest finals.
const savedScores={
 "2026-12-17": [
  {
   "name": "Jamal Murray",
   "espn": "3936299",
   "tm": "DEN",
   "opp": "ATL",
   "points": 33,
   "reb": 5,
   "ast": 10,
   "score": 115,
   "against": 122,
   "game": "401910132"
  }
 ],
 "2026-12-18": [
  {
   "name": "Jalen Suggs",
   "espn": "4432165",
   "tm": "ORL",
   "opp": "BKN",
   "points": 45,
   "reb": 7,
   "ast": 7,
   "score": 101,
   "against": 97,
   "game": "401910137"
  }
 ],
 "2026-12-19": [
  {
   "name": "Cooper Flagg",
   "espn": "5041939",
   "tm": "DAL",
   "opp": "CHI",
   "points": 48,
   "reb": 7,
   "ast": 8,
   "score": 128,
   "against": 107,
   "game": "401910147"
  }
 ],
 "2026-12-20": [
  {
   "name": "Devin Booker",
   "espn": "3136193",
   "tm": "PHX",
   "opp": "MEM",
   "points": 35,
   "reb": 9,
   "ast": 5,
   "score": 105,
   "against": 96,
   "game": "401910151"
  },
  {
   "name": "Jayson Tatum",
   "espn": "4065648",
   "tm": "BOS",
   "opp": "DET",
   "points": 35,
   "reb": 9,
   "ast": 4,
   "score": 118,
   "against": 115,
   "game": "401910156"
  }
 ],
 "2026-12-21": [
  {
   "name": "Norman Powell",
   "espn": "2595516",
   "tm": "CHI",
   "opp": "MIA",
   "points": 40,
   "reb": 2,
   "ast": 3,
   "score": 122,
   "against": 128,
   "game": "401910163"
  },
  {
   "name": "Devin Booker",
   "espn": "3136193",
   "tm": "PHX",
   "opp": "MIN",
   "points": 40,
   "reb": 4,
   "ast": 7,
   "score": 119,
   "against": 113,
   "game": "401910164"
  }
 ]
};
