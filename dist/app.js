'use strict';
try{
const zone=document.querySelector('#zone'),policy=document.querySelector('#clock-policy'),useLocation=document.querySelector('#use-location');
const {id:browserZone,fallback:zoneFallback}=ZoneMath.browserZone();
const page=document.querySelector('#page'),status=document.querySelector('#location-status');
let latitude=null,longitude=null,requestId=0;
for(const item of ZoneMath.list()){
 const option=document.createElement('option');option.value=item.id;
 option.textContent=`${ZoneMath.utcLabel(item.offset)} · ${item.id.replaceAll('_',' ')}`;zone.appendChild(option);
}
zone.value=browserZone;
if(zoneFallback)document.querySelector('#solid-lines').textContent='UTC';
const svg=document.querySelector('#chart'),tip=document.querySelector('#tip'),input=document.querySelector('#day');
const today=ZoneMath.dateAt(Date.now(),browserZone);
// The selected date, within the years the date field allows, and whether Clear has hidden it.
// The year and the row on show always follow from the date.
let selectedDate=today<input.min?input.min:today>input.max?input.max:today,selectionCleared=false;
const selectedYear=()=>Number(selectedDate.slice(0,4)),selectedRow=()=>data.findIndex(d=>d.date===selectedDate);
// Empty until the browser shares a location; there is no stand-in place.
let actualData=[],data=[];
const clockPolicy=()=>policy.querySelector('input:checked').value;
document.querySelector('#actual-zone').value=browserZone;
const twelveHour=document.querySelector('#clock-12');
function clock(t,seconds=true){
 if(t===null)return '—';
 const [h,m,s]=t.split(':').map(Number),tail=String(m).padStart(2,'0')+(seconds?':'+String(s).padStart(2,'0'):'');
 return twelveHour.checked?`${h%12||12}:${tail} ${h<12?'AM':'PM'}`:`${String(h).padStart(2,'0')}:${tail}`;
}
const names=['Sunrise','Solar noon','Sunset'],colors=['var(--rise)','var(--noon)','var(--set)'];
const NS='http://www.w3.org/2000/svg',W=1200,H=700,L=100,R=26,T=22,B=54,pw=W-L-R,ph=H-T-B;
const mins=t=>{const [h,m,s]=t.split(':').map(Number);return h*60+m+s/60};
const x=i=>L+pw*i/(actualData.length-1),y=m=>T+ph*m/1439;
function el(tag,attrs={},parent=svg){const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.appendChild(e);return e}
function text(txt,attrs,parent=svg){const e=el('text',attrs,parent);e.textContent=txt;return e}
const ticks=[...Array.from({length:12},(_,i)=>i*120),1439];
const tickLabels=[];
// On phones the chart scrolls sideways; this copy of the time labels stays pinned at the left edge.
const pinnedAxis=document.createElementNS(NS,'svg');
pinnedAxis.setAttribute('class','pinned-axis');pinnedAxis.setAttribute('viewBox',`0 0 ${L} ${H}`);pinnedAxis.setAttribute('aria-hidden','true');
svg.parentElement.insertBefore(pinnedAxis,svg);
for(const m of ticks){
 el('line',{x1:L,y1:y(m),x2:W-R,y2:y(m),class:'grid'});
 const labelAttrs={x:L-12,y:y(m)+4,'text-anchor':'end',class:'axis-text','font-size':14};
 tickLabels.push(text('',labelAttrs),text('',labelAttrs,pinnedAxis));
}
function updateClock(){
 tickLabels.forEach((label,i)=>{const m=ticks[i>>1];label.textContent=clock(`${Math.floor(m/60)}:${m%60}:00`,false);});
 svg.setAttribute('aria-label',twelveHour.checked?'Solar times, 12:00 AM at the top and 11:59 PM at the bottom. Hover a line or use left and right arrow keys.':'Solar times, 00:00 at the top and 23:59 at the bottom. Hover a line or use left and right arrow keys.');
}
updateClock();
const monthGroup=el('g');
function renderMonths(){
 monthGroup.replaceChildren();
 for(let i=0;i<actualData.length;i++)if(actualData[i].date.endsWith('-01')){
  el('line',{x1:x(i),x2:x(i),y1:T,y2:H-B,class:'grid-minor'},monthGroup);
  const label=el('text',{x:x(i),y:H-B+25,'text-anchor':'middle',class:'axis-text','font-size':14},monthGroup);
  label.textContent=new Date(actualData[i].date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',timeZone:'UTC'});
 }
}
const dateAxisLabel=text('',{x:L+pw/2,y:H-5,'text-anchor':'middle',class:'axis-text','font-size':14});
text('Clock time · actual / comparison',{transform:`translate(18 ${T+ph/2}) rotate(-90)`,'text-anchor':'middle',class:'axis-text','font-size':14});
text('Clock time · actual / comparison',{transform:`translate(18 ${T+ph/2}) rotate(-90)`,'text-anchor':'middle',class:'axis-text','font-size':14},pinnedAxis);
const actualPaths=colors.map(c=>el('path',{d:'',fill:'none',style:'stroke:'+c,'stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round'}));
const paths=[];
for(let k=0;k<3;k++)paths.push(el('path',{d:'',fill:'none',style:'stroke:'+colors[k],'stroke-width':2.4,'stroke-dasharray':'8 5','stroke-linejoin':'round','stroke-linecap':'round'}));
const guide=el('line',{x1:L,x2:L,y1:T,y2:H-B,class:'guide','stroke-width':1,'stroke-dasharray':'4 5'});
const dots=[...colors,...colors].map((c,i)=>el('circle',{r:i<3?5:4,style:i<3?`fill:${c};stroke:var(--card)`:`fill:var(--card);stroke:${c}`,'stroke-width':2}));
el('rect',{x:L,y:T,width:pw,height:ph,fill:'transparent'});
const formattedDate=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});

