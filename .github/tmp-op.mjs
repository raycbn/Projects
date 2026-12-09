const UA='PedalMap/1.0 (+https://pedalmap.es; route POIs)';
const line=[[45.90,6.13],[45.87,6.16],[45.85,6.19],[45.80,6.23]];
const p=line.map(([a,b])=>a+','+b).join(',');
const q=`[out:json][timeout:25];(
nwr["amenity"~"^(cafe|restaurant|fast_food|pub|bar|biergarten|food_court)$"](around:1800,${p});
nwr["shop"~"^(bakery|bicycle)$"](around:2200,${p});
nwr["amenity"~"^(drinking_water|bicycle_rental|water_point)$"](around:2200,${p});
node["natural"~"^(peak|spring)$"](around:2500,${p});
node["tourism"="viewpoint"](around:2500,${p});
nwr["railway"~"^(station|halt)$"](around:1800,${p});
);out center tags 3000;`;
for (const url of ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass.openstreetmap.fr/api/interpreter']) {
  for (const mode of ['form','text']) {
  const t0=Date.now();
  try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':mode==='form'?'application/x-www-form-urlencoded':'text/plain','User-Agent':UA,Accept:'application/json'},body:mode==='form'?'data='+encodeURIComponent(q):q});const tx=await r.text();let c;try{c=JSON.parse(tx).elements.length}catch{c='noparse:'+tx.slice(0,80).replace(/\s+/g,' ')};console.log('OP',url,mode,r.status,c,Date.now()-t0+'ms')}catch(e){console.log('OP',url,mode,'EXC',e.message)}
  }
}
