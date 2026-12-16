const byId = id => document.getElementById(id);
const drive = document.querySelector('.drive');
const steer = byId('steer');
const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
let startX = null, travel = 0;
drive.onpointerdown = e => {
  startX = e.clientX;
  travel = 0;
  drive.setPointerCapture(e.pointerId);
  steer.getAnimations().forEach(a=>a.cancel());
};
drive.onpointermove = e => {
  if(startX === null) return;
  travel = Math.max(-70,Math.min(34,(e.clientX-startX)*660/drive.clientWidth));
  steer.style.transform = 'translateX('+travel+'px)';
};
drive.onlostpointercapture = () => {
  startX = null;
  steer.style.transform = '';
  if (motionOK() && Math.abs(travel)>3) steer.animate(
    [{transform:'translateX('+travel+'px)'},{transform:'translateX(0)'}],
    {duration:550,easing:'ease-out'});
};
drive.onclick = e => {
  if (e.detail && Math.abs(travel)>3) return;
  if (motionOK()) steer.animate(
    [{transform:'translateX(0)'},{transform:'translateX(-88px)',offset:.4},{transform:'translateX(32px)',offset:.85},{transform:'translateX(0)'}],
    {duration:1900,easing:'ease-in-out'});
};
function shape(id, tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [key,val] of Object.entries(attrs)) node.setAttribute(key,val);
  byId(id).append(node);
  return node;
}
byId('coast').setAttribute('d',coast);
const frame = byId('mapFrame');
let zoom = 1;
function centreSelection() {
  const point = byId('target').getBoundingClientRect();
  const box = frame.getBoundingClientRect();
  frame.scrollBy(point.left+point.width/2-box.left-box.width/2,point.top+point.height/2-box.top-box.height/2);
}
function setZoom(level) {
  zoom = level;
  byId('uk').style.width = (zoom*100)+'%';
  byId('zoomOut').disabled = zoom===1;
  byId('zoomIn').disabled = zoom===3;
  centreSelection();
}
byId('zoomIn').onclick = () => setZoom(zoom+1);
byId('zoomOut').onclick = () => setZoom(zoom-1);
const tabs = [...document.querySelectorAll('.filters button')];
const search = byId('findPlace');
const places = byId('places');
let selected = 'Maltby', mode = 0;
const datasets = [cities,motorways];
function listPlaces() {
  const query = search.value.trim().toLowerCase();
  tabs.forEach((tab,i) => tab.setAttribute('aria-pressed',mode===i));
  const matches = Object.keys(datasets[mode]).filter(n => n.toLowerCase().includes(query));
  if (!mode) matches.sort((a,b) => (a==='Maltby'?-1:b==='Maltby'?1:a.localeCompare(b)));
  if (query) {
    const rank = n => n.toLowerCase() === query ? 0 : n.toLowerCase().startsWith(query) ? 1 : 2;
    matches.sort((a,b) => rank(a) - rank(b));
  }
  places.replaceChildren();
  for (const name of matches) {
    const button = document.createElement('button');
    button.textContent = name;
    button.setAttribute('aria-pressed',selected===name);
    button.onclick = () => selectPlace(name);
    places.append(button);
  }
  if (!matches.length) places.textContent = 'No match. Try another name or use your postcode above.';
  places.scrollTop = 0;
}
function selectPlace(name) {
  clearGPS();
  selected = name;
  const road = motorways[name];
  byId('route').setAttribute('d',road || '');
  const pos = road ? byId('route').getPointAtLength(byId('route').getTotalLength()/2) : null;
  byId('target').setAttribute('transform','translate('+(pos ? pos.x+','+pos.y : cities[name])+')');
  if (zoom>1) centreSelection();
  const action = byId('enquire');
  action.textContent = 'Ask about ' + name + ' ↗';
  action.href = 'https://wa.me/447768699738?text='+encodeURIComponent('Hi, can you confirm mobile tyre fitting availability '+(road?'near ':'in ')+name+'? I can send my exact location.');
  for (const b of places.children) b.setAttribute('aria-pressed',b.textContent===name);
}
function pick(name) {
  mode = motorways[name] ? 1 : 0;
  search.value = '';
  listPlaces();
  selectPlace(name);
  const b = places.querySelector('[aria-pressed=true]');
  if (b) places.scrollTop = b.offsetTop - 8;
}
for (const [road,d] of Object.entries(motorways)) {
  const line = shape('roads','path',{d});
  line.onclick = () => pick(road);
}
for (const [city,xy] of Object.entries(cities)) {
  const [cx,cy] = xy.split(',');
  const dot = shape('points','circle',{cx,cy,r:3.2});
  dot.onclick = () => pick(city);
}
for(const [name,x,y] of [['Inverness',272,142],['Aberdeen',315,198],['Glasgow',49,233],['Edinburgh',313,253],['Belfast',26,316],['Newcastle',340,304],['Leeds',376,370],['Manchester',45,381],['Maltby',380,403],['Birmingham',352,463],['Cardiff',92,495],['London',380,515],['Plymouth',80,568]]) {
  const [cx,cy]=cities[name].split(',').map(Number);
  const left=x<cx;
  shape('names','path',{d:'M'+cx+' '+cy+'L'+(left?x+name.length*10+3:x-4)+' '+(y-5),stroke:'#92b7d4','stroke-width':1,'pointer-events':'none'});
  const label=shape('names','text',{x,y});
  label.textContent=name;
  label.onclick=()=>pick(name);
}
for (const [road,x,y,anchor] of [
  ['M8',185,193,'212,261'],['M6',180,329,'230,333'],
  ['M62',405,332,'279,377'],['M1',337,423,'277,418'],
  ['M5',154,447,'199,477'],['M4',250,535,'270,492'],
  ['M25',392,554,'315,503']]) {
  const shield = shape('names','g',{class:'shield',transform:'translate('+x+','+y+')'});
  const [ax,ay]=anchor.split(',');
  function add(tag,attrs) {
    const el=shape('names',tag,attrs);
    shield.append(el);
    return el;
  }
  add('path',{d:'M0 0L'+(ax-x)+' '+(ay-y),stroke:'#75c6ff','pointer-events':'none'});
  add('rect',{x:-25,y:-14,width:50,height:28,rx:5,fill:'#155baf',stroke:'#badfff'});
  add('text',{'text-anchor':'middle',y:6}).textContent=road;
  shield.onclick=()=>pick(road);
}
tabs.forEach((tab,i)=>tab.onclick=()=>pick(i?'M1':'Maltby'));
search.oninput=()=>{
  clearGPS();
  const q=search.value.trim().toLowerCase();
  if(q) mode=/^(m\d|a\d)/.test(q) || (q==='m' && mode===1) ? 1 : 0;
  listPlaces();
  const first=places.firstElementChild;
  if(first) selectPlace(first.textContent);
  else {
    byId('enquire').textContent='Check a postcode ↑';
    byId('enquire').href='#coverage';
  }
};
search.onkeydown=e=>{if(e.key==='Enter'&&places.firstElementChild)pick(places.firstElementChild.textContent)};

