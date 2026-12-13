import json,numpy as np,soundfile as sf,re
SR=44100;END=float(open('out/end.txt').read());N=int(END*SR)
vt=json.load(open('vo/vt.json'))['t1'];du=json.load(open('vo/durs.json'))
v=np.zeros(N)
for i,t in enumerate(vt):
    x,sr=sf.read(f'vo/t1_{i}.wav');assert sr==SR;a=int(t*SR);v[a:a+len(x)]+=x[:N-a]
# música alegre: pulsos tipo ukelele, 116 bpm, C G Am F
m=np.zeros(N);beat=60/116;ch=[[261.6,329.6,392.0],[246.9,293.7,392.0],[220.0,261.6,329.6],[174.6,220.0,261.6]]
k=0;t=0.0
while t<END:
    c=ch[(k//8)%4];tt=np.arange(int(0.5*SR))/SR;a=int(t*SR)
    for j,f in enumerate(c):
        s=(np.sin(2*np.pi*f*tt)+0.4*np.sin(4*np.pi*f*tt)+0.15*np.sin(6*np.pi*f*tt))*np.exp(-tt*9)
        o=a+int(j*0.012*SR);seg=s[:max(0,N-o)];m[o:o+len(seg)]+=seg*(0.9 if k%2==0 else 0.6)
    if k%4==0:  # bajo
        f=c[0]/2;s=np.sin(2*np.pi*f*tt)*np.exp(-tt*5);seg=s[:max(0,N-a)];m[a:a+len(seg)]+=seg*1.2
    t+=beat/2;k+=1
m=m/np.abs(m).max()*0.07
fade=np.minimum(1,(END-np.arange(N)/SR)/1.2);m*=np.clip(fade,0,1)
# pops en cambios de plano
h=open('v_built.html').read();SH=re.search(r"const SH=\[(.*?)\];",h,re.S).group(1)
p=np.zeros(N);VT=vt;DU=[du[f't1_{i}'] for i in range(len(vt))]
for e in re.findall(r"\[([^\[\]]*?),'s\w+'\]",SH):
    tt0=eval(e.replace('S(','VT[(').replace(')','')+'' if False else re.sub(r"S\((\d+)\)",r"VT[\1]",e).replace('DU[','DU['))
    tt=np.arange(int(0.12*SR))/SR;f=1200+700*np.exp(-tt*50);s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*35)*0.05
    a=int(tt0*SR);seg=s[:max(0,N-a)];p[a:a+len(seg)]+=seg
out=v+m+p;out=out/max(1,np.abs(out).max()/0.95)
sf.write('out/mix.wav',out,SR);print('ok',END)