const eventIds=['rise','noon','set'],durationIds=['before-noon','after-noon','night'];
const readoutIds=['selected',...['actual-',''].flatMap(prefix=>[...eventIds,...durationIds].map(id=>prefix+id))];
const duration=seconds=>Math.floor(seconds/3600)+' h '+Math.floor(seconds/60)%60+' m '+seconds%60+' s';
// What each readout says about the selected date.
function readouts(row){
 const values={selected:formattedDate(selectedDate)};
 for(const [prefix,rows,timeZone,choice] of [['actual-',actualData,browserZone,'seasonal'],['',data,zone.value,clockPolicy()]]){
  const durations=ZoneMath.daylightDurations(selectedDate,timeZone,latitude,longitude,choice);
  eventIds.forEach((id,k)=>values[prefix+id]=displayTime(rows[row],k));
  durationIds.forEach((id,k)=>values[prefix+id]=duration(durations[k]));
 }
 return values;
}
// Draws the selection: the selected date, dashes after Clear, or nothing without a location.
function showSelection(){
 const located=data.length>0,shown=located&&!selectionCleared,row=shown?selectedRow():null,values=shown?readouts(row):{};
 tip.hidden=true;
 input.value=shown?selectedDate:'';
 const actualDST=document.querySelector('#actual-dst');
 actualDST.indeterminate=located&&!shown;actualDST.checked=shown&&ZoneMath.daylight(selectedDate,browserZone);
 for(const id of readoutIds)document.getElementById(id).textContent=shown?values[id]:located?'—':'';
 document.querySelector('#prev').disabled=!shown||row===0;document.querySelector('#next').disabled=!shown||row===data.length-1;
 guide.setAttribute('visibility',shown?'visible':'hidden');
 dots.forEach((dot,j)=>{
  const time=shown?(j<3?actualData:data)[row].times[j%3]:null;
  dot.setAttribute('visibility',time===null?'hidden':'visible');
  if(time!==null){dot.setAttribute('cx',x(row));dot.setAttribute('cy',y(mins(time)));}
 });
 if(!shown)return;
 guide.setAttribute('x1',x(row));guide.setAttribute('x2',x(row));
 const wrap=svg.parentElement;
 if(wrap.scrollWidth>wrap.clientWidth)wrap.scrollLeft=x(row)/W*svg.getBoundingClientRect().width-wrap.clientWidth/2;
}
function dayShift(row,k){
 const shift=Math.round((Date.parse(row.localDates[k])-Date.parse(row.date))/86400000);
 return shift?` (${shift>0?'+':''}${shift} day${Math.abs(shift)===1?'':'s'})`:'';
}
const csvTime=(row,k)=>row.times[k]===null?'—':row.times[k]+' '+ZoneMath.utcLabel(row.offsets[k])+dayShift(row,k);
function displayTime(row,k){return clock(row.times[k])+(row.times[k]?' '+ZoneMath.utcLabel(row.offsets[k])+dayShift(row,k):'');}

