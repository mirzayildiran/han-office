// Tiny walk graph: nodes are floor points, edges are straight walkable lines. Dijkstra is plenty.
export class YolAgi {
  constructor({ D, K }) {
    this.D = D;
    this.komsu = {};
    for (const id of Object.keys(D)) this.komsu[id] = [];
    for (const [a, b] of K) {
      const w = D[a].distanceTo(D[b]);
      this.komsu[a].push([b, w]);
      this.komsu[b].push([a, w]);
    }
  }

  enYakin(p) {
    let en = null, d = Infinity;
    for (const [id, q] of Object.entries(this.D)) {
      const x = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
      if (x < d) { d = x; en = id; }
    }
    return en;
  }

  // list of node ids from a to b (inclusive)
  bul(a, b) {
    if (a === b) return [a];
    const mesafe = { [a]: 0 }, once = {}, acik = new Set([a]), kapali = new Set();
    while (acik.size) {
      let u = null, du = Infinity;
      for (const n of acik) if (mesafe[n] < du) { du = mesafe[n]; u = n; }
      acik.delete(u);
      kapali.add(u);
      if (u === b) break;
      for (const [v, w] of this.komsu[u]) {
        if (kapali.has(v)) continue;
        const alt = du + w;
        if (alt < (mesafe[v] ?? Infinity)) { mesafe[v] = alt; once[v] = u; acik.add(v); }
      }
    }
    if (!(b in mesafe)) return [a, b];
    const yol = [b];
    while (yol[0] !== a) yol.unshift(once[yol[0]]);
    return yol;
  }

  // world points from position p to node b; starts from the nearest node to p
  noktalar(p, b) {
    const a = this.enYakin(p);
    return this.bul(a, b).map((id) => this.D[id].clone());
  }
}
