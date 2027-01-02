"""«El puerto donde se pican los profesionales» (Coll de Rates, Alicante). PedalMap, puerto exprés, martes 5-ene-2027."""
import json,re
import pm;from pm import *;from gente import *
J=json.load(open('voz.json'));T=J['dur']+.05;S0=J['lines'];WD=J['words']
_n=lambda s:re.sub(r'[^a-z0-9áéíóúñ.]','',s.lower()).strip('.')
def wt(i,w,k=0): return [x[1] for x in WD if x[3]==i and _n(x[0]).startswith(w)][k]
CUT=[(0,0.)]+[(i,S0[i]-.06) for i in range(1,len(S0))]+[('0b',wt(0,'y')-.06),('2b',wt(2,'no')-.10),('3b',wt(3,'este')-.08),('4b',wt(4,'once')-.12),('5b',wt(5,'tardas')-.06),('6b',wt(6,'tú')-.08),('7b',wt(7,'opción')-.10),('8b',wt(8,'antes')-.06)]
CUT.sort(key=lambda q:q[1]);TS=[q[1] for q in CUT]+[T+.02];T0=lambda q:TS[[x[0] for x in CUT].index(q)]
I=lambda v:np.asarray(v,float)
# ------------------------------------------------------------------ reparto (personajes inventados, sin equipos reales)
P1=HRider(HH('clara','#C98A45','corto',(.16,.34,.20),seed=71),'#F58BA8','#FFFFFF','#2E7CF6');P2=HRider(HH('morena','#17100D','corto',(.18,.10,.05),seed=72),'#2E7CF6','#FFD23F','#FF6B4A');P3=HRider(HH('media','#2B1A12','corto',(.20,.11,.05),seed=73,stub=1),'#FFD23F','#FF6B4A','#3A3F4A')
hT=HH('media','#70747E','corto',(.20,.11,.05),glasses='#1E1E1E',beard=1,seed=74)                                     # tú
TU=HRider(hT,'#FF6B4A','#2E7CF6','#FFD23F');TP=Person(hT,top='#FF6B4A',legs='#1E1E26',kind='short',sleeve=.5,band='#FFFFFF',belly=1.1)
AM=HRider(HH('clara','#5A3420','corto',(.18,.32,.42),fem=1,seed=75),'#7CC4F2','#F58BA8','#FFFFFF')
ST_=Person(HH('clara','#D9823D','rizos',(.18,.32,.42),seed=76),top='#2E7CF6',legs='#35508A',sleeve=.5)             # el del Strava
PA=Person(P1.H,top='#F58BA8',legs='#1E1E26',kind='short',sleeve=.5,band='#FFFFFF')
# ------------------------------------------------------------------ montaña caliza, mar, almendros, palmeras
def _mk(H_,R,seed,nx=56,na=120,lean=.10):
    r=np.linspace(0,1,nx);a=np.linspace(0,2*np.pi,na);RR,A=np.meshgrid(r,a,indexing='ij');g=np.random.default_rng(seed).random(8)*6.28
    z=zf(H_,g,RR,A);x=RR*np.sin(A)*R+lean*z;y=-RR*np.cos(A)*R;q=z/H_
    c=mix(lin('#8CCDB0')[None,None],lin('#E3C79C')[None,None],sm(.42,.66,q+.06*np.sin(A*9+g[4]))[...,None]);c=mix(c,lin('#F4E9D6')[None,None],sm(.74,.90,q+.05*np.sin(A*13+g[5]))[...,None]);c=c*(1+.13*np.sin(A*11+RR*13+g[6]))[...,None]
    return np.stack([x,y,z],-1).reshape(-1,3),grid(nx,na,False),c.reshape(-1,3),(H_,R,g,lean)
def zf(H_,g,r,a): w=.07*np.sin(a*3+g[0])+.045*np.sin(a*5+g[1]+r*4)+.025*np.sin(a*9+g[2]-r*6)+.018*np.sin(a*17+g[3]+r*9);return H_*(1-r)**1.05*(1+w*np.sin(np.pi*np.clip(r*1.05,0,1))*1.6)
def zmt(M_,r,a): H_,R,g,l=M_[3];z=zf(H_,g,r,a);return np.stack([r*np.sin(a)*R+l*z,-r*np.cos(a)*R,z],-1)
MA=_mk(2.0,2.9,11);FO=[_mk(3.3,5.6,s) for s in(12,13,14)]
def via(M_,n=300):
    """la carretera de Rates: sube a media ladera, casi sin curvas"""
    s=np.linspace(0,1,n);a=np.interp(s,[0,.36,.46,1],[.95,-.85,-.95,.62]);a=np.convolve(np.r_[np.full(12,a[0]),a,np.full(12,a[-1])],np.ones(25)/25,'valid');r=.97-.60*s;P=zmt(M_,r,a);P[:,1]-=.035;P[:,2]+=.03;return P
RV=via(MA)
mont=lambda m,M_,pos,k=1.,yaw=0.:m.add((M_[0]*k)@rz(yaw).T+np.array(pos,float),M_[1],M_[2],0)
def mini(m,pos,yaw,k,col,pitch=0.): cc=MNc.copy();cc[pm._tm]=lin(col);m.add((MNp*k)@rx(pitch).T@rz(yaw).T+np.array(pos,float),MNt,cc,0)
def bandera(m,p,k=1.,t=0.,c=CO):
    p=np.array(p,float);tubeD(m,lambda v:v*k+p,np.array([[0,0,0],[0,0,1.]]),.025,lin(K),8,7);x=np.linspace(0,.55,9);V=np.stack([np.stack([x,.05*np.sin(x*9-t*7),np.full(9,z)-.03*x],1) for z in(.98,.62)]).reshape(-1,3);m.add(V*k+p,grid(2,9,False),lin(c),0)
ALM=[leaf(c,i+20) for i,c in enumerate(('#F7A9BD','#FFFFFF','#FBC6D6'))]
def almendro(m,x,y,k,j):
    tubeD(m,lambda v:v*k+np.array([x,y,0]),np.array([[0,0,0],[.04,0,.45],[-.02,0,.85]]),.065,lin('#7A5A4A'),8)
    for dx,dz,s in((0,1.35,.78),(.42,1.10,.55),(-.40,1.14,.58)): ALM[j%3].draw(m,np.eye(3),(x+dx*k,y+.1*dx,dz*k),(k*s,k*s,k*s))
