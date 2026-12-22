const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const context={Intl,Date,Math,Map,Set,Number,String,Array,Object,RangeError};context.window=context;vm.createContext(context);
for(const f of ['solar.js','zones.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),context);
const z=context.ZoneMath;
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
 const a=z.calculateYear(2026,zone,lat,lon),d=a.find(x=>x.date===date);
 assert.equal(a.length,365);assert(d.times[1]);assert.equal(d.times[0]===null,polar);assert.equal(d.times[2]===null,polar);
 if(!polar)assert(d.times.every(Boolean));
}
assert.equal(z.calculateYear(2028,'UTC',0,0).length,366);
const actual=z.calculateYear(2026,'America/Denver',39.7392,-104.9903);
const comparison=z.convertYear(actual,'Pacific/Honolulu');
const day=actual.findIndex(d=>d.date==='2026-07-15');
assert.equal(actual[day].offsets[1],-360);assert.equal(comparison[day].offsets[1],-600);
assert.deepEqual(comparison[day].instants,actual[day].instants);
assert.equal(z.convertYear(actual,'America/Denver','standard')[day].offsets[1],-420);
assert.deepEqual(z.convertYear(actual,'America/Denver')[day].times,actual[day].times);
assert.equal(z.convertYear(actual,'America/Denver','daylight')[0].offsets[1],-360);
assert.equal(z.convertYear(actual,'America/Denver','daylight')[day].offsets[1],-360);
assert.deepEqual(Array.from(z.daylightDurations('2026-11-04','America/Denver',39.7392,-104.9903)),[19673,17662,49065]);
assert.deepEqual(Array.from(z.daylightDurations('2026-11-04','America/Denver',39.7392,-104.9903,'daylight')),[16073,21262,49065]);
assert.deepEqual(Array.from(z.daylightDurations('2026-06-21','UTC',90,0)),[43200,43200,0]);
assert.deepEqual(Array.from(z.daylightDurations('2026-12-21','UTC',90,0)),[0,0,86400]);
const wrapped=z.convertYear(actual,'Pacific/Kiritimati');assert(wrapped.some(d=>d.localDates[2]>d.date));
// Execute the actual UI controller with synthetic geolocation callbacks.
class Element{
 constructor(){this.value='';this.checked=false;this.children=[];this.dataset={};this.listeners={};this.validity={valid:true};this.attrs={};this.style={};this.offsetWidth=180;this.offsetHeight=70;}
 setAttribute(k,v){this.attrs[k]=v}appendChild(e){this.children.push(e)}replaceChildren(){this.children=[]}addEventListener(k,fn){this.listeners[k]=fn}removeAttribute(k){delete this[k];delete this.attrs[k]}
}
async function ui(mode){
 const elements={};for(const id of ['before-noon','after-noon','night','actual-before-noon','actual-after-noon','actual-night','actual-zone','actual-dst','actual-rise','actual-noon','actual-set','today','clear-date','clock-12','zone','clock-policy','use-location','chart','tip','day','selected','rise','noon','set','prev','next','download','location-name','location-status','page'])elements[id]=new Element();
 elements['use-location'].checked=true;
 elements.chart.createSVGPoint=()=>({x:0,y:0,matrixTransform(){return this}});
 elements.chart.getScreenCTM=()=>({inverse(){return {}}});
 elements.chart.parentElement={getBoundingClientRect:()=>({left:0,top:0,width:1200}),scrollLeft:0,scrollWidth:1200,clientWidth:1200,insertBefore(){}};
 let csvBlob=null;
 let success,failure;
 const ctx={...context,document:{querySelector:s=>elements[s.slice(1)]??new Element(),getElementById:id=>elements[id],createElement:()=>new Element(),createElementNS:()=>new Element()},navigator:{geolocation:{getCurrentPosition:(ok,no)=>{success=ok;failure=no}}},URL:{createObjectURL:blob=>{csvBlob=blob;return 'blob:test';},revokeObjectURL(){}},Blob,console};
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
 const locate=()=>success({coords:{latitude:-33.8688,longitude:151.2093}});
 const toggle=checked=>{elements['use-location'].checked=checked;elements['use-location'].listeners.change();};
 assertAskingForLocation();
 if(mode==='denied'){
  failure({code:1});assert.equal(elements['use-location'].checked,false);assert(/blocked/.test(elements['location-status'].textContent));assertAskingForLocation();
  toggle(true);failure({code:3});assert(/couldn’t be found/.test(elements['location-status'].textContent));
  assert.equal(elements.page.dataset.located,undefined);
  toggle(true);
 }
 if(mode==='race'){toggle(false);locate();assertAskingForLocation();toggle(true);}
 locate();
 assert.equal(elements.page.dataset.located,'yes');assert(elements['location-name'].textContent.includes('-33.868800'));assert(elements.download.href);
 toggle(false);assertAskingForLocation();
 toggle(true);assertAskingForLocation();locate();
 assert.equal(elements.zone.value,elements['actual-zone'].value);
 for(const id of ['rise','noon','set'])assert.equal(elements[id].textContent,elements['actual-'+id].textContent);
 assert(!/AM|PM/.test(elements.rise.textContent));
 assert(elements.chart.children.some(e=>e.textContent==='00:00'));
 elements['clock-12'].checked=true;elements['clock-12'].listeners.change();
 assert(/AM|PM/.test(elements.rise.textContent));
 assert(elements.chart.children.some(e=>e.textContent==='12:00 AM'));
 assert(elements.chart.children.some(e=>e.textContent==='12:00 PM'));
 assert(elements.chart.children.some(e=>e.textContent==='11:59 PM'));
 elements.zone.value='America/Denver';elements.zone.listeners.change();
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
 const actualBefore=elements['actual-noon'].textContent,actualZone=elements['actual-zone'].value;
 elements.zone.value='America/Phoenix';elements.zone.listeners.change();
 assert.equal(elements['actual-noon'].textContent,actualBefore);assert.equal(elements['actual-zone'].value,actualZone);
 const paths=elements.chart.children.filter(e=>e.attrs.style&&/stroke:/.test(e.attrs.style)&&e.attrs.fill==='none');
 assert.equal(paths.length,6);assert.equal(paths.filter(e=>e.attrs['stroke-dasharray']).length,3);
 elements.zone.value='America/New_York';elements.zone.listeners.change();
 elements['clock-policy'].listeners.change({target:{value:'standard'}});
 const fixedActual=elements['actual-noon'].textContent;
 elements.day.value='2026-07-15';elements.day.listeners.change();
 assert.notEqual(elements['actual-noon'].textContent,'—');assert.equal(elements['actual-dst'].checked,z.daylight(elements.day.value,elements['actual-zone'].value));
 const beforeHover=elements.day.value,beforeTime=elements.rise.textContent;
 elements.chart.listeners.pointermove({clientX:650,clientY:300});
 assert.equal(elements.day.value,beforeHover);assert.equal(elements.rise.textContent,beforeTime);
 assert.equal(elements.tip.hidden,false);assert(elements.tip.innerHTML.includes('2026'));assert(elements.tip.innerHTML.includes('Actual:'));assert(elements.tip.innerHTML.includes('Comparison:'));
 elements['clear-date'].onclick();
 elements.chart.listeners.pointermove({clientX:650,clientY:300});assert.equal(elements.day.value,'');assert.equal(elements.tip.hidden,false);
 assert.equal(elements.day.value,'');assert.equal(elements.selected.textContent,'—');assert.equal(elements['actual-dst'].indeterminate,true);assert.equal(elements.prev.disabled,true);
 elements['clock-policy'].listeners.change({target:{value:'standard'}});
 elements.chart.listeners.keydown({key:'ArrowRight',preventDefault(){}});
 assert.notEqual(elements.day.value,'');assert.notEqual(elements.rise.textContent,'—');
 elements['clear-date'].onclick();
 elements.today.onclick();
 assert.equal(elements.day.value,z.dateAt(Date.now(),Intl.DateTimeFormat().resolvedOptions().timeZone));assert.notEqual(elements.rise.textContent,'—');
 elements.day.listeners.change();assert.notEqual(elements.day.value,'');
 elements.day.value='2028-02-29';elements.day.listeners.change();assert.equal(elements.day.value,'2028-02-29');assert.equal(elements['actual-dst'].checked,z.daylight(elements.day.value,elements['actual-zone'].value));assert(elements.selected.textContent.includes('2028'));
 return elements;
}
// Every block the page hides until it has a location.
const html=fs.readFileSync('dist/index.html','utf8');
assert(html.includes('<div class="settings" hidden>'));
assert(/JavaScript/.test(html.match(/id="location-status"[^>]*>([^<]*)/)[1]));
assert(html.includes('prefers-color-scheme:dark'));
for(const name of ['toolbar','chart-wrap','date-controls','selected-date','comparison-panels','hint'])assert(html.includes(`class="${name} needs-location"`),name);
assert(html.includes('<a id="download" class="needs-location" download>'));
(async()=>{for(const mode of ['success','denied','race'])await ui(mode);console.log('PASS: worldwide offsets, sorted zones, local dates, polar gaps, leap years, geolocation success/denial/cancellation, and date changes.');})();
