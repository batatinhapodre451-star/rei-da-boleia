// Câmbio automático em pista reta sintética: conta trocas, vai e volta e tempo de aceleração.
import {Rig} from '../js/physics.js';import {TRUCKS} from '../js/data.js';
const M={axleFront:3.9,axleRear:0,hitch:{x:.25},dims:{front:5.2,rear:1.6}};let bad=0;const verbose=process.argv[2];
for(const s of TRUCKS)for(const load of [0,.6,1])for(const g of [0,.03,.06,.1])for(const mode of ['fundo','toques']){
 const e={type:'simple',tx:[1],tz:[0]};const net={ground:(x)=>({y:x*g,surf:'asfalto',n:null}),nearest:()=>null};
 const r=new Rig(net,s,M);r.place(0,0,0);r.pitch=Math.atan(g);if(load)r.attach({mass:s.maxTon<16?3600:7000,axle:8,dims:{front:1.2,rear:12}},s.maxTon*load);r.park=false;
 let last=r.gear,seq=[1],rev=0,skip=0,t60=0,t=0,dirPrev=0,tPrev=-9;
 for(;t<90;t+=1/60){const thr=mode==='fundo'?1:(t%3<2.2?1:0);r.update(1/60,{throttle:thr,brake:0,steer:0,sens:.5},1,[]);if(r.gear!==last){const d=Math.sign(r.gear-last);if(d!==dirPrev&&dirPrev&&t-tPrev<4)rev++;if(Math.abs(r.gear-last)>1)skip++;dirPrev=d;tPrev=t;last=r.gear;seq.push(last)}if(!t60&&r.v>60/3.6)t60=t}
 const f=rev>2||skip>0||r.v<-.1||(mode==='fundo'&&r.v<.8);if(f)bad++;if(f&&(verbose||bad<14)||verbose===s.id)console.log(f?'RUIM':'ok  ',s.id,'carga',load,'rampa',g,mode,'vai-e-volta',rev,'final',(r.v*3.6).toFixed(0)+'km/h',r.gear+'a','0-60',t60.toFixed(0),'seq',seq.slice(0,22).join(''))}
console.log('casos ruins',bad,'de',TRUCKS.length*24);process.exitCode=bad?1:0;
