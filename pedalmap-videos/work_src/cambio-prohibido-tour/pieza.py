"""«Cambiar de marcha es para mayores de 45» (historia del cambio en el Tour). PedalMap, lunes 4-ene-2027. Un plano por frase; las largas, dos o tres."""
import json,re
import pm;from pm import *;from gente import *
from scipy.spatial import ConvexHull
J=json.load(open('voz.json'));T=J['dur']+.05;S0=J['lines'];WD=J['words']
_n=lambda s:re.sub(r'[^a-z0-9áéíóúñ.]','',s.lower()).strip('.')
def wt(i,w,k=0): return [x[1] for x in WD if x[3]==i and _n(x[0]).startswith(w)][k]
CUT=[(0,0.)]+[(i,S0[i]-.06) for i in range(1,len(S0))]+[('1b',wt(1,'sus')-.14),('3b',wt(3,'otro')-.16),('4b',wt(4,'sacabas')-.06),('4c',wt(4,'le')-.05),('7b',wt(7,'cuatro')-.14),('7c',wt(7,'sin')-.05),('8b',wt(8,'llevaba')-.06),('9b',wt(9,'siguió')-.14),('10b',wt(10,'mil')-.06),('11b',wt(11,'siempre')-.14),('12b',wt(12,'ahora')-.06),('13b',wt(13,'opción')-.08),('15b',wt(15,'elige')-.06)]
CUT.sort(key=lambda q:q[1]);TS=[q[1] for q in CUT]+[T+.02];T0=lambda q:TS[[x[0] for x in CUT].index(q)]
# ------------------------------------------------------------------ reparto (personajes inventados)
def _gorra(m,D,c,tipo):
    if tipo=='bombin':
        aa=np.linspace(0,2*np.pi,41);v=SVe*np.array([.325,.35,.36]);v[:,2]=np.maximum(v[:,2],-.02);m.add(D(v+[0,.02,.10]),STe,lin(c),0);R_,A=np.meshgrid(np.linspace(0,1,7),aa,indexing='ij');m.add(D(np.stack([.47*R_*np.cos(A),.02+.50*R_*np.sin(A),.10+.07*R_**4],-1).reshape(-1,3)),grid(7,41,False),lin(c),0);tubeD(m,D,np.stack([.47*np.cos(aa),.02+.50*np.sin(aa),.17+0*aa],1),.018,lin(c),6);tubeD(m,D,np.stack([.328*np.cos(aa),.02+.352*np.sin(aa),.175+0*aa],1),.030,lin(CO),6)
    elif tipo=='gorra':
        v=SVe*np.array([.335,.365,.235]);v[:,2]=np.maximum(v[:,2],-.02);m.add(D(v+[0,.035,.125]),STe,lin(c),0);v=SVe*np.array([.20,.17,.022]);m.add(D(v@rx(.16).T+[0,-.36,.135]),STe,lin(c)*.85,0);m.add(D(SV*.03+[0,.035,.36]),ST,lin(c)*.8,0)
        a=np.linspace(0,2*np.pi,41);tubeD(m,D,np.stack([.325*np.cos(a),.035+.355*np.sin(a),.125+0*a],1),.020,lin('#FFFFFF'),6)
    else:   # sombrero de paja
        a=np.linspace(0,2*np.pi,41);r=np.linspace(0,.56,8);R_,A=np.meshgrid(r,a,indexing='ij')
        for dz in(0,-.03): m.add(D(np.stack([R_*np.cos(A),.02+R_*np.sin(A),.215+dz+0*A],-1).reshape(-1,3)),grid(8,41,False),lin('#F4D98E'),0)
        tubeD(m,D,np.stack([.56*np.cos(a),.02+.56*np.sin(a),.20+0*a],1),.018,lin('#E9C66E'),6)
        for z0,z1,cc in((.20,.27,c),(.27,.42,'#F4D98E')): V=np.stack([np.stack([.315*np.cos(a),.02+.33*np.sin(a),0*a+z],1) for z in(z0,z1)]).reshape(-1,3)*1.;m.add(D(V),grid(2,41,False),lin(cc),0)
        V=np.r_[[[0,.02,.43]],np.stack([.315*np.cos(a),.02+.33*np.sin(a),0*a+.42],1)];m.add(D(V),np.stack([0*np.arange(40),1+np.arange(40),2+np.arange(40)],1),lin('#F4D98E'),0)
def bigote(m,D,c):
    for s in(1,-1): q=np.linspace(0,1,9);tubeD(m,D,np.stack([s*(.008+.125*q),-.318+.10*q*q,-.100-.022*np.sin(q*np.pi)+.035*q**3],1),.021*np.sqrt(np.clip(1.05-q,0,1))+.002,lin(c),8)
class Retro(HRider):
    """ciclista de hace un siglo: gorra o sombrero en vez de casco y, si acaso, un tubular cruzado al pecho"""
    def __init__(s,H_,jersey,cap,frame,tipo='gorra',tub=1,big=None): super().__init__(H_,jersey,cap,frame);s.cap,s.tipo,s.tub,s.big=cap,tipo,tub,big
    def place(s,m,pos,yaw,k=1.,cr=0.,t=0.,hy=0,hp=0,hr=0,**f):
        i0=len(m.p);W,hc=super().place(m,pos,yaw,k,cr,t,hy,hp,hr,**f);i=[j for j in range(i0,len(m.p)) if len(m.p[j])==768][-1];m.p[i]=m.p[i]*0+[0,0,-9.];m.r[i]=m.p[i]
        HR=rz(hy)@rx(hp)@ry(hr);D=lambda v:W(np.asarray(v,float)@HR.T+hc);_gorra(m,D,s.cap,s.tipo)
        if s.big: bigote(m,D,s.big)
        if s.tub: a=np.linspace(0,2*np.pi,37);tubeD(m,W,np.stack([.235*np.cos(a),.03+.265*np.sin(a),0*a],1)@ry(.85).T+[.0,.0,1.25],.026,lin('#4A3A34'),8)
        return W,hc
class Gorra:   # cabeza de Person con gorra
    def __init__(s,H_,c,big=None,tipo='gorra'): s.__dict__.update(H_.__dict__);s.H_,s.c,s.big,s.tipo=H_,c,big,tipo
    def draw(s,m,D,Rh,**f): s.H_.draw(m,D,Rh,**{**f,'hairon':False});_gorra(m,D,s.c,s.tipo);s.big and bigote(m,D,s.big)
