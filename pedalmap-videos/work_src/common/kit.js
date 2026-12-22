// Utilidades de los reels con voz: escenas por tiempo, rebotes y subtítulos de 1-3 palabras.
const $=id=>document.getElementById(id);
const cl=x=>Math.max(0,Math.min(1,x)), ease=x=>1-Math.pow(1-cl(x),3);
const back=t=>{const c=1.9;t=cl(t);return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const OFF=0.15; // la voz empieza en este segundo del vídeo
function pop(id,lt,d=0,rot=0){const e=$(id);e.style.transform=`rotate(${rot}deg) scale(${back((lt-d)/0.35)})`;e.style.opacity=lt>d?1:0}
function up(id,lt,d=0,px=500,rot=0){const e=$(id);e.style.transform=`translateY(${(1-ease((lt-d)/0.4))*px}px) rotate(${rot}deg)`;e.style.opacity=lt>d?1:0}
function fade(id,lt,d=0){$(id).style.opacity=ease((lt-d)/0.25)}
// ciclista de perfil, silueta sin cara; (0,0) = suelo entre las dos ruedas
function bike(color,extra=''){return `<g stroke="#1E1E1E" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round">
<circle cx="-85" cy="-55" r="55"/><circle cx="85" cy="-55" r="55"/><path d="M-85 -55L-25 -125H55L5 -55ZM55 -125L85 -55M55 -125L48 -152h24M-25 -125l-8 -22h-18"/>
<path d="M-35 -160L5 -115L-5 -60" stroke-width="20"/><path d="M-38 -165Q-10 -235 40 -228" stroke="${color}" stroke-width="44"/><path d="M28 -222L62 -160" stroke-width="18"/>
<circle cx="70" cy="-258" r="32" fill="#F2D3B0"/><path d="M38 -262Q50 -306 102 -275Z" fill="${color}"/></g>${extra}`}
function captions(words,keys){
 const ch=[];let c=[];
 words.forEach(w=>{const len=c.reduce((n,x)=>n+x.w.length+1,0)+w.w.length;if(c.length&&(c.length>=3||len>17)){ch.push(c);c=[]}c.push(w);if(/[.,?!…:]»?,?$/.test(w.w)){ch.push(c);c=[]}});
 if(c.length)ch.push(c);
 const C=ch.map((g,i)=>({s:g[0].s+OFF,e:(ch[i+1]?ch[i+1][0].s:g.at(-1).e+0.6)+OFF,h:g.map(x=>keys.test(x.w)?`<i>${x.w}</i>`:x.w).join(' ').replace(/[,.]$/,'')}));
 return t=>{const k=C.find(x=>t>=x.s&&t<x.e);$('cap').innerHTML=k?`<span style="transform:scale(${0.85+0.15*back((t-k.s)/0.18)})">${k.h}</span>`:''}
}
function run(T,BG,draw,cap){
 window.render=t=>{let s=0;while(s<BG.length-1&&t>=T[s+1])s++;
  for(let i=0;i<BG.length;i++)$('s'+i).style.visibility=i===s?'visible':'hidden';
  document.body.style.background=BG[s];draw(s,t-T[s],t);cap&&cap(t)};
 render(0);
}