def palmera(m,x,y,k,t,j=0):
    f=.15*np.sin(j*2.1);P=np.array([[0,0,0],[f*.5,0,1.1],[f,0,2.1]]);tubeD(m,lambda v:v*k+np.array([x,y,0]),spline(P,10),np.linspace(.11,.07,10)*k,lin('#B98A5E'),9);top=np.array([x+f*k,y,2.1*k])
    for i in range(9):
        q=i*2*np.pi/9+j;s=np.linspace(0,1,9);w=.16*np.sin(np.clip(s*.94+.05,0,1)*np.pi)**.7;r=s*1.05;z=.38*np.sin(s*2.3)-.55*s*s+.02*np.sin(t*2+i);d=np.array([np.cos(q),np.sin(q)]);n_=np.array([-d[1],d[0]]);L=[np.stack([d[0]*r+n_[0]*w*e,d[1]*r+n_[1]*w*e,z-.10*abs(e)],1) for e in(-1,0,1)];m.add(np.stack(L,1).reshape(-1,3)*k+top,grid(9,3,False),lin('#4FB58C')*(.85+.3*(i%2)),0)
def mar(m,y0=10.,t=0.,x0=-26,x1=26):
    m.add(np.array([[x0,y0,.03],[x1,y0,.03],[x1,29,.03],[x0,29,.03]]),[[0,1,2],[0,2,3]],lin('#5AB4EE'),0)
    for j in range(9): x=((j*5.3+t*.35)%24)-12;y=y0+1.+(j*2.7)%9;s=np.linspace(-1,1,9);tubeD(m,I,np.stack([x+s*.9,0*s+y,.06+.02*np.cos(s*4)],1),.045*np.sqrt(np.clip(1.02-s*s,0,1)),lin('#FFFFFF'),5)
def valle(m,bg,sc,road=True,side=0,fondo=(0,1,2),arb=12,x0=2.7):
    world(m,bg,sc,road,False)
    for j in fondo: x,y,k=((-7.,17,1.),(1.,22,1.2),(8.,17,.95))[j];mont(m,FO[j],(x,y,-.1),k,j*1.3)
    for j in range(arb):
        sd=side or (1 if j%2 else -1);y=(j*2.9+sc)%34.8-7;h=np.sin(j*12.9)*.5+.5
        if y>-1.: almendro(m,sd*(x0+2.2*h),y,.85+.4*(np.sin(j*7.7)*.5+.5),j)
    for j in range(16):   # quitamiedos de piedra seca
        sd=side or (1 if j%2 else -1);y=(j*1.05+sc)%16.8-4.
        if y>-2.4 and road: box(m,(sd*1.62,y,.14),(.26,.62,.28),lin(('#EBDCC2','#E0CDAE','#F4E9D6')[j%3]),0,rz(.08*np.sin(j*3)),.06)
def penon(m,pos,k=1.):
    """peñón de Ifach, muy simplificado"""
    nx,na=40,90;r=np.linspace(0,1,nx);a=np.linspace(0,2*np.pi,na);R,A=np.meshgrid(r,a,indexing='ij');x=R*np.sin(A);y=-R*np.cos(A);h=sm(1.0,.52,R*(1+.06*np.sin(A*5)+.04*np.sin(A*9+1)))*(1.35+.75*x-.9*np.maximum(x-.35,0)+.07*np.sin(x*11)+.05*np.sin(y*13+x*5));c=mix(lin('#E8C9A2')[None,None],lin('#F6E6CC')[None,None],sm(.5,1.5,h)[...,None]);c=c*(1+.14*np.sin(A*14+h*3))[...,None];c=mix(lin('#8CCDB0')[None,None],c,sm(.10,.34,h)[...,None])
    m.add(np.stack([x*1.5,y*1.1,h],-1).reshape(-1,3)*k+np.array(pos,float),grid(nx,na,False),c.reshape(-1,3),0)
def casa(m,p,w,d,h,c,cr):
    p=np.array(p,float);box(m,p+[0,0,h/2],(w,d,h),lin(c),0,b=.05);e=.07*w**.5 if w<1 else .14;H1=h+(.42 if w>1 else .12)
    V=np.array([[-w/2-e,-d/2-e,h-.04],[0,-d/2-e,H1],[w/2+e,-d/2-e,h-.04],[-w/2-e,d/2+e,h-.04],[0,d/2+e,H1],[w/2+e,d/2+e,h-.04]])+p;m.add(V[[0,1,4,3,1,2,5,4]],[[0,1,2],[0,2,3],[4,5,6],[4,6,7]],lin(cr),0);m.add(V[[0,1,2]]+[0,.13,0],[[0,1,2]],lin(c)*.95,0)
def crono(m,W,ang,c=CO):
    a=np.arange(49)*2*np.pi/48;m.add(W(SVe*np.array([.66,.12,.66])),STe,lin(c),7);f=np.r_[[[0,-.140,0]],np.stack([.53*np.sin(a),0*a-.118,.53*np.cos(a)],1)];m.add(W(f),np.stack([0*np.arange(48),1+np.arange(48),2+np.arange(48)],1),(.97,.97,.95),0)
    for j in range(12): q=j*np.pi/6;r0=.40 if j%3==0 else .44;tubeD(m,W,np.array([[r0*np.sin(q),-.145,r0*np.cos(q)],[.49*np.sin(q),-.145,.49*np.cos(q)]]),.015 if j%3==0 else .009,lin(K),6)
    tubeD(m,W,np.array([[0,-.16,0],[.38*np.sin(ang),-.16,.38*np.cos(ang)]]),.022,lin(BL),8,7);m.add(W(SV*.048+[0,-.16,0]),ST,lin(K),7);tubeD(m,W,np.array([[0,0,.62],[0,0,.82]]),.08,lin(K),12,7)
    for s in(1,-1): tubeD(m,W,np.array([[s*.44,0,.50],[s*.53,0,.60]]),.05,lin(K),10,7)
