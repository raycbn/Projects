"""«La carretera más alta de Europa está en Granada» (Pico Veleta). PedalMap, 3-ene-2027. Un plano por frase; las largas, dos."""
import json,re
import pm;from pm import *;from gente import *
J=json.load(open('voz.json'));T=J['dur']+.05;S0=J['lines'];WD=J['words']
_n=lambda s:re.sub(r'[^a-z0-9áéíóúñ.]','',s.lower()).strip('.')
def wt(i,w,k=0): return [x[1] for x in WD if x[3]==i and _n(x[0]).startswith(w)][k]
CUT=[(0,0.)]+[(i,S0[i]-.06) for i in range(1,len(S0))]+[('1b',wt(1,'hay')-.12),('4b',wt(4,'se')-.05),('7b',wt(7,'treinta')-.08),('10b',wt(10,'apúntatelo')-.06),('11b',wt(11,'dos')-.10),('12b',wt(12,'treinta')-.06),('14b',wt(14,'a')-.08)]
CUT.sort(key=lambda q:q[1]);TS=[q[1] for q in CUT]+[T+.02]
# ------------------------------------------------------------------ reparto (personajes inventados)
LU=HRider(HH('media','#2A1710','largo',(.20,.10,.05),fem=1,seed=21,n=6500),'#FF6B4A','#FFFFFF','#2E7CF6')          # protagonista
HL=LU.H;_V,_t,_c,(_a,_b,_d,_G)=HL.P[0];_r=_a.reshape(-1,3,3)[:,0];_k=(_r[:,2]<.10)&~((_r[:,1]<.02)&(_r[:,2]<-.16))&~((_r[:,2]<-.26)&(np.abs(_r[:,0])<.27)&(_r[:,1]<.20));_q=(_V[:,2]<.17)&~((_V[:,1]<.02)&(_V[:,2]<-.20))&~((_V[:,2]<-.30)&(np.abs(_V[:,0])<.26)&(_V[:,1]<.20))   # melena sin pelo por encima del casco
class _Casco:
    def __init__(s,h): s.__dict__.update(h.__dict__);s.P=[(_V,_t[_q[_t].all(1)],_c,(_a.reshape(-1,3,3)[_k].reshape(-1,3),np.arange(_k.sum()*3).reshape(-1,3).astype(np.int32),_d.reshape(-1,3,3)[_k].reshape(-1,3),_G.reshape(-1,3,3)[_k].reshape(-1,3)))]
    draw=HH.draw
LU.H=_Casco(HL)
LP=Person(HL,top='#FF6B4A',legs='#35508A',sleeve=1.,shoes='#FFFFFF')
AB=Person(HH('clara','#B9BCC2','corto',(.18,.32,.42),glasses='#1E1E1E',beard=1,old=1,seed=31),top='#2E7CF6',legs='#4A4F5E',sleeve=1.,belly=.6)   # el de los vuelos
CO_=Person(HH('morena','#1A1210','rizos',(.20,.10,.05),seed=41),top='#FFD23F',legs='#35508A',sleeve=.5)           # el del coche
# ------------------------------------------------------------------ montañas
def _mk(H_,R,seed,snow,nx=56,na=110,lean=.16):
    r=np.linspace(0,1,nx);a=np.linspace(0,2*np.pi,na);RR,A=np.meshgrid(r,a,indexing='ij');g=np.random.default_rng(seed).random(8)*6.28
    w=.06*np.sin(A*3+g[0])+.035*np.sin(A*5+g[1]+RR*4)+.022*np.sin(A*9+g[2]-RR*6)+.018*np.sin(A*17+g[3]+RR*9)
    z=H_*(1-RR)**1.18*(1+w*np.sin(np.pi*np.clip(RR*1.05,0,1))*1.5);x=RR*np.sin(A)*R+lean*z;y=-RR*np.cos(A)*R
    q=z/H_;lim=snow+.10*np.sin(A*7+g[4])+.05*np.sin(A*13+g[5]);s=sm(lim-.03,lim+.03,q)
    c=mix(lin('#C98F5E')[None,None],lin('#9A7A78')[None,None],sm(.15,.55,q)[...,None]);c=c*(1+.18*np.sin(A*11+RR*13+g[6]))[...,None];c=mix(c,lin('#FFFFFF')[None,None]*.97,s[...,None])
    return np.stack([x,y,z],-1).reshape(-1,3),grid(nx,na,False),c.reshape(-1,3),(H_,R,g,lean)
VE=_mk(2.6,2.5,4,.66);VN=_mk(2.6,2.5,4,.10);FO=[_mk(4.2,5.2,s,.62) for s in(7,8,9)]
def zmt(M_,r,a): H_,R,g,l=M_[3];w=.06*np.sin(a*3+g[0])+.035*np.sin(a*5+g[1]+r*4)+.022*np.sin(a*9+g[2]-r*6)+.018*np.sin(a*17+g[3]+r*9);z=H_*(1-r)**1.18*(1+w*np.sin(np.pi*np.clip(r*1.05,0,1))*1.5);return np.stack([r*np.sin(a)*R+l*z,-r*np.cos(a)*R,z],-1)
def via(M_,n=420):
    """carretera en zigzag por la cara que mira a cámara"""
    s=np.linspace(0,1,n);r=1.0-.93*s**.92;a=.66*(2/np.pi)*np.arcsin(.97*np.sin(s**.85*np.pi*10.))*(1-.10*s);P=zmt(M_,r,a);P[:,1]-=.03;P[:,2]+=.035;return P
