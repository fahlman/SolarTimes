const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function load(intl,preferences=['en-US']){
 const context={Intl:intl,navigator:{languages:preferences},Date,Math,Map,Set,Number,String,Array,Object,RangeError};context.window=context;vm.createContext(context);
 for(const f of ['words.js','solar.js','zones.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),context);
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
 let policy='seasonal';elements['clock-policy'].querySelector=()=>({value:policy});
 const choosePolicy=value=>{policy=value;elements['clock-policy'].listeners.change();};
 elements.chart.createSVGPoint=()=>({x:0,y:0,matrixTransform(){return this}});
 elements.chart.getScreenCTM=()=>({inverse(){return {}}});
 let pinnedAxis=null;
 const wrap=elements.chart.parentElement=Object.assign(new Element(),{getBoundingClientRect:()=>({left:0,top:0,width:1200}),scrollLeft:0,scrollWidth:1200,clientWidth:1200,insertBefore(e){pinnedAxis=e;e.parentElement=wrap;}});
 let csvBlob=null;
 let success,failure;
 const calls={calculateYear:0,convertYear:0},ZoneMath={...context.ZoneMath};
 for(const name of Object.keys(calls))ZoneMath[name]=(...args)=>{calls[name]++;return context.ZoneMath[name](...args);};
 const ctx={...context,ZoneMath,Words:{...context.Words,translatePage(){}},document:{querySelector:find,getElementById:id=>find('#'+id),createElement:()=>new Element(),createElementNS:()=>new Element()},navigator:{geolocation:{getCurrentPosition:(ok,no)=>{success=ok;failure=no}}},URL:{createObjectURL:blob=>{csvBlob=blob;return 'blob:test';},revokeObjectURL(){}},Blob,console};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('dist/app.js','utf8'),ctx);await new Promise(setImmediate);
 assert(success);
 const resultIds=['selected','rise','noon','set','actual-rise','actual-noon','actual-set','before-noon','after-noon','night','actual-before-noon','actual-after-noon','actual-night'];
 const chartPaths=()=>elements.chart.children.filter(e=>e.attrs.style&&/stroke:/.test(e.attrs.style)&&e.attrs.fill==='none');
 function assertAskingForLocation(){
  assert.equal(elements.page.dataset.located,undefined);
  for(const id of resultIds)assert(!elements[id].textContent,id);
  assert(!elements.day.value);assert(!elements.download.href);assert(!elements.tip.innerHTML);
  assert(chartPaths().every(e=>!e.attrs.d));assert(!/\d/.test(elements['location-name'].textContent));
  if(context.Words.language==='en')assert(/allow/i.test(elements['location-status'].textContent));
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
 if(mode==='language'){
  const {say}=context.Words;
  assert(elements.selected.textContent.includes(elements.day.value.slice(0,4)),elements.selected.textContent);
  assert.equal(elements['location-status'].textContent,say('Using your coordinates. Time zone starts from your browser setting.'));
  elements['clock-12'].checked=true;elements['clock-12'].listeners.change();
  elements.zone.value='Pacific/Kiritimati';elements.zone.listeners.change();elements.chart.listeners.pointermove({clientX:650,clientY:300});
  assert(elements.tip.innerHTML.includes(say('Actual: {time}',{time:''})));
  const texts=[...Object.values(elements),...elements.chart.children].flatMap(e=>[e.textContent,e.innerHTML,e.attrs['aria-label']]).filter(Boolean);
  for(const text of texts)assert(!/undefined|NaN|[{}]/.test(text),text);
  const rows=(await csvBlob.text()).split('\r\n');assert(rows.length>1000);assert(rows.every(row=>row.split(',').length===7));
  return elements;
 }
 assert.equal(elements.page.dataset.located,'yes');assert(elements['location-name'].textContent.includes('-33.868800'));assert(elements.download.href);
 toggle(false);assertAskingForLocation();
 toggle(true);assertAskingForLocation();locate();
 assert.equal(elements['actual-zone'].value,browserZone);assert.equal(elements.zone.value,browserZone);
 // The page says so when it can't use the browser's zone, and only then.
 assert.equal(/browser setting/.test(elements['location-status'].textContent),!fallback);assert.equal(/UTC/.test(elements['location-status'].textContent),fallback);
 assert.equal(elements['solid-lines'].textContent,fallback?'Solid lines use UTC. ':undefined);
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
 // Tapping the chart leaves the field too, and keeps the times it shows.
 elements.chart.listeners.pointerdown({clientX:650,clientY:300});elements.day.listeners.blur();assert.equal(elements.tip.hidden,false);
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
  elements.tip.hidden=true;chart.pointerdown(point);chart.pointerleave({pointerType});assert.equal(elements.tip.hidden,false);
  cancel(target);assert.equal(elements.tip.hidden,true);
 }
 // A departing mouse hides them too.
 chart.pointermove(point);assert.equal(elements.tip.hidden,false);chart.pointerleave({pointerType:'mouse'});assert.equal(elements.tip.hidden,true);
 elements['clear-date'].onclick();
 elements.chart.listeners.pointermove({clientX:650,clientY:300});assert.equal(elements.day.value,'');assert.equal(elements.tip.hidden,false);
 assert.equal(elements.day.value,'');assert.equal(elements.selected.textContent,'—');assert.equal(elements['actual-dst'].indeterminate,true);assert.equal(elements.prev.disabled,true);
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
// Every string on the page and in the script has every language, with the same {values} and [link], and none is left over.
const {translations}=context.Words,languages=[...context.Words.languages],script=fs.readFileSync('dist/app.js','utf8');
assert.deepEqual(languages,['en','de','es','fr','it','ja','ko','nl','pt-BR','ru','zh-Hans','zh-Hant']);
const main=html.slice(html.indexOf('<main'),html.indexOf('</main>')),method=main.match(/<span id="method">(.*?)<\/span>/)[1],page=main.replace(method,'');
const all=(text,pattern)=>Array.from(text.matchAll(pattern),match=>match[1]);
// The product's name, the arrows, and the message for a browser without JavaScript stay as they are.
const fixed=['Solar Times','←','→',main.match(/id="location-status"[^>]*>([^<]*)/)[1]];
const onPage=[method.replace(/<a [^>]*>/,'[').replace('</a>',']'),...all(page,/ aria-label="([^"]+)"/g),...all(page,/>([^<]+)</g).map(text=>text.trim())].filter(text=>text&&!fixed.includes(text));
const inScript=all(script,/\bsay\('([^']+)'/g);
assert.equal(inScript.length,all(script,/\b(say)\(/g).length,'say() needs its English in place, so this check can find it');
assert.deepEqual(Object.keys(translations).sort(),[...new Set([...onPage,...inScript])].sort());
const marks=text=>text.match(/\{\w+\}|[[\]]/g)?.sort().join()??'';
for(const [english,entry] of Object.entries(translations)){
 assert.deepEqual(Object.keys(entry),languages.slice(1),english);
 for(const [id,text] of Object.entries(entry)){assert(text&&text===text.trim(),`${id}: ${english}`);assert.equal(marks(text),marks(english),`${id}: ${english}`);}
}
for(const english of ['Date','Actual zone','Comparison zone','Event','Actual time','Comparison time','Comparison date','Sunrise','Solar noon','Sunset','{days} day','{days} days'])
 for(const text of Object.values(translations[english]))assert(!/[,"\n]/.test(text),`${text} would break the CSV file`);
for(const [preferences,language,region] of [
 [['de-AT','en'],'de','de-AT'],[['en-GB'],'en','en-GB'],[['en-TH'],'en','en-TH'],[['sv-SE','fr-CA','en'],'fr','fr-CA'],[['pt-PT'],'pt-BR','pt-PT'],
 [['zh-CN'],'zh-Hans','zh-CN'],[['zh'],'zh-Hans','zh'],[['zh-TW'],'zh-Hant','zh-TW'],[['zh-HK'],'zh-Hant','zh-HK'],
 [['ja-JP-u-ca-japanese'],'ja','ja-JP'],[['not a tag','ko'],'ko','ko'],
])assert.deepEqual({...context.Words.choose(preferences)},{language,locale:region+'-u-ca-gregory'});
for(const preferences of [['sv'],[]])assert.deepEqual({...context.Words.choose(preferences)},{language:'en',locale:'en-US'});
for(const name of ['toolbar','chart-wrap','date-controls','selected-date','comparison-panels','hint'])assert(html.includes(`class="${name} needs-location"`),name);
assert(html.includes('<a id="download" class="needs-location" download>'));
// A device can report no zone, or one Intl rejects: the page still loads, on UTC.
function reporting(timeZone,usable){
 return {__proto__:Intl,supportedValuesOf:key=>Intl.supportedValuesOf(key),DateTimeFormat:function(locale,options){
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
 // A browser could choose Thailand's own calendar, and the year 2569.
 for(const language of [...languages,'en-TH'])await ui('language',load(Intl,[language]));
 // Without words.js, the page can still say that the chart didn't load.
 const status=new Element(),errors=[],bare=vm.createContext({document:{querySelector:id=>id==='#location-status'?status:null},console:{error:e=>errors.push(e)}});
 bare.window=bare;vm.runInContext(script,bare);assert.match(status.textContent,/could not load/);assert.equal(errors.length,1);
 console.log('PASS: worldwide offsets, sorted zones, local dates, polar gaps, leap years, geolocation success/denial/cancellation, date changes, unusable device time zones, and every string in twelve languages.');
})();
