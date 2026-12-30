// Radares fixos nas rodovias e na chegada das cidades: posição determinística, igual para todo mundo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { radarSpots } from './radar-spots.js';
export class Radars {
  constructor(scene, net) {
    this.net = net; this.list = radarSpots(net); this.near = null; this.last = null; this.t = 0;
    const part = (g, x, y, z, c) => { g.translate(x, y, z); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const geo = mergeGeometries([part(new THREE.CylinderGeometry(.09, .11, 4.2, 8), 0, 2.1, 0, '#8d9294'), part(new THREE.BoxGeometry(.5, .75, .6), 0, 4.2, 0, '#e9e6da'), part(new THREE.BoxGeometry(.52, .16, .62), 0, 3.98, 0, '#f4b81c'), part(new THREE.CylinderGeometry(.13, .13, .1, 12).rotateZ(Math.PI / 2), -.29, 4.32, 0, '#10161a'), part(new THREE.BoxGeometry(.7, 1, .5), 0, .5, 0, '#c9c6bb')]);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), 12); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh); this.o = new THREE.Object3D();
  }
  place(x, z) { const L = this.list.filter(r => (r.x - x) ** 2 + (r.z - z) ** 2 < 1.4e6).slice(0, 12); L.forEach((r, i) => { this.o.position.set(r.x, this.net.ground(r.x, r.z).y, r.z); this.o.rotation.y = -r.h; this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); }); this.mesh.count = L.length; this.mesh.instanceMatrix.needsUpdate = true; }
  // devolve o radar que acabou de ser cruzado, ou null. this.near = {r, d} do próximo à frente
  update(dt, rig) {
    this.t -= dt; if (this.t < 0) { this.t = 1; this.place(rig.x, rig.z); } this.near = null; const n = rig.near; if (!n || n.dist > n.e.half + 3) { this.last = null; return null; }
    const dir = Math.cos(rig.h) * n.e.tx[n.i] + Math.sin(rig.h) * n.e.tz[n.i] >= 0 ? 1 : -1; let hit = null;
    for (const r of n.e.radars || []) { if (r.dir !== dir) continue; const d = (r.s - n.s) * dir; if (d > 0 && d < 400 && (!this.near || d < this.near.d)) this.near = { r, d }; if (this.last && this.last.e === n.e && Math.abs(this.last.s - n.s) < 30 && (r.s - this.last.s) * dir > 0 && d <= 0) hit = r; }
    this.last = { e: n.e, s: n.s }; return hit;
  }
}
