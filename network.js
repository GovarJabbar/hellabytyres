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
  byId('uk').classList.toggle('detail',level>1);
  drawLabels(selected);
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
let selected = null, mode = 0;
const datasets = [cities,motorways];
function listPlaces() {
  const query = search.value.trim().toLowerCase();
  tabs.forEach((tab,i) => tab.setAttribute('aria-pressed',mode===i));
  const matches = Object.keys(datasets[mode]).filter(n => n.toLowerCase().includes(query));
  if (!mode) matches.sort((a,b) => a.localeCompare(b));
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
const guideLinks = new Map([
  ['Rotherham','mobile-tyre-fitting-rotherham'], ['Sheffield','mobile-tyre-fitting-sheffield'],
  ['Doncaster','mobile-tyre-fitting-doncaster'], ['M1','emergency-tyres-m1'], ['M18','emergency-tyres-m18']
]);
function selectPlace(name) {
  const guide = byId('areaGuide');
  guide.hidden = !guideLinks.has(name);
  if (!guide.hidden) {
    guide.href = '/' + guideLinks.get(name) + '/';
    guide.textContent = name + ' tyre fitting guide →';
  }

  clearGPS();
  selected = name;
  byId('target').setAttribute('visibility','visible');
  byId('vanBooking').href='/booking/?region='+encodeURIComponent(name);
  const road = motorways[name];
  byId('route').setAttribute('d',road || '');
  const pos = road ? byId('route').getPointAtLength(byId('route').getTotalLength()/2) : null;
  byId('target').setAttribute('transform','translate('+(pos ? pos.x+','+pos.y : cities[name])+')');
  drawLabels(name);
  updateNearby(name);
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
const dial = byId('uk');
byId('townCount').textContent = Object.keys(cities).length;
byId('roadCount').textContent = Object.keys(motorways).length;
for(let i=0;i<120;i++) {
  shape('ticks','path',{d:'M240 -19V'+(i%5===0 ? 0 : -11), transform:'rotate('+i*3+' 240 300)'});
}
const linksMap = [
  ['Glasgow','Inverness','Aberdeen','Dundee','Edinburgh','Newcastle','Leeds'],
  ['Inverness','Perth'],['Belfast','Derry / Londonderry'],['Belfast','Newry'],
  ['Exeter','Plymouth','Truro'],['Norwich','Cambridge','London'],
  ['Swansea','Cardiff'],['Hull','Leeds'],['London','Brighton and Hove']
];
for(const names of linksMap) {
  shape('linksMap','path',{d:'M'+names.map(n=>cities[n]).join(' ')});
}
for (const [road,d] of Object.entries(motorways)) {
  const line = shape('roads','path',{d});
  line.onclick = () => pick(road);
}
const major = new Set([...linksMap.flat(),'Maltby','Birmingham','Manchester','Liverpool',
  'Bristol','Carlisle','Nottingham','Southampton','Preston','Oxford','York','Gloucester','Stoke-on-Trent']);
for (const [city,xy] of Object.entries(cities)) {
  const [cx,cy] = xy.split(',');
  const dot = shape('points','circle',{cx,cy,r:major.has(city)?6:3.7,class:major.has(city)?'major':'minor'});
  dot.onclick = () => pick(city);
}

// Use the existing schematic routes for each illustration, independent of customer locations.
for (const [i,path] of [motorways.M6,motorways.M4,motorways.M1,
  'M'+linksMap[0].slice(0,4).map(n=>cities[n]).join(' '),
  'M'+linksMap[2].map(n=>cities[n]).join(' ')].entries()) {
  const van = shape('fleet','use',{href:'#miniVan'});
  const animation = document.createElementNS(dial.namespaceURI,'animateMotion');
  const attrs = {path,rotate:'auto',dur:(11+i*2)+'s',begin:'-'+(2+i*3)+'s',repeatCount:'indefinite',
    calcMode:'linear',keyTimes:'0;0.5;1',keyPoints:'0;1;0'};
  for(const [k,v] of Object.entries(attrs)) animation.setAttribute(k,v);
  van.append(animation);
}
const motion = byId('motion');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
function setMotion(paused) {
  if(paused) dial.pauseAnimations(); else dial.unpauseAnimations();
  dial.classList.toggle('paused',paused);
  motion.textContent=paused?'▶':'Ⅱ';
  motion.setAttribute('aria-label',paused?'Play animation':'Pause animation');
}
setMotion(reduce.matches);
reduce.addEventListener('change',()=>setMotion(reduce.matches));
motion.onclick=()=>setMotion(!dial.animationsPaused());

function targetXY() {
  const matrix = byId('target').transform.baseVal.getItem(0).matrix;
  return [matrix.e,matrix.f];
}
function updateNearby(name) {
  const [x,y]=name?targetXY():[0,0];
  const list=byId('near-list');
  const areas=Object.entries(cities).filter(([city])=>city!==name).map(([city,xy])=>{
    const [cx,cy]=xy.split(',').map(Number);
    return {city,distance:Math.hypot(cx-x,cy-y)};
  }).sort((a,b)=>a.distance-b.distance);
  byId('near-title').textContent=motorways[name]?'Near the '+name+' midpoint':'Near '+name;
  list.replaceChildren();
  const shortcuts = name ? areas.slice(0,3) : (mode ? ['M1','M8','M4','M1 (NI)'] : ['London','Glasgow','Cardiff','Belfast']).map(city=>({city}));
  if (!name) byId('near-title').textContent=mode?'Explore UK motorways':'Explore UK coverage';
  list.classList.toggle('overview',!name);
  for(const {city} of shortcuts){
    const button=document.createElement('button');
    button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" aria-hidden="true"><path d="M2 17V5h12v12M14 8h4l4 5v4H2"/><circle cx="6" cy="18" r="2.5" fill="#ffb52e"/><circle cx="18" cy="18" r="2.5" fill="#ffb52e"/></svg>';
    button.append(document.createTextNode(city));
    const action=document.createElement('small');
    action.textContent='Select →';
    button.append(action);
    button.onclick=()=>pick(city);
    list.append(button);
  }
}
function drawLabels(name) {
  byId('names').replaceChildren();
  byId('focusLabel').replaceChildren();
  const taken=[];
  function badge(text,x,y,active=false) {
    const id=active?'focusLabel':'names';
    const scale=zoom===1?1:1.35/zoom;
    const size=(active?25:22)*scale;
    const node=shape(id,'text',{'font-size':size,'text-anchor':'middle',y:y+size*.34});
    node.textContent=text;
    const w=node.getComputedTextLength()+24*scale, h=size+13*scale;
    const left=x<225 && text!=='Edinburgh';
    const offset=19*scale;
    const bx=Math.max(-96,Math.min(576-w,left?x-offset-w:x+offset));
    if(!active && taken.some(a=>Math.abs(a.y-y)<h+10 && bx<a.bx+a.w+8 && bx+w>a.bx-8)){
      node.remove();
      return;
    }
    taken.push({bx,w,y});
    const rect=shape(id,'rect',{x:bx,y:y-h/2,width:w,height:h,rx:h/2});
    node.setAttribute('x',bx+w/2);
    rect.after(node);
    if(!active) node.onclick=rect.onclick=()=>pick(text);
  }
  if(name) badge(name,...targetXY(),true);
  const samples = mode ? ['M8','M6','M4','M1 (NI)'] : ['Edinburgh','Belfast','London','Cardiff'];
  if (!name && !mode) samples.push('Manchester');
  if(zoom>1) samples.push(...(mode?['M62','M5','M1','M25']:['Manchester','Leeds','Aberdeen','Newcastle','Birmingham','Glasgow','Liverpool','Plymouth']));
  for(const n of samples) {
    if(n===name) continue;
    const xy = cities[n] || motorways[n].slice(1).split(' ')[1];
    const [cx,cy]=xy.split(',').map(Number);
    badge(n,cx,cy);
  }
}
function overview(tab=0,keepSearch=false){
  clearGPS();
  selected=null;
  mode=tab;
  if(!keepSearch) search.value='';
  listPlaces();
  byId('target').setAttribute('visibility','hidden');
  byId('target').setAttribute('transform','translate(240 300)');
  byId('route').setAttribute('d','');
  byId('areaGuide').hidden=true;
  byId('vanBooking').href='/booking/';
  byId('enquire').href='https://wa.me/447768699738?text='+encodeURIComponent('Hi, can you send a mobile tyre van? My location is ');
  byId('enquire').textContent='Check van availability ↗';
  setZoom(1);
  updateNearby(null);
}
tabs.forEach((tab,i)=>tab.onclick=()=>overview(i));
search.oninput=()=>{
  clearGPS();
  const q=search.value.trim().toLowerCase();
  if(!q) return overview(mode);
  mode=/^(m\d|a\d)/.test(q) || (q==='m' && mode===1) ? 1 : 0;
  listPlaces();
  const first=places.firstElementChild;
  if(first) selectPlace(first.textContent);
  else {
    overview(mode,true);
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
  overview();
  locate.focus();
};
byId('postcode').addEventListener('input',clearGPS);
window.addEventListener('pagehide',clearGPS);
overview();
