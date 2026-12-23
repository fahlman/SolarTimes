(function(root){
'use strict';
const formatters=new Map();
function formatter(zone){if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset'}));return formatters.get(zone);}
function parts(ms,zone){return Object.fromEntries(formatter(zone).formatToParts(new Date(ms)).map(p=>[p.type,p.value]));}
function offset(ms,zone){const p=parts(ms,zone);return (Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)-Math.floor(ms/1000)*1000)/60000;}
function dateAt(ms,zone){const p=parts(ms,zone);return `${p.year}-${p.month}-${p.day}`;}
function utcLabel(minutes){const sign=minutes<0?'−':'+';return `UTC${sign}${String(Math.floor(Math.abs(minutes)/60)).padStart(2,'0')}:${String(Math.abs(minutes)%60).padStart(2,'0')}`;}
function browserZone(){
 // Some devices report a zone Intl itself rejects, such as Etc/Unknown, or none. The page says when it falls back.
 const id=Intl.DateTimeFormat().resolvedOptions().timeZone;
 try{if(id){formatter(id);return {id,fallback:false};}}catch{}
 return {id:'UTC',fallback:true};
}
function standardOffset(date,zone){
 return standardOffsetAt(Date.parse(date+'T12:00:00Z'),zone);
}
function standardOffsetAt(ms,zone){
 // Standard-time comparison uses the lower of nearby seasonal offsets. Look half a year each way: the higher one
 // can last over 10 months, as in Morocco, and the lower one as little as 5 weeks, so look every 30 days.
 // Actual automatic times always use Intl's offset at each event instant.
 // Daylight saving moves clocks 2 hours at most. A bigger drop is a permanent change, as when Fakaofo skipped
 // December 30, 2011, and counting it would put events on the wrong day. For the same reason, look from the event's
 // own moment: on the day of such a change, the rest of that day can have another offset.
 const current=offset(ms,zone);
 return Math.min(...Array.from({length:13},(_,i)=>offset(ms+(i-6)*30*86400000,zone)).filter(nearby=>current-nearby<=120));
}
function daylight(date,zone){return offset(Date.parse(date+'T12:00:00Z'),zone)>standardOffset(date,zone);}
function list(now=Date.now()){
 const names=new Set(Intl.supportedValuesOf('timeZone'));
 names.add(browserZone().id);names.add('UTC');
 for(let i=-12;i<=14;i++)names.add(i===0?'Etc/GMT':`Etc/GMT${i<0?'+':'-'}${Math.abs(i)}`);
 return [...names].map(id=>({id,offset:offset(now,id)})).sort((a,b)=>a.offset-b.offset||a.id.localeCompare(b.id));
}
const dayLength=86400000,utcDate=ms=>new Date(ms).toISOString().slice(0,10);
// Sunrise, solar noon and sunset for one UTC day, to the second. One that doesn't happen is null.
function eventInstants(day,latitude,longitude){
 return root.SolarMath.solarTimesUTC(utcDate(day),latitude,longitude).map(minutes=>minutes===null?null:day+Math.round(minutes*60)*1000);
}
function calculateYear(year,zone,latitude,longitude){
 const first=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1),days=new Map();
 for(let day=first;day<end;day+=dayLength)days.set(utcDate(day),[null,null,null]);
 // Far from the zone's own longitudes, an event's local date can be up to two days from its UTC day.
 for(let day=first-2*dayLength;day<end+2*dayLength;day+=dayLength){
  eventInstants(day,latitude,longitude).forEach((instant,k)=>{
   if(instant===null)return;
   // Each event is listed on its own local date. If a date has two, as when sunset slips past midnight, the first is kept.
   const instants=days.get(dateAt(instant,zone));
   if(instants&&instants[k]===null)instants[k]=instant;
  });
 }
 return [...days].map(([date,instants])=>({date,instants}));
}
function comparisonOffset(ms,zone,policy){
 return policy==='seasonal'?offset(ms,zone):standardOffsetAt(ms,zone)+(policy==='daylight'?60:0);
}
function daylightDurations(date,zone,latitude,longitude,policy='seasonal'){
 const wallMidnight=Date.parse(date+'T00:00:00Z');
 function boundary(wallTime){
  let low=Math.floor((wallTime-2*dayLength)/1000),high=Math.ceil((wallTime+2*dayLength)/1000);
  while(high-low>1){
   const mid=Math.floor((low+high)/2);
   if(mid*1000+comparisonOffset(mid*1000,zone,policy)*60000<wallTime)low=mid;
   else high=mid;
  }
  return high*1000;
 }
 const start=boundary(wallMidnight),noon=boundary(wallMidnight+dayLength/2),end=boundary(wallMidnight+dayLength);
 const cuts=new Set([start,noon,end]);
 for(let day=wallMidnight-2*dayLength;day<=wallMidnight+2*dayLength;day+=dayLength){
  const [sunrise,,sunset]=eventInstants(day,latitude,longitude);
  for(const instant of [sunrise,sunset])if(instant!==null&&instant>start&&instant<end)cuts.add(instant);
 }
 const edges=[...cuts].sort((a,b)=>a-b);
 const durations=[0,0,0];
 for(let i=1;i<edges.length;i++){
  const from=edges[i-1],to=edges[i];
  const daylight=root.SolarMath.isDaylight((from+to)/2,latitude,longitude);
  durations[daylight?(from<noon?0:1):2]+=(to-from)/1000;
 }
 return durations;
}
// Shows a year's events on one clock. Both sections use the same instants.
function convertYear(days,zone,policy="seasonal"){
 return days.map(d=>{
  const offsets=d.instants.map(ms=>ms===null?null:comparisonOffset(ms,zone,policy));
  const local=d.instants.map((ms,k)=>ms===null?null:new Date(ms+offsets[k]*60000).toISOString());
  return {date:d.date,times:local.map(t=>t===null?null:t.slice(11,19)),offsets,instants:d.instants,localDates:local.map(t=>t===null?null:t.slice(0,10))};
 });
}
root.ZoneMath={browserZone,daylightDurations,offset,dateAt,utcLabel,standardOffset,daylight,list,calculateYear,convertYear};
})(typeof module!=='undefined'?module.exports:window);