h1=HH('clara','#5A3420','corto',(.25,.13,.05),seed=51);h2=HH('media','#1E1512','corto',(.18,.10,.05),seed=52);h3=HH('morena','#17100D','corto',(.16,.09,.05),seed=53)
R1=Retro(h1,'#F4EBD8','#2E7CF6','#3A3F4A',big='#5A3420');R2=Retro(h2,'#FFD23F','#FF6B4A','#3A3F4A',tub=1,big=None);R3=Retro(h3,'#7ED3B0','#FFFFFF','#3A3F4A',tub=1,big='#17100D')
ME=Retro(HH('clara','#7A4526','largo',(.20,.10,.05),fem=1,seed=54,n=6500),'#F58BA8','#2E7CF6','#3A3F4A','paja',0)
PR=Person(Gorra(h1,'#2E7CF6','#5A3420'),top='#F4EBD8',legs='#3A3F4A',sleeve=1.,band='#FF6B4A')
SE=Person(Gorra(HH('clara','#8C8F96','corto',(.25,.14,.06),seed=55),'#3A3F4A',None,'bombin'),top='#4A5068',legs='#3A3F4A',sleeve=1.,shoes='#3A2A20')   # el padre del Tour: siempre de espaldas, sin cara
MO=HRider(HH('media','#2B1A12','corto',(.20,.11,.05),seed=61),'#FF6B4A','#FFFFFF','#2E7CF6')                    # el ciclista de hoy
EL=HRider(HH('clara','#C9CCD2','corto',(.18,.32,.42),glasses='#1E1E1E',old=1,seed=62),'#2E7CF6','#FFD23F','#7ED3B0')    # el de la eléctrica
JO=HRider(HH('morena','#1A1210','corto',(.18,.10,.05),seed=63),'#FFD23F','#FF6B4A','#FF6B4A')
CU=Person(HH('media','#8C8F96','corto',(.25,.14,.06),beard=1,seed=64),top='#2E7CF6',legs='#35508A',sleeve=.5,belly=.5)
PA=Person(HH('clara','#D98A3D','rizos',(.16,.34,.20),seed=65),top='#FF6B4A',legs='#35508A',sleeve=.5);PB=Person(HH('clara','#B9BCC2','largo',(.18,.32,.42),fem=1,old=1,seed=66,n=6500),top='#7ED3B0',legs='#35508A',sleeve=1.)
# ------------------------------------------------------------------ montañas
def _mk(H_,R,seed,snow,nx=56,na=110,lean=.16):
    r=np.linspace(0,1,nx);a=np.linspace(0,2*np.pi,na);RR,A=np.meshgrid(r,a,indexing='ij');g=np.random.default_rng(seed).random(8)*6.28
    w=.06*np.sin(A*3+g[0])+.035*np.sin(A*5+g[1]+RR*4)+.022*np.sin(A*9+g[2]-RR*6)+.018*np.sin(A*17+g[3]+RR*9)
    z=H_*(1-RR)**1.18*(1+w*np.sin(np.pi*np.clip(RR*1.05,0,1))*1.5);x=RR*np.sin(A)*R+lean*z;y=-RR*np.cos(A)*R
    q=z/H_;lim=snow+.10*np.sin(A*7+g[4])+.05*np.sin(A*13+g[5]);s=sm(lim-.03,lim+.03,q)
    c=mix(lin('#8CCDB0')[None,None],lin('#8592B4')[None,None],sm(.15,.55,q)[...,None]);c=c*(1+.18*np.sin(A*11+RR*13+g[6]))[...,None];c=mix(c,lin('#FFFFFF')[None,None]*.97,s[...,None])
    return np.stack([x,y,z],-1).reshape(-1,3),grid(nx,na,False),c.reshape(-1,3),(H_,R,g,lean)
VE=_mk(2.6,2.5,4,.66);VN=_mk(2.6,2.5,4,.10);FO=[_mk(4.2,5.2,s,.62) for s in(7,8,9)]
def zmt(M_,r,a): H_,R,g,l=M_[3];w=.06*np.sin(a*3+g[0])+.035*np.sin(a*5+g[1]+r*4)+.022*np.sin(a*9+g[2]-r*6)+.018*np.sin(a*17+g[3]+r*9);z=H_*(1-r)**1.18*(1+w*np.sin(np.pi*np.clip(r*1.05,0,1))*1.5);return np.stack([r*np.sin(a)*R+l*z,-r*np.cos(a)*R,z],-1)
def via(M_,n=420):
    """carretera en zigzag por la cara que mira a cámara"""
    s=np.linspace(0,1,n);r=1.0-.93*s**.92;a=.66*(2/np.pi)*np.arcsin(.97*np.sin(s**.85*np.pi*10.))*(1-.10*s);P=zmt(M_,r,a);P[:,1]-=.03;P[:,2]+=.035;return P
mont=lambda m,M_,pos,k=1.,yaw=0.:m.add((M_[0]*k)@rz(yaw).T+np.array(pos,float),M_[1],M_[2],0)
def mini(m,pos,yaw,k,col,pitch=0.): cc=MNc.copy();cc[pm._tm]=lin(col);m.add((MNp*k)@rx(pitch).T@rz(yaw).T+np.array(pos,float),MNt,cc,0)
def bandera(m,p,k=1.,t=0.,c=CO):
    p=np.array(p,float);tubeD(m,lambda v:v*k+p,np.array([[0,0,0],[0,0,1.]]),.025,lin(K),8,7);x=np.linspace(0,.55,9);V=np.stack([np.stack([x,.05*np.sin(x*9-t*7),np.full(9,z)-.03*x],1) for z in(.98,.62)]).reshape(-1,3);m.add(V*k+p,grid(2,9,False),lin(c),0)
RV=via(VE);RN=via(VN)
# ------------------------------------------------------------------ decorado de época: pueblo y camino de tierra
def camino(m,bg,sc,casas=1,side=0,ancho=1.25,y0=-2.6):
    world(m,bg,sc,False,False);n=40;yy=np.linspace(-16,26,n);cl=lin('#E6C795')
    V=np.stack([np.stack([np.full(n,x)+.07*np.sin((yy-sc)*1.3+x),yy,np.full(n,.008)],1) for x in(-ancho,ancho)],1).reshape(-1,3);m.add(V,grid(n,2,False),cl,0)
    for x in(-.42,.42): V=np.stack([np.stack([np.full(n,x+e),yy,np.full(n,.014)],1) for e in(-.07,.07)],1).reshape(-1,3);m.add(V,grid(n,2,False),cl*.86,0)
    for j in range(30):
        y=(j*1.13+sc)%34-10;x=(1 if j%2 else -1)*(.75+.5*(np.sin(j*9.1)*.5+.5))
        if y>y0: m.add(SVe*np.array([.06,.05,.035])*(.7+.8*(np.sin(j*5.3)*.5+.5))+[x,y,.02],STe,lin('#C9A877'),0)
    if casas:
        for j in range(12):
            sd=side or (1 if j%2 else -1);y=(j*2.9+sc)%34.8-9
            if y>y0+1.2: casa(m,(sd*(3.9+.5*np.sin(j*3.1)),y,0),sd,j)
