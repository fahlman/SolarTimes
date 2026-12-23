const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function load(intl){
 const context={Intl:intl,Date,Math,Map,Set,Number,String,Array,Object,RangeError};context.window=context;vm.createContext(context);
 for(const f of ['solar.js','zones.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),context);
 return context;
}
const context=load(Intl),z=context.ZoneMath;
assert.equal(z.offset(Date.parse('2026-07-01T12:00Z'),'Asia/Kathmandu'),345);
assert.equal(z.offset(Date.parse('2026-01-01T12:00Z'),'Australia/Adelaide'),630);
assert.equal(z.offset(Date.parse('2026-07-01T12:00Z'),'Australia/Adelaide'),570);
const list=z.list();assert.equal(list[0].offset,-720);assert.equal(list.at(-1).offset,840);assert(list.every((v,i)=>!i||v.offset>=list[i-1].offset));
for(const [zone,lat,lon,date,polar] of [
 ['America/Denver',39.7392,-104.9903,'2026-07-15',false],
 ['Pacific/Kiritimati',1.8721,-157.4278,'2026-01-01',false],
 ['Etc/GMT+12',39.7392,-104.9903,'2026-12-31',false],
 ['Europe/Oslo',69.6492,18.9553,'2026-06-21',true],
 ['Antarctica/McMurdo',-77.85,166.67,'2026-12-21',true]]){
 const a=z.convertYear(z.calculateYear(2026,zone,lat,lon),zone),d=a.find(x=>x.date===date);
 assert.equal(a.length,365);assert(d.times[1]);assert.equal(d.times[0]===null,polar);assert.equal(d.times[2]===null,polar);
 if(!polar)assert(d.times.every(Boolean));
 for(const row of a)assert(row.localDates.every(local=>local===null||local===row.date),`${zone} ${row.date}`);
}
assert.equal(z.calculateYear(2028,'UTC',0,0).length,366);
// In a Reykjavik summer, sunset slips past midnight: one date has none, and another has two and keeps the first.
const iceland=new Map(z.convertYear(z.calculateYear(2026,'Atlantic/Reykjavik',64.1466,-21.9426),'Atlantic/Reykjavik').map(d=>[d.date,d.times[2]]));
assert.equal(iceland.get('2026-06-15'),null);assert(iceland.get('2026-06-29').startsWith('00:'));assert(iceland.get('2026-06-30').startsWith('23:'));
const days=z.calculateYear(2026,'America/Denver',39.7392,-104.9903),actual=z.convertYear(days,'America/Denver');
const comparison=z.convertYear(days,'Pacific/Honolulu');
const day=actual.findIndex(d=>d.date==='2026-07-15');
assert.equal(actual[day].offsets[1],-360);assert.equal(comparison[day].offsets[1],-600);
assert.deepEqual(comparison[day].instants,actual[day].instants);
assert.equal(z.convertYear(days,'America/Denver','standard')[day].offsets[1],-420);
assert.equal(z.convertYear(days,'America/Denver','daylight')[0].offsets[1],-360);
assert.equal(z.convertYear(days,'America/Denver','daylight')[day].offsets[1],-360);
assert.deepEqual(Array.from(z.daylightDurations('2026-11-04','America/Denver',39.7392,-104.9903)),[19673,17662,49065]);
assert.deepEqual(Array.from(z.daylightDurations('2026-11-04','America/Denver',39.7392,-104.9903,'daylight')),[16073,21262,49065]);
assert.deepEqual(Array.from(z.daylightDurations('2026-06-21','UTC',90,0)),[43200,43200,0]);
assert.deepEqual(Array.from(z.daylightDurations('2026-12-21','UTC',90,0)),[0,0,86400]);
// Standard time keeps one offset all year, even where the higher one lasts most of it.
for(const [zone,year,minutes] of [['Africa/Casablanca',2023,0],['America/Santiago',2017,-240],['America/New_York',2026,-300],['Australia/Sydney',2026,600],['Pacific/Fakaofo',2012,780],['Pacific/Apia',2012,780]])
 for(let ms=Date.UTC(year,0,1);ms<Date.UTC(year+1,0,1);ms+=86400000){const date=new Date(ms).toISOString().slice(0,10);assert.equal(z.standardOffset(date,zone),minutes,`${zone} ${date}`);}
// Casey Station has no daylight saving, but moved its clocks back 3 hours at 13:00 UTC on March 13, 2021. Each side of
// that moment has its own standard time, on the date its clocks showed.
for(const [time,policy,minutes,local] of [
 ['12:59:59','seasonal',660,'2021-03-13T23:59:59'],['12:59:59','standard',660,'2021-03-13T23:59:59'],['12:59:59','daylight',720,'2021-03-14T00:59:59'],
 ['13:00:00','seasonal',480,'2021-03-13T21:00:00'],['13:00:00','standard',480,'2021-03-13T21:00:00'],['13:00:00','daylight',540,'2021-03-13T22:00:00'],
 ['13:30:00','seasonal',480,'2021-03-13T21:30:00'],['13:30:00','standard',480,'2021-03-13T21:30:00'],['13:30:00','daylight',540,'2021-03-13T22:30:00'],
]){
 const [event]=z.convertYear([{date:'2021-03-13',instants:[Date.parse(`2021-03-13T${time}Z`)]}],'Antarctica/Casey',policy);
 assert.deepEqual([event.offsets[0],event.localDates[0]+'T'+event.times[0]],[minutes,local],`${time} ${policy}`);
}
// The days around it begin and end with the clocks too, so standard time changes no daylight total there.
for(const date of ['2021-03-12','2021-03-13','2021-03-14','2021-03-15'])
 assert.deepEqual(z.daylightDurations(date,'Antarctica/Casey',-66.28,110.53,'standard'),z.daylightDurations(date,'Antarctica/Casey',-66.28,110.53,'seasonal'),date);
// Fakaofo skipped December 30, 2011, by changing zone, not for daylight saving, so every policy keeps its dates.
assert.equal(z.daylight('2012-05-15','Pacific/Fakaofo'),false);
for(const policy of ['seasonal','standard','daylight'])for(const d of z.convertYear(z.calculateYear(2012,'Pacific/Fakaofo',-9.38,-171.22),'Pacific/Fakaofo',policy))
 assert.deepEqual(Array.from(d.localDates),[d.date,d.date,d.date],`${policy} ${d.date}`);
const wrapped=z.convertYear(actual,'Pacific/Kiritimati');assert(wrapped.some(d=>d.localDates[2]>d.date));
const html=fs.readFileSync('dist/index.html','utf8');
// Execute the actual UI controller with synthetic geolocation callbacks.
class Element{
 constructor(){this.value='';this.checked=false;this.children=[];this.dataset={};this.listeners={};this.validity={valid:true};this.attrs={};this.style={};this.offsetWidth=180;this.offsetHeight=70;}
 setAttribute(k,v){this.attrs[k]=v}appendChild(e){this.children.push(e)}replaceChildren(){this.children=[]}addEventListener(k,fn){this.listeners[k]=fn}removeAttribute(k){delete this[k];delete this.attrs[k]}
}
async function ui(mode,context){
 const {id:browserZone,fallback}=context.ZoneMath.browserZone();
 // The page's own ids, so the script and the page can't drift apart. Asking for anything else fails.
 const elements=Object.fromEntries(Array.from(html.matchAll(/\bid="([^"]+)"/g),([,id])=>[id,new Element()])),settings=new Element();
 const find=selector=>{const found=selector==='.settings'?settings:elements[selector.slice(1)];if(!found)throw new Error(`dist/index.html has no ${selector}`);return found;};
 elements['use-location'].checked=true;
 for(const limit of ['min','max'])elements.day[limit]=html.match(new RegExp(`id="day"[^>]* ${limit}="([^"]+)"`))[1];
 const radios=['seasonal','standard','daylight'].map(value=>Object.assign(new Element(),{value,checked:value==='seasonal'}));
 elements['clock-policy'].querySelector=()=>radios.find(radio=>radio.checked);
 const choosePolicy=value=>{for(const radio of radios)radio.checked=radio.value===value;elements['clock-policy'].listeners.change();};
 elements.chart.createSVGPoint=()=>({x:0,y:0,matrixTransform(){return this}});
 elements.chart.getScreenCTM=()=>({inverse(){return {}}});
 let pinnedAxis=null;
 const wrap=elements.chart.parentElement=Object.assign(new Element(),{getBoundingClientRect:()=>({left:0,top:0,width:1200}),scrollLeft:0,scrollWidth:1200,clientWidth:1200,insertBefore(e){pinnedAxis=e;e.parentElement=wrap;}});
 let csvBlob=null;
 let success,failure;
 const calls={calculateYear:0,convertYear:0},ZoneMath={...context.ZoneMath};
 for(const name of Object.keys(calls))ZoneMath[name]=(...args)=>{calls[name]++;return context.ZoneMath[name](...args);};
 const ctx={...context,ZoneMath,document:{querySelector:find,getElementById:id=>find('#'+id),createElement:()=>new Element(),createElementNS:()=>new Element()},navigator:{geolocation:{getCurrentPosition:(ok,no)=>{success=ok;failure=no}}},URL:{createObjectURL:blob=>{csvBlob=blob;return 'blob:test';},revokeObjectURL(){}},Blob,console};
 const pageEvents={},controls=[...['use-location','clock-12','day','actual-zone','actual-dst','zone'].map(id=>elements[id]),...radios];
 ctx.addEventListener=(type,fn)=>pageEvents[type]=fn;ctx.document.querySelectorAll=()=>controls;
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('dist/app.js','utf8'),ctx);await new Promise(setImmediate);
 assert(success);
 const resultIds=['selected','rise','noon','set','actual-rise','actual-noon','actual-set','before-noon','after-noon','night','actual-before-noon','actual-after-noon','actual-night'];
 const chartPaths=()=>elements.chart.children.filter(e=>e.attrs.style&&/stroke:/.test(e.attrs.style)&&e.attrs.fill==='none');
 function assertAskingForLocation(){
  assert.equal(elements.page.dataset.located,undefined);
  for(const id of resultIds)assert(!elements[id].textContent,id);
  assert(!elements.day.value);assert(!elements.download.href);assert(!elements.tip.innerHTML);
  assert(chartPaths().every(e=>!e.attrs.d));assert(!/\d/.test(elements['location-name'].textContent));
  assert(/allow/i.test(elements['location-status'].textContent));
  // Controls that are hidden without a location must not produce anything either.
  elements.today.onclick();elements['clear-date'].onclick();elements.zone.listeners.change();
  elements.chart.listeners.pointermove({clientX:650,clientY:300});elements.chart.listeners.keydown({key:'ArrowRight',preventDefault(){}});
  for(const id of resultIds)assert(!elements[id].textContent,id);
 }
 // Leaves the page and comes back to it from the browser's memory, where every control that asks for a fresh start is
 // reset. The controls must still match the results, with nothing worked out twice and no new location request.
 function comeBack(){
  const settings=()=>controls.map(({value,checked})=>({value,checked}));
  const results=()=>[...resultIds.map(id=>elements[id].textContent),elements.prev.disabled,elements.next.disabled,elements.download.href,elements['location-status'].textContent,...elements.chart.children.map(e=>e.textContent)];
  const kept=settings(),shown=results(),file=csvBlob,request=success;
  for(const control of controls)control.autocomplete='off';
  // A page that isn't kept loads again, so its controls go on asking.
  pageEvents.pagehide({persisted:false});assert(controls.every(control=>control.autocomplete==='off'));
  pageEvents.pagehide({persisted:true});
  for(const control of controls)if(control.autocomplete==='off')Object.assign(control,control===elements.zone?{value:'Etc/GMT+12'}:radios.includes(control)?{checked:control.value==='seasonal'}:{value:'',checked:control===elements['use-location']});
  assert(controls.every(control=>control.autocomplete==='on'));
  pageEvents.pageshow({persisted:true});assert(controls.every(control=>control.autocomplete==='off'));
  assert.deepEqual(settings(),kept);assert.deepEqual(results(),shown);assert.equal(csvBlob,file);assert.equal(success,request);
 }
 const locate=()=>success({coords:{latitude:-33.8688,longitude:151.2093}});
 const toggle=checked=>{elements['use-location'].checked=checked;elements['use-location'].listeners.change();};
 assertAskingForLocation();
 if(mode==='denied'){
  failure({code:1});assert.equal(elements['use-location'].checked,false);assert(/blocked/.test(elements['location-status'].textContent));assertAskingForLocation();
  comeBack();assert.equal(elements['use-location'].checked,false);
  toggle(true);failure({code:3});assert(/couldn’t be found/.test(elements['location-status'].textContent));
  assert.equal(elements.page.dataset.located,undefined);
  toggle(true);
 }
 if(mode==='race'){toggle(false);locate();assertAskingForLocation();toggle(true);}
 locate();
 assert.equal(elements.page.dataset.located,'yes');assert(elements['location-name'].textContent.includes('-33.868800'));assert(elements.download.href);
 toggle(false);assertAskingForLocation();comeBack();assert.equal(elements['use-location'].checked,false);
 toggle(true);assertAskingForLocation();locate();
 assert.equal(elements['actual-zone'].value,browserZone);assert.equal(elements.zone.value,browserZone);
 // The page says so when it can't use the browser's zone, and only then.
 assert.equal(/browser setting/.test(elements['location-status'].textContent),!fallback);assert.equal(/UTC/.test(elements['location-status'].textContent),fallback);
 assert.equal(elements['solid-lines'].textContent,fallback?'UTC':undefined);
 for(const id of ['rise','noon','set'])assert.equal(elements[id].textContent,elements['actual-'+id].textContent);
 assert(!/AM|PM/.test(elements.rise.textContent));
 assert(elements.chart.children.some(e=>e.textContent==='00:00'));
 elements['clock-12'].checked=true;elements['clock-12'].listeners.change();
 assert(/AM|PM/.test(elements.rise.textContent));
 assert(elements.chart.children.some(e=>e.textContent==='12:00 AM'));
 assert(elements.chart.children.some(e=>e.textContent==='12:00 PM'));
 assert(elements.chart.children.some(e=>e.textContent==='11:59 PM'));
 elements.zone.value='America/Denver';elements.zone.listeners.change();
 choosePolicy('daylight');
 comeBack();assert.equal(elements.zone.value,'America/Denver');assert.equal(elements['clock-12'].checked,true);assert.equal(radios[2].checked,true);
 choosePolicy('seasonal');
 // The download is one fixed 24-hour format, whatever the clock setting.
 assert(!/ (AM|PM)\b/.test(await csvBlob.text()));assert(/\d\d:\d\d:\d\d UTC/.test(await csvBlob.text()));
 elements['clock-12'].checked=false;elements['clock-12'].listeners.change();
 assert(!/AM|PM/.test(elements.rise.textContent));
 elements.zone.value='America/New_York';elements.zone.listeners.change();
 elements.day.value='2026-01-15';elements.day.listeners.change();
 // A half-typed date reads as empty; it must not clear the selection. Leaving the field shows the selected date again.
 elements.day.value='';elements.day.validity={valid:false,badInput:true};elements.day.listeners.input();
 ctx.document.activeElement=elements.day;elements.day.listeners.blur();assert.equal(elements.day.value,'','switching windows');
 ctx.document.activeElement=null;elements.day.listeners.blur();assert.equal(elements.day.value,'2026-01-15');assert.equal(elements.selected.textContent,'January 15, 2026');
 elements.day.value='';elements.day.validity={valid:true,badInput:false};elements.day.listeners.blur();assert.equal(elements.selected.textContent,'—');
 // After Clear there is no date to show again.
 elements.day.validity={valid:false,badInput:true};elements.day.listeners.blur();assert.equal(elements.day.value,'');assert.equal(elements.selected.textContent,'—');elements.day.validity={valid:true,badInput:false};
 // Tapping the chart leaves the field too, and keeps the times it shows: after Clear, on the first tap after the field
 // was emptied part by part, which sends no event, with a half-typed date, and after the browser's own Clear.
 const tap=()=>{elements.tip.hidden=true;elements.chart.listeners.pointerdown({clientX:650,clientY:300});elements.day.listeners.blur();assert.equal(elements.tip.hidden,false);};
 const typed=(value,badInput=false)=>{elements.day.value=value;elements.day.validity={valid:!badInput,badInput};};
 const show=()=>{typed('2026-01-15');elements.day.listeners.change();assert.equal(elements.selected.textContent,'January 15, 2026');assert.equal(elements.prev.disabled,false);};
 const cleared=()=>{for(const id of ['selected','rise','noon','set','actual-rise','before-noon','night'])assert.equal(elements[id].textContent,'—',id);assert.equal(elements.day.value,'');assert(elements.prev.disabled&&elements.next.disabled);};
 tap();cleared();
 show();typed('',true);elements.day.listeners.input();typed('');tap();cleared();
 show();typed('',true);tap();assert.equal(elements.day.value,'2026-01-15');assert.equal(elements.selected.textContent,'January 15, 2026');
 // The browser's own Clear acts at once, and what follows leaves it cleared. Some browsers only send change.
 for(const events of [['input','change','blur'],['change','blur']]){
  show();typed('');elements.tip.hidden=false;elements.day.listeners[events[0]]();cleared();assert.equal(elements.tip.hidden,true);
  for(const event of events.slice(1))elements.day.listeners[event]();
  cleared();tap();cleared();
 }
 // The page's Clear button also hides times left on show.
 tap();elements['clear-date'].onclick();assert.equal(elements.tip.hidden,true);cleared();
 elements.day.value='2026-01-15';elements.day.listeners.change();
 // Another date in the same year only moves the selection. A comparison setting leaves Actual alone.
 const {calculateYear,convertYear}=calls,file=csvBlob;
 elements.day.value='2026-03-01';elements.day.listeners.change();assert.equal(elements.selected.textContent,'March 1, 2026');
 assert.equal(calls.convertYear,convertYear);assert.equal(csvBlob,file);
 const actualBefore=elements['actual-noon'].textContent,actualZone=elements['actual-zone'].value;
 elements.zone.value='America/Phoenix';elements.zone.listeners.change();
 assert.equal(calls.calculateYear,calculateYear);assert.equal(calls.convertYear,convertYear+1);assert.notEqual(csvBlob,file);
 assert.equal(elements['actual-noon'].textContent,actualBefore);assert.equal(elements['actual-zone'].value,actualZone);
 const paths=chartPaths();
 assert.equal(paths.length,6);assert.equal(paths.filter(e=>e.attrs['stroke-dasharray']).length,3);
 elements.zone.value='America/New_York';elements.zone.listeners.change();
 choosePolicy('standard');
 const fixedActual=elements['actual-noon'].textContent;
 elements.day.value='2026-07-15';elements.day.listeners.change();
 assert.notEqual(elements['actual-noon'].textContent,'—');assert.equal(elements['actual-dst'].checked,z.daylight(elements.day.value,elements['actual-zone'].value));
 // Browser shortcuts such as ⌘← are left alone.
 for(const held of ['metaKey','ctrlKey','altKey'])elements.chart.listeners.keydown({key:'ArrowLeft',[held]:true,preventDefault(){assert.fail(held);}});
 assert.equal(elements.day.value,'2026-07-15');
 const beforeHover=elements.day.value,beforeTime=elements.rise.textContent;
 elements.chart.listeners.pointermove({clientX:650,clientY:300});
 assert.equal(elements.day.value,beforeHover);assert.equal(elements.rise.textContent,beforeTime);
 assert.equal(elements.tip.hidden,false);assert(elements.tip.innerHTML.includes('2026'));assert(elements.tip.innerHTML.includes('Actual:'));assert(elements.tip.innerHTML.includes('Comparison:'));
 // A tap keeps its times after the finger or pen lifts. A later swipe hides them, on the chart or the pinned time labels.
 const chart=elements.chart.listeners,point={clientX:650,clientY:300};
 const cancel=target=>{for(let e=target;e;e=e.parentElement)e.listeners.pointercancel?.({pointerType:'touch'});};
 for(const [pointerType,target] of [['touch',elements.chart],['touch',pinnedAxis],['pen',elements.chart]]){
  elements.tip.hidden=true;chart.pointerdown({...point,pointerType,buttons:1});chart.pointerleave({pointerType});assert.equal(elements.tip.hidden,false);
  cancel(target);assert.equal(elements.tip.hidden,true);
 }
 // A departing mouse hides them too, even after a click. So does a pen that only hovers and moves off the plot, as onto
 // the pinned labels, whether or not it tapped on an earlier visit.
 const visit=(pointerType,tap)=>{
  const at={...point,pointerType,buttons:0};
  chart.pointermove(at);assert.equal(elements.tip.hidden,false);if(tap)chart.pointerdown({...at,buttons:1});
  chart.pointerleave({pointerType,buttons:0});return !elements.tip.hidden;
 };
 assert.equal(visit('mouse',false),false);assert.equal(visit('mouse',true),false);
 assert.equal(visit('pen',false),false);assert.equal(visit('pen',true),true);assert.equal(visit('pen',false),false);
 // A pen that can hover still does so as it lifts, so moving after a tap keeps the times too.
 chart.pointerdown({...point,pointerType:'pen',buttons:1});chart.pointermove({...point,pointerType:'pen',buttons:0});chart.pointerleave({pointerType:'pen',buttons:0});assert.equal(elements.tip.hidden,false);
 elements['clear-date'].onclick();
 elements.chart.listeners.pointermove({clientX:650,clientY:300});assert.equal(elements.day.value,'');assert.equal(elements.tip.hidden,false);
 assert.equal(elements.day.value,'');assert.equal(elements.selected.textContent,'—');assert.equal(elements['actual-dst'].indeterminate,true);assert.equal(elements.prev.disabled,true);
 comeBack();
 choosePolicy('standard');
 elements.chart.listeners.keydown({key:'ArrowRight',preventDefault(){}});
 assert.notEqual(elements.day.value,'');assert.notEqual(elements.rise.textContent,'—');
 // The date field marks years outside 2007 to 2100 as invalid; they change nothing.
 const before=elements.selected.textContent;elements.day.value='2101-01-01';elements.day.validity={valid:false};elements.day.listeners.change();
 assert.equal(elements.selected.textContent,before);elements.day.validity={valid:true};
 elements['clear-date'].onclick();
 elements.today.onclick();
 assert.equal(elements.day.value,z.dateAt(Date.now(),browserZone));assert.notEqual(elements.rise.textContent,'—');
 elements.day.listeners.change();assert.notEqual(elements.day.value,'');
 elements.day.value='2028-02-29';elements.day.listeners.change();assert.equal(elements.day.value,'2028-02-29');assert.equal(elements['actual-dst'].checked,z.daylight(elements.day.value,elements['actual-zone'].value));assert(elements.selected.textContent.includes('2028'));
 return elements;
}
// Every block the page hides until it has a location.
assert(html.includes('<div class="settings" hidden>'));
assert(/JavaScript/.test(html.match(/id="location-status"[^>]*>([^<]*)/)[1]));
assert(html.includes('prefers-color-scheme:dark'));
// A browser can put old choices back after the script has read them. Firefox decides that as it reads each control,
// before any script runs, so the page itself asks for a fresh start.
for(const control of html.match(/<(?:input|select)\b[^>]*>/g))assert(control.includes(' autocomplete="off"'),control);
// Small text stays readable on its background (WCAG AA, 4.5:1) in light and dark.
const luminance=hex=>hex.match(/[0-9a-f]{2}/g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const [dim,bright]=[luminance(a),luminance(b)].sort((x,y)=>x-y);return (bright+.05)/(dim+.05);};
for(const css of html.split('@media(prefers-color-scheme:dark)')){
 const style=(selector,property)=>css.match(new RegExp(`${selector}[^{}]*\\{[^}]*?\\b${property}:(#[0-9a-f]{6})`))[1];
 const page=style(':root','background'),readout=style('\\.readout','background');
 for(const [name,background] of [['eyebrow',page],['label',readout],['hint',page],['footer',page]]){
  const ratio=contrast(style(`\\.${name}`,'color'),background);
  assert(ratio>=4.5,`${name} text on ${background}: ${ratio.toFixed(2)}:1`);
 }
}
for(const name of ['toolbar','chart-wrap','date-controls','selected-date','comparison-panels','hint'])assert(html.includes(`class="${name} needs-location"`),name);
assert(html.includes('<a id="download" class="needs-location" download>'));
// A device can report no zone, or one Intl rejects: the page still loads, on UTC.
function reporting(timeZone,usable){
 return {supportedValuesOf:key=>Intl.supportedValuesOf(key),DateTimeFormat:function(locale,options){
  if(!usable&&options&&options.timeZone===timeZone)throw new RangeError('Invalid time zone specified: '+timeZone);
  return options?new Intl.DateTimeFormat(locale,options):{resolvedOptions:()=>({timeZone})};
 }};
}
(async()=>{
 for(const mode of ['success','denied','race'])await ui(mode,context);
 for(const [reported,usable] of [['Asia/Tokyo',true],['UTC',true],['Etc/Unknown',false],[undefined,false]]){
  const device=load(reporting(reported,usable)),found=device.ZoneMath.browserZone();
  assert.equal(found.id,usable?reported:'UTC');assert.equal(found.fallback,!usable);
  assert(device.ZoneMath.list().every(item=>item.id&&(usable||item.id!==reported)));
  await ui('success',device);
 }
 console.log('PASS: worldwide offsets, sorted zones, local dates, polar gaps, leap years, geolocation success/denial/cancellation, date changes, and unusable device time zones.');
})();
