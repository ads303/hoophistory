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
 const stats=['points','reb','ast'];
 const feedKeys={points:'points',reb:'rebounds',ast:'assists'};
 function playersInBox(e,box){
  const sides=e.competitions[0].competitors;
  const players=[];
  for(const club of box?.boxscore?.players||[]){
   const tm=club.team.abbreviation,us=sides.find(t=>t.team.abbreviation===tm),them=sides.find(t=>t!==us);
   if(!us||!them)continue;
   for(const group of club.statistics||[]){
    const columns=['PTS','REB','AST'].map(label=>group.labels?.indexOf(label)??-1);
    if(columns.some(i=>i<0))continue;
    for(const a of group.athletes||[]){
     if(a.didNotPlay||!a.stats?.length)continue;
     const name=a.athlete?.displayName||a.athlete?.fullName;
     const line=columns.map(i=>num(a.stats[i]));
     if(!name||!a.athlete.id||!line.every(v=>Number.isInteger(v)&&v>=0))continue;
     const [points,reb,ast]=line;
     players.push({name,espn:String(a.athlete.id),tm,opp:them.team.abbreviation,points,reb,ast,
      score:num(us.score),against:num(them.score),game:String(e.id)});
    }
   }
  }
  return players;
 }
 function topTwo(rows,key){
  // Stable sort preserves the game and box-score order when totals tie.
  const pair=[];
  for(const row of [...rows].sort((a,b)=>b[key]-a[key])){
   if(!pair.some(p=>p.espn===row.espn))pair.push(row);
   if(pair.length===2)return pair;
  }
  throw Error('Not enough player stats');
 }
 // A missing box can only be ignored if both teams' reported highs are
 // strictly below the second-place total in every category.
 function belowCutoffs(game,leaders){
  return game.competitions[0].competitors.every(t=>stats.every(key=>{
   const high=num(t.leaders?.find(g=>g.name===feedKeys[key])?.leaders?.[0]?.value);
   return high!==null&&high<leaders[key][1][key];
  }));
 }
 async function scoreSlate(board,readBox){
  if(!Array.isArray(board?.events))throw Error('Invalid scoreboard');
  const games=board.events.filter(e=>!/(POSTPONED|CANCEL|SUSPENDED_INDEFINITELY)/i.test(e.status?.type?.name||''));
  if(!games.length||games.some(e=>!e.status?.type?.completed))return null;
  // A team's second-best player can still be second in the league.
  const results=await Promise.all(games.map(async e=>{
   if(!/^[0-9]+$/.test(e.id))throw Error('Invalid game ID');
   try{
    const rows=playersInBox(e,await readBox(e.id));
    if(new Set(rows.map(p=>p.tm)).size===2)return rows;
   }catch{}
   return [];
  }));
  const rows=results.flat();
  const leaders=Object.fromEntries(stats.map(key=>[key,topTwo(rows,key)]));
  if(results.some((box,i)=>!box.length&&!belowCutoffs(games[i],leaders)))throw Error('Box score unavailable');
  return {leaders};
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
 return {gameDay,offset,validDay,code,match,stats,scoreSlate,latest};
})();


