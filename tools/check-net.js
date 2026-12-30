import {Network,RING} from '../js/network.js';
console.time('net');const n=new Network();console.timeEnd('net');
let tot=0;for(const e of n.edges)if(!e.loop){tot+=e.len;let g=0,c=0;for(let i=1;i<e.n;i++){g=Math.max(g,Math.abs(e.y[i]-e.y[i-1])/10);c=Math.max(c,Math.abs(e.tx[i]*e.tz[i-1]-e.tz[i]*e.tx[i-1])/10)}console.log(e.a,e.b,e.len|0,'grade',g.toFixed(3),'minR',(1/c)|0,'y',Math.min(...e.y)|0,Math.max(...e.y)|0)}
console.log('total',tot);
for(const c of n.cities){const a=c.crossings;let m=9;a.forEach((v,i)=>{const w=(i+1<a.length?a[i+1]:a[0]+6.283)-v;m=Math.min(m,w)});console.log(c.id,'gap',(m*57.3)|0,'coast',n.coast(c.x,c.z)|0)}
for(const e of n.edges)for(const f of n.edges)if(e.id<f.id&&!e.loop&&!f.loop){for(let i=0;i<e.n;i+=3){if(n.cityAt(e.x[i],e.z[i],900))continue;for(let j=0;j<f.n;j+=3)if((e.x[i]-f.x[j])**2+(e.z[i]-f.z[j])**2<1600){console.log('CROSS',e.a,e.b,f.a,f.b,i,j);i=e.n;break}}}
for(const p of n.pads)for(const q of n.pads)if(p.id<q.id&&(p.x-q.x)**2+(p.z-q.z)**2<8000)console.log('PADS',p.name,q.name);
for(const p of n.pads){for(let u=-1;u<=1;u+=.25)for(let v=-1;v<=1;v+=.25){const x=p.x+p.tx*u*p.hl-p.tz*v*p.hw,z=p.z+p.tz*u*p.hl+p.tx*v*p.hw;const r=n.nearest(x,z,e=>e!==p.e);if(r&&r.dist<r.e.half){console.log('PADROAD',p.name,p.city||'');u=v=9}}}
console.time('h');for(let i=0;i<1e4;i++)n.heightAt(i*7,i*3);console.timeEnd('h');
