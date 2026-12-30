// Nada pode segurar o caminhão na cidade: acelera fundo na avenida (50) e tem de passar bem do limite.
import {Rig} from '../js/physics.js';import {TRUCKS} from '../js/data.js';
const M={axleFront:3.9,axleRear:0,hitch:{x:.25},dims:{front:5.2,rear:1.6}};let bad=0;
for(const s of TRUCKS){const net={ground:()=>({y:0,surf:'asfalto',n:null}),nearest:()=>null},r=new Rig(net,s,M);r.place(0,0,0);r.attach({mass:s.maxTon<16?3600:7000,axle:8,dims:{front:1.2,rear:12}},s.maxTon*.7);r.park=false;let t50=0,t=0;for(;t<150;t+=1/60){r.update(1/60,{throttle:1,brake:0,steer:0,sens:.5},1,[]);if(!t50&&r.v*3.6>50)t50=t}const k=r.v*3.6;if(k<62)bad++;console.log(s.id,'0-50 em',t50.toFixed(0)+'s','final',k.toFixed(0),'de',s.vmax)}
console.log('presos',bad);process.exitCode=bad?1:0;