function inspect(e){
 if(!data.length)return;
 // The pointer's place on the chart, and the day under it.
 const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
 const q=p.matrixTransform(svg.getScreenCTM().inverse());
 if(q.x<L||q.x>W-R||q.y<T||q.y>H-B){tip.hidden=true;return;}
 const i=Math.max(0,Math.min(data.length-1,Math.round((q.x-L)/pw*(data.length-1))));
 const a=actualData[i],c=data[i];
 // The event whose line is nearest.
 let k=0,best=Infinity;
 for(const row of [a,c])row.times.forEach((t,j)=>{
  const distance=t===null?Infinity:Math.abs(y(mins(t))-q.y);
  if(distance<best){best=distance;k=j;}
 });
 const delta=a.times[k]===null||c.times[k]===null?null:c.offsets[k]-a.offsets[k];
 const difference=delta===null?'':`<br>Difference: ${delta===0?'same time':(delta>0?'+':'−')+Math.floor(Math.abs(delta)/60)+'h '+String(Math.abs(delta)%60).padStart(2,'0')+'m'}`;
 tip.innerHTML=`${formattedDate(a.date)}<br><span style="color:${colors[k]}">●</span> ${names[k]}`
  +`<br>Actual: <strong>${displayTime(a,k)}</strong><br>Comparison: <strong>${displayTime(c,k)}</strong>${difference}`;
 tip.hidden=false;
 // Beside the pointer, but inside the part of the chart on screen.
 const wrap=svg.parentElement,r=wrap.getBoundingClientRect(),sx=wrap.scrollLeft;
 tip.style.left=Math.max(sx,Math.min(e.clientX-r.left+sx+16,sx+r.width-tip.offsetWidth-8))+'px';
 tip.style.top=Math.max(0,e.clientY-r.top-tip.offsetHeight-15)+'px';
}
svg.addEventListener('pointermove',inspect);
let tapped=false;
svg.addEventListener('pointerdown',e=>{tapped=true;inspect(e);});
// A finger leaves the chart as it lifts. A pen does too, or later if it can hover. After a tap, the times stay either way.
// A mouse, or a pen that only passed over the chart, hides them. A touch that turns into a scroll is canceled, and it can
// start beside the chart, on the pinned time labels.
svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'||!tapped)tip.hidden=true;tapped=false;});
svg.parentElement.addEventListener('pointercancel',()=>tip.hidden=true);
function clearDateSelection(){
 if(!data.length)return;
 selectionCleared=true;showSelection();
}
function applyDateInput(){
 if(!data.length)return;
 const target=input.value;
 // Safari's native Today/Clear actions must be handled immediately on input,
 // as well as change; an empty date is a valid cleared selection.
 // A half-typed date also reads as empty, but isn't cleared: leave it alone until it is finished.
 if(!target){if(!input.validity.badInput)clearDateSelection();return;}
 if(!input.validity.valid)return;
 if(!selectionCleared&&target===selectedDate)return;
 showDate(target);
}
input.addEventListener('input',applyDateInput);
input.addEventListener('change',applyDateInput);
// Emptying the field part by part sends no event once the last part goes, so look again on leaving it.
input.addEventListener('blur',()=>{
 // A tap on the chart shows its times, then leaves the field. Clearing the date doesn't change them, so they stay.
 const tipHidden=tip.hidden;
 applyDateInput();
 if(selectionCleared)tip.hidden=tipHidden;
 // A date left unfinished, or outside the years allowed, goes back to the one on show.
 // Switching windows also sends blur, but the field keeps the focus: leave what's typed.
 if(data.length&&document.activeElement!==input)input.value=selectionCleared?'':selectedDate;
});
document.querySelector('#today').onclick=()=>{
 if(!data.length)return;
 input.value=ZoneMath.dateAt(Date.now(),browserZone);applyDateInput();
};
document.querySelector('#clear-date').onclick=clearDateSelection;
// Moves to a row of the year on show, stopping at either end.
function showRow(row){
 if(data.length)showDate(data[Math.max(0,Math.min(data.length-1,row))].date);
}
document.querySelector('#prev').onclick=()=>showRow(selectedRow()-1);document.querySelector('#next').onclick=()=>showRow(selectedRow()+1);
svg.addEventListener('keydown',e=>{
 // Combinations such as ⌘← (Back) belong to the browser.
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showRow(selectedRow()+(e.key==='ArrowRight'?1:-1))}if(e.key==='Home'){e.preventDefault();showRow(0)}if(e.key==='End'){e.preventDefault();showRow(data.length-1)}
});
function drawLines(lines,rows){
 lines.forEach((path,k)=>{
  let drawing=false,previous=null;const segments=[];
  rows.forEach((d,i)=>{const t=d.times[k];if(t===null){drawing=false;previous=null;return;}const m=mins(t);if(previous!==null&&Math.abs(m-previous)>720)drawing=false;segments.push((drawing?'L':'M')+x(i)+','+y(m));drawing=true;previous=m;});
  path.setAttribute('d',segments.join(' '));
 });
}
// Each change does only the work it affects: a date in the year shown moves the selection, a comparison setting
// updates Comparison, and a new year or location updates everything.
function showDate(date){
 const before=selectedYear();
 selectedDate=date;selectionCleared=false;
 if(selectedYear()===before)showSelection();else updateYear();
}
function updateYear(){
 actualData=ZoneMath.convertYear(ZoneMath.calculateYear(selectedYear(),browserZone,latitude,longitude),browserZone);
 renderMonths();dateAxisLabel.textContent=`Date · ${selectedYear()}`;
 drawLines(actualPaths,actualData);
 updateComparison();
}
function updateComparison(){
 if(!actualData.length)return;
 data=ZoneMath.convertYear(actualData,zone.value,clockPolicy());
 drawLines(paths,data);
 updateDownload();
 showSelection();
}
function updateDownload(){
 const csv=['Date,Actual zone,Comparison zone,Event,Actual time,Comparison time,Comparison date',...data.flatMap((d,i)=>names.map((name,k)=>[d.date,browserZone,zone.value,name,csvTime(actualData[i],k),csvTime(d,k),d.localDates[k]??''].join(',')))].join('\r\n');
 const link=document.querySelector('#download');
 link.textContent=`Download all ${data.length} days (CSV) ↗`;
 if(link.dataset.objectUrl)URL.revokeObjectURL(link.dataset.objectUrl);
 link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.dataset.objectUrl=link.href;
 link.download=`solar-times-${selectedYear()}-${zone.value.replaceAll('/','-')}.csv`;
}
twelveHour.addEventListener('change',()=>{updateClock();showSelection();});
zone.addEventListener('change',updateComparison);
policy.addEventListener('change',updateComparison);
// Removes everything computed from a location, so nothing stale stays on the page.
function forgetLocation(){
 latitude=longitude=null;actualData=[];data=[];delete page.dataset.located;
 monthGroup.replaceChildren();[...actualPaths,...paths].forEach(path=>path.setAttribute('d',''));
 tip.innerHTML='';showSelection();
 document.querySelector('#location-name').textContent='Solar Times';
 const link=document.querySelector('#download');
 if(link.dataset.objectUrl)URL.revokeObjectURL(link.dataset.objectUrl);
 delete link.dataset.objectUrl;link.removeAttribute('href');
}
function requestLocation(){
 const id=++requestId;
 forgetLocation();
 if(!useLocation.checked){
  status.textContent='To see solar times, check “Use my location” and allow location access when your browser asks.';return;
 }
 status.textContent='To see solar times, allow this page to use your location when your browser asks. Your coordinates stay in your browser.';
 const failed=error=>{
  if(id!==requestId||!useLocation.checked)return;
  useLocation.checked=false;
  // Code 1 is PERMISSION_DENIED: the browser will not ask again on its own.
  status.textContent=error?.code===1
   ?'Location is blocked, so solar times can’t be shown. Allow location for this page in your browser’s settings, make sure your device lets the browser use location, then reload this page.'
   :'Your location couldn’t be found. Make sure location is turned on for your device and browser, then check “Use my location” to try again.';
 };
 if(!navigator.geolocation){useLocation.checked=false;status.textContent='This browser can’t share your location, so solar times can’t be shown. Please try a current browser.';return;}
 navigator.geolocation.getCurrentPosition(position=>{
  if(id!==requestId||!useLocation.checked)return;
  const {latitude:lat,longitude:lon}=position.coords;
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){failed();return;}
  latitude=lat;longitude=lon;page.dataset.located='yes';
  document.querySelector('#location-name').textContent=`Your location · ${lat.toFixed(6)}°, ${lon.toFixed(6)}°`;
  status.textContent='Using your coordinates. '+(zoneFallback?'Your browser’s time zone isn’t available, so Actual times use UTC.':'Time zone starts from your browser setting.');
  updateYear();
 },failed,{timeout:12000,maximumAge:300000,enableHighAccuracy:false});
}
useLocation.addEventListener('change',requestLocation);
// Going back can bring the page back from memory just as it was left, times and all, except that the browser resets
// controls that ask for a fresh start. So stop asking when the page is kept. Putting them back afterward isn't safe:
// Safari resets them after pageshow.
const askForFreshStart=ask=>document.querySelectorAll('input,select').forEach(control=>control.autocomplete=ask?'off':'on');
addEventListener('pagehide',e=>{if(e.persisted)askForFreshStart(false);});
// Ask again once the page is back. Otherwise Firefox saves these settings, and can bring them back without the times to
// match when it restores its tabs.
addEventListener('pageshow',e=>{if(e.persisted)askForFreshStart(true);});
document.querySelector('.settings').hidden=false;
requestLocation();
}catch(e){document.querySelector('#location-status').textContent='The chart could not load. Please refresh to try again.';console.error(e)}
