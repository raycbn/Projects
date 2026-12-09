const V='https://valhalla1.openstreetmap.de';
const UA={'Content-Type':'application/json','User-Agent':'PedalMap/1.0 (+https://pedalmap.es; diag)'};
const cases=[['ES Madrid-Sierra',[40.60,-3.70],[40.78,-3.95]],['ES Pirineo',[42.65,0.10],[42.60,0.35]],['FR Annecy',[45.90,6.13],[45.80,6.23]],['FR Alpe dHuez',[45.05,6.03],[45.09,6.07]],['PT Sintra',[38.72,-9.14],[38.79,-9.39]],['AD',[42.51,1.52],[42.56,1.60]],['BR SP',[-23.55,-46.63],[-23.60,-46.70]],['MX CDMX',[19.43,-99.13],[19.36,-99.18]],['IT Stelvio',[46.53,10.45],[46.47,10.55]]];
async function post(path,body){const r=await fetch(V+path,{method:'POST',headers:UA,body:JSON.stringify(body)});const t=await r.text();try{return [r.status,JSON.parse(t)]}catch{return [r.status,{raw:t.slice(0,200)}]}}
for(const [n,a,b] of cases){
  const [s,j]=await post('/route',{locations:[{lat:a[0],lon:a[1]},{lat:b[0],lon:b[1]}],costing:'bicycle',costing_options:{bicycle:{bicycle_type:'Road'}},elevation_interval:30});
  if(!j.trip){console.log(n,'route',s,JSON.stringify(j).slice(0,200));continue}
  const leg=j.trip.legs[0]; const el=leg.elevation||[];
  const valid=el.filter(x=>x!==null&&x>-1000);
  const [ts,tj]=await post('/trace_attributes',{encoded_polyline:leg.shape,shape_match:'edge_walk',costing:'bicycle',filters:{action:'include',attributes:['edge.length','edge.surface','edge.road_class','edge.use','edge.bicycle_network']}});
  const surf={};(tj.edges||[]).forEach(e=>surf[e.surface??'NONE']=+((surf[e.surface??'NONE']||0)+e.length).toFixed(1));
  console.log(n,'km',j.trip.summary.length,'elev',el.length,'valid',valid.length,'min',Math.min(...valid),'max',Math.max(...valid),'| trace',ts,'edges',(tj.edges||[]).length,JSON.stringify(surf),tj.error||'');
  await new Promise(r=>setTimeout(r,1200));
}
// Overpass POI test
const q=(s,w,n,e)=>`[out:json][timeout:25];(node["amenity"~"^(drinking_water|cafe|restaurant|bicycle_repair_station|fuel|pharmacy)$"](${s},${w},${n},${e});node["shop"="bicycle"](${s},${w},${n},${e});node["tourism"="viewpoint"](${s},${w},${n},${e}););out body 300;`;
for(const [n,bb] of [['FR Annecy',[45.80,6.10,45.92,6.25]],['PT Sintra',[38.70,-9.42,38.80,-9.12]]]){
 for(const url of ['https://overpass-api.de/api/interpreter','https://overpass.openstreetmap.fr/api/interpreter','https://overpass.private.coffee/api/interpreter']){
  const t0=Date.now();try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':UA['User-Agent']},body:'data='+encodeURIComponent(q(...bb))});const tx=await r.text();let c='?';try{c=JSON.parse(tx).elements.length}catch{};console.log('overpass',n,url,r.status,c,Date.now()-t0,'ms')}catch(e){console.log('overpass',n,url,'EXC',e.message)}
 }
}