def bocata(m,W):
    for z,h in((-.055,.075),(.060,.095)): v=SVe*np.array([.34,.115,h]);v[:,2]=np.maximum(v[:,2],-.02) if z>0 else np.minimum(v[:,2],.02);m.add(W(v+[0,0,z]),STe,lin('#E0A458'),0)
    for j in range(7): x=-.25+.083*j;m.add(W(SVe*np.array([.065,.125,.022])@rx(.2*(-1)**j).T+[x,0,.0]),STe,lin(('#FF7B5C','#FFE08A','#7ED36B')[j%3]),0)
    for j in range(3): x=-.16+.16*j;tubeD(m,W,np.array([[x-.03,-.05,.146],[x+.03,.05,.146]]),.010,lin('#F7D8A4'),5)
def mesa(m,p,k=1.):
    p=np.array(p,float);W=lambda v:I(v)*k+p;m.add(W(SVe*np.array([.62,.62,.035])+[0,0,.74]),STe,lin('#FFFFFF'),7);tubeD(m,W,np.array([[0,0,.02],[0,0,.74]]),.045,lin('#9AA1AD'),10,7);m.add(W(SVe*np.array([.26,.26,.03])+[0,0,.03]),STe,lin('#9AA1AD'),7);return W
def taza(m,W,p):
    X=lambda v:W(I(v)+np.array(p));tubeD(m,X,np.array([[0,0,.01],[0,0,.07],[0,0,.15]]),np.array([.055,.085,.095]),lin('#FFFFFF'),22,7);b=np.linspace(0,2*np.pi,25);m.add(X(np.r_[[[0,0,.143]],np.stack([.090*np.cos(b),.090*np.sin(b),0*b+.143],1)]),np.stack([0*np.arange(24),1+np.arange(24),2+np.arange(24)],1),lin('#6B3F26'),0)
    h=np.linspace(-1.4,1.4,11);tubeD(m,X,np.stack([.085+.055*np.cos(h),0*h,.085+.045*np.sin(h)],1),.013,lin('#FFFFFF'),7,7);m.add(X(SVe*np.array([.15,.15,.012])),STe,lin(Y),7)
def bar(m,p,t):
    """restaurante inventado en lo alto: casa blanca, toldo de rayas y cartel"""
    p=np.array(p,float);casa(m,p,3.9,2.0,1.9,'#FFFFFF','#E8745A');y=-1.0
    for x in(-1.25,1.25): box(m,p+[x,y-.02,1.0],(.78,.08,.72),lin('#F0E0C8'),0,b=.02);box(m,p+[x,y-.05,1.0],(.64,.08,.58),lin('#5B9BD8'),7,b=.02)
    box(m,p+[0,y-.02,.72],(.74,.08,1.42),lin('#2E7CF6'),0,b=.03)
    for j in range(10): x=-1.8+.4*j;V=np.array([[x-.2,y-.02,1.72],[x+.2,y-.02,1.72],[x+.2,y-.80,1.42],[x-.2,y-.80,1.42],[x+.2,y-.80,1.28],[x-.2,y-.80,1.28]])+p;m.add(V,[[0,1,2],[0,2,3],[3,2,4],[3,4,5]],lin(CO if j%2 else '#FFFFFF'),0)
def caracol(m,p,t,k=1.):
    p=np.array(p,float);W=lambda v:(I(v)*k)@rz(0).T+p;st=1+.06*np.sin(t*5);P=np.array([[0,.34*st,.03],[0,.10,.05],[0,-.18,.06],[0,-.30*st,.16],[0,-.34*st,.24]]);tube(m,W(P),lambda q:k*(.022+.050*np.sin(np.clip(np.asarray(q)*.9+.08,0,1)*np.pi)**.6),CW(lin('#F6C98E')),0,k=12,seg=16);m.add(W(SV*np.array([.065,.075,.065])+[0,-.35*st,.27]),ST,lin('#F6C98E'),0)
    a=np.linspace(0,5.2*np.pi,90);r=.235*np.exp(-a*.145);tubeD(m,W,np.stack([0*a+.05*(1-np.exp(-a*.15)),.04+r*np.cos(a+.9),.28+r*np.sin(a+.9)],1),.105*np.exp(-a*.105),lin(CO),12,0);m.add(W(SVe*np.array([.085,.20,.20])+[0,.04,.28]),STe,lin('#FFB09E'),0)
    for s in(1,-1): q=np.array([s*.055,-.40*st+.02*np.sin(t*3+s),.43]);tubeD(m,W,np.array([[s*.03,-.36*st,.31],q]),.011,lin('#F6C98E'),6);m.add(W(SV*.034+q),ST,(.96,.96,.96),7);m.add(W(SV*.018+q+[0,-.026,0]),ST,lin(K),7)
def cartel(m,x,y,z,w,h,c=BL):
    for s in(-1,1): tubeD(m,I,np.array([[x+s*w*.32,y+.05,0],[x+s*w*.32,y+.05,z]]),.035,lin('#9AA1AD'),8,7)
    box(m,(x,y,z),(w,.07,h),lin('#FFFFFF'),7,b=.03);box(m,(x,y-.03,z),(w-.09,.06,h-.09),lin(c),7,b=.02)