def casa(m,p,sd,j):
    p=np.array(p,float);w,d,h=1.9,2.3,1.7+.5*(np.sin(j*4.7)*.5+.5);c=('#FFF1DA','#FFD9C9','#DDEBFA','#FFE9A8')[j%4];box(m,p+[0,0,h/2],(w,d,h),lin(c),0,b=.05);e=.16;H1=h+.85
    V=np.array([[-w/2-e,-d/2-e,h-.05],[0,-d/2-e,H1],[w/2+e,-d/2-e,h-.05],[-w/2-e,d/2+e,h-.05],[0,d/2+e,H1],[w/2+e,d/2+e,h-.05]])+p;cr=lin(('#E8745A','#D9805F','#7C93C4')[j%3]);V2=V[[0,1,4,3, 1,2,5,4]];m.add(V2,[[0,1,2],[0,2,3],[4,5,6],[4,6,7]],cr,0);m.add(V[[0,1,2]]+[0,.14,0],[[0,1,2]],lin(c)*.95,0)
    for z in(.95,):
        for yy in(-.55,.55): box(m,p+[-sd*w/2,yy,z],(.06,.46,.62),lin('#FFFFFF'),0,b=.02);box(m,p+[-sd*(w/2+.02),yy,z],(.06,.34,.50),lin('#5B7FB8'),7,b=.02)
    for xx in(-.45,.45): box(m,p+[xx,-d/2,1.05],(.46,.06,.60),lin('#FFFFFF'),0,b=.02);box(m,p+[xx,-d/2-.02,1.05],(.34,.06,.48),lin('#5B7FB8'),7,b=.02)
# ------------------------------------------------------------------ piñones, rueda, cadena
def pinon(m,W,x,R,n,c,th=.05,hub=True):
    """rueda dentada en el plano y-z, eje x"""
    k=n*4;a=np.arange(k)*2*np.pi/k;r=R*(1+(1.15/n*2)*np.tile([0,1,1,0],n));y,z=r*np.sin(a),r*np.cos(a)
    for s in(1,-1): V=np.r_[[[x+s*th/2,0,0]],np.stack([0*a+x+s*th/2,y,z],1)];i=np.arange(k);m.add(W(V),np.stack([0*i,1+i,1+(i+1)%k],1),lin(c),7)
    V=np.stack([np.stack([0*a+x+s*th/2,y,z],1) for s in(1,-1)]).reshape(-1,3);V=np.stack([V[:k],V[k:]],1);V=np.r_[V,V[:1]];V=np.repeat(V,2,0)[1:-1].reshape(-1,3);m.add(W(V),tris([[4*i,4*i+1,4*i+3,4*i+2] for i in range(k)]),lin(c)*.78,7)
    if hub:
        for j in range(6): q=j*np.pi/3+.3;m.add(W(SVe*np.array([th*.56,R*.14,R*.14])+[x,.58*R*np.sin(q),.58*R*np.cos(q)]),STe,lin('#FFFFFF')*.95,0)
        m.add(W(SVe*np.array([th*1.2,R*.20,R*.20])+[x,0,0]),STe,lin('#DDE1E8'),7)
def rueda(m,W,giro,r1=.155,r2=.30,x=.15,grande=-1):
    """rueda trasera de dos caras, radio 1: piñón pequeño azul (llano) y grande coral (subir)"""
    a=np.linspace(0,2*np.pi,65);Rg=rx(giro);G=lambda v:W(np.asarray(v,float)@Rg.T);tubeD(m,G,np.stack([0*a,np.cos(a),np.sin(a)],1),.070,(.05,.05,.06),12);tubeD(m,G,np.stack([0*a,.91*np.cos(a),.91*np.sin(a)],1),.040,lin('#E9C48A'),8,7)
    for j in range(20): q=j*np.pi/10;tubeD(m,G,np.array([[.09*(-1)**j,.05*np.cos(q+.5),.05*np.sin(q+.5)],[0,.90*np.cos(q),.90*np.sin(q)]]),.009,(.78,.80,.84),5,7)
    tubeD(m,G,np.array([[-.26,0,0],[.26,0,0]]),.060,lin('#C9CDD6'),14,7);pinon(m,G,-grande*x,r1,11,BL,.045);pinon(m,G,grande*x,r2,19,CO,.045)
def cadena(m,W,x,r,t,p2=(-.10,-.78),r2=.13,n=44,x2=None,g=1.):
    """cadena alrededor de un piñón (radio r, centro 0) y una ruedecilla en p2 (y,z)"""
    a=np.linspace(0,2*np.pi,60);P=np.r_[np.stack([r*np.cos(a),r*np.sin(a)],1),np.stack([p2[0]+r2*np.cos(a),p2[1]+r2*np.sin(a)],1)];P=P[ConvexHull(P).vertices];P=np.r_[P,P[:1]];L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];s=(np.arange(n)/n*L[-1]+t*.35)%L[-1];y=np.interp(s,L,P[:,0]);z=np.interp(s,L,P[:,1]);x2=x if x2 is None else x2;f=np.clip(-z/max(.1,-p2[1]),0,1);X_=x+(x2-x)*f
    for j in range(n): m.add(W(SV*np.array([.034,.046,.046])*g+[X_[j],y[j],z[j]]),ST,lin('#4A4F5E' if j%2 else '#8A93A3'),7)
def casete(m,W,xs,rs,cols,giro):
    Rg=rx(giro);G=lambda v:W(np.asarray(v,float)@Rg.T);tubeD(m,G,np.array([[min(xs)-.16,0,0],[max(xs)+.16,0,0]]),.07,lin('#C9CDD6'),14,7)
    for x,r,c in zip(xs,rs,cols): pinon(m,G,x,r,max(10,int(r*40)),c,.042)
def sin_rueda(m,i0):
    for j in range(i0,i0+13): m.p[j]=m.p[j]*0+[0,0,-9.];m.r[j]=m.p[j]
def bici_sola(m,W,cr,wa,col,trasera=True):
    i0=len(m.p);bike(m,W,cr,wa,lin(col))
    if not trasera: sin_rueda(m,i0)
def anillo(m,W,R=.9,g=.10,c=CO,barra=True):
    a=np.linspace(0,2*np.pi,65);tubeD(m,W,np.stack([R*np.cos(a),0*a,R*np.sin(a)],1),g,lin(c),14,7)
    if barra: q=np.pi*.75;tubeD(m,W,np.array([[R*np.cos(q),0,R*np.sin(q)],[-R*np.cos(q),0,-R*np.sin(q)]]),g*.92,lin(c),14,7)
