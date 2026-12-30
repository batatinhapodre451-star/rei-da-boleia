import {Network} from '../js/network.js';import {buildRoute} from '../js/route.js';import {Rig,wrap} from '../js/physics.js';import {spec} from '../js/state.js';
// piloto sem gráfico: segue o GPS e mede desvio da faixa; sem trânsito nem prédio
const n=new Network();const M={axleFront:3.9,axleRear:0,hitch:{x:.25},dims:{front:5.2,rear:1.6}};
const pairs=[['sp','santos'],['sp','rio'],['rio','bh'],['cwb','foz'],['mendoza','stgo'],['uru','bue'],['ssa','recife']];
for(const [A,B] of pairs)for(const [id,tr] of [['mb1113',{mass:3600,axle:5,dims:{front:1,rear:7}}],['s770',{mass:7000,axle:9.8,dims:{front:1.2,rear:12.4}}]]){
 const s=spec(id),c=n.city[A],R=buildRoute(n,c.depot.x,c.depot.z,n.city[B].depot),r=new Rig(n,s,M),k=n.dock(c.depot,1);r.place(k.x,k.z,k.heading);r.attach(tr,s.maxTon*.8);r.park=false;let t=0,worst=0,ws=0,mx=0,slow=0,i=0,wrong=0;
 for(;t<1500;t+=1/30){let bd=1e18;for(let q=i;q<Math.min(R.P.length,i+12);q++){const d=(R.P[q][0]-r.x)**2+(R.P[q][1]-r.z)**2;if(d<bd){bd=d;i=q}}const left=R.len-R.S[i];if(left<25)break;let a=i;while(a<R.P.length-1&&R.S[a]-R.S[i]<7+Math.abs(r.v)*.9)a++;const q=R.P[a],e=wrap(Math.atan2(q[1]-r.z,q[0]-r.x)-r.h);let b=a;while(b<R.P.length-1&&R.S[b]-R.S[i]<25+r.v*2.2)b++;const q2=R.P[b],q3=R.P[Math.max(0,b-1)],cv=Math.abs(wrap(Math.atan2(q2[1]-q3[1],q2[0]-q3[0])-r.h));const tgt=Math.max(4,25-cv*28-Math.abs(e)*20);
 r.update(1/30,{throttle:r.v<tgt?1:0,brake:r.v>tgt+1.5?.6:0,steer:Math.max(-1,Math.min(1,e*5)),sens:.5},1,[]);mx=Math.max(mx,r.v);const d=Math.sqrt(bd);if(R.S[i]>60&&d>worst){worst=d;ws=R.S[i]}if(r.v<1&&t>10)slow+=1/30}
 console.log(A,B,id,'t',t|0,'max',(mx*3.6)|0,'desvio',worst.toFixed(1),'em',ws|0,'/',R.len|0,'parado',slow|0,'dano',r.damage.toFixed(2),'carga',r.cargoDamage.toFixed(2),'chegou',R.len-R.S[i]<26)}