# ------------------------------------------------------------------ perfil real de pedalmap.es (BRouter, datos OSM)
PF=np.array([[0,294],[131,283],[264,276],[407,273],[620,275],[721,280],[822,285],[930,291],[1070,296],[1206,300],[1317,304],[1429,308],[1536,313],[1638,318],[1747,324],[1868,330],[1994,346],[2098,362],[2210,368],[2338,369],[2438,377],[2559,396],[2683,415],[2793,423],[2906,429],[3025,435],[3131,441],[3255,450],[3377,454],[3482,456],[3587,463],[3702,468],[3803,479],[3943,487],[4177,504],[4358,518],[4481,527],[4583,533],[4690,544],[4792,548],[4905,555],[5014,559],[5123,565],[5237,571],[5357,576],[5461,581],[5586,588],[5692,589],[5793,592],[5902,602],[6005,604],[6118,615],[6255,624],[6370,629],[6475,635],[6548,635]],float)
def perfil(m,W,pr,w=2.5,h=1.25,cc=BL):
    n=130;km=np.linspace(0,6548,n)[:max(3,int(n*pr))];z=(np.interp(km,PF[:,0],PF[:,1])-215)/420*h;x=-w/2+km/6548*w;d=.34
    for y,c_ in((-d,1.),(d,.8)): m.add(W(np.stack([np.stack([x,0*x+y,z],1),np.stack([x,0*x+y,0*z],1)]).reshape(-1,3)),grid(2,len(x),False),lin(cc)*c_,0)
    m.add(W(np.stack([np.stack([x,0*x-d,z],1),np.stack([x,0*x+d,z],1)]).reshape(-1,3)),grid(2,len(x),False),lin('#6F7C92'),0);tubeD(m,W,np.stack([x,0*x-d,z],1),.018,lin('#FFFFFF'),6)
    m.add(W(np.array([[x[-1],-d,0],[x[-1],d,0],[x[-1],d,z[-1]],[x[-1],-d,z[-1]]])),[[0,1,2],[0,2,3]],lin(cc)*.7,0);return np.array([x[-1],0,z[-1]]),np.arctan2(z[-1]-z[max(0,len(z)-6)],x[-1]-x[max(0,len(x)-6)])