// Dated fallback for offline use. The live edition requests the latest finals.
const savedScores={
 "2026-12-17": {
  "points": [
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
   },
   {
    "name": "Nickeil Alexander-Walker",
    "espn": "4278039",
    "tm": "ATL",
    "opp": "DEN",
    "points": 32,
    "reb": 4,
    "ast": 4,
    "score": 122,
    "against": 115,
    "game": "401910132"
   }
  ],
  "reb": [
   {
    "name": "Cooper Flagg",
    "espn": "5041939",
    "tm": "DAL",
    "opp": "PHI",
    "points": 19,
    "reb": 13,
    "ast": 13,
    "score": 108,
    "against": 111,
    "game": "401910131"
   },
   {
    "name": "Dyson Daniels",
    "espn": "4869342",
    "tm": "ATL",
    "opp": "DEN",
    "points": 12,
    "reb": 11,
    "ast": 8,
    "score": 122,
    "against": 115,
    "game": "401910132"
   }
  ],
  "ast": [
   {
    "name": "Ja Morant",
    "espn": "4279888",
    "tm": "POR",
    "opp": "IND",
    "points": 21,
    "reb": 5,
    "ast": 13,
    "score": 108,
    "against": 100,
    "game": "401910130"
   },
   {
    "name": "Cooper Flagg",
    "espn": "5041939",
    "tm": "DAL",
    "opp": "PHI",
    "points": 19,
    "reb": 13,
    "ast": 13,
    "score": 108,
    "against": 111,
    "game": "401910131"
   }
  ]
 },
 "2026-12-18": {
  "points": [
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
   },
   {
    "name": "Luka Doncic",
    "espn": "3945274",
    "tm": "LAL",
    "opp": "MIN",
    "points": 42,
    "reb": 8,
    "ast": 11,
    "score": 131,
    "against": 116,
    "game": "401910142"
   }
  ],
  "reb": [
   {
    "name": "Domantas Sabonis",
    "espn": "3155942",
    "tm": "SAC",
    "opp": "NO",
    "points": 22,
    "reb": 19,
    "ast": 3,
    "score": 123,
    "against": 112,
    "game": "401910143"
   },
   {
    "name": "Karl-Anthony Towns",
    "espn": "3136195",
    "tm": "NY",
    "opp": "WSH",
    "points": 23,
    "reb": 15,
    "ast": 4,
    "score": 105,
    "against": 108,
    "game": "401910135"
   }
  ],
  "ast": [
   {
    "name": "Jayson Tatum",
    "espn": "4065648",
    "tm": "BOS",
    "opp": "UTAH",
    "points": 35,
    "reb": 6,
    "ast": 11,
    "score": 144,
    "against": 129,
    "game": "401910136"
   },
   {
    "name": "Luka Doncic",
    "espn": "3945274",
    "tm": "LAL",
    "opp": "MIN",
    "points": 42,
    "reb": 8,
    "ast": 11,
    "score": 131,
    "against": 116,
    "game": "401910142"
   }
  ]
 },
 "2026-12-19": {
  "points": [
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
   },
   {
    "name": "Ja Morant",
    "espn": "4279888",
    "tm": "POR",
    "opp": "CHA",
    "points": 31,
    "reb": 3,
    "ast": 7,
    "score": 119,
    "against": 108,
    "game": "401910145"
   }
  ],
  "reb": [
   {
    "name": "Walker Kessler",
    "espn": "4433136",
    "tm": "LAL",
    "opp": "DEN",
    "points": 12,
    "reb": 13,
    "ast": 0,
    "score": 114,
    "against": 106,
    "game": "401910148"
   },
   {
    "name": "Deni Avdija",
    "espn": "4683021",
    "tm": "POR",
    "opp": "CHA",
    "points": 16,
    "reb": 12,
    "ast": 9,
    "score": 119,
    "against": 108,
    "game": "401910145"
   }
  ],
  "ast": [
   {
    "name": "Jamal Murray",
    "espn": "3936299",
    "tm": "DEN",
    "opp": "LAL",
    "points": 29,
    "reb": 7,
    "ast": 10,
    "score": 106,
    "against": 114,
    "game": "401910148"
   },
   {
    "name": "Deni Avdija",
    "espn": "4683021",
    "tm": "POR",
    "opp": "CHA",
    "points": 16,
    "reb": 12,
    "ast": 9,
    "score": 119,
    "against": 108,
    "game": "401910145"
   }
  ]
 },
 "2026-12-20": {
  "points": [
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
  "reb": [
   {
    "name": "Isaiah Hartenstein",
    "espn": "4222252",
    "tm": "OKC",
    "opp": "ATL",
    "points": 10,
    "reb": 16,
    "ast": 3,
    "score": 120,
    "against": 110,
    "game": "401910154"
   },
   {
    "name": "Domantas Sabonis",
    "espn": "3155942",
    "tm": "SAC",
    "opp": "MIA",
    "points": 20,
    "reb": 15,
    "ast": 4,
    "score": 107,
    "against": 119,
    "game": "401910153"
   }
  ],
  "ast": [
   {
    "name": "Darius Garland",
    "espn": "4396907",
    "tm": "LAC",
    "opp": "IND",
    "points": 18,
    "reb": 3,
    "ast": 13,
    "score": 124,
    "against": 132,
    "game": "401910158"
   },
   {
    "name": "Keyonte George",
    "espn": "4433627",
    "tm": "UTAH",
    "opp": "CLE",
    "points": 21,
    "reb": 6,
    "ast": 12,
    "score": 115,
    "against": 119,
    "game": "401910152"
   }
  ]
 },
 "2026-12-21": {
  "points": [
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
  ],
  "reb": [
   {
    "name": "Walker Kessler",
    "espn": "4433136",
    "tm": "LAL",
    "opp": "IND",
    "points": 17,
    "reb": 20,
    "ast": 3,
    "score": 109,
    "against": 108,
    "game": "401910167"
   },
   {
    "name": "Karl-Anthony Towns",
    "espn": "3136195",
    "tm": "NY",
    "opp": "CLE",
    "points": 22,
    "reb": 19,
    "ast": 6,
    "score": 100,
    "against": 107,
    "game": "401910160"
   }
  ],
  "ast": [
   {
    "name": "Josh Giddey",
    "espn": "4871145",
    "tm": "CHI",
    "opp": "MIA",
    "points": 14,
    "reb": 10,
    "ast": 14,
    "score": 122,
    "against": 128,
    "game": "401910163"
   },
   {
    "name": "Nikola Jokic",
    "espn": "3112335",
    "tm": "DEN",
    "opp": "LAC",
    "points": 13,
    "reb": 8,
    "ast": 12,
    "score": 126,
    "against": 88,
    "game": "401910168"
   }
  ]
 }
};
