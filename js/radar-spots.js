export function radarSpots(net) {
  const L = []; for (const e of net.edges) { e.radars = []; if (e.loop) continue; const want = [[330, -1], [e.len - 330, 1]]; let d = 1; for (let s = 1250; s < e.len - 1250; s += 2700) { want.push([s + (d > 0 ? 0 : 420), d]); d = -d; }
    for (let [s, dir] of want) { for (let k = 0; k < 8 && net.facilities.some(f => f.e === e && Math.abs(f.s - s) < (s < 420 || s > e.len - 420 ? 45 : 190)); k++) s += 60 * (s < 420 ? 0 : s > e.len - 420 ? 0 : 1); if (net.facilities.some(f => f.e === e && Math.abs(f.s - s) < 45)) continue; const p = net.at(e, s, dir * (e.half + 1.8)), r = { s, dir, e, x: p.x, z: p.z, h: Math.atan2(p.tz * dir, p.tx * dir) }; e.radars.push(r); L.push(r); } } return L;
}
