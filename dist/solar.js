/* Solar calculations based on the Meeus equations documented by NOAA:
 * https://gml.noaa.gov/grad/solcalc/calcdetails.html
 * Longitude is positive east. Sunrise/set use apparent upper-limb zenith
 * 90.833 degrees (standard refraction, level unobstructed horizon).
 * Pure calculations: no tables, network requests, or stored daily values.
 */
(function(root){
'use strict';
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
const horizonCosine=Math.cos(rad(90.833)),julianDate=ms=>ms/86400000+2440587.5;
function solarPosition(jd){
 const t=(jd-2451545)/36525;
 const l=((280.46646+t*(36000.76983+.0003032*t))%360+360)%360;
 const m=357.52911+t*(35999.05029-.0001537*t);
 const e=.016708634-t*(.000042037+.0000001267*t);
 const c=Math.sin(rad(m))*(1.914602-t*(.004817+.000014*t))+Math.sin(rad(2*m))*(.019993-.000101*t)+Math.sin(rad(3*m))*.000289;
 const omega=125.04-1934.136*t;
 const apparent=l+c-.00569-.00478*Math.sin(rad(omega));
 const seconds=21.448-t*(46.815+t*(.00059-.001813*t));
 const obliquity=23+(26+seconds/60)/60+.00256*Math.cos(rad(omega));
 const declination=deg(Math.asin(Math.sin(rad(obliquity))*Math.sin(rad(apparent))));
 const y=Math.tan(rad(obliquity)/2)**2;
 const equation=4*deg(y*Math.sin(2*rad(l))-2*e*Math.sin(rad(m))+4*e*y*Math.sin(rad(m))*Math.cos(2*rad(l))-.5*y*y*Math.sin(4*rad(l))-1.25*e*e*Math.sin(2*rad(m)));
 return {declination,equation};
}
function solarTimesUTC(date,latitude,longitude){
 const jd=julianDate(Date.parse(date+'T00:00:00Z'));
 function transit(sampleJD,rising){
  const p=solarPosition(sampleJD),lat=rad(latitude),dec=rad(p.declination);
  const cosine=(horizonCosine-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec));
  // Where the sun doesn't cross the horizon, this is when it comes closest: solar noon, or midnight on that side of it.
  const angle=deg(Math.acos(Math.max(-1,Math.min(1,cosine))))*(rising?1:-1);
  return {minutes:720-4*(longitude+angle)-p.equation,crosses:Math.abs(cosine)<=1};
 }
 // The sun crosses the horizon between solar noon and the midnight on that side only if it's up at one and down at the
 // other. Estimates alone can't tell: near the start and end of polar day or night, they can miss a crossing that comes
 // hours later, or find one the sun just fails to make.
 const isUp=minutes=>isDaylight(Date.parse(date+'T00:00:00Z')+minutes*60000,latitude,longitude);
 // Re-evaluate the solar position at each estimated event time. A crossing found from where the sun comes closest is
 // still rough, so it's worked out once more from there.
 function event(rising){
  if(!isUp(noon)||isUp(noon+(rising?-720:720)))return null;
  let estimate=transit(jd,rising),found=null;
  for(let i=0;i<4;i++){
   const next=transit(jd+estimate.minutes/1440,rising);
   if(next.crosses){found=next.minutes;if(estimate.crosses)return found;}
   estimate=next;
  }
  return found??estimate.minutes;
 }
 let noon=720-4*longitude-solarPosition(jd-longitude/360).equation;
 for(let i=0;i<2;i++)noon=720-4*longitude-solarPosition(jd+noon/1440).equation;
 return [event(true),noon,event(false)];
}
function isDaylight(ms,latitude,longitude){
 const sun=solarPosition(julianDate(ms));
 const hourAngle=rad((ms%86400000)/240000+longitude+sun.equation/4-180);
 const lat=rad(latitude),dec=rad(sun.declination);
 return Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hourAngle)>=horizonCosine;
}
root.SolarMath={isDaylight,solarTimesUTC};
})(typeof module!=='undefined'?module.exports:window);
