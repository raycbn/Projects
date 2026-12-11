import json, sys
tpl=open('plantilla.html').read()
PERF={ # perfiles simplificados (viewBox 0 0 900 200)
 'angliru':"M0 185 L250 170 L420 150 L520 120 L600 95 L650 40 L700 20 L760 30 L900 12",
 'tourmalet':"M0 190 L150 165 L300 140 L450 112 L600 85 L750 55 L900 22",
 'envalira':"M0 190 L200 168 L380 150 L520 120 L640 90 L760 55 L900 30",
 'torre':"M0 188 L170 160 L330 128 L460 118 L560 92 L700 60 L820 42 L900 30",
 'linea':"M0 190 L120 175 L220 168 L300 150 L380 140 L470 118 L560 100 L640 86 L720 64 L820 40 L900 25",
 'caracoles':"M0 192 L840 176 L60 150 L840 124 L60 98 L840 72 L60 46 L900 20",
 'cortes':"M0 188 L160 170 L300 150 L420 128 L540 110 L650 88 L760 62 L900 40",
 'chimbo':"M0 190 L140 176 L280 160 L420 140 L540 116 L660 92 L780 60 L900 26",
 'acay':"M0 196 L120 186 L240 172 L360 160 L460 140 L560 118 L660 96 L760 66 L840 40 L900 8",
 'letras':"M0 195 L80 182 L160 176 L210 182 L300 160 L380 150 L430 158 L520 120 L600 105 L650 112 L740 72 L820 50 L900 18",
}
L={
'es':dict(lang='es',th='.',dec=',',stk='5 países · 5 puertos',h1='¿Cuál te da más miedo?',h2='El último no se acaba nunca…',
 e1='¿Y el puerto de <span class="mk">tu</span> país? 👇',e2='Míralo en pedalmap.es<br>(ya en 5 idiomas)',
 s=[('España','Angliru',23.5,1,' %','de rampa en la Cueña les Cabres','angliru'),
    ('Francia','Tourmalet',2115,0,' m','el puerto que más veces ha subido el Tour','tourmalet'),
    ('Andorra',"Port d'Envalira",2408,0,' m','el asfalto más alto de los Pirineos','envalira'),
    ('Portugal','Torre · Serra da Estrela',1993,0,' m','el techo de Portugal continental','torre'),
    ('Colombia','Alto de Letras',80,0,' km','subiendo desde Mariquita. Sí, ochenta.','letras')]),
'en':dict(lang='en',th=',',dec='.',stk='5 countries · 5 climbs',h1='Which one scares you most?',h2='The last one never ends…',
 e1="What's the climb in <span class=\"mk\">your</span> country? 👇",e2='Find it on pedalmap.es<br>(now in English too)',
 s=[('Spain','Angliru',23.5,1,'%','max gradient at the Cueña les Cabres','angliru'),
    ('France','Tourmalet',2115,0,' m',"the Tour de France's most-climbed pass",'tourmalet'),
    ('Andorra',"Port d'Envalira",2408,0,' m','the highest paved road in the Pyrenees','envalira'),
    ('Portugal','Torre · Serra da Estrela',1993,0,' m','the roof of mainland Portugal','torre'),
    ('Colombia','Alto de Letras',80,0,' km','of non-stop climbing from Mariquita. Yes, eighty.','letras')]),
'latam':dict(lang='es',th='.',dec=',',stk='5 países · 5 puertos de Latinoamérica',h1='¿Cuál te animas a subir?',h2='El último está más alto que el Mont Blanc…',
 e1='¿Cuál falta de <span class="mk">tu</span> país? 👇',e2='Planifícalo en pedalmap.es',
 s=[('Colombia','Alto de La Línea',3265,0,' m','el «Stelvio colombiano», en plena Cordillera Central','linea'),
    ('Chile','Los Caracoles',29,0,'','curvas de herradura seguidas, camino del túnel del Cristo Redentor','caracoles'),
    ('México','Paso de Cortés',3600,0,' m','y pico, entre el Popocatépetl y el Iztaccíhuatl','cortes'),
    ('Ecuador','Refugio del Chimborazo',4800,0,' m','y se llega por carretera. Sí, en bici también.','chimbo'),
    ('Argentina','Abra del Acay',4895,0,' m','el techo de la Ruta 40: más alto que el Mont Blanc','acay')]),
}
col=['var(--blue)','var(--coral)','var(--blue)','var(--coral)','var(--blue)']
for k,v in L.items():
    sc=[];data=[]
    for i,(pais,nom,val,dec,unit,que,per) in enumerate(v['s'],1):
        size=96 if len(nom)>16 else 118
        sc.append(f'''<div class="scene" id="s{i}"><div class="pais">{pais}</div><div class="nombre" style="font-size:{size}px">{nom}</div>
<div class="card"><div class="big" style="color:{col[i-1]}">0</div><div class="que">{que}</div>
<svg class="p" width="900" height="170" viewBox="0 0 900 200" preserveAspectRatio="none"><path d="{PERF[per]}" fill="none" stroke="{col[i-1]}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>''')
        data.append(dict(val=val,dec=dec,unit=unit,rot=(-1.5 if i%2 else 1.5),count=(1.6 if per in ('letras','acay') else 0.8)))
    h=(tpl.replace('__LANG__',v['lang']).replace('__STK0__',v['stk']).replace('__HOOK1__',v['h1']).replace('__HOOK2__',v['h2'])
        .replace('__END1__',v['e1']).replace('__END2__',v['e2']).replace('__SCENES__','\n'.join(sc))
        .replace('__DATA__',json.dumps(data)).replace('__TH__',v['th']).replace('__DEC__',v['dec']))
    open(f'reel_{k}.html','w').write(h)
print('ok')