# ------------------------------------------------------------------ carteles planos (señal, hoja, móvil)
_im={}
def senal():
    if 's' not in _im:
        im=Image.new('RGBA',(700,700),(0,0,0,0));d=ImageDraw.Draw(im);d.ellipse([4,4,696,696],fill=H(CO)+(255,));d.ellipse([78,78,622,622],fill=(255,255,255,255));d.text((350,210),'SOLO',font=font('Baloo2',128,800),fill=H(CO),anchor='mm');d.text((343,405),'+45',font=font('Baloo2',262,800),fill=H(K),anchor='mm');_im['s']=prem(im)
    return _im['s']
def hoja(st):
    if st not in _im:
        im=Image.new('RGBA',(900,1100),(255,250,236,255));d=ImageDraw.Draw(im)
        for j in range(3): d.line([(70,985+j*26),(830-j*170,985+j*26)],fill=(226,212,180,255),width=7)
        d.text((450,95),'AÑO 1902',font=font('Nunito',56,800),fill=(120,112,100,255),anchor='mm');d.line([(70,150),(830,150)],fill=H(K)+(255,),width=7);L=(['«Sigo creyendo','que el cambio es','solo para mayores','de 45 años»'],['«En cuanto','a mí, ¡denme','un piñón','fijo!»'])[st];s=(92,124)[st]
        for j,l in enumerate(L):
            y=270+j*(138,158)[st];f=font('Baloo2',s,800);w=f.getlength(l)
            if (st==0 and j==3) or(st==1 and j>=2): d.rounded_rectangle([450-w/2-22,y-s*.52,450+w/2+22,y+s*.52],18,fill=H(Y)+(255,))
            d.text((450,y),l,font=f,fill=H(K),anchor='mm')
        d.text((450,905),'Henri Desgrange, creador del Tour',font=font('Nunito',46,800),fill=(90,84,76,255),anchor='mm');_im[st]=prem(im)
    return _im[st]
PU=(('Alto de l’Angliru','12,5 km','10,1 %',C_['pink']),('Lagos de Covadonga','12,5 km','7,2 %',C_['blue']),('Sa Calobra','9,4 km','7,1 %',C_['mint']),('Puerto de Navacerrada','10 km','7 %','#FFD23F'))   # pedalmap.es/puertos
def movil(n):
    k='m%d'%n
    if k not in _im:
        im=Image.new('RGBA',(700,1300),(0,0,0,0));d=ImageDraw.Draw(im);f=lambda s,b='Nunito':font(b,s,800);d.rounded_rectangle([0,0,699,1299],60,fill=(250,250,248,255));d.rounded_rectangle([0,0,699,150],60,fill=H(BL)+(255,));d.rectangle([0,80,699,150],fill=H(BL)+(255,));d.text((350,80),'pedalmap.es/puertos',font=f(54,'Baloo2'),fill='white',anchor='mm');d.text((46,212),'30 puertos de España',font=f(58,'Baloo2'),fill=H(K),anchor='lm')
        for j,(a,b,c,col) in enumerate(PU[:n]):
            y=275+j*250;d.rounded_rectangle([40,y,660,y+225],34,fill=H(col)+(255,));d.text((72,y+62),a,font=f(50,'Baloo2'),fill=H(K),anchor='lm');d.text((72,y+150),b,font=f(64,'Baloo2'),fill=H(K),anchor='lm');d.text((628,y+150),c,font=f(64,'Baloo2'),fill=H(CO),anchor='rm');d.text((350,y+196),'de subida · pendiente media',font=f(30),fill=(90,90,95,255),anchor='mm')
        _im[k]=prem(im)
    return _im[k]