RV=via(VE);VB=int(np.argmin(np.abs(RV[:,2]/2.6-(2500-680)/(3300-680))))
mont=lambda m,M_,pos,k=1.,yaw=0.:m.add((M_[0]*k)@rz(yaw).T+np.array(pos,float),M_[1],M_[2],0)
def mini(m,pos,yaw,k,col,pitch=0.): cc=MNc.copy();cc[pm._tm]=lin(col);m.add((MNp*k)@rx(pitch).T@rz(yaw).T+np.array(pos,float),MNt,cc,0)
def bandera(m,p,k=1.,t=0.,c=CO):
    p=np.array(p,float);tubeD(m,lambda v:v*k+p,np.array([[0,0,0],[0,0,1.]]),.025,lin(K),8,7);x=np.linspace(0,.55,9);V=np.stack([np.stack([x,.05*np.sin(x*9-t*7),np.full(9,z)-.03*x],1) for z in(.98,.62)]).reshape(-1,3);m.add(V*k+p,grid(2,9,False),lin(c),0)
_rk=[(SVe*(1+.16*np.sin(SVe[:,:1]*5+s)*np.cos(SVe[:,2:]*4+s*2)))*np.array([.42,.36,.30]) for s in range(4)]
def alta(m,bg,sc,road=True,side=0,fondo=True,nieve=0.):
    """alta montaña: sin árboles, rocas junto a la carretera y cumbres al fondo"""
    world(m,bg,sc,road,False)
    if fondo:
        for j,(x,y,k) in enumerate(((-6.5,17,1.),(.5,21,1.25),(7.5,16.5,.9))): mont(m,FO[j],(x,y,-.1),k,j*1.3)
    for j in range(22):
        sd=side or (1 if j%2 else -1);y=(j*1.55+sc)%34-10;h=np.sin(j*12.9)*.5+.5;x=sd*(1.75+2.6*h);k=.45+.9*(np.sin(j*7.7)*.5+.5)
        if y<-2.6: continue
        m.add(_rk[j%4]@rz(j).T*k+[x,y,.08],STe,mix(lin('#A99A94'),lin('#C9A98C'),h)*(1-nieve)+lin('#FFFFFF')*nieve*.95,0)
def coche(m,pos,yaw=0.,c='#F58BA8'):
    R=rz(yaw);p=np.array(pos,float);B=lambda ce,s,col,mat=7,b=.12:box(m,R@np.array(ce,float)+p,s,lin(col),mat,R,b)
    B((0,0,.58),(1.72,3.5,.62),c);B((0,.25,1.10),(1.46,1.9,.66),c,7,.16);B((0,-.66,1.10),(1.26,.20,.44),'#22303F',7,.05);B((0,.30,1.14),(1.52,1.45,.36),'#22303F',7,.05);B((0,-1.74,.36),(1.60,.14,.16),'#E9ECF2',7,.05);B((0,-1.77,.62),(.62,.06,.16),'#3A3F4A',7,.03)
    for sg in(1,-1):
        m.add((SVe*np.array([.17,.07,.15])+[sg*.60,-1.74,.68])@R.T+p,STe,lin('#FFF6D0'),7);m.add((SVe*np.array([.10,.09,.08])+[sg*.95,-.72,1.02])@R.T+p,STe,lin(c),7)
        for y in(-1.08,1.12): a=np.arange(29)*2*np.pi/28;W=lambda v:np.asarray(v)@R.T+p;tubeD(m,W,np.stack([0*a+sg*.80,y+.25*np.cos(a),.34+.25*np.sin(a)],1),.10,(.03,.03,.035),10,0);m.add(W(SVe*np.array([.07,.18,.18])+[sg*.85,y,.34]),STe,lin('#DDE1E8'),7)
def barrera(m,pos,up=0.,k=1.):
    p=np.array(pos,float);box(m,p+np.array([-1.62,0,.52])*k,np.array([.30,.30,1.04])*k,lin('#E9ECF2'),7,b=.04*k);R=ry(-up)
    for j in range(9): box(m,p+(np.array([-1.62,-.02,.98])+R@np.array([.24+.36*j,0,0]))*k,np.array([.365,.10,.15])*k,lin(CO if j%2==0 else '#FFFFFF'),7,R,.02*k)
def cartel(m,x,y,z,w,h,c=BL,k=1.):
    for s in(-1,1): tubeD(m,lambda v:v,np.array([[x+s*w*.32,y+.05,0],[x+s*w*.32,y+.05,z]]),.035*k,lin('#9AA1AD'),8,7)
    box(m,(x,y,z),(w,.07,h),lin('#FFFFFF'),7,b=.03);box(m,(x,y-.03,z),(w-.09,.06,h-.09),lin(c),7,b=.02)
def antena(m,pos,R,tilt,t,k=1.):
    p=np.array(pos,float);r=np.linspace(0,1,14);a=np.linspace(0,2*np.pi,49);RR,A=np.meshgrid(r,a,indexing='ij');Q=rz(.35)@rx(tilt)
    c0=p+np.array([0,0,R*1.15]);W=lambda v:np.asarray(v,float)@Q.T*R+c0
    for off,cc in((0.,'#F7F8FB'),(.05,'#D5DAE3')): V=np.stack([RR*np.cos(A),RR*np.sin(A),.34*RR**2-off],-1).reshape(-1,3);m.add(W(V),grid(14,49,False),lin(cc),0)
    for j in range(12): q=j*np.pi/6;s=np.linspace(0.05,1,10);tubeD(m,W,np.stack([s*np.cos(q),s*np.sin(q),.34*s*s+.006],1),.008*R,lin('#C3CAD6'),5)
    for j in range(4): q=j*np.pi/2+.4;tubeD(m,W,np.array([[.82*np.cos(q),.82*np.sin(q),.23],[.05*np.cos(q),.05*np.sin(q),.80]]),.014*R,lin('#8A93A3'),6,7)
    m.add(W(SVe*np.array([.10,.10,.06])+[0,0,.80]),STe,lin(CO),7);a=np.linspace(0,2*np.pi,49);tubeD(m,W,np.stack([np.cos(a),np.sin(a),0*a+.34],1),.018*R,lin('#FFFFFF'),6,7)
    tube(m,np.array([[p[0],p[1],0],[p[0],p[1],R*.55],[p[0],p[1],R*1.08]]),lambda q:R*(.36-.14*np.asarray(q)),CW(lin('#FFFFFF')),0,k=28,seg=10,smooth=False);box(m,p+[0,0,.10*R],(R*1.1,R*1.0,R*.22),lin('#E4E8EF'),0,b=.05)
    for j in range(4):   # ondas que llegan del cielo
        q=(t*.55+j/4)%1;d=2.9-2.0*q;rr=.20+.22*(1-q);al=np.sin(np.pi*q);u=np.linspace(-.9,.9,15);tubeD(m,W,np.stack([rr*np.sin(u)*1.5,0*u,d-.30*rr*(1-np.cos(u))*4],1),.030*R*al*np.sqrt(np.clip(1.05-(u/.9)**2,0.05,1)),lin(BL),7,0,(.06,.16,.36,0))
