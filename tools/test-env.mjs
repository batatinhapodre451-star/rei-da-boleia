import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const only=process.argv[2]?.split(',');fs.mkdirSync('shots',{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:960,height:540}});p.setDefaultTimeout(120000);
p.on('console',m=>['error','warning'].includes(m.type())&&!/ReadPixels/.test(m.text())&&console.log(m.text().slice(0,900)));p.on('pageerror',e=>console.log('ERRO',e.message));
await p.goto('http://localhost:'+(process.env.PORT||8347)+'/tools/test-env.html');await p.waitForFunction('window.ok');
const S={meiodia:['alta',{hour:11,weather:'limpo'}],por:['alta',{hour:17.7,weather:'limpo'},{look:[-60,5,-14]}],noite:['alta',{hour:22,weather:'limpo'}],temporal:['alta',{hour:15,weather:'temporal'},{strike:1}],neblina:['alta',{hour:8,weather:'neblina'}],
cabine:['alta',{hour:14,weather:'chuva',inCabin:true,speed:10}],limpador:['alta',{hour:14,weather:'chuva',inCabin:true,speed:10},{wiper:1,n:44}],solchuva:['alta',{hour:16.3,weather:'solchuva'},{look:[60,20,3]}],granizo:['alta',{hour:15,weather:'granizo'}],nublado:['media',{hour:10,weather:'nublado'}],baixa:['baixa',{hour:14,weather:'chuva',inCabin:true}]};
for(const k in S)if(!only||only.includes(k)){const a=S[k];console.log(k,JSON.stringify(await p.evaluate(a=>shot(...a),a)));await p.screenshot({path:`shots/env-${k}.png`})}
if(!only||only.includes('audio'))console.log('audio',JSON.stringify(await p.evaluate(async()=>{const a=new A();a.start();const an=a.ctx.createAnalyser();an.fftSize=8192;a.out.connect(an);const buf=new Float32Array(8192),R={};
const med=async(n,st,ms=700)=>{const t=performance.now();let mx=0,nan=0,sum=0,c=0;while(performance.now()-t<ms){a.update(.03,st);await new Promise(r=>setTimeout(r,30));an.getFloatTimeDomainData(buf);for(const v of buf){if(!(v===v))nan++;mx=Math.max(mx,Math.abs(v));sum+=v*v;c++}}R[n]=[+mx.toFixed(3),+Math.sqrt(sum/c).toFixed(4),nan]};
const st={rpm:600,load:0,speed:0,gear:0,surf:'asfalto',rain:0,wind:0,inCabin:false,brake:0,engineOn:true,retarder:0,blinker:0,reverse:false};
await med('lenta',st);await med('carga',{...st,rpm:1500,load:1,speed:20});await med('freiomotor',{...st,rpm:1900,retarder:1,speed:20});await med('chuva',{...st,rpm:1200,rain:1,wind:1,speed:20,inCabin:true,blinker:1,reverse:true});await med('nan',{rpm:NaN});
for(const n of ['air','gear','crash','coin','click','thunder','hook','refuel','toll'])a.play(n);a.horn(true);await med('efeitos',st);a.horn(false);await med('desl',{...st,engineOn:false},900);
for(let i=0;i<5;i++){const n=a.radio(true);await med(n,{...st,engineOn:false,inCabin:true},2200)}a.setVolume({master:.5,motor:.5,musica:.5});a.stop();return R})));
await b.close();
