const {chromium}=require('playwright');const fs=require('fs');const P=__dirname;
(async()=>{const mode=process.argv[2];const END=+fs.readFileSync(P+'/out/end.txt','utf8');const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 async function worker(times,od,ext){const pg=await b.newPage({viewport:{width:1080,height:1920}});await pg.goto('file://'+P+'/v_built.html');await pg.evaluate('document.fonts.ready');await pg.waitForTimeout(400);
  for(const [n,t] of times){await pg.evaluate(`render(${t})`);await pg.screenshot(ext=='png'?{path:`${od}/${n}.png`}:{path:`${od}/${n}.jpg`,type:'jpeg',quality:90})}}
 if(mode=='frames'){const od=P+'/out/prev';fs.mkdirSync(od,{recursive:true});await worker(process.argv.slice(3).map(x=>['f'+(+x).toFixed(2).padStart(6,'0'),+x]),od,'png')}
 else{const od=P+'/out/frames';fs.rmSync(od,{recursive:true,force:true});fs.mkdirSync(od);const N=Math.floor(END*30),W=4,ts=[];for(let i=0;i<N;i++)ts.push([String(i).padStart(5,'0'),i/30]);
  await Promise.all([...Array(W)].map((_,k)=>worker(ts.filter((_,i)=>i%W==k),od,'jpg')));console.log('frames',N,'END',END)}
 await b.close()})();
