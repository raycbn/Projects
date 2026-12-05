import asyncio,sys,os,json,shutil,importlib.util
P=os.path.dirname(os.path.abspath(__file__))
sp=importlib.util.spec_from_file_location("lines",P+"/lines.py");l=importlib.util.module_from_spec(sp);sp.loader.exec_module(l)
vt=json.load(open(P+"/vo/vt.json"))["t1"];du=json.load(open(P+"/vo/durs.json"))
END=round(vt[-1]+du[f"t1_{len(vt)-1}"]+1.0,2)
h=open(P+"/v.html").read().replace("__VT__",json.dumps(vt)).replace("__DURS__",json.dumps([du[f"t1_{i}"] for i in range(len(vt))])).replace("__LINES__",json.dumps(l.T["t1"],ensure_ascii=False)).replace("__END__",str(END))
open(P+"/v_built.html","w").write(h)
print(END)