def nieva(m,t,n,box_,seed=3):
    rr=np.random.default_rng(seed).random((n,4));lo,hi=np.array(box_[0],float),np.array(box_[1],float)
    for a in rr: z=hi[2]-((a[2]*(hi[2]-lo[2])+t*(.7+.5*a[3]))%(hi[2]-lo[2]));x=lo[0]+a[0]*(hi[0]-lo[0])+.14*np.sin(t*1.4+a[3]*9);y=lo[1]+a[1]*(hi[1]-lo[1]);m.add(SV*(.016+.016*a[3])+[x,y,z],ST,(1.,1.,1.),0,None,(.22,.22,.24,0))
# ------------------------------------------------------------------ mapa de España (Natural Earth, dominio público)
ESP=np.array([(-7.45,37.1),(-7.54,37.43),(-7.17,37.8),(-7.03,38.08),(-7.37,38.37),(-7.1,39.03),(-7.5,39.63),(-7.07,39.71),(-7.03,40.18),(-6.86,40.33),(-6.85,41.11),(-6.39,41.38),(-6.67,41.88),(-7.25,41.92),(-7.42,41.79),(-8.01,41.79),(-8.26,42.28),(-8.67,42.13),(-9.03,41.88),(-8.98,42.59),(-9.39,43.03),(-7.98,43.75),(-6.75,43.57),(-5.41,43.57),(-4.35,43.4),(-3.52,43.46),(-1.9,43.42),(-1.5,43.03),(.34,42.58),(.7,42.8),(1.83,42.34),(2.99,42.47),(3.04,41.89),(2.09,41.23),(.81,41.01),(.72,40.68),(.11,40.12),(-.28,39.31),(.11,38.74),(-.47,38.29),(-.68,37.64),(-1.44,37.44),(-2.15,36.67),(-3.42,36.66),(-4.37,36.68),(-5.,36.32),(-5.38,35.95),(-5.87,36.03),(-6.24,36.37),(-6.52,36.94)])
geo=lambda lo,la:np.stack([(np.asarray(lo)+3.3)*.78*.215,(np.asarray(la)-39.9)*.215],-1)
def _tri(P):   # triangula el contorno (recorte de orejas)
    I=list(range(len(P)));A=lambda a,b,c:(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);sg=np.sign(sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P))));o=[]
    while len(I)>3:
        for k in range(len(I)):
            a,b,c=I[k-1],I[k],I[(k+1)%len(I)]
            if A(P[a],P[b],P[c])*sg<=0: continue
            if any(all(A(P[u],P[v],P[w])*sg>=0 for u,v in((a,b),(b,c),(c,a))) for w in I if w not in(a,b,c)): continue
            o.append([a,b,c]);I.pop(k);break
        else: break
    return np.array(o+[I])
EP=geo(ESP[:,0],ESP[:,1]);ET=_tri(EP)
def espana(m,W,h=.16):
    n=len(EP);top=np.c_[EP,np.full(n,h)];m.add(W(top),ET,lin('#F7C873'),0);P=np.r_[top,top[:1]];V=np.stack([P,P*[1,1,0]],1);V=np.repeat(V,2,0)[1:-1].reshape(-1,3);m.add(W(V),tris([[4*i,4*i+1,4*i+3,4*i+2] for i in range(n)]),lin('#D9964A'),0);tubeD(m,W,P+[0,0,.004],.012,lin('#FFFFFF'),6)
# ------------------------------------------------------------------ perfil Granada -> Veleta (esquema con las cifras reales de inicio, barrera y final)
KM=np.array([0,5,9,13,18,24,30,35,40.]);AL=np.array([680,790,980,1290,1660,2080,2500,2920,3380.])
def perfil(m,W,pr,w=2.5,h=1.55):
    n=120;km=np.linspace(0,40,n)[:max(2,int(n*pr))];z=(np.interp(km,KM,AL)-560)/2820*h;x=-w/2+km/40*w;d=.36
    for lo,hi,cc in((0,30,BL),(30,40.1,CO)):
        i=np.where((km>=lo-.2)&(km<=hi))[0]
        if len(i)<2: continue
        X,Z=x[i],z[i]
        for y,c_ in((-d,1.),(d,.8)): V=np.stack([np.stack([X,0*X+y,Z],1),np.stack([X,0*X+y,0*Z],1)]).reshape(-1,3);m.add(W(V),grid(2,len(i),False),lin(cc)*c_,0)
        V=np.stack([np.stack([X,0*X-d,Z],1),np.stack([X,0*X+d,Z],1)]).reshape(-1,3);m.add(W(V),grid(2,len(i),False),lin('#6F7C92'),0);tubeD(m,W,np.stack([X,0*X-d,Z],1),.016,lin('#FFFFFF'),6)
    V=np.array([[x[-1],-d,0],[x[-1],d,0],[x[-1],d,z[-1]],[x[-1],-d,z[-1]]]);m.add(W(V),[[0,1,2],[0,2,3]],lin(BL if km[-1]<=30 else CO)*.7,0)
    sl=np.arctan2(z[-1]-z[max(0,len(z)-5)],x[-1]-x[max(0,len(x)-5)]);return np.array([x[-1],0,z[-1]]),sl
