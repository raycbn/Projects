(async () => {
  const D = window.PM_DATA, T = window.PM_THEME
  const C = T === 'dark'
    ? { base:'#101c18', land:'#122019', park:'#15291f', water:'#1c3a45', building:'#17261f', road:'#26372f', roadMain:'#31473d', roadCase:'#0c1512', boundary:'#2c3b34', label:'#93a69b', halo:'#101c18',
        hs:{ shadow:'#030806', highlight:'#2f453a', accent:'#0a1410', ex:0.55 }, casing:'#0b1411', kmBg:'#0e1714', kmLine:'#3a4b43', kmText:'#e3ebe6', start:'#c8e27c',
        slope:['#7fc79a','#c8e27c','#e9b06a','#e07a5f'], prof:'#e3ebe6' }
    : { base:'#eef2ec', land:'#e8eee6', park:'#d6e8d5', water:'#bcdde8', building:'#dfe4dd', road:'#ffffff', roadMain:'#ffffff', roadCase:'#d3dbd2', boundary:'#c3cdc5', label:'#56685f', halo:'#f4f7f2',
        hs:{ shadow:'#8fa697', highlight:'#ffffff', accent:'#c3d3c8', ex:0.5 }, casing:'#ffffff', kmBg:'#ffffff', kmLine:'#c9d4cc', kmText:'#0b1a13', start:'#0d3b2b',
        slope:['#2f9b6a','#93b83a','#d98a3a','#c9583f'], prof:'#0b1a13' }
  const style = await fetch('https://tiles.openfreemap.org/styles/liberty').then(r => r.json())
  for (const l of style.layers) {
    const id = l.id, p = (l.paint = l.paint || {})
    delete p['fill-pattern']
    if (l.type === 'background') p['background-color'] = C.base
    else if (l.type === 'fill-extrusion') l.layout = { ...(l.layout||{}), visibility:'none' }
    else if (/water/.test(id) && l.type === 'fill') { p['fill-color'] = C.water; p['fill-opacity'] = 1 }
    else if (/water/.test(id) && l.type === 'line') p['line-color'] = C.water
    else if (l.type === 'fill' && /building/.test(id)) { p['fill-color'] = C.building; delete p['fill-outline-color']; p['fill-opacity'] = 1 }
    else if (l.type === 'fill' && /wood|forest|park|grass|scrub|meadow|nature|landcover/.test(id)) { p['fill-color'] = C.park; p['fill-opacity'] = 1; delete p['fill-outline-color'] }
    else if (l.type === 'fill') { p['fill-color'] = C.land; delete p['fill-outline-color'] }
    else if (l.type === 'line' && /boundary/.test(id)) { p['line-color'] = C.boundary; p['line-opacity'] = 0.35 }
    else if (l.type === 'line' && /casing/.test(id)) p['line-color'] = C.roadCase
    else if (l.type === 'line' && /motorway|trunk|primary/.test(id)) p['line-color'] = C.roadMain
    else if (l.type === 'line') p['line-color'] = C.road
    else if (l.type === 'symbol') {
      if (/poi|transit|aeroway|housenumber|shield/.test(id)) { l.layout = { ...(l.layout||{}), visibility:'none' }; continue }
      p['text-color'] = C.label; p['text-halo-color'] = C.halo; p['text-halo-width'] = 1.2; delete p['icon-color']
    }
  }
  style.sources.pmdem = { type:'raster-dem', url:'https://tiles.mapterhorn.com/tilejson.json', tileSize:512, encoding:'terrarium' }
  const firstRoad = style.layers.findIndex(l => /road|highway|tunnel|bridge|street/.test(l.id) && l.type === 'line')
  style.layers.splice(firstRoad, 0, { id:'pm-hs', type:'hillshade', source:'pmdem', paint:{ 'hillshade-shadow-color':C.hs.shadow, 'hillshade-highlight-color':C.hs.highlight, 'hillshade-accent-color':C.hs.accent, 'hillshade-exaggeration':C.hs.ex } })
  const map = new maplibregl.Map({ container:'map', style, bounds:D.bounds, fitBoundsOptions:{ padding:{ top:112, bottom:56, left:34, right:74 } }, interactive:false, attributionControl:false, preserveDrawingBuffer:true })
  map.on('load', () => {
    const segs = { type:'FeatureCollection', features: D.segments.map(s => ({ type:'Feature', properties:{ col:C.slope[s.c], c:s.c }, geometry:{ type:'LineString', coordinates:s.coords } })) }
    const full = { type:'Feature', properties:{}, geometry:{ type:'LineString', coordinates:D.line } }
    map.addSource('pm-full', { type:'geojson', data:full })
    map.addSource('pm-segs', { type:'geojson', data:segs })
    map.addLayer({ id:'pm-casing', type:'line', source:'pm-full', layout:{ 'line-join':'round', 'line-cap':'round' }, paint:{ 'line-color':C.casing, 'line-width':10 } })
    map.addLayer({ id:'pm-route', type:'line', source:'pm-segs', layout:{ 'line-join':'round', 'line-cap':'round', 'line-sort-key':['get','c'] }, paint:{ 'line-color':['get','col'], 'line-width':5.5 } })
    map.addSource('pm-km', { type:'geojson', data:{ type:'FeatureCollection', features: D.kms.map(k => ({ type:'Feature', properties:{ t:String(k.km) }, geometry:{ type:'Point', coordinates:k.c } })) } })
    map.addLayer({ id:'pm-km-c', type:'circle', source:'pm-km', paint:{ 'circle-radius':10, 'circle-color':C.kmBg, 'circle-stroke-color':C.kmLine, 'circle-stroke-width':1 } })
    map.addLayer({ id:'pm-km-t', type:'symbol', source:'pm-km', layout:{ 'text-field':['get','t'], 'text-font':['Noto Sans Bold'], 'text-size':9, 'text-allow-overlap':true }, paint:{ 'text-color':C.kmText } })
    map.addSource('pm-pts', { type:'geojson', data:{ type:'FeatureCollection', features:[
      { type:'Feature', properties:{ k:'start' }, geometry:{ type:'Point', coordinates:D.line[0] } },
      { type:'Feature', properties:{ k:'top' }, geometry:{ type:'Point', coordinates:D.top } },
      { type:'Feature', properties:{ k:'me' }, geometry:{ type:'Point', coordinates:D.me } } ] } })
    map.addLayer({ id:'pm-pts', type:'circle', source:'pm-pts', paint:{
      'circle-radius':['match',['get','k'],'start',10,'me',7,6],
      'circle-color':['match',['get','k'],'start',C.kmBg,'me','#4d9bff',C.kmBg],
      'circle-stroke-color':['match',['get','k'],'start',C.start,'me',C.kmBg,C.slope[3]],
      'circle-stroke-width':3 } })
    map.addLayer({ id:'pm-me-halo', type:'circle', source:'pm-pts', filter:['==',['get','k'],'me'], paint:{ 'circle-radius':16, 'circle-color':'#4d9bff', 'circle-opacity':0.18 } }, 'pm-pts')
    map.once('idle', () => { window.__done = true })
  })
  // real profile into the sheet
  const svg = document.querySelector('svg[viewBox="0 0 358 66"]')
  if (svg) {
    const W = 358, H = 66, P = D.profile, n = P.length - 1
    const lo = Math.min(...P.map(p => p.h)), hi = Math.max(...P.map(p => p.h))
    const xy = P.map((p, i) => [p.d / D.km * W, H - 6 - (p.h - lo) / (hi - lo || 1) * (H - 22)])
    let areas = ''
    for (let i = 0; i < n; i++) { const [x1,y1] = xy[i], [x2,y2] = xy[i+1]; const c = P[i+1].c
      areas += `<path d="M${x1.toFixed(1)} ${H} L${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${x2.toFixed(1)} ${H}Z" fill="${C.slope[c]}" opacity="${c ? 0.9 : 0.4}"/>` }
    const line = xy.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')
    const cx = D.climb.x * W
    svg.innerHTML = areas + `<path d="${line}" stroke="${C.prof}" stroke-width="1.4" fill="none"/>` +
      `<g transform="translate(${Math.min(Math.max(cx,48),W-48).toFixed(1)} 2)"><rect x="-46" width="92" height="17" rx="8.5" fill="${C.slope[3]}"/><text y="12" text-anchor="middle" font-family="JetBrains Mono" font-size="10" font-weight="700" fill="${T==='dark'?'#0e1714':'#fff'}">${D.climb.label}</text></g>`
  }
})()
