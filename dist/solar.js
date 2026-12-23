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
 let noon=720-4*longitude-solarPosition(jd-longitude/360).equation;
 for(let i=0;i<2;i++)noon=720-4*longitude-solarPosition(jd+noon/1440).equation;
 // If the sun is up at solar noon and down at the midnight on that side of it, it crosses the horizon once in between. Halve
 // the gap until the moment is known to a tenth of a second. A night or day of only a minute or two, at the very edge of
 // polar day or night, is left out.
 const isUp=minutes=>isDaylight(Date.parse(date+'T00:00:00Z')+minutes*60000,latitude,longitude);
 function event(rising){
  let up=noon,down=noon+(rising?-720:720);
  if(!isUp(up)||isUp(down))return null;
  while(Math.abs(up-down)>1/600){const middle=(up+down)/2;if(isUp(middle))up=middle;else down=middle;}
  return up;
 }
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