# ------------------------------------------------------------------ móvil con la ficha real de pedalmap.es
_mv={}
def movil(st):
    if st in _mv: return _mv[st]
    im=Image.new('RGBA',(700,1300),(0,0,0,0));d=ImageDraw.Draw(im);ft=lambda s,w=800,n='Nunito':font(n,s,w);d.rounded_rectangle([0,0,699,1299],60,fill=(250,250,248,255));d.rounded_rectangle([0,0,699,150],60,fill=H(BL)+(255,));d.rectangle([0,80,699,150],fill=H(BL)+(255,));d.text((350,80),'pedalmap.es',font=ft(56,800,'Baloo2'),fill='white',anchor='mm')
    d.text((46,215),'Sierra Nevada',font=ft(70,800,'Baloo2'),fill=H(K),anchor='lm');d.text((46,290),'Hoya de la Mora · desde Cenes',font=ft(40),fill=(107,107,112,255),anchor='lm')
    x=lambda k:46+k/30*608;y=lambda a:800-(a-600)/2000*400;k=np.linspace(0,30*min(1,.25+.375*st),90);P=[(x(q),y(np.interp(q,[0,30],[700,2500])+55*np.sin(q*.62)*np.sin(np.pi*q/30))) for q in k];d.polygon([(x(0),800)]+P+[(P[-1][0],800)],fill=H('#FFB09E')+(255,));d.line(P,fill=H(CO)+(255,),width=12,joint='curve');d.ellipse([P[-1][0]-17,P[-1][1]-17,P[-1][0]+17,P[-1][1]+17],fill=H(CO)+(255,),outline='white',width=5);d.line([(46,802),(654,802)],fill=H(K)+(255,),width=5)
    for j,(a,b,c) in enumerate((('30 km','de subida',C_['blue']),('6 %','de media','#FFD23F'),('+1.800 m','de desnivel',C_['mint']),('2.500 m','la barrera',C_['pink']))):
        u,v=46+(j%2)*312,860+(j//2)*205;d.rounded_rectangle([u,v,u+296,v+185],28,fill=H(c)+(255,));d.text((u+148,v+72),a,font=ft(66,800,'Baloo2'),fill=H(K),anchor='mm');d.text((u+148,v+140),b,font=ft(36),fill=H(K),anchor='mm')
    _mv[st]=prem(im);return _mv[st]
FN=lambda t,s=56,c='#FFFFFF':stick(t,c,s)
NM=lambda l1,n,l2=None,c='#FFFFFF',nc=CO,s=150:rich([[(l1,None,None)],[(n,None,nc)]]+([[(l2,None,None)]] if l2 else []),box=c,border=6,shadow=12,rad=22,pad=(50,20),sizes=[54,s]+([50] if l2 else []),gap=1.06)
bub=[]
def scene(t,W,Hh):
    i=max(j for j in range(len(CUT)) if TS[j]<=t+1e-6);q=CUT[i][0];a=t-TS[i];d=TS[i+1]-TS[i];u=a/d;m=M();cr=t*6.;sc=t*5.;lab=[];pz=(1-min(spr(a,9,14),1.05))*.08;dof=5;ex=None;bub.clear()
    pj=lambda c,p:[v*1080/W for v in proj(c,np.array(p,float).reshape(-1,3),W,Hh)]
    def C(bg,e,g,fv,foc,smr=3.,smc=None,**k):
        e=np.array(e,float);g=np.array(g,float);e=g+(e-g)*(1+pz);return cam(e,g,fv,W=W,H=Hh,smc=smc or tuple(g*[1,1,.6]),**{**day(C_[bg]),**MK,'smr':smr,'fogd':.011,**k}),foc
    L=lambda a_,x,y,s=1.,r=0.,al=1.:lab.append((a_,x,y,s,r,al));bl=1. if (t*.37)%1>.965 else 0.;bl2=1. if (t*.31+.4)%1>.965 else 0.;puff=.5+.5*np.sin(t*9);at=lambda l,w,k=0:t-wt(l,w,k)
    def zig(pr,c1=CO,p0=(0,0,0),k=1.,yaw=0.):
        n=max(3,int(len(RV)*pr));W_=lambda v:np.asarray(v)*k@rz(yaw).T+np.array(p0);tubeD(m,W_,RV,.050,lin('#FFFFFF'),6);tubeD(m,W_,RV[:n]-[0,.02,-.012],.046,lin(c1),8,7);return W_(RV[n-1]),RV[n-1]-RV[max(0,n-5)]
    if q in(0,15):
        alta(m,'blue',sc,fondo=False);mont(m,FO[0],(-7.6,17,-.1),.8,1.);mont(m,FO[2],(8.4,18,-.1),.85,2.);mont(m,VE,(-.35,8.6,-.05),2.15);W_=lambda v:np.asarray(v)*2.15+[-.35,8.6,-.05];tubeD(m,W_,RV-[0,.005,-.005],.070,lin('#FFFFFF'),6);tubeD(m,W_,RV-[0,.02,-.02],.060,lin(CO),8,7);bandera(m,W_(np.array([[.16*2.6,0,2.58]]))[0],1.1,t)
        LU.place(m,(.10,-.55,0),0,1,cr,t,hy=-.10+.10*np.sin(t*2.1),hp=-.04,smile=1.3,mouth=.35+.2*puff,browh=.5,brow=-.1,lid=bl,bob=1,gaze=(-.1,0));streaks(m,t,10,((-1.8,1.2,.4),(1.8,6,2.0)),lin('#FFFFFF')*1.2,8)
        c,fo=C('blue',(-1.15-.22*u,-6.0+.75*u,1.25),(-.02,0,1.86),40,5.6);dof=0
        L(title(['La carretera'],['asfaltada',('más alta',CO,'#FFFFFF')],['de Europa'],size=108),540,310,min(1,.85+.15*spr(a+.12)))
        if q==0 and at(0,'no')>-.05: L(stick('NO está en los Alpes',Y,76),540,1400,spr(at(0,'no')+.05),-.03)
    elif q==1:
        world(m,'cream',0,False,False);R=rz(-.16+.10*u)@rx(.0);k=1.18;Wm=lambda v:np.asarray(v,float)*k@R.T;espana(m,Wm);g=geo(-3.45,37.12);z=min(spr(a-.10,8,12),1.1)
        if z>.05: m.add(Wm(VE[0]*.085*z*[1,1,1.25]+[g[0],g[1],.16]),VE[1],VE[2],0);hh=Wm(np.array([[g[0]+.05,g[1],.16+.275*z]]))[0];bandera(m,hh,.42*z,t)
        c,fo=C('cream',(.05,-3.5+.15*u,3.5),(.0,-.02,.06),31,5.,4.);dof=0;L(title(['Está en'],[('Granada',CO,'#FFFFFF')],size=140),540,330,spr(a-.02));p=pj(c,(.10,.62,.2));L(FN('España',62),p[0][0],p[1][0],spr(a-.05))
    elif q=='1b':
        alta(m,'pink',0);f=at(1,'pero')>-.05;coche(m,(-.15,1.55,0),.0,'#2E7CF6');barrera(m,(.05,-.55,0));LU.place(m,(1.42,-1.0,0),-.12,.96,cr*.0+1.2,t,hy=-.35,smile=1.5,mouth=.5 if f else .1,browh=.5,lid=bl,wave=sm(0,.3,at(1,'tu',1)) if f else 0,gaze=(-.2,0));c,fo=C('pink',(.55-.3*u,-7.0+.25*u,1.75),(.35,0,1.10),33,6.4)
        L(title(['Tu coche,',('NO',CO,'#FFFFFF')],size=118) if not f else title(['Tu bici,',('SÍ',BL,'#FFFFFF')],size=118),540,270,spr(a+.03) if not f else spr(at(1,'pero')+.05))
        p=pj(c,((-.15,-.3,2.05),));L(rich([[('✕' if 0 else 'X',None,'#FFFFFF')]],size=110,box=CO,border=6,shadow=8,rad=60,pad=(40,0),gap=1.05),p[0][0],p[1][0]-20,spr(at(1,'no')+.05),-.06) if at(1,'no')>-.05 else None
    elif q in(2,3):
        bg='mint' if q==2 else 'cream';world(m,bg,0,False,False);yw=.0;mont(m,VE,(0,.0,-.02))
        if q==2:
            e,dr=zig(np.clip((a+.1)/(d*.95),.03,1));mini(m,e+[0,-.06,.02],np.arctan2(dr[0],-dr[1])*.9,.19,BL);c,fo=C(bg,(.9-.9*u,-8.2+.4*u,2.6),(.15,0,1.42),30,8.,4.5);dof=0;L(title([('El Veleta',BL,'#FFFFFF')],size=150),540,250,spr(a+.05));L(FN('Sierra Nevada · Granada',60),540,420,spr(at(2,'en')+.05),-.02)
        else:
            e,dr=zig(1.);mini(m,e+[0,-.08,.04],.25+.1*np.sin(t*3),.30,BL);z=sm(0,1,u);c,fo=C(bg,(-.9+.3*u,-6.6+.5*u,2.9),(.30,0,1.92),30,6.4,3.5);dof=0;n=int(round(np.interp(np.clip((t-TS[i]-.1)/max(.3,wt(3,'metros')-TS[i]-.1),0,1),[0,1],[2000,3300])/10)*10);L(NM('el asfalto llega a unos',f'{n:,} m'.replace(',','.'),None,s=190),540,330,spr(a+.05),-.02)
    elif q in(4,'4b'):
        world(m,'pink',0,False,False);k=.00058;h1,h2=3300*k,2757*k;g1=min(1.04,spr(t-TS[CUT.index((4,TS[[x[0] for x in CUT].index(4)]))]+.05,5,9)) if 0 else 1.
        t0=TS[[x[0] for x in CUT].index(4)];g1=min(1.05,spr(t-t0+.12,5,9));g2=min(1.05,spr(t-t0-.10,5,9))
        for x,h,cc in((-.62,h1*g1,CO),(.62,h2*g2,BL)): h=max(h,.06);box(m,(x,0,h/2),(.86,.86,h),lin(cc),7,b=.07)
        LU.place(m,(-.62,.05,h1*g1),.06,.50,cr*.5,t,hy=-.35 if q=='4b' else 0,hp=.15 if q=='4b' else 0,smile=1.6,mouth=.4,browh=.5,wave=1. if q=='4b' else 0,lid=bl,gaze=(-.2,-.2) if q=='4b' else (0,0))
        st=Person.place(AB,m,(.62,.05,h2*g2),-.1,.50,hy=.45 if q=='4b' else .1,hp=-.22 if q=='4b' else 0,browh=.8,mouth=.3 if q=='4b' else 0,smile=.2,lid=bl2,lh=(.24,-.12,1.15) if q=='4b' else None,gaze=(.2,.2) if q=='4b' else (0,0))
        c,fo=C('pink',(.55*np.sin(.3-(t-t0)*.16),-8.1,2.5),(0,0,1.50),23.5,8.1);p=pj(c,((-.62,-.5,.22),(.62,-.5,.22),(-.62,-.5,.62),(.62,-.5,.62),(1.15,0,h1),(1.15,0,h2)))
        L(rich([[('Veleta',None,'#FFFFFF')]],size=66),p[0][0],p[1][0],spr(t-t0-.15));L(rich([[('Stelvio',None,'#FFFFFF')]],size=66),p[0][1],p[1][1],spr(t-t0-.3));L(rich([[('3.300 m',None,'#FFFFFF')]],size=62),p[0][2],p[1][2],spr(t-t0-.2));L(rich([[('2.757 m',None,'#FFFFFF')]],size=62),p[0][3],p[1][3],spr(t-t0-.35))
        if q==4: L(title(['¿Y el',('Stelvio?',BL,'#FFFFFF')],size=124),540,250,spr(a+.05))
        else: L(rich([[('500 m',None,CO)],[('más abajo',None,None)]],sizes=[190,92],gap=.98),540,265,spr(at(4,'quinientos')+.1) if at(4,'quinientos')>-.1 else 0)
    elif q==5:
        alta(m,'mint',0);v=sm(0,.8,a);coche(m,(.0,3.6-1.75*v+.03*np.sin(a*14)*np.exp(-a*3),0),0,'#2E7CF6');barrera(m,(.0,.10,0),.9*(1-sm(.0,.45,a)));f=at(5,'coches')>-.1;CO_.place(m,(1.36,-.42,0),-.15,1.0,hy=.35,smile=-1.1,browh=.6,brow=.4,lid=bl,rh=(-.20,-.22,1.52) if f else None,hdr=(.3,.2,1),lh=(.27,-.1,.74),hr=.08*np.sin(t*4));c,fo=C('mint',(-.9+.4*u,-6.6+.4*u,1.9),(.25,.3,1.12),32,6.3)
        L(NM('barrera a','2.500 m',None,nc=BL,s=180),540,320,spr(a+.02),-.02);L(stick('coches: hasta aquí',Y,68),540,1440,spr(at(5,'coches')+.05) if at(5,'coches')>-.05 else 0,-.03)
    elif q==6:
        alta(m,'cream',sc);y=1.2+a*2.6;barrera(m,(.0,y,0));coche(m,(.0,y+2.4,0),0,'#2E7CF6');LU.place(m,(.0,-.35,0),0,1,cr,t,hy=.25*np.sin(t*1.7),hr=.08*np.sin(t*2.3),smile=1.7,mouth=.6,browh=.5,brow=-.2,lid=max(bl,.1),bob=1,wave=sm(.35,.65,a));c,fo=C('cream',(1.5-.5*u,-4.9,1.55),(-.02,0,1.28),37,4.7);L(title(['Carretera'],['casi',('para ti',BL,'#FFFFFF')],size=122),540,300,spr(a+.02))
    elif q in(7,'7b'):
        alta(m,'blue',sc*.5,fondo=False);mont(m,FO[1],(-6.0,20,-.1),1.1);antena(m,(2.62,9.0,0),2.35,-.62,t);LU.place(m,(-.66,-.55,0),.10,1,cr*.7,t,hy=.75,hp=-.30,smile=1.1,mouth=.45,browh=.9,lid=bl,bob=1,gaze=(.3,.25));c,fo=C('blue',(-.15+.15*u,-5.2+.2*u,1.05),(.12,0,1.92),40,4.8);dof=1.5
        if q=='7b': mini(m,(.75,6.2-1.3*u,.02),.0,.125,CO);c,fo=C('blue',(.5+.5*u,-.3+.6*u,.80),(2.05,9.0,2.75),42,8.);dof=0
        f=q=='7b';L(title(['Tú… y',('una antena',BL,'#FFFFFF')],size=112) if not f else rich([[('30 metros',None,BL)],[('escuchando el espacio',None,None)]],sizes=[170,74],gap=1.),540,255,spr(a+.03) if not f else spr(at(7,'treinta')+.1))
    elif q==8:
        alta(m,'pink',sc*.6);LU.place(m,(-.10,.0,0),0,1,cr*.8,t,hy=-.10,hp=.06,mouth=.45+.5*puff,puff=puff,brow=1.,browh=.4,smile=-.2,sweat=1.3,lid=max(bl,.25),bob=1);g=at(8,'tercio');c,fo=C('pink',(.75-.25*u,-3.55+.1*u,1.50),(.02,0,1.66),37,3.4)
        for j in range(3):
            s=min(1.05,spr(a-.12*j,7,12))*(1 if j<2 or g<0 else max(0,1-g*5));x=540+(j-1)*285;y=560+14*np.sin(t*3+j)
            if s>.03: bub.append((x,y,118*s));L(rich([[('O2',None,BL)]],size=92),x,y,s)
        if g>0: L(rich([[('X',None,CO)]],size=150),825,560,spr(g-.15))
        L(rich([[('1/3 menos',None,CO)],[('de oxígeno',None,None)]],sizes=[160,86],gap=.98),540,270,spr(at(8,'un')+.1) if at(8,'un')>-.1 else 0)
        if at(8,'un')<=-.1: L(title(['Ahí arriba…'],size=128),540,270,spr(a+.05))
    elif q==9:
        alta(m,'cream',sc*.55,False,side=1);n0=int(np.floor(sc*.55/.8));of=(sc*.55)%.8;rg=np.random.default_rng(5).random((400,3))
        for j in range(-6,18):
            id_=(j-n0)%400;pr_=np.clip(.30+.16*((t-TS[i])*2.75/.8-j*.55-(0))*.5,0,1)*0+np.clip(.12+.10*(-(j-n0)-(-(0-int(np.floor(TS[i]*2.75/.8))))),0,.97)
            for s in(0,1):
                h=rg[id_,s]
                if h<pr_:
                    for w_ in range(3): z=rg[(id_*7+w_*13+s*5)%400];m.add(_rk[w_]@rz(z[0]*6).T*(.16+.24*z[1])+[(s-.5)*1.2+(z[2]-.5)*1.0,j*.8+of+(z[0]-.5)*.7,.03],STe,lin('#A8978C')*(.8+.4*z[1]),0)
                else: z=rg[(id_*3+s)%400];tl=.05*(z[0]-.5)*pr_*2;box(m,((s-.5)*1.22,j*.8+of,.0),(1.19,.77,.07),lin('#8794A8'),0,rx(tl)@ry(tl),.02)
        bb=abs(np.sin(t*13))*.045;LU.place(m,(0,0,.05+bb),0,1,cr*.7,t,hy=-.25,hp=.14,hr=.05*np.sin(t*17),mouth=.5,brow=.9,browh=.5,smile=-.3,lid=bl,sweat=.8,gaze=(0,-.3));c,fo=C('cream',(-2.7+.3*u,-4.3,1.55),(.0,-.1,.92),37,5.);L(title(['El asfalto'],['se',('rompe',CO,'#FFFFFF')],size=124) if at(9,'solo')<0 else title(['y solo quedan'],[('piedras',Y)],size=124),540,290,spr(a+.03) if at(9,'solo')<0 else spr(at(9,'solo')+.02))
    elif q in(10,'10b'):
        ve=q=='10b'
        if not ve:
            alta(m,'blue',0,False,nieve=1.);a_=np.linspace(-1,1,40);X,Yy=np.meshgrid(a_*14,a_*16+6);Z=.10+.10*np.sin(X*1.3)*np.cos(Yy*1.1);m.add(np.stack([X,Yy,Z],-1).reshape(-1,3),grid(40,40,False),lin('#FFFFFF')*.96,0);mont(m,VN,(.2,7.5,-.05),1.55)
            R=rz(.95)@rx(0);bike(m,lambda v:np.asarray(v,float)@R.T+[.62,.25,-.22],.5,0,lin(BL));sh=.012*np.sin(t*38);LP.place(m,(-.42+sh,-.1,.10),.12,1.06,lh=(.06,-.25,.98),rh=(-.06,-.25,1.02),hdl=(-1,-.1,.2),hdr=(1,-.1,.2),hy=.25,hp=.05,mouth=.25,smile=-1.,brow=.9,browh=.5,lid=bl);nieva(m,t,150,((-2.4,-3.2,0),(2.4,4,3.6)));c,fo=C('blue',(.3-.3*u,-5.3+.2*u,1.55),(.02,0,1.18),34,5.2);L(title(['Ahora:'],[('bajo la nieve',BL,'#FFFFFF')],size=124),540,275,spr(a+.03))
        else:
            alta(m,'cream',sc);LU.place(m,(0,-.2,0),0,1,cr,t,hy=.15*np.sin(t*2),smile=1.8,mouth=.6,browh=.5,brow=-.2,lid=max(bl,.1),bob=1);b=np.array([1.15,1.6,2.75]);m.add(SVe*.42+b,STe,lin('#FFC21A'),0,None,(.5,.34,.05,0));[tubeD(m,lambda v:v,np.stack([b+np.array([np.sin(w),0,np.cos(w)])*r_ for r_ in(.52,.70)]),.05,lin('#FFC21A'),7,0,(.5,.34,.05,0)) for w in t*.8+np.arange(10)*np.pi/5];c,fo=C('cream',(-1.3+.2*u,-4.9,1.5),(.02,0,1.36),38,4.8);L(title(['Apúntatelo'],['para el',('verano',Y)],size=124),540,290,spr(a+.02))
    elif q in(11,'11b'):
        t0=TS[[x[0] for x in CUT].index(11)];D=S0[12]-t0;world(m,'mint',0,False,False);R=rz(-.30+.18*(t-t0)/D);Wp=lambda v:np.asarray(v,float)@R.T;pr=np.clip((t-t0+.15)/(D*.72),.05,1);box(m,(0,0,-.05),(2.75,1.05,.12),lin('#E9B872'),0,R,.03);e,sl=perfil(m,Wp,pr);mini(m,Wp(np.minimum(e,[1.02,9,1.37])[None]+[[-.04,-.10,.02]])[0],np.pi/2-.30+.18*(t-t0)/D,.24,CO if pr<.75 else BL,0.)
        bandera(m,Wp(np.array([[1.22,.33,(3380-560)/2820*1.55]]))[0],.62,t) if pr>.98 else None
        c,fo=C('mint',(.25,-6.2+.2*u,2.35),(.08,0,.92),29,6.2,3.5);dof=0;L(NM('desde Granada','≈ 40 km',None,nc=BL,s=180) if q==11 else NM('de subida','+2.700 m',None,s=180),540,320,spr(a+.02),-.02)
        p=pj(c,Wp(np.array([[-1.12,-.36,-.16],[1.15,-.36,-.16]])));L(FN('680 m',46),p[0][0]+20,p[1][0]+52,spr(t-t0-.1));L(FN('≈ 3.380 m',46),p[0][1]-40,p[1][1]+52,spr(t-t0-D*.66))
    elif q in(12,'12b'):
        t0=TS[[x[0] for x in CUT].index(12)];tt=t-t0;world(m,'pink',0,False,False);R=rz(.16*np.sin(tt*1.5)-.05)@rx(-.12);o=np.array([0,0,1.28+.6*(1-min(1,spr(tt+.08)))*-1]);box(m,o,(1.20,.10,2.24),(.02,.02,.025),7,R,.05);RR=rz(-.1)@ry(.30);HB=rz(0)
        HL.draw(m,lambda v:np.asarray(v)@RR.T*1.05+np.array([-.46,.42,1.95+.60*min(1.05,spr(tt-.3,6,10))]),RR,lid=bl,smile=1.6,mouth=.3,browh=.5,gaze=(.25,-.3));zq=sm(0,.5,a) if q=='12b' else 0
        c,fo=C('pink',(0,-6.15+.3*zq,1.6),(-.05,0,1.52-.03*zq),23.5,6.);Q=np.array([[-.56,-.056,1.06],[.56,-.056,1.06],[.56,-.056,-1.06],[-.56,-.056,-1.06]])@R.T+o;p=proj(c,Q,W,Hh);ex=(movil(0 if tt<.5 else 1 if tt<1.1 else 2),np.stack([p[0],p[1]],1));L(title(['El perfil,'],['en',('pedalmap.es',BL,'#FFFFFF')],size=96),540,185,spr(a+.02)) if q==12 else L(title([('30 km',BL,'#FFFFFF'),'al',('6 %',Y)],size=124),540,165,spr(a+.02))
    elif q==13:
        world(m,'blue',0,False,False);x=-2.6+5.2*(a+.2)/(d+.2);o=np.array([x,2.2,2.52+.05*np.sin(t*3)]);Rp=ry(-.10);B=lambda v:np.asarray(v,float)@Rp.T+o
        m.add(B(SVe*np.array([.62,.17,.17])),STe,lin('#FFFFFF'),7);[m.add(B(v_),STe,lin(cc),7) for v_,cc in((SVe*np.array([.16,.72,.03])+[.02,0,-.02],BL),(SVe*np.array([.09,.28,.025])+[-.52,0,.06],BL),(SVe*np.array([.13,.025,.20])+[-.55,0,.20],CO))];[m.add(B(SV*.035+[.38-.16*j,-.155,.04]),ST,lin('#22303F'),7) for j in range(5)]
        AB.place(m,(-.12,0,0),.10,1.10,rh=(-.10,-.38,.92),hdr=(.35,-.5,.7),cr=.9,lh=(.34,-.06,.72),hy=.0,hp=.22,smile=1.5,mouth=.25,browh=.6,lid=max(bl,.15),gaze=(-.05,-.35),hr=.05*np.sin(t*2));box(m,(-.14,-.54,1.10),(.20,.035,.36),(.02,.02,.025),7,rz(.1)@rx(.45),.02)
        box(m,(.56,-.12,.44),(.52,.30,.74),lin(CO),7,b=.07);[box(m,(.56,-.28,z),(.46,.02,.03),lin('#FFB09E'),7,b=.008) for z in(.28,.44,.60)];tubeD(m,lambda v:v,np.array([[.46,-.10,.80],[.46,-.10,.98],[.66,-.10,.98],[.66,-.10,.80]]),.020,lin('#3A3F4A'),8,7);[m.add(SVe*np.array([.05,.06,.06])+[.56+s*.19,-.12,.06],STe,lin(K),7) for s in(-1,1)]
        c,fo=C('blue',(.35-.3*u,-5.9+.2*u,1.45),(.08,0,1.32),33,5.7);dof=1.5;L(title(['Mándaselo al de'],['los',('vuelos',CO,'#FFFFFF'),'a los Alpes'],size=88),540,245,spr(a+.02))
    elif q in(14,'14b'):
        world(m,'mint' if q==14 else 'cream',0,False,False)
        if q==14:
            alta(m,'mint',sc);LU.place(m,(0,-.3,0),0,1,cr,t,hy=.22*np.sin(t*2.4),smile=1.2,mouth=.4,browh=1.,lid=bl,bob=1);c,fo=C('mint',(1.1-.3*u,-4.4,1.5),(0,0,1.42),37,4.3);L(title(['¿Hasta dónde'],[('llegas tú?',BL,'#FFFFFF')],size=124),540,290,spr(a+.02))
        else:
            b=at(14,'b');ja=.14*abs(np.sin(np.clip(a-.05,0,.45)/.45*np.pi));jb=.14*abs(np.sin(np.clip(b,0,.45)/.45*np.pi));barrera(m,(-.60,-.42,0),.0,.50);CO_.place(m,(-.66,.25,ja),.12,1.0,hy=.1,smile=1.4,mouth=.3,browh=.5,lid=bl,lh=(.28,-.12,.74),rh=(-.28,-.12,.74));mont(m,VE,(.72,.9,-.02),.36);LP.place(m,(.70,-.08,.0+jb),-.12,1.0,hy=-.1,smile=1.7,mouth=.5 if b>0 else .1,browh=.5,lid=bl2,lh=(.30,-.10,1.62) if b>-.1 else (.27,-.1,.72),hdl=(.1,-.1,1),rh=(-.27,-.1,.72));bandera(m,(.70+.33,-.18,1.50+jb),.62,t,CO) if b>-.1 else None
            c,fo=C('cream',(0,-6.6,1.75),(0,0,1.28),30,6.5);L(title(['¿A o B?'],size=124),540,175,.8+.2*spr(a+.1));L(rich([[('A',None,'#FFFFFF')]],size=150,box=BL,border=7,shadow=10,rad=26,pad=(44,0),gap=1.05),285,385,spr(a-.0),-.06);L(rich([[('B',None,K)]],size=150,box=Y,border=7,shadow=10,rad=26,pad=(44,0),gap=1.05),795,385,spr(b+.05),.06);L(FN('la barrera',60),285,1475,spr(a-.15),.02);L(FN('la cima',60),795,1475,spr(b-.1),-.02)
    return m,c,fo,dof,lab,ex
KEY={'europa','no','granada','coche','bici','veleta','3.300','tres','mil','trescientos','stelvio','quinientos','dos','barrera','antena','treinta','espacio','tercio','oxígeno','piedras','nieve','verano','cuarenta','setecientos','pedalmap.es','seis','ciento','mándaselo','vuelos','cima','ti','arriba'}
_st=lambda w:w.lower().strip('¿?.,:')
def _gr():
    G=subs([(w[0],w[1],w[2]) for w in WD],brk={round(x,3) for x in S0});return G
GR=_gr()
def frame(t,W=1080,Hh=1920):
    m,c,fo,dof,lab,ex=scene(t,W,Hh);o,z=render(m,c,W,Hh);im=post(o,z,fo,dof*1.7,int(t*30),sat=1.06).copy()
    if ex: quad(im,ex[0],ex[1])
    for b in list(bub): bubble(im,*b)
    for l in lab: place(im,*l)
    for g,s,e in GR:
        if s<=t<e: a=rich([[(w[0],Y if _st(w[0]) in KEY or w[0].strip('¿') in('A,','B,') else None,None) for w in g]],fn='Nunito',size=64,w=900,box='#FFFFFF',border=6,shadow=8,rad=16,pad=(28,8),hlpad=(8,-4),hlr=8,gap=1.25);place(im,a,540,1632,min(1.03,.9+.1*spr(t-s+.02,10,20)))
    place(im,WM,540,1785);return im
