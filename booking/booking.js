'use strict';
const get = id => document.getElementById(id);
const form = get('request');
const place = get('place');
const gps = get('gps');
const day = get('day');
const time = get('time');
// Only accept public service areas. Keep exact locations in the form.
const params = new URLSearchParams(location.search);
const areas = new Map([
  ['rotherham',['Rotherham','Street, postcode or car park']],
  ['sheffield',['Sheffield','Postcode, parking zone or level']],
  ['doncaster',['Doncaster','Postcode, gate or parking row']],
  ['m1',['Near the M1','Safe spot off the M1 and direction']],
  ['m18',['Near the M18','Safe spot off the M18 and junction']],
  ['24h',['24-hour mobile fitting','Postcode, address or landmark']]
]);
const region = params.get('region');
const road = typeof motorways !== 'undefined' && Object.hasOwn(motorways, region);
const town = typeof cities !== 'undefined' && Object.hasOwn(cities, region);
const area = road ? ['Near the '+region,'Safe spot off the motorway and junction'] :
  town ? [region,'Street, postcode or landmark'] : areas.get(params.get('area'));
if (params.get('when') === 'later') form.elements.when.value = 'later';
if (area) {
  document.querySelector('.kicker').textContent = area[0];
  place.placeholder = area[1];
  const context = document.createElement('p');
  context.textContent = area[0] + (road || ['m1','m18'].includes(params.get('area')) ?
    ' · Fitting only at a safe location off the motorway.' : ' · Enter your exact fitting location below.');
  form.insertBefore(context, get('formTitle'));
}
let pending = 0, pin = '', draft = '';
const ukClock = new Intl.DateTimeFormat('sv-SE',{
  timeZone:'Europe/London', year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',hourCycle:'h23'
});
function ukMinute(date) {
  const parts = Object.fromEntries(ukClock.formatToParts(date).map(p => [p.type,p.value]));
  return parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute;
}
function timing() {
  const emergency = form.elements.when.value==='now';
  get('schedule').disabled = get('schedule').hidden = emergency;
  get('urgent').hidden = !emergency;
  day.min = ukMinute(new Date()).slice(0,10);
  time.setCustomValidity('');
}
form.querySelectorAll('[name=when]').forEach(radio=>radio.onchange=timing);
form.oninput = event => {
  event.target.setCustomValidity('');
  if(event.target===day) time.setCustomValidity('');
};
function stopLocation(){
  pending++;
  gps.disabled = false;
  gps.lastChild.textContent = 'Use my location';
  pin = '';
  get('notice').textContent = '';
}
place.oninput = stopLocation;
gps.onclick = () => {
  if(pin){
    stopLocation();
    place.value = '';
    place.focus();
    return;
  }
  const id = ++pending;
  gps.disabled = true;
  get('notice').textContent = 'Finding your location…';
  function failed(error) {
    if(id!==pending) return;
    stopLocation();
    get('notice').textContent = (error?.code===1?'Location access is off.':'Location unavailable.')+' Enter a postcode or address instead.';
  }
  try {
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(id!==pending) return;
      if(!Number.isFinite(coords.accuracy) || coords.accuracy>1000) return failed();
      pin = coords.latitude.toFixed(6)+','+coords.longitude.toFixed(6);
      place.value = pin;
      place.setCustomValidity('');
      gps.disabled = false;
      gps.lastChild.textContent = 'Remove pin';
      get('notice').textContent = 'Accurate to about '+Math.ceil(coords.accuracy)+' m. Your request will include a map link. Edit the field to replace the pin.';
    },failed,{enableHighAccuracy:true,maximumAge:0,timeout:12000});
  } catch {failed();}
};
function validDate(){
  if(get('schedule').disabled) return true;
  const value = day.value+'T'+time.value;
  const utc = Date.parse(value+'Z');
  // Match either GMT or BST and reject the skipped hour on the spring clock change.
  if(![utc,utc-3600000].some(t=>Number.isFinite(t)&&ukMinute(new Date(t))===value&&t>Date.now())){
    time.setCustomValidity('Choose a valid future time in the UK.');
    return false;
  }
  return true;
}
function showReview(open) {
  form.hidden = open;
  get('review').hidden = !open;
  const heading = get(open?'reviewTitle':'formTitle');
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'nearest'});
}
form.onsubmit = event => {
  event.preventDefault();
  const val = id => get(id).value.trim();
  if(!val('customer')) get('customer').setCustomValidity('Enter your name.');
  if(!val('place')) place.setCustomValidity('Enter the fitting location.');
  if(!/^\+?\d{7,15}$/.test(val('phone').replace(/[() .-]/g,''))) get('phone').setCustomValidity('Enter a phone number including the area code.');
  validDate();
  if(!form.reportValidity()) return;
  if (gps.disabled) stopLocation();
  const when = get('schedule').disabled ? 'Emergency callout · ASAP' :
    day.value.split('-').reverse().join('/')+' at '+time.value+' (UK time)';
  const fields = [
    ...(area ? [['Request',area[0]]] : []),
    ['When',when],['Service',val('service')],['Tyre size',val('size')||'Not sure'],
    ['Location',pin?'https://maps.google.com/?q='+pin:val('place')],
    ['Name',val('customer')],['Phone',val('phone')]
  ];
  get('summary').replaceChildren();
  for(const [key,value] of fields){
    const dt=document.createElement('dt'), dd=document.createElement('dd');
    dt.textContent=key;
    dd.textContent=value;
    get('summary').append(dt,dd);
  }
  draft='Hi Hellaby Tyres, I’d like to request a mobile tyre fitting.\n'+
    fields.map(([k,v])=>k+': '+v).join('\n')+'\nPlease confirm availability, price and arrival time.';
  showReview(true);
};
get('edit').onclick = () => {draft='';showReview(false)};
get('send').onclick = () => {
  if(!validDate()){
    showReview(false);
    form.reportValidity();
    return;
  }
  if(draft) window.location.href='https://wa.me/447768699738?text='+encodeURIComponent(draft);
};
timing();
form.hidden=false;
