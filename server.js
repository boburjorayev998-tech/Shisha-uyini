const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(fs.readFileSync(path.join(__dirname,'index.html')))});
const rooms=[],all=new Map();let ID=0;const GIFT={'❤️':1,'🌹':5,'🍫':10,'💍':50};
const send=(p,o)=>p.ws.readyState===1&&p.ws.send(JSON.stringify(o));
const txt=(v,n)=>String(v||'').trim().slice(0,n);
function state(rm){for(const p of rm.p)send(p,{t:'state',me:p.id,d:p.d,turn:rm.p[rm.turn%rm.p.length]?.id,busy:!!rm.round,
players:rm.p.map(x=>({id:x.id,n:x.n,a:x.a,x:x.x,r:x.r,h:x.h,near:x!==p&&x.r===p.r})),matches:[...p.m].filter(i=>all.has(i)).map(i=>({id:i,n:all.get(i).n}))})}
const say=(rm,o)=>rm.p.forEach(p=>send(p,o));
function finish(rm){const R=rm.round;if(!R)return;clearTimeout(R.timer);rm.round=null;const [a,b]=R.pair,ok=R.ans[a.id]&&R.ans[b.id];
if(ok){a.h++;b.h++;const n=(a.k[b.id]||0)+1;a.k[b.id]=b.k[a.id]=n;if(n>=3){a.m.add(b.id);b.m.add(a.id)}}
say(rm,{t:'result',ok:!!ok,ids:[a.id,b.id],text:ok?`${a.n} va ${b.n} o‘pishdi 💋`:`${a.n} va ${b.n}: rad etildi 💔`});rm.turn++;state(rm)}
new WebSocketServer({server:srv,maxPayload:4000}).on('connection',ws=>{let me,rm,last=0;
ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}if(!m)return;
if(m.t==='join'&&!me){const a=+m.a;if(!(a>=18&&a<100)||!txt(m.n,16))return;
me={ws,id:++ID,n:txt(m.n,16),a,x:m.x==='Qiz'?'Qiz':'Yigit',r:txt(m.r,20),d:50,h:0,k:{},m:new Set(),off:new Set()};all.set(me.id,me);
rm=rooms.find(r=>r.p.length<8);if(!rm)rooms.push(rm={p:[],turn:0,round:null});rm.p.push(me);return state(rm)}
if(!me)return;
if(m.t==='spin'&&!rm.round&&rm.p[rm.turn%rm.p.length]===me){const c=rm.p.filter(x=>x.x!==me.x&&!me.off.has(x.id)&&!x.off.has(me.id));
if(!c.length)return send(me,{t:'info',text:'Davrada qarama-qarshi jinsdan o‘yinchi yo‘q'});
const b=c[Math.random()*c.length|0];rm.round={pair:[me,b],ans:{},timer:setTimeout(()=>finish(rm),18000)};say(rm,{t:'spin',from:me.id,to:b.id,text:`Shisha ${b.n}ni ko‘rsatdi!`});state(rm)}
if(m.t==='ans'&&rm.round&&rm.round.pair.includes(me)){rm.round.ans[me.id]=!!m.v;if(Object.keys(rm.round.ans).length===2)finish(rm)}
if(m.t==='chat'&&txt(m.v,150)&&Date.now()-last>700){last=Date.now();rm.p.filter(p=>!p.off.has(me.id)).forEach(p=>send(p,{t:'chat',id:me.id,n:me.n,v:txt(m.v,150)}))}
const to=all.get(m.to);if(!to||to===me)return;
if(m.t==='pm'&&me.m.has(to.id)&&!to.off.has(me.id)&&txt(m.v,200)){const o={t:'pm',from:me.id,to:to.id,n:me.n,v:txt(m.v,200)};send(me,o);send(to,o)}
if(m.t==='gift'&&Object.hasOwn(GIFT,m.g)&&me.d>=GIFT[m.g]&&!to.off.has(me.id)){me.d-=GIFT[m.g];say(rm,{t:'info',text:`${me.n} ${to.n}ga ${m.g} sovg‘a qildi`});state(rm)}
if(m.t==='block'){me.off.add(to.id);me.m.delete(to.id);to.m.delete(me.id);state(rm)}
if(m.t==='report'){console.log('SHIKOYAT:',me.n,'->',to.n);send(me,{t:'info',text:'Shikoyat yozildi'})}});
ws.on('close',()=>{if(!me)return;all.delete(me.id);if(rm.round&&rm.round.pair.includes(me)){clearTimeout(rm.round.timer);rm.round=null}
const i=rm.p.indexOf(me);if(i<rm.turn%rm.p.length)rm.turn--;rm.p.splice(i,1);state(rm)})});
srv.listen(process.env.PORT||3000,()=>console.log('Ishladi! Brauzerda oching: http://localhost:3000'));