FN=lambda t,s=56,c='#FFFFFF':stick(t,c,s)
GA=lambda l:rich([[(l,None,'#FFFFFF' if l=='A' else K)]],size=150,box=BL if l=='A' else Y,border=7,shadow=10,rad=26,pad=(44,0),gap=1.05)
RY=np.array([[.10,.62],[-.34,-.06],[-.04,-.06],[-.16,-.62],[.34,.14],[.04,.14]])
def rayo(m,W,k=1.): P=RY*k;n=6;V=np.r_[np.c_[P[:,0],np.full(n,-.05*k),P[:,1]],np.c_[P[:,0],np.full(n,.05*k),P[:,1]]];F=[[0,1,2],[0,2,5],[2,3,4],[2,4,5]];m.add(W(V),F+[[a+6,c+6,b+6] for a,b,c in F],lin(Y),0,None,(.35,.25,.03,0));E=np.r_[P,P[:1]];tubeD(m,W,np.c_[E[:,0],0*E[:,0],E[:,1]],.035*k,lin(K),6)
def scene(t,W,Hh):
    i=max(j for j in range(len(CUT)) if TS[j]<=t+1e-6);q=CUT[i][0];a=t-TS[i];d=TS[i+1]-TS[i];u=a/d;m=M();cr=t*6.;sc=t*5.;lab=[];pz=(1-min(spr(a,9,14),1.05))*.08;dof=5;ex=[]
    pj=lambda c,p:[v*1080/W for v in proj(c,np.array(p,float).reshape(-1,3),W,Hh)]
    def C(bg,e,g,fv,foc,smr=3.,smc=None,**k):
        e=np.array(e,float);g=np.array(g,float);e=g+(e-g)*(1+pz);return cam(e,g,fv,W=W,H=Hh,smc=smc or tuple(g*[1,1,.6]),**{**day(C_[bg]),**MK,'smr':smr,'fogd':.011,**k}),foc
    L=lambda a_,x,y,s=1.,r=0.,al=1.:lab.append((a_,x,y,s,r,al));bl=1. if (t*.37)%1>.965 else 0.;bl2=1. if (t*.31+.4)%1>.965 else 0.;puff=.5+.5*np.sin(t*9);at=lambda l,w,k=0:t-wt(l,w,k);I=lambda v:np.asarray(v,float)
    def cuad(c,im,R,o,w,h,y=-.056): Q=np.array([[-w,y,h],[w,y,h],[w,y,-h],[-w,y,-h]])@R.T+o;p=proj(c,Q,W,Hh);ex.append((im,np.stack([p[0],p[1]],1)))
    def num(tx,sub=None,c=CO,s=230): return rich([[(tx,None,c)]]+([[(sub,None,None)]] if sub else []),sizes=[s]+([76] if sub else []),gap=.98)
    def rotW(o,R,k=1.): return lambda v:(I(v)*k)@R.T+np.array(o,float)
    if q in(0,16):
        world(m,'blue',sc);MO.place(m,(-.42,-.35,0),0,1,cr,t,hy=.42+.06*np.sin(t*2.2),hp=-.10,mouth=.45,browh=1.,brow=-.1,smile=-.3,lid=bl,bob=1,gaze=(.35,.10))
        k=min(1.03,spr(a+.14,9,13)) if q==0 else 1.;o=np.array([.80,.75,1.72]);tubeD(m,I,np.array([[.80,.82,0],[.80,.82,1.5]]),.05,lin('#9AA1AD'),10,7);m.add(SVe*np.array([.70,.05,.70])*k+o+[0,.03,0],STe,lin(CO),7);c,fo=C('blue',(-.35-.20*u,-5.7+.55*u,1.35),(.08,0,1.55),38,5.3);cuad(c,senal(),np.eye(3),o,.66*k,.66*k,-.06);dof=1.5
        L(title(['Cambiar de marcha'],['es para',('mayores',CO,'#FFFFFF')],[('de 45',Y)],size=106),540,330,min(1,.85+.15*spr(a+.12)))
    elif q in(1,9,'9b'):
        if q=='9b' or q==1:
            st=0 if q==1 else 1;world(m,'cream' if st==0 else 'pink',0,False,False);R=rz(-.10+.05*np.sin(t*1.6))@rx(-.10);o=np.array([-.02,0,1.32-.9*(1-min(1.03,spr(a+.10,7,10)))]);box(m,o,(1.62,.04,1.96),lin('#FFFAEC'),0,R,.015)
            box(m,(0,.55,.20),(2.5,1.5,.40),lin('#B9805A'),0,b=.05);G=rotW((.78,-.40,.42),rz(.5)@rx(0),.72);m.add(G(np.maximum(SVe*np.array([.30,.33,.30])+[0,0,.06],[-9,-9,0])),STe,lin('#3A3F4A'),0);aa=np.linspace(0,2*np.pi,41);r_=np.linspace(0,1,5);RR,AA=np.meshgrid(r_,aa,indexing='ij');m.add(G(np.stack([.46*RR*np.cos(AA),.50*RR*np.sin(AA),.02+.05*RR**4],-1).reshape(-1,3)),grid(5,41,False),lin('#3A3F4A'),0);tubeD(m,G,np.stack([.305*np.cos(aa),.335*np.sin(aa),.07+0*aa],1),.03,lin(CO),6)
            c,fo=C('cream' if st==0 else 'pink',(.15-.25*u,-5.3+.35*u,1.75),(0,0,1.34),30,5.3);cuad(c,hoja(st),R,o,.78,.95,-.022);dof=1.5
            L(title(['Lo escribió el'],[('padre del Tour',BL,'#FFFFFF')],size=108) if st==0 else title(['Y siguió pidiendo'],[('piñón fijo',CO,'#FFFFFF')],size=108),540,255,spr(a+.05))
        else:
            world(m,'mint',0,False,False);f=abs(np.sin(t*9.5))**.7;g_=.035+.15*f;mont(m,VE,(1.05,5.2,-.02),1.15);W_=lambda v:I(v)*1.15+[1.05,5.2,-.02];tubeD(m,W_,RV,.050,lin('#FFFFFF'),6);tubeD(m,W_,RV-[0,.02,-.012],.044,lin('#E6C795'),8,0)
            for j,cc in enumerate((CO,Y,BL,'#F58BA8')): n=int((.55+.13*j+.02*a)*(len(RV)-1));dr=RV[min(n+3,len(RV)-1)]-RV[n-3];mini(m,W_(RV[n]+[0,-.07,.02]),np.arctan2(dr[0],-dr[1])*.8,.36,cc)
            SE.place(m,(-.42,0,0),np.pi-.75,1.15,hy=.05,hp=-.06,hr=.05*np.sin(t*4),lh=(g_,-.40,1.22),rh=(-g_,-.40,1.22),hdl=(-.1,-.35,1),hdr=(.1,-.35,1),cl=.08,cr=.08,bob=.012*f)
            if f<.45:
                hh=(np.array([0,-.40,1.34])*1.15)@rz(np.pi-.75).T+[-.42,0,0]
                for j in range(7): w_=(j-3)*.42;tubeD(m,I,np.array([hh+[.17*np.sin(w_),0,.17*np.cos(w_)],hh+[.28*np.sin(w_),0,.28*np.cos(w_)]]),.016,lin(Y),7)
            c,fo=C('mint',(.35-.3*u,-5.6+.25*u,1.75),(.05,0,1.28),35,5.4);dof=1.5;L(title(['Aplaudió'],['la',('prueba…',BL,'#FFFFFF')],size=120),540,265,spr(a+.05))
    elif q=='1b':
        world(m,'pink',0,False,False);k=min(1.05,spr(a+.08,7,11));Wc=rotW((0,.0,1.28),rz(-.66+.12*np.sin(t*1.3)),1.12*k);casete(m,Wc,np.linspace(-.24,.24,6),np.linspace(.62,.20,6),[CO,Y,BL,'#7ED3B0',Y,BL],t*1.8);z=at(1,'prohibió')
        if z>-.05: s=1+1.1*(1-min(1,spr(z+.05,9,9)));anillo(m,rotW((0,-.85,1.30),rz(0),s),.84,.085)
        c,fo=C('pink',(.35-.35*u,-5.4+.3*u,1.55),(0,-.2,1.30),31,5.2);dof=2;L(title(['A sus estrellas:'],[('prohibido cambiar',CO,'#FFFFFF')],size=100),540,255,spr(a+.05))
    elif q==2:
        camino(m,'mint',sc*.45,1,1);mont(m,FO[0],(-5.5,17,-.1),1.);R1.place(m,(0,0,0),0,1,cr*.55,t,hy=-.25,hp=.14,hr=.10*np.sin(t*4),lean=.45,mouth=.5+.4*puff,brow=1.,browh=.3,smile=-.4,sweat=1.5,lid=max(bl,.2),bob=2.2,puff=puff);c,fo=C('mint',(-2.5+.25*u,-4.2+.2*u,.95),(.0,0,1.18),39,4.8,roll=-.20);L(title(['¿Y cómo subían'],['los',('puertos?',BL,'#FFFFFF')],size=112),540,275,spr(a+.05))
    elif q in(3,'3b'):
        t0=T0(3);b=q=='3b';world(m,'blue' if not b else 'cream',0,False,False);v=sm(-.20,.35,at(3,'otro'));yw=mix(-.72,.72,v)+.10*np.sin(t*1.5);k=min(1.03,spr(t-t0+.08,7,10));Wr=rotW((0,0,1.20),rz(yw),1.0*k);rueda(m,Wr,t*.8,.20,.40,.17);c,fo=C('blue' if not b else 'cream',(.1,-5.5+.5*u,1.55),(0,0,1.25),30,5.3);dof=1.5
        L(title(['Un piñón'],['a',('cada lado',Y)],size=120) if not b else title(['…y el grande,'],['para',('subir',CO,'#FFFFFF')],size=116),540,260,spr(a+.05))
        if not b and at(3,'uno')>-.02: p=pj(c,Wr(np.array([[.20,0,-.20]])));L(stick('llano',BL,70,'#FFFFFF'),p[0][0]+150,p[1][0]+120,spr(at(3,'uno')+.02),-.04)
        if b: p=pj(c,Wr(np.array([[-.20,0,-.40]])));L(stick('subir',CO,70,'#FFFFFF'),p[0][0]-150,p[1][0]+110,spr(a-.25),.04)
    elif q in(4,'4b','4c',5):
        s=4 if q==5 else {4:0,'4b':1,'4c':2}[q];bg='blue' if s==4 else 'mint';camino(m,bg,0,s!=4,0,2.1);yb=np.pi/2   # bici de perfil: delante, hacia la derecha
        if s==4: mont(m,FO[1],(-6.,15,-1.6),1.);mont(m,FO[2],(6.5,17,-2.),.9);bandera(m,(1.10,1.6,0),1.75,t);tubeD(m,I,np.array([[-1.25,1.2,0],[-1.25,1.2,1.35]]),.045,lin('#9AA1AD'),8,7);box(m,(-1.25,1.15,1.45),(.95,.07,.44),lin('#FFFFFF'),0,b=.03)
        o=np.array([.20,.35,0]);Wb=rotW(o,rz(yb));bici_sola(m,Wb,1.2,0,'#2E7CF6',s==0);rr=Wb(np.array([[0,.52,.36]]))[0]
        if s==0:
            j=np.clip(a/.55,0,1);PR.place(m,(-.45+.0*j,-.18,.42*(1-j)**1.5*1),.25,1.02,hy=-.15,hp=.10,brow=.7,browh=.5,mouth=.35,smile=-.4,lid=bl,lh=(.34,-.05,.96),rh=(-.28,-.06,.72),hr=.05*np.sin(t*5));c,fo=C(bg,(.15-.1*u,-5.6+.2*u,1.5),(-.05,0,1.02),33,5.3)
        else:
            if s==1: z=sm(0,.9*d,a);pw=mix(rr,np.array([-.42,-.62,.94]),z);yw=np.pi/2-.55*z;gi=a*2
            else:
                v=sm(.10,min(.95,d*.75),a) if s==2 else sm(.05,.55,a);pw=np.array([-.42,-.62,.94+.10*np.sin(np.pi*v)]);yw=np.pi/2-.55-(np.pi-.0)*v*1.0;gi=2.
            PR.place(m,(-.42,-.10,0),.0,1.02,hy=.15*np.sin(t*2),hp=.15,brow=.5,browh=.4,mouth=.3,smile=.2 if s!=4 else -1.1,lid=max(bl,.1 if s!=4 else .45),lh=(.34,-.42,pw[2]/1.02),rh=(-.34,-.42,pw[2]/1.02),hdl=(-.3,-1,.1),hdr=(.3,-1,.1),cl=.9,cr=.9)
            rueda(m,rotW(pw,rz(yw),.34),gi,.28,.50,.24,-1 if s==4 else 1);c,fo=C(bg,(.05-.1*u,-4.9+.2*u,1.45),(-.05,0,1.04),35,4.5)
            if s==4 and 1:
                for j in range(4): q_=(t*1.5+j*.25)%1;m.add(SV*np.array([.018,.018,.027])*np.sin(np.pi*q_)+np.array([-.42+(.38+.15*q_)*(1 if j%2 else -1),-.25,1.62+.15*q_-.3*q_*q_]),ST,(.45,.75,1.),7,None,(.12,.2,.3,0))
        if s<3:
            tt=(('1.','Te bajas'),('2.','Sacas la rueda'),('3.','Le das la vuelta'))[s];L(rich([[(tt[0],None,CO)],[(tt[1],None,None)]],sizes=[130,120],gap=.95),540,265,spr(a+.05))
        else: L(title(['Y arriba,'],[('otra vez',CO,'#FFFFFF')],size=132),540,260,spr(a+.05))
        if s==4: p=pj(c,((-1.25,1.11,1.45),));L(rich([[('CIMA',None,K)]],size=58),p[0][0],p[1][0],1.)
    elif q==6:
        world(m,'cream',0,False,False);Wc=rotW((0,0,1.42),rz(-.66+.10*np.sin(t*1.5)),1.25);xs=np.array([-.17,0,.17]);rs=np.array([.50,.36,.22]);casete(m,Wc,xs,rs,[CO,Y,BL],t*1.6);z=np.interp(a,[.45,.65,1.15,1.35],[2,1,1,0]);cadena(m,Wc,np.interp(z,[0,1,2],xs),np.interp(z,[0,1,2],rs)*1.06+.02,t*2.2,(-.05,-.86),.12)
        pinon(m,lambda v:Wc(I(v)+[0,-.05,-.86]),np.interp(z,[0,1,2],xs),.10,9,'#2E3340',.05);x=np.interp(z,[0,1,2],xs);tubeD(m,Wc,np.array([[x+.06,-.05,-.86],[x+.09,.16,-.45],[.34,.20,-.05],[.34,0,0]]),.045,lin('#9AA1AD'),9,7);c,fo=C('cream',(.3-.3*u,-5.4+.35*u,1.6),(0,0,1.22),30,5.2);dof=1.5;L(title(['¡El cambio'],['ya',('existía!',BL,'#FFFFFF')],size=126),540,255,spr(a+.05))
    elif q in(7,'7b','7c'):
        t0=T0(7);world(m,'blue' if q==7 else 'pink',0,False,False);mont(m,VE,(0,0,-.02));mont(m,VN if 0 else FO[1],(-4.6,6,-.1),.62);mont(m,FO[0],(4.9,7,-.1),.62);tubeD(m,I,RV,.050,lin('#FFFFFF'),6);tubeD(m,I,RV-[0,.02,-.012],.044,lin('#E6C795'),8,0)
        def en(f,k,col): n=int(np.clip(f,0,.995)*(len(RV)-1));dr=RV[min(n+3,len(RV)-1)]-RV[max(n-3,0)];mini(m,RV[n]+[0,-.07,.02],np.arctan2(dr[0],-dr[1])*.8,k,col)
        cs=(CO,Y,BL,'#F58BA8')
        if q==7:
            for j in range(4): en(.03+.13*j+.10*a,.20,cs[j])
            c,fo=C('blue',(.8-.8*u,-8.4+.5*u,2.5),(.1,0,1.40),31,8.,4.5);L(num('1902','prueba en el Tourmalet') if at(7,'mil')>-.1 else title(['¿Cuándo?'],size=120),540,270,spr(at(7,'mil')+.1) if at(7,'mil')>-.1 else 0)
        else:
            tt=t-T0('7b')
            for j in range(4): en(.50+.135*j+.02*tt,.30*min(1.05,spr(tt-.10*j+.05,8,12)),cs[j])
            z=sm(0,2.5,tt);c,fo=C('pink',(-.5+.3*z,-6.9+.5*z,2.7),(.18,0,1.66),30,6.4,4.);L(rich([[('4',None,CO)],[('lo suben',None,None)]],sizes=[250,100],gap=.9) if q=='7b' else title(['y los 4, sin',('bajarse',CO,'#FFFFFF')],['de la bici'],size=96),540,270,spr(a+.05))
        dof=0
    elif q in(8,'8b'):
        b=q=='8b';bg='mint' if not b else 'blue';camino(m,bg,-sc*.6,1);mont(m,VE,(.9 if not b else .2,12.,-.1),2.3)
        ME.place(m,(-.05,0,0),np.pi+.0,1,cr*.7,t,hy=.25*np.sin(t*1.3),hp=.05,bob=1.6,lean=.1)
        if not b: c,fo=C(bg,(1.3-.35*u,-5.1+.25*u,1.9),(.05,0,1.32),36,5.0);L(title([('Marthe Hesse',CO,'#FFFFFF')],size=136),540,250,spr(a+.05));L(FN('Tourmalet, agosto de 1902',56),540,410,spr(a-.45),-.02)
        else:
            c,fo=C(bg,(1.5-.2*u,-3.8+.2*u,1.05),(.10,.0,1.26),45,3.8);L(rich([[('3',None,CO)],[('marchas',None,None)]],sizes=[270,120],gap=.86),540,290,spr(a+.05))
    elif q in(10,'10b'):
        t0=T0(10);f=at(10,'siete')>-.1;camino(m,'cream' if q==10 else 'blue',sc,1);h_=.14*abs(np.sin(t*8)) if f else 0
        kw=dict(bob=1.3,lean=.15)
        R2.place(m,(.0,-.35,0),0,1,cr,t,hy=.1*np.sin(t*2),hp=.06,mouth=.35 if not f else .9,smile=-.5 if not f else 1.7,brow=.8 if not f else -.3,browh=.4,lid=bl,wave=sm(0,.25,at(10,'siete')) if f else 0,sweat=1. if not f else 0,**kw);R1.place(m,(-.80,.9,0),0,1,cr+2,t,hy=-.15,hp=.05,mouth=.25 if not f else .8,smile=-.4 if not f else 1.6,brow=.6 if not f else -.2,lid=bl2,**kw);R3.place(m,(.82,1.0,0),0,1,cr+4,t,hy=.2,mouth=.3 if not f else .8,smile=-.3 if not f else 1.6,brow=.6 if not f else -.2,lid=bl,**kw)
        c,fo=C('cream' if q==10 else 'blue',(.6-.5*u if q==10 else -.5+.3*u,-5.9+.3*u,1.5),(0,0,1.50),38,5.5)
        if q==10: L(title(['¿Y las estrellas'],['del',('Tour?',BL,'#FFFFFF')],size=116),540,270,spr(a+.05))
        else: n=int(round(np.interp(at(10,'siete'),[-(wt(10,'siete')-TS[i])+.1,.05],[1903,1937])));L(rich([[('sin cambio hasta' if not f else '¡ya pueden cambiar!',None,None)],[(str(n),None,CO)]],sizes=[78,240],gap=.95),540,270,spr(a+.08))
    elif q in(11,'11b'):
        b=q=='11b';world(m,'pink' if not b else 'mint',sc if not b else sc*.5)
        if not b: MO.place(m,(0,-.2,0),0,1,cr*1.2,t,hy=.12*np.sin(t*2),smile=1.6,mouth=.5,brow=-.3,browh=.4,lid=max(bl,.12),bob=1);c,fo=C('pink',(1.5-.3*u,-4.9+.2*u,1.45),(.0,0,1.40),37,4.7);L(rich([[('+20',None,BL)],[('marchas, la tuya',None,None)]],sizes=[250,96],gap=.92),540,275,spr(at(11,'más')+.1) if at(11,'más')>-.1 else 0)
        else: MO.place(m,(0,0,0),0,1,cr*.45,t,hy=-.20,hp=.12,hr=.10*np.sin(t*3.2),mouth=.5+.5*puff,puff=puff,brow=1.,browh=.5,smile=-.6,sweat=1.5,lid=max(bl,.2),bob=2.2,lean=.25);c,fo=C('mint',(-2.4+.3*u,-4.2,1.0),(0,0,1.24),38,4.7,roll=-.17);L(title(['y siempre'],['te falta',('una',CO,'#FFFFFF')],size=126),540,270,spr(a+.05))
    elif q in(12,'12b'):
        b=q=='12b';world(m,'cream' if not b else 'blue',sc*1.1)
        if not b: R1.place(m,(-.50,.0,0),.06,1,cr*.7,t,hy=.45,mouth=.3+.4*abs(np.sin(t*11)),brow=.5,browh=.3,smile=.2,lid=bl,bob=1);JO.place(m,(.55,.3,0),0,1,cr,t,hy=-.45,brow=-.2,browh=.9,smile=.5,lid=bl2,bob=1);c,fo=C('cream',(.3-.3*u,-5.5+.2*u,1.5),(0,0,1.45),38,5.2);L(title([('«Eso es cosa',Y)],[('de mayores»',Y)],size=118),540,265,spr(a+.05))
        else:
            y=.9-1.5*sm(0,d,a);JO.place(m,(-.62,.15,0),0,1,cr*1.5,t,hy=.65,hp=.06,mouth=.5+.4*puff,brow=.9,browh=.4,smile=-.4,sweat=1.5,bob=1.5,lid=bl2,lean=.3,gaze=(.3,0));Ro=rotW((.52,y,0),np.eye(3));EL.place(m,(.52,y,0),0,1,cr*.5,t,hy=-.15,smile=1.7,mouth=.5,brow=-.4,browh=.4,lid=max(bl,.15),wave=sm(.5,.8,a),bob=.5)
            tubeD(m,Ro,np.array([[0,.0,.42],[0,-.28,.66]]),.072,lin('#2E3340'),12,7);z=min(1.1,spr(a-.25,8,12));rayo(m,rotW((.52,y-.05,2.52+.04*np.sin(t*6)),rz(.25*np.sin(t*3))),.42*z) if z>.03 else None
            c,fo=C('blue',(-.9+.6*u,-5.6+.2*u,1.5),(-.02,0,1.52),38,5.2);L(title(['Ahora se lo dicen al'],['de la',('eléctrica',BL,'#FFFFFF')],size=96),540,245,spr(a+.05))
    elif q in(13,'13b'):
        if q==13: world(m,'pink',sc);EL.place(m,(0,-.2,0),0,1,cr*.6,t,hy=.1*np.sin(t*2),smile=1.5,mouth=.25,brow=-.3,browh=.8,lid=bl,bob=.6);tubeD(m,rotW((0,-.2,0),np.eye(3)),np.array([[0,.0,.42],[0,-.28,.66]]),.072,lin('#2E3340'),12,7);c,fo=C('pink',(-1.2+.3*u,-4.7,1.5),(0,0,1.42),37,4.5);L(title(['¿Tú qué',('dices?',BL,'#FFFFFF')],size=126),540,265,spr(a+.05))
        else:
            b=at(13,'b');world(m,'cream',0,False,False);ja=.12*abs(np.sin(np.clip(a-.05,0,.45)/.45*np.pi));jb=.12*abs(np.sin(np.clip(b,0,.45)/.45*np.pi));no=.35*np.sin(t*9)*(b<0)
            PA.place(m,(-.58,0,ja),.12,1.06,hy=no,brow=.9,smile=-.9,mouth=.25,lid=bl,lh=(.06,-.28,.98),rh=(-.06,-.25,1.02),hdl=(-1,-.1,.2),hdr=(1,-.1,.2));PB.place(m,(.60,0,jb),-.12,1.06,smile=1.6,mouth=.4 if b>0 else .05,brow=-.4,browh=.5,lid=.1 if (t*2)%1>.1 else bl2,lh=(.28,-.20,1.18) if b>-.1 else (.27,-.1,.72),hdl=(.3,-.4,1) if b>-.1 else None,rh=(-.27,-.1,.72),hr=.08*np.sin(t*4))
            c,fo=C('cream',(0,-6.5,1.75),(0,0,1.24),30,6.4);L(title(['La eléctrica…'],size=112),540,170,.8+.2*spr(a+.1));L(GA('A'),285,385,spr(a+.02),-.06);L(GA('B'),795,385,spr(b+.05),.06);L(FN('es trampa',60),285,1475,spr(a-.1),.02);L(FN('dame unos años',56),785,1475,spr(b-.05),-.02)
    elif q==14:
        world(m,'mint',0,False,False);CU.place(m,(0,.15,0),.0,1.10,hy=.10*np.sin(t*2),hp=.16,smile=1.5,mouth=.35+.5*puff*(a>1.2),browh=.7,lid=bl,lh=(.36,-.40,.59),rh=(-.36,-.40,.59),hdl=(-.3,-1,.1),hdr=(.3,-1,.1),gaze=(0,-.2));aa=np.linspace(0,2*np.pi,49)
        o=np.array([0,-.62,.56]);cil=lambda r,z0,z1,cc:(m.add(np.stack([np.stack([r*np.cos(aa),r*np.sin(aa),0*aa+z],1) for z in(z0,z1)]).reshape(-1,3)+o,grid(2,49,False),lin(cc),0),m.add(np.r_[[[0,0,z1]],np.stack([r*np.cos(aa),r*np.sin(aa),0*aa+z1],1)]+o,np.stack([0*np.arange(48),1+np.arange(48),2+np.arange(48)],1),lin(cc),0))
        cil(.54,-.03,.0,'#FFFFFF');cil(.42,0,.26,'#F7A9BD');cil(.425,.18,.27,'#FFFFFF')
        for j in range(12): w_=j*np.pi/6;m.add(SV*np.array([.05,.05,.07])+o+[.415*np.cos(w_),.415*np.sin(w_),.17],ST,(.97,.97,.97),0)
        for x in(-.13,.13): tubeD(m,I,np.array([[x,-.66,.80],[x,-.66,.90]]),.018,lin('#FFFFFF'),7);fl=.8+.2*np.sin(t*23+x*9);m.add(SVe*np.array([.028,.028,.060*fl])+[x,-.66,1.215],STe,lin('#FFB020'),0,None,(1.2,.7,.1,0))
        c,fo=C('mint',(.35-.3*u,-5.3+.25*u,1.75),(0,0,1.22),31.5,4.9);p=pj(c,((-.13,-.70,1.045),(.13,-.70,1.045)));L(rich([[('4',None,CO)]],size=132,stroke=5,scol='#FFFFFF'),p[0][0],p[1][0]);L(rich([[('5',None,BL)]],size=132,stroke=5,scol='#FFFFFF'),p[0][1],p[1][1]);L(title(['Mándaselo al que'],['ya tiene',('45',Y)],size=106),540,245,spr(a+.05))
    elif q in(15,'15b'):
        t0=T0(15);tt=t-t0;b=q=='15b';world(m,'blue' if not b else 'pink',0,False,False);R=rz(.14*np.sin(tt*1.4)-(.05 if not b else -.12))@rx(-.12);o=np.array([0 if not b else -.34,0,1.28-.6*(1-min(1,spr(tt+.08)))]);box(m,o,(1.20,.10,2.24),(.02,.02,.025),7,R,.05)
        if b: Wc=rotW((.60,-.55,.82),rz(-.55),.72*min(1.05,spr(a+.02,8,12)));casete(m,Wc,np.array([-.17,0,.17]),np.array([.50,.36,.22]),[CO,Y,BL],t*1.8)
        c,fo=C('blue' if not b else 'pink',(0,-6.15+.1*u,1.6),(0 if not b else .02,0,1.42),25.5,6.);cuad(c,movil(2 if tt<.8 else 3 if tt<1.1 else 4),R,o,.56,1.06);L(title(['30 puertos, en'],[('pedalmap.es',BL,'#FFFFFF')],size=104) if not b else title(['Elige uno… con'],[('3 marchas',CO,'#FFFFFF')],size=112),540,215,spr(a+.03))
    return m,c,fo,dof,lab,ex
