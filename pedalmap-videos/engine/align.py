import re, json, numpy as np, soundfile as sf, functools, sys
from scipy.signal import find_peaks
import importlib.util as _iu, os as _os
_sp=_iu.spec_from_file_location("lines", _os.path.join(_os.getcwd(),"lines.py")); _l=_iu.module_from_spec(_sp); _sp.loader.exec_module(_l)
T=_l.T
SPOK=getattr(_l,"SPOKEN",{})
# SPOKEN admite {texto: pronunciación} o {parte: {índice_de_frase: frase_hablada}} (igual que tools/tts.py)
WORDS={a:b for a,b in SPOK.items() if isinstance(b,str)}
def spoken(p,k):
    """Frase k de la parte p tal como se locuta (para contar sílabas de lo que suena)."""
    by=SPOK.get(p)
    if isinstance(by,dict):
        for i,f in by.items():
            if int(i)==k: return f
    return T[p][k]
def syl(s):
    for a,b in WORDS.items(): s=s.replace(a,b)
    s=s.lower()
    n=len(re.findall(r"[aeiouáéíóúü]+",s))
    n+=len(re.findall(r"\by\b",s))
    return n
def analyze(f):
    x,sr=sf.read(f)
    hop=int(sr*0.01)
    fr=x[:len(x)//hop*hop].reshape(-1,hop)
    e=np.sqrt((fr**2).mean(1)); db=20*np.log10(e+1e-9)
    sm=np.convolve(e,np.ones(5)/5,'same')
    pk,_=find_peaks(sm,prominence=sm.max()*0.04,distance=8)
    voiced=db>-40
    # islands: runs of voiced with gaps <0.12s merged
    isl=[];i=0;n=len(db)
    while i<n:
        if voiced[i]:
            j=i
            while j<n:
                if voiced[j]: j+=1; continue
                k=j
                while k<n and not voiced[k]: k+=1
                if k-j<12 and k<n: j=k; continue
                break
            isl.append((i/100,j/100)); i=j
        else: i+=1
    isl=[(a,b) for a,b in isl if b-a>0.06]
    cnt=[int(((pk/100>=a)&(pk/100<b)).sum()) for a,b in isl]
    return isl,cnt
if __name__=="__main__":
    for p in sys.argv[1:]:
        isl,cnt=analyze(f"el/{p}.wav")
        print(p, sum(cnt), "text syl", sum(syl(spoken(p,k)) for k in range(len(T[p]))))
        for (a,b),c in zip(isl,cnt):
            gap=""
            print(f"  {a:6.2f}-{b:6.2f} peaks {c}")
        for k,s in enumerate(T[p]): print("   ",syl(spoken(p,k)),s)

def align(p):
    isl,cnt=analyze(f"el/{p}.wav")
    S=[syl(spoken(p,k)) for k in range(len(T[p]))]; n=len(S); m=len(isl)
    dur_sp=sum(b-a for a,b in isl); rate=dur_sp/sum(S)
    gaps=[isl[i+1][0]-isl[i][1] for i in range(m-1)]+[1.0]
    @functools.lru_cache(None)
    def dp(i,k):
        # line k starts at island i
        if k==n-1:
            j=m
            pk=sum(cnt[i:j]); d=sum(b-a for a,b in isl[i:j])
            return ((np.log((pk+1)/(S[k]+1)))**2+(np.log(d/(S[k]*rate)))**2,())
        best=(1e9,())
        for j in range(i+1,m-(n-k-2)):
            pk=sum(cnt[i:j]); d=sum(b-a for a,b in isl[i:j])
            c=(np.log((pk+1)/(S[k]+1)))**2+(np.log(d/(S[k]*rate)))**2 - 0.8*min(gaps[j-1],0.6)
            r=dp(j,k+1)
            if c+r[0]<best[0]: best=(c+r[0],(j,)+r[1])
        return best
    _,cuts=dp(0,0)
    b=[0]+list(cuts)+[m]
    return [(isl[b[k]][0],isl[b[k+1]-1][1]) for k in range(n)]