_mv={}
def movil(st):
    if st in _mv: return _mv[st]
    im=Image.new('RGBA',(700,1300),(0,0,0,0));d=ImageDraw.Draw(im);ft=lambda s,w=800,n='Nunito':font(n,s,w);d.rounded_rectangle([0,0,699,1299],60,fill=(250,250,248,255));d.rounded_rectangle([0,0,699,150],60,fill=H(BL)+(255,));d.rectangle([0,80,699,150],fill=H(BL)+(255,));d.text((350,80),'pedalmap.es',font=ft(56,800,'Baloo2'),fill='white',anchor='mm')
    d.text((46,215),'Coll de Rates',font=ft(76,800,'Baloo2'),fill=H(K),anchor='lm');d.text((46,290),'Alicante · desde Parcent',font=ft(42),fill=(107,107,112,255),anchor='lm')
    N=max(3,int(len(PF)*(.2+.4*st)));P=[(46+q/6548*608,800-(z-215)/420*400) for q,z in PF[:N]];d.polygon([(P[0][0],800)]+P+[(P[-1][0],800)],fill=H('#FFB09E')+(255,));d.line(P,fill=H(CO)+(255,),width=12,joint='curve');d.ellipse([P[-1][0]-17,P[-1][1]-17,P[-1][0]+17,P[-1][1]+17],fill=H(CO)+(255,),outline='white',width=5);d.line([(46,802),(654,802)],fill=H(K)+(255,),width=5)
    for j,(a,b,c) in enumerate((('6,5 km','de subida',C_['blue']),('5,8 %','de media','#FFD23F'),('+380 m','de desnivel',C_['mint']),('626 m','la cima',C_['pink']))):
        u,v=46+(j%2)*312,860+(j//2)*205;d.rounded_rectangle([u,v,u+296,v+185],28,fill=H(c)+(255,));d.text((u+148,v+72),a,font=ft(70,800,'Baloo2'),fill=H(K),anchor='mm');d.text((u+148,v+140),b,font=ft(38),fill=H(K),anchor='mm')
    _mv[st]=prem(im);return _mv[st]
FN=lambda t,s=56,c='#FFFFFF':stick(t,c,s)
NM=lambda l1,n,l2=None,c='#FFFFFF',nc=CO,s=150:rich([[(l1,None,None)],[(n,None,nc)]]+([[(l2,None,None)]] if l2 else []),box=c,border=6,shadow=12,rad=22,pad=(50,20),sizes=[54,s]+([50] if l2 else []),gap=1.06)
GA=lambda l:rich([[(l,None,'#FFFFFF' if l=='A' else K)]],size=150,box=BL if l=='A' else Y,border=7,shadow=10,rad=26,pad=(44,0),gap=1.05)
def scene(t,W,Hh):
    i=max(j for j in range(len(CUT)) if TS[j]<=t+1e-6);q=CUT[i][0];a=t-TS[i];d=TS[i+1]-TS[i];u=a/d;m=M();cr=t*6.;sc=t*5.;lab=[];pz=(1-min(spr(a,9,14),1.05))*.08;dof=5;ex=None
    pj=lambda c,p:[v*1080/W for v in proj(c,np.array(p,float).reshape(-1,3),W,Hh)]
    def C(bg,e,g,fv,foc,smr=3.,smc=None,**k):
        e=np.array(e,float);g=np.array(g,float);e=g+(e-g)*(1+pz);return cam(e,g,fv,W=W,H=Hh,smc=smc or tuple(g*[1,1,.6]),**{**day(C_[bg]),**MK,'smr':smr,'fogd':.011,**k}),foc
    L=lambda a_,x,y,s=1.,r=0.,al=1.:lab.append((a_,x,y,s,r,al));bl=1. if (t*.37)%1>.965 else 0.;bl2=1. if (t*.31+.4)%1>.965 else 0.;puff=.5+.5*np.sin(t*9);at=lambda l,w,k=0:t-wt(l,w,k)
    def pique(sc_,adel=0.):   # los tres profesionales, codo con codo
        P2.place(m,(.0,-.70+.12*np.sin(t*2.3),0),0,1,cr*1.5,t,hy=.62*np.sin(t*2.6),hp=.06,lean=.5,mouth=.35+.3*puff,brow=1.,browh=-.1,smile=.1,bob=2.,sweat=1.1,lid=bl)
        P1.place(m,(-.80,.30+.16*np.sin(t*2.3+2),0),.0,1,cr*1.45+1,t,hy=.62,hp=.04,lean=.45,mouth=.25,brow=1.1,smile=.9,bob=2.,gaze=(.28,0),lid=.15)
        P3.place(m,(.82,.42+.16*np.sin(t*2.3+4),0),.0,1,cr*1.55+2,t,hy=-.62,hp=.04,lean=.45,mouth=.5,brow=1.1,smile=-.3,bob=2.,sweat=.9,gaze=(-.28,0),lid=bl2)
    TIT=lambda:title(['El puerto donde'],['se pican',('los PROS',CO,'#FFFFFF')],size=112)
    if q==0 or (q==10 and at(10,'ya')>-.05):
        valle(m,'blue',sc*1.5,fondo=(0,2));mont(m,MA,(.2,10.,-.05),2.0);W_=lambda v:I(v)*2.0+[.2,10.,-.05];tubeD(m,W_,RV-[0,.01,-.01],.062,lin('#FFFFFF'),6);tubeD(m,W_,RV-[0,.03,-.03],.050,lin('#8794A8'),8,0);pique(sc);streaks(m,t,16,((-1.8,-1,.3),(1.8,6,2.2)),lin('#FFFFFF')*1.2,15,1.2)
        uu=u if q==0 else 0;c,fo=C('blue',(-1.25+.35*uu,-5.5+.5*uu,1.10),(.02,0,1.50),36,5.0,roll=.05);dof=1.
        if q==0: L(TIT(),540,305,min(1,.85+.15*spr(a+.12)))
        else: L(TIT(),540,305,.85+.15*spr(at(10,'ya')+.1))
    elif q=='0b':
        world(m,'pink',0,False,False);R=rz(-.16+.25*u);box(m,(0,0,-.05),(2.75,.95,.12),lin('#E9B872'),0,R,.03);Wp=lambda v:I(v)@R.T;perfil(m,Wp,1.);z=mix(.25,.80,u);km=z*6548;mini(m,Wp(np.array([[-1.25+z*2.5,-.05,(np.interp(km,PF[:,0],PF[:,1])-215)/420*1.25+.0]]))[0],np.pi/2-.16+.25*u,.42,CO,-.28);bandera(m,Wp(np.array([[1.16,.2,1.25]]))[0],.7,t)
        c,fo=C('pink',(.1,-5.8+.3*u,2.0),(.02,0,1.02),31,5.8,3.5);dof=0;L(title([('NI es duro',Y)],size=170),540,330,spr(a+.05),-.03)
    elif q==1:
        world(m,'mint',0,False,False);R=rz(.45-.28*u);Wm=lambda v:I(v)@R.T;box(m,(0,0,-.10),(5.3,5.3,.20),lin('#E9B872'),0,R,.06);box(m,Wm(np.array([[1.95,0,.02]]))[0],(1.35,5.2,.06),lin('#5AB4EE'),7,R,.02);mont(m,MA,Wm(np.array([[-.55,.25,.0]]))[0],.86,0) if 0 else m.add(Wm(MA[0]*.80+[-.45,.25,0]),MA[1],MA[2],0)
        W_=lambda v:Wm(I(v)*.80+[-.45,.25,0]);pr=np.clip((a+.25)/(d*1.0),.05,1);N=max(3,int(len(RV)*pr));tubeD(m,W_,RV,.048,lin('#FFFFFF'),6);tubeD(m,W_,RV[:N]-[0,.02,-.015],.050,lin(CO),8,7);e=RV[N-1];dr=RV[N-1]-RV[max(0,N-6)];mini(m,W_(e[None]+[0,-.05,.03])[0],np.arctan2(dr[0],-dr[1])*.9+.45-.28*u,.30,BL);bandera(m,W_(RV[-1][None])[0],.75,t)
        for j,(x,y) in enumerate(((-2.0,-1.9),(.2,-2.2),(-1.35,-2.3),(.95,-1.9),(.9,2.0))): p_=Wm(np.array([[x,y,0]]))[0];almendro(m,p_[0],p_[1],.34,j)
        for j,(x,y) in enumerate(((-.62,-2.30),(-.10,-2.18),(-.36,-1.84))): casa(m,Wm(np.array([[x,y,0]]))[0],.34,.34,.26,'#FFFFFF','#E8745A')
        c,fo=C('mint',(.2,-9.2+.3*u,4.6),(.0,0,.62),33,9.,5.);dof=0;L(title([('Coll de Rates',BL,'#FFFFFF')],size=138),540,270,spr(a+.06));L(FN('Alicante',68),540,440,spr(at(1,'alicante')+.12),-.03)
    elif q in(2,'2b'):
        t0=T0(2);tt=t-t0;D=T0(3)-t0;v=tt/D;world(m,'cream',0,False,False);R=rz(-.34+.30*v);Wp=lambda x:I(x)@R.T;pr=np.clip((tt+.25)/(wt(2,'no')-t0+.1),.06,1);box(m,(0,0,-.05),(2.75,1.0,.12),lin('#E9B872'),0,R,.03);e,sl=perfil(m,Wp,pr,cc=CO);mini(m,Wp(np.array([[min(e[0],1.1),-.06,e[2]+.0]]))[0],np.pi/2-.34+.30*v,.33,BL,-sl*.8 if q==2 else -.1)
        if pr>.97: bandera(m,Wp(np.array([[1.20,.24,1.25]]))[0],.55,t)
        g=sm(0,1,v);c,fo=C('cream',(.3-.2*g,-6.1+.5*g,2.1),(.05,0,.98),30,6.1,3.5);dof=0
        if q==2: L(rich([[('6,5 km',None,CO)],[('de subida',None,None)]],sizes=[240,84],gap=.96),540,300,spr(a+.05))
        else: L(rich([[('5,8 %',None,BL)],[('de media',None,None)]],sizes=[250,84],gap=.96),540,300,spr(at(2,'seis')+.30) if 0 else spr(a+.03))
        p=pj(c,Wp(np.array([[-1.1,-.35,-.14],[1.1,-.35,-.14]])));L(FN('Parcent',46),p[0][0]+20,p[1][0]+62,spr(tt-.1));L(FN('626 m',46),p[0][1]-20,p[1][1]+62,spr(tt-D*.42))
    elif q==3:
        world(m,'blue',0,False,False);mar(m,2.6,t);V=np.array([[-12,1.5,.012],[12,1.5,.012],[12,2.75,.035],[-12,2.75,.035]]);m.add(V,[[0,1,2],[0,2,3]],lin('#F7E3B0'),0);V=np.array([[-12,-1.15,.010],[12,-1.15,.010],[12,.95,.010],[-12,.95,.010]]);m.add(V,[[0,1,2],[0,2,3]],lin('#8794A8'),0)
        for yy in(-1.03,.83): m.add(np.array([[-12,yy,.02],[12,yy,.02],[12,yy+.07,.02],[-12,yy+.07,.02]]),[[0,1,2],[0,2,3]],(.95,.95,.95),0)
        penon(m,(.75,10.5,0),2.35);[palmera(m,x,1.9+.25*(j%2),1.15+.1*(j%3),t,j) for j,x in enumerate((-3.6,-1.9,2.15,3.7))]
        for j,(R_,yy) in enumerate(((P2,-.45),(P1,.10),(P3,-.35),)): x=-1.68+j*1.55+(a-1.2)*.75;R_.place(m,(x,yy,0),np.pi/2,.92,cr*.9+j,t,hy=-.75 if j!=1 else -.55,smile=1.5,mouth=.25,browh=.4,bob=1,lid=bl if j%2 else bl2,wave=sm(.3,.6,a) if j==2 and 0 else 0.)
        c,fo=C('blue',(.15-.3*u,-7.4+.3*u,1.9),(.05,0,1.52),38,7.1,4.);dof=1.;L(title(['Su invierno:'],[('Calpe',BL,'#FFFFFF')],size=132),540,300,spr(a+.05))
    elif q=='3b':
        valle(m,'mint',-sc,fondo=(),arb=12);mont(m,MA,(.25,9.5,-.05),1.9);W_=lambda v:I(v)*1.9+[.25,9.5,-.05];tubeD(m,W_,RV-[0,.01,-.01],.062,lin('#FFFFFF'),6);tubeD(m,W_,RV-[0,.03,-.03],.050,lin(CO),8,7);bandera(m,W_(RV[-1:])[0],1.2,t)
        P2.place(m,(-.50,.25,0),np.pi,1,cr,t,bob=1,lean=.2);P3.place(m,(.52,.9,0),np.pi,1,cr+1,t,bob=1,lean=.2,wave=0);c,fo=C('mint',(.55-.35*u,-4.9+.5*u,1.95),(.05,2.,1.62),42,5.2);dof=.8;L(title(['Y este,'],[('al lado',Y)],size=132),540,300,spr(a+.05))
    elif q==4:
        world(m,'pink',0,False,False);mont(m,MA,(0,0,-.03),1.);N=max(4,int(len(RV)*np.clip((a+.15)/d*.92,.05,1)));tubeD(m,I,RV,.045,lin('#FFFFFF'),6);tubeD(m,I,RV[:N]-[0,.02,-.015],.055,lin(CO),8,7);e=RV[N-1];dr=RV[N-1]-RV[max(0,N-6)];mini(m,e+[0,-.10,.02],np.arctan2(dr[0],-dr[1]),.42,BL)
        for j in range(5): k=max(0,N-8-j*7);p=RV[k]+[0,-.14,.10+.05*j];m.add(SV*(.075-.011*j)*(1+.2*np.sin(t*20+j))+p,ST,(1.,1.,1.),0)
        c,fo=C('pink',(-.5+.5*u,-7.9+.5*u,2.7),(-.12,0,1.28),36.5,7.9,4.5);dof=0;L(title([('Pogačar',CO,'#FFFFFF')],size=170),540,265,spr(at(4,'pog')+.25) if at(4,'pog')>-.25 else 0);L(FN('diciembre de 2026',60),540,440 if at(4,'pog')>-.25 else 300,spr(a+.02),-.02)
    elif q=='4b':
        world(m,'blue',0,False,False);k=min(1.04,spr(a+.10,8,12));Rw=rz(-.25+.18*u+.05*np.sin(t*3));z=sm(0,1.15,a);crono(m,lambda v:(I(v)*k*1.32)@Rw.T+np.array([0,0,1.22]),2*np.pi*(z*3+(53/60)*z));streaks(m,t,20,((-1.6,-.5,.2),(1.6,3,2.3)),lin('#5AA2F8'),12,1.2,.014,.3);c,fo=C('blue',(.1,-5.6+.25*u,1.55),(0,0,1.42),31,5.5)
        s_=int(round(713*min(1,z)));L(rich([[(f'{s_//60}:{s_%60:02d}',None,CO)]],size=300),540,265,.9+.1*spr(a+.1));L(FN('a 32 km/h de media',60),540,445,spr(a-1.25),-.02)
    elif q==5:
        valle(m,'cream',sc*.30,side=1,fondo=(1,),arb=14,x0=2.5);TU.place(m,(.05,0,0),0,1,cr*.42,t,hy=-.42,hp=.14,hr=.10*np.sin(t*3.2),lean=.35,mouth=.55+.4*puff,puff=puff,brow=1.,browh=.4,smile=-.4,sweat=1.6,lid=max(bl,.2),bob=2.4,gaze=(-.15,-.2));caracol(m,(-.92,-.75-.10*a,0),t,1.15);c,fo=C('cream',(-3.0+.25*u,-4.5+.2*u,1.35),(-.12,0,1.12),38,5.2,roll=-.09);dof=1.5;L(title(['Tú,'],['a',('15 km/h',BL,'#FFFFFF')],size=136),540,300,spr(a+.05))
    elif q=='5b':
        world(m,'pink',0,False,False);k=1.62/26;t0=T0(5);g1=min(1.03,spr(a+.14,7,10));g2=min(1.03,spr(a+.02,6,9));h1,h2=11.88*k*g1,26*k*g2
        for x,h,cc in((-.62,h1,CO),(.62,h2,BL)): h=max(h,.06);box(m,(x,0,h/2),(.86,.86,h),lin(cc),7,b=.07)
        Rk=rz(.12*np.sin(t*3));crono(m,lambda v:(I(v)*.50)@Rk.T+np.array([-.62,0,h1+.34]),2*np.pi*53/60);TU.place(m,(.62,.05,h2),-.18,.50,cr*.4,t,hy=.25,hp=.2,mouth=.5+.4*puff,brow=.9,browh=.5,smile=-.3,sweat=1.6,bob=1,lid=bl,gaze=(.2,-.2));c,fo=C('pink',(.35-.3*u,-8.1,2.3),(0,0,1.32),22.5,8.1);p=pj(c,((-.62,-.46,.20),(.62,-.46,.20),(-.62,-.46,.50),(.62,-.46,.95)))
        L(rich([[('11:53',None,'#FFFFFF')]],size=84),p[0][2],p[1][2],spr(a-.05));L(rich([[('26 min',None,'#FFFFFF')]],size=84),p[0][3],p[1][3],spr(at(5,'veint')+.1) if at(5,'veint')>-.1 else 0);L(rich([[('tú',None,'#FFFFFF')]],size=84),p[0][1],p[1][1],spr(a-.1));L(title(['Más del'],[('doble',BL,'#FFFFFF')],size=132),540,265,spr(a+.05))
    elif q=='6b' or q==6:
        world(m,'mint' if q==6 else 'cream',0,False,False);b=q=='6b'
        if not b:
            mar(m,9.,t);bar(m,(-.15,3.0,0),t);[almendro(m,x,2.9,1.1,j) for j,x in enumerate((-3.1,2.9))];W1=mesa(m,(-.72,.55,0),.95);taza(m,W1,(.20,-.10,.79));W2=mesa(m,(.98,.25,0),.95);taza(m,W2,(-.2,-.12,.79));kb=min(1.05,spr(a-.05,8,12));bocata(m,lambda v:(I(v)*.95*kb)@rz(.35).T+[.95,.05,.86])
            e_=.06*np.sin(t*6);TP.place(m,(.10,.55,.05*abs(np.sin(t*6))),-.05,1.02,lh=(.42,-.12,1.42+e_),rh=(-.42,-.12,1.42-e_),hdl=(.3,-.1,1),hdr=(-.3,-.1,1),cl=.1,cr=.1,hy=.35*np.sin(t*2.2),smile=1.9,mouth=.6,browh=.9,lid=bl,bob=0)
            bike(m,lambda v:I(v)@(rz(1.25)).T+[-1.25,1.75,0],.5,0,lin(Y));c,fo=C('mint',(.9-.55*u,-5.3+.35*u,1.75),(.05,1.,1.30),38,5.6,4.);dof=1.;L(title(['Arriba hay'],[('restaurante',CO,'#FFFFFF')],size=126),540,300,spr(a+.05))
        else:
            mar(m,11.,t);mont(m,FO[0],(-7.,15,-.1),.8,.6);V=np.array([[-12,1.35,.012],[12,1.35,.012],[12,3.3,.012],[-12,3.3,.012]]);m.add(V,[[0,1,2],[0,2,3]],lin('#8794A8'),0);x=-4.+a*6.2;P2.place(m,(x,2.3,0),np.pi/2,1,cr*1.6,t,lean=.5,hy=-.1,brow=1.,mouth=.4,sweat=1.,bob=2);streaks(m,t,0,((-1,0,0),(1,1,1)),(1,1,1))
            Wb=mesa(m,(.72,-.05,0),1.);taza(m,Wb,(.10,-.10,.79));by=.10+.05*np.sin(t*5);TP.place(m,(-.28,0,0),.12,1.12,lh=(.17,-.44,1.13+.3*by),rh=(-.15,-.44,1.11+.3*by),hdl=(-.5,-.5,.6),hdr=(.5,-.5,.6),cl=.9,cr=.9,hy=.05,hp=.10,hr=.06*np.sin(t*4),smile=1.8,mouth=.55*(np.sin(t*9)>0)+.1,lid=.35,puff=.8,browh=.5,gaze=(.0,-.2));bocata(m,lambda v:(I(v)*.78)@rz(.12).T+[-.21,-.56,1.27+.34*by])
            c,fo=C('cream',(.35-.3*u,-5.1+.2*u,1.55),(.05,0,1.28),35,5.);dof=1.;L(title(['Y tú'],[('SÍ paras',Y)],size=140),540,290,spr(a+.05))
    elif q==7:
        valle(m,'blue',sc*.6,fondo=(0,2));TU.place(m,(0,-.2,0),0,1,cr*.6,t,hy=.16*np.sin(t*3),smile=1.3,mouth=.35,browh=1.,lid=bl,bob=1);c,fo=C('blue',(.8-.3*u,-4.0,1.5),(0,0,1.50),37,3.9);L(title(['¿A qué'],[('subes?',BL,'#FFFFFF')],size=150),540,300,spr(a+.05))
    elif q=='7b':
        world(m,'mint',0,False,False);b=at(7,'opción',1);ja=.14*abs(np.sin(np.clip(a-.05,0,.45)/.45*np.pi));jb=.14*abs(np.sin(np.clip(b,0,.45)/.45*np.pi))
        PA.place(m,(-.66,0,ja),.10,1.08,hy=.1,smile=1.2,mouth=.4,brow=.7,lid=bl,lh=(.28,-.12,.74),rh=(-.27,-.30,1.10),hdr=(0,-.5,1),cr=1.1);Rw=rz(.10);crono(m,lambda v:(I(v)*.34)@Rw.T+np.array([-.66,0,ja])+Rw@np.array([-.27,-.44,1.28])*1.08,t*4)
        TP.place(m,(.66,0,jb),-.10,1.08,hy=-.05,smile=1.8,mouth=.5 if b>0 else .1,browh=.5,lid=bl2,lh=(.26,-.34,1.10),rh=(-.28,-.1,.74),hdl=(0,-.5,1),cl=1.1)
        kb=min(1.05,spr(b+.15,8,12)) if b>-.15 else 0
        if kb>.03: bocata(m,lambda v:(I(v)*.85*kb)@rz(.15).T+np.array([.66,0,jb])+rz(-.10)@np.array([.24,-.46,1.27])*1.08)
        c,fo=C('mint',(0,-6.5+.15*u,1.7),(0,0,1.26),30,6.4);L(title(['¿A qué subes?'],size=96),540,185,1.);L(GA('A'),285,385,spr(a+.02),-.06);L(GA('B'),795,385,spr(b+.08) if b>-.08 else 0,.06);L(FN('a por tiempo',60),285,1470,spr(a-.15),.02);L(FN('al almuerzo',60),795,1470,spr(b-.15),-.02)
    elif q in(8,'8b'):
        t0=T0(8);tt=t-t0;world(m,'pink',0,False,False);R=rz(.16*np.sin(tt*1.5)-.05)@rx(-.12);o=np.array([0,0,1.28-.6*(1-min(1,spr(tt+.08)))]);box(m,o,(1.20,.10,2.24),(.02,.02,.025),7,R,.05);RR=rz(.1)@ry(-.30);hT.draw(m,lambda v:I(v)@RR.T*1.05+np.array([.46,.42,1.95+.58*min(1.05,spr(tt-.25,6,10))]),RR,lid=max(bl,.1),smile=1.5,mouth=.25,browh=.6,gaze=(-.25,-.3))
        zq=sm(0,.5,a) if q=='8b' else 0;c,fo=C('pink',(0,-6.15+.3*zq,1.6),(0,0,1.52-.03*zq),23.5,6.);Q=np.array([[-.56,-.056,1.06],[.56,-.056,1.06],[.56,-.056,-1.06],[-.56,-.056,-1.06]])@R.T+o;p=proj(c,Q,W,Hh);ex=(movil(0 if tt<.45 else 1 if tt<.9 else 2),np.stack([p[0],p[1]],1));L(title(['El perfil,'],['en',('pedalmap.es',BL,'#FFFFFF')],size=96) if q==8 else title(['Luego dime:'],[('A',BL,'#FFFFFF'),'o',('B',Y)],size=104),540,185,spr(a+.03))
    elif q==9:
        world(m,'blue',0,False,False);f=.5+.5*np.sin(t*4.4);ST_.place(m,(0,0,0),.0,1.16,lh=(.24,-.40,1.14),rh=(-.26,-.36,1.08),hdl=(-.1,-.35,1),hdr=(.15,-.35,1),cl=1.1,cr=1.1,hy=.30*np.sign(np.sin(t*4.4))*min(1,abs(np.sin(t*4.4))*3),hp=.16,smile=1.2,mouth=.35,browh=1.,lid=bl,gaze=(.25*np.sign(np.sin(t*4.4)),-.35))
        for s,x,z,cc in((1,.27,1.30,CO),(-1,-.29,1.24,Y)): box(m,np.array([x,-.47,z])*1.16,(.24,.035,.42),(.02,.02,.025),7,rz(-.25*s)@rx(.25),.02);box(m,np.array([x,-.452,z])*1.16,(.20,.03,.37),lin(cc),0,rz(-.25*s)@rx(.25),.015,(.12,.10,.06,0))
        for j in range(6):   # coronas que flotan
            y=(t*.45+j/6)%1;an=j*2.4;p=np.array([(.78+.18*np.sin(an))*(1 if j%2 else -1),.25,.45+2.0*y]);k=.16*np.sin(np.pi*np.clip(y,.02,.98))**.5;b_=np.arange(41)*2*np.pi/40;zc=np.where(np.arange(41)%8<4,np.arange(41)%8,8-np.arange(41)%8)/4.;Rk=rz(t*1.5+j);Vv=np.stack([np.stack([np.cos(b_),np.sin(b_),0*b_-.35],1),np.stack([np.cos(b_)*1.12,np.sin(b_)*1.12,.15+.75*zc],1)]).reshape(-1,3)*k;m.add(Vv@Rk.T+p,grid(2,41,False),lin('#FFC21A'),7,None,(.25,.17,.02,0))
        c,fo=C('blue',(.3-.3*u,-5.3+.25*u,1.65),(0,0,1.40),33,5.2);dof=2;L(title(['Mándaselo al del'],[('Strava',CO,'#FFFFFF')],size=112),540,250,spr(a+.05))
    elif q==10:
        valle(m,'cream',sc*.55,fondo=(1,));z=at(10,'uno');TU.place(m,(.62,.1,0),0,1,cr*.6,t,hy=.35 if z<.15 else .55,hp=.05,mouth=.5+.3*puff,browh=1.,brow=.2,sweat=1.2,lid=bl,bob=1,smile=.1,gaze=(.3,0));AM.place(m,(-.72,.75,0),0,1,cr*.6+1,t,hy=-.35,mouth=.4,browh=1.,smile=.6,lid=bl2,bob=1,gaze=(-.3,0));y=4.8-max(0,a)*6.0
        if y>-3.6: P2.place(m,(-.04,y,0),0,1,cr*2.,t,hy=0,lean=.5,hp=.10,brow=1.,mouth=.3,smile=1.,bob=2)
        streaks(m,t,18,((-.5,-2,.3),(.5,5,1.9)),lin('#5AA2F8'),16,1.3,.014,.3,7);c,fo=C('cream',(1.5-.4*u,-5.6,1.7),(-.03,0,1.36),38,5.5,roll=-.05);dof=1.;L(title(['Si os pasa uno'],[('volando…',BL,'#FFFFFF')],size=120),540,300,spr(a+.05))
    return m,c,fo,dof,lab,ex
KEY={'profesionales','duro','rates','alicante','kilómetros','medio','seis','ciento','calpe','mano','pogačar','once','minutos','cincuenta','tres','segundos','quince','veintiséis','restaurante','parar','tiempo','almuerzo','pedalmap.es','mándaselo','strava','volando'}
_st=lambda w:w.lower().strip('¿?.,:')
GR=subs([(w[0],w[1],w[2]) for w in WD],brk={round(x,3) for x in S0}|{wt(7,'opción'),wt(7,'opción',1),wt(6,'y'),wt(0,'y')})
def frame(t,W=1080,Hh=1920):
    m,c,fo,dof,lab,ex=scene(t,W,Hh);o,z=render(m,c,W,Hh);im=post(o,z,fo,dof*1.7,int(t*30),sat=1.06).copy()
    if ex: quad(im,ex[0],ex[1])
    for l in lab: place(im,*l)
    for g,s,e in GR:
        if s<=t<e: a=rich([[(w[0],Y if _st(w[0]) in KEY or w[0].strip('¿') in('A,','B,') else None,None) for w in g]],fn='Nunito',size=64,w=900,box='#FFFFFF',border=6,shadow=8,rad=16,pad=(28,8),hlpad=(8,-4),hlr=8,gap=1.25);place(im,a,540,1632,min(1.03,.9+.1*spr(t-s+.02,10,20)))
    place(im,WM,540,1785);return im