KEY={'mayores','45','cuarenta','cinco','años','prohibió','tour','puertos','piñón','llano','subir','rueda','vuelta','otra','vez','existía','mil','novecientos','dos','cuatro','tourmalet','tres','marchas','hesse','marthe','fijo','treinta','siete','veinte','una','eléctrica','trampa','mándaselo','pedalmap.es'}
_st=lambda w:w.lower().strip('¿?.,:')
NOK={(8,0),(3,4)}
GR=subs([(w[0],w[1],w[2],w[3]) for w in WD],brk={round(x,3) for x in S0})
def _k(w): return _st(w[0]) in KEY and not(_st(w[0])=='una' and w[3]!=11) or w[0].strip('¿') in('A,','B,')
def frame(t,W=1080,Hh=1920):
    m,c,fo,dof,lab,ex=scene(t,W,Hh);o,z=render(m,c,W,Hh);im=post(o,z,fo,dof*1.7,int(t*30),sat=1.06).copy()
    for e in ex: quad(im,*e)
    for l in lab: place(im,*l)
    for g,s,e in GR:
        if s<=t<e: a=rich([[(w[0],Y if _k(w) else None,None) for w in g]],fn='Nunito',size=64,w=900,box='#FFFFFF',border=6,shadow=8,rad=16,pad=(28,8),hlpad=(8,-4),hlr=8,gap=1.25);place(im,a,540,1632,min(1.03,.9+.1*spr(t-s+.02,10,20)))
    place(im,WM,540,1785);return im