// Match on-device using the inverse of the UK map projection.
// City centres are approximate. Do not infer motorway, address or service availability.
function nearestTown(latitude, longitude) {
  const rad = Math.PI/180;
  let best = {miles: Infinity};
  for (const [name,coords] of Object.entries(cities)) {
    const [x,y] = coords.split(',').map(Number);
    const lat = 50 + (569-y)/52, lon = (x-315)/31;
    const a = Math.sin((lat-latitude)*rad/2)**2 +
      Math.cos(latitude*rad)*Math.cos(lat*rad)*Math.sin((lon-longitude)*rad/2)**2;
    const miles = 7918 * Math.asin(Math.sqrt(Math.min(1,a)));
    if (miles < best.miles) best = {name,miles};
  }
  return best;
}
const locate = byId('locate'), statusLine = byId('gps-status');
const gpsMarker = byId('gps-marker');
let requestId = 0, pin = null;
function clearGPS() {
  requestId++;
  pin = null;
  gpsMarker.setAttribute('visibility','hidden');
  gpsMarker.removeAttribute('transform');
  byId('gps-options').hidden = true;
  byId('area-link').removeAttribute('href');
  statusLine.textContent = '';
  locate.disabled = false;
}
function locationFailure(message) {
  clearGPS();
  statusLine.textContent = message+' Enter a postcode or choose a place on the map.';
}
function showGPS({latitude,longitude,accuracy}) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude<49.8 || latitude>61 || longitude< -8.7 || longitude>2) {
    return locationFailure('This location is outside the UK map.');
  }
  if (!Number.isFinite(accuracy) || accuracy>5000) {
    return locationFailure('Your location is too approximate. Try again with precise location enabled.');
  }
  const {name,miles} = nearestTown(latitude,longitude);
  pick(name);
  pin = latitude.toFixed(6)+','+longitude.toFixed(6);
  gpsMarker.setAttribute('transform','translate('+(315+longitude*31)+' '+(569-(latitude-50)*52)+')');
  gpsMarker.setAttribute('visibility','visible');
  const distance = miles<1 ? 'under 1 mile' : 'about '+Math.round(miles)+' mi';
  statusLine.textContent = 'Nearest place on our map: '+name+' ('+distance+' away in a straight line). Blue dot: your location, accurate to about '+Math.ceil(accuracy)+' m.';
  const area = byId('area-link');
  area.textContent = 'Ask about '+name+' only ↗';
  area.href = 'https://wa.me/447768699738?text='+encodeURIComponent('Hi, is mobile tyre fitting available in the '+name+' area?');
  byId('gps-options').hidden = false;
}
locate.onclick = () => {
  clearGPS();
  const id = requestId;
  statusLine.textContent = 'Finding your location…';
  locate.disabled = true;
  try {
    navigator.geolocation.getCurrentPosition(
      ({coords}) => { if (id===requestId) showGPS(coords); },
      error => {
        if (id!==requestId) return;
        locationFailure(error.code===1 ? 'Location access is off.' :
          error.code===3 ? 'Location request timed out.' : 'We couldn’t find your location.');
      },
      {enableHighAccuracy:true,maximumAge:0,timeout:12000}
    );
  } catch {
    locationFailure('Location is unavailable on this device.');
  }
};
function pinDraft(coordinates) {
  return 'https://wa.me/447768699738?text='+encodeURIComponent(
    'Hi, can you confirm mobile tyre fitting availability at my location? https://maps.google.com/?q='+coordinates);
}
byId('send-pin').onclick = () => {
  if (!pin) return;
  window.location.href = pinDraft(pin);
};
byId('clear-gps').onclick = () => {
  clearGPS();
  pick('Maltby');
  locate.focus();
};
byId('postcode').addEventListener('input',clearGPS);
window.addEventListener('pagehide',clearGPS);
pick('Maltby');
