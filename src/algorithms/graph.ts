export type GraphAlgorithm = 'bfs' | 'dfs' | 'dijkstra' | 'kruskal' | 'prim'

export type GraphNode = { id: string; x: number; y: number }
export type GraphEdge = { a: string; b: string; w: number }

export type Graph = { nodes: GraphNode[]; edges: GraphEdge[] }

const PRESET_POS: Record<string, [number, number]> = {
  A: [70, 180], B: [200, 75], C: [200, 285], D: [340, 180], H: [340, 40], E: [480, 75], F: [480, 285], G: [610, 180]
}

export const DEFAULT_GRAPH_TEXT = 'A-B:4, A-C:2, B-C:1, B-H:7, B-D:5, C-D:8, C-F:10, D-E:2, D-F:6, H-E:3, E-G:4, F-G:3'

export function layoutNodes(ids: string[]): GraphNode[] {
  if (ids.every(id => PRESET_POS[id])) return ids.map(id => ({ id, x: PRESET_POS[id][0], y: PRESET_POS[id][1] }))
  const n = ids.length
  return ids.map((id, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2
    return { id, x: Math.round(340 + Math.cos(a) * 270), y: Math.round(170 + Math.sin(a) * 130) }
  })
}

/** Parse "A-B:4, B-C" (weight defaults to 1). Lone names like "Z" add isolated nodes. */
export function parseGraph(text: string): { graph: Graph; error: string | null } {
  const ids: string[] = []
  const edges: GraphEdge[] = []
  let error: string | null = null
  const addId = (id: string) => { if (!ids.includes(id)) ids.push(id) }
  for (const raw of text.split(/[,;\n]+/)) {
    const tok = raw.trim().toUpperCase()
    if (!tok) continue
    const m = tok.match(/^([A-Z0-9]{1,3})\s*(?:-\s*([A-Z0-9]{1,3})\s*(?::\s*(\d{1,3}))?)?$/)
    if (!m) { error = `Could not read "${raw.trim()}". Use A-B:4`; continue }
    const [, a, b, w] = m
    addId(a)
    if (!b) continue
    if (a === b) { error = `Self-loop ${a}-${b} ignored.`; continue }
    addId(b)
    const existing = edges.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))
    if (existing) existing.w = Number(w ?? 1)
    else edges.push({ a, b, w: Number(w ?? 1) })
  }
  if (ids.length > 12) { error = 'Max 12 nodes; extra nodes dropped.' }
  const keep = ids.slice(0, 12)
  const graph = { nodes: layoutNodes(keep), edges: edges.filter(e => keep.includes(e.a) && keep.includes(e.b)).slice(0, 30) }
  if (!graph.nodes.length) return { graph: { nodes: layoutNodes(['A']), edges: [] }, error: error ?? 'Graph is empty.' }
  return { graph, error }
}

export function graphToText(g: Graph): string {
  const isolated = g.nodes.filter(n => !g.edges.some(e => e.a === n.id || e.b === n.id)).map(n => n.id)
  return [...g.edges.map(e => `${e.a}-${e.b}:${e.w}`), ...isolated].join(', ')
}

export function randomGraphText(): string {
  const n = 6 + Math.floor(Math.random() * 4)
  const ids = 'ABCDEFGHIJ'.slice(0, n).split('')
  const edges: string[] = []
  const has = new Set<string>()
  const add = (a: string, b: string) => {
    const k = [a, b].sort().join('')
    if (a === b || has.has(k)) return
    has.add(k); edges.push(`${a}-${b}:${1 + Math.floor(Math.random() * 9)}`)
  }
  for (let i = 1; i < n; i++) add(ids[i], ids[Math.floor(Math.random() * i)])
  for (let k = 0; k < Math.floor(n / 2) + 1; k++) add(ids[Math.floor(Math.random() * n)], ids[Math.floor(Math.random() * n)])
  return edges.join(', ')
}

// What the algorithm's helper structure looks like at this step ("under the hood").
export type HoodKind = 'queue' | 'stack' | 'callstack' | 'heap' | 'uf'
export type HoodItem = { key: string; label: string; sub?: string }
export type Hood = { kind: HoodKind; items: HoodItem[]; hot: string[]; out: string[]; op: string }

export type GraphStep = {
  visited: string[]
  frontier: string[]
  current: string | null
  activeEdge: [string, string] | null
  treeEdges: [string, string][]
  dist: Record<string, number> | null
  order: string[]
  line: number
  description: string
  hood?: Hood
}

export type Frontier = 'queue' | 'stack'

export const graphPseudocode: Record<GraphAlgorithm, string[]> = {
  bfs: [
    'queue = [start]; mark start',
    'while queue not empty',
    '  u = queue.dequeue()',
    '  visit(u)',
    '  for each neighbor v of u',
    '    if v not marked: mark v; enqueue(v)'
  ],
  dfs: [
    'dfs(u):',
    '  mark u; visit(u)',
    '  for each neighbor v of u',
    '    if v not marked',
    '      dfs(v)',
    '  return (backtrack)'
  ],
  dijkstra: [
    'dist[*] = ∞; dist[start] = 0',
    'pq = {(0, start)}',
    'while pq not empty',
    '  u = extract-min(pq); skip if already settled',
    '  for each edge (u, v, w)',
    '    if dist[u] + w < dist[v]',
    '      dist[v] = dist[u] + w; pq.push((dist[v], v))'
  ],
  kruskal: [
    'sort edges by weight',
    'make-set(v) for every vertex',
    'for each edge (u, v, w) in order',
    '  if find(u) != find(v)',
    '    union(u, v); add edge to tree',
    '  else: skip (it would close a cycle)',
    'return tree'
  ],
  prim: [
    'tree = {start}; push edges of start into pq',
    'while pq not empty',
    '  (w, u, v) = extract-min(pq)',
    '  if v already in tree: skip',
    '  add v and edge (u, v) to tree',
    '  push every edge (v, x) with x not in tree',
    'return tree'
  ]
}

// BFS with the queue swapped for a stack: same code, different container.
export const bfsStackPseudocode = [
  'stack = [start]; mark start',
  'while stack not empty',
  '  u = stack.pop()   // newest first',
  '  visit(u)',
  '  for each neighbor v of u',
  '    if v not marked: mark v; push(v)'
]

export const graphComplexity: Record<GraphAlgorithm, { best: string; average: string; worst: string; space: string }> = {
  bfs: { best: 'O(V+E)', average: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
  dfs: { best: 'O(V+E)', average: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
  dijkstra: { best: 'O(E log V)', average: 'O(E log V)', worst: 'O(E log V)', space: 'O(V)' },
  kruskal: { best: 'O(E log E)', average: 'O(E log E)', worst: 'O(E log E)', space: 'O(V)' },
  prim: { best: 'O(E log V)', average: 'O(E log V)', worst: 'O(E log V)', space: 'O(E)' }
}

export function neighbors(graph: Graph, id: string): { v: string; w: number }[] {
  return graph.edges
    .filter(e => e.a === id || e.b === id)
    .map(e => ({ v: e.a === id ? e.b : e.a, w: e.w }))
    .sort((x, y) => x.v.localeCompare(y.v))
}

// A small binary min-heap that remembers each entry's key, so the view can follow entries around.
type Entry<T> = { key: string; pri: number; tie: string; val: T }
function minHeap<T>() {
  const a: Entry<T>[] = []
  const less = (i: number, j: number) => a[i].pri < a[j].pri || (a[i].pri === a[j].pri && a[i].tie < a[j].tie)
  const swap = (i: number, j: number) => { [a[i], a[j]] = [a[j], a[i]] }
  return {
    a,
    push(e: Entry<T>) {
      a.push(e)
      let i = a.length - 1
      while (i > 0 && less(i, (i - 1) >> 1)) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 }
    },
    pop(): Entry<T> {
      const top = a[0], last = a.pop()!
      if (a.length) {
        a[0] = last
        let i = 0
        for (;;) {
          const l = 2 * i + 1, r = l + 1
          let c = i
          if (l < a.length && less(l, c)) c = l
          if (r < a.length && less(r, c)) c = r
          if (c === i) break
          swap(i, c); i = c
        }
      }
      return top
    }
  }
}

export function generateGraphSteps(graph: Graph, start: string, algorithm: GraphAlgorithm, mode: Frontier = 'queue'): GraphStep[] {
  const steps: GraphStep[] = []
  const visited: string[] = []
  const order: string[] = []
  const tree: [string, string][] = []
  let dist: Record<string, number> | null = null
  let hood: () => Omit<Hood, 'hot' | 'out' | 'op'> = () => ({ kind: 'queue', items: [] })
  const push = (frontier: string[], current: string | null, activeEdge: [string, string] | null, line: number, description: string, h: { op?: string; hot?: string[]; out?: string[] } = {}) =>
    steps.push({ visited: [...visited], frontier: [...frontier], current, activeEdge, treeEdges: [...tree], dist: dist ? { ...dist } : null, order: [...order], line, description, hood: { ...hood(), hot: h.hot ?? [], out: h.out ?? [], op: h.op ?? '' } })

  if (algorithm === 'bfs') {
    const lifo = mode === 'stack'
    const marked = new Set([start])
    const box = [start]
    const name = lifo ? 'stack' : 'queue'
    hood = () => ({ kind: lifo ? 'stack' : 'queue', items: box.map(v => ({ key: v, label: v })) })
    push(box, null, null, 0, lifo ? `Push start node ${start} onto the stack.` : `Enqueue start node ${start}.`, { op: lifo ? `push(${start})` : `enqueue(${start})`, hot: [start] })
    while (box.length) {
      push(box, null, null, 1, `${lifo ? 'Stack' : 'Queue'}: [${box.join(', ')}].`)
      const u = lifo ? box[box.length - 1] : box[0]
      push(box, null, null, 2, lifo ? `Pop ${u}, the newest item. Last in, first out: the search dives deep instead of spreading out.` : `Dequeue ${u}, the oldest item. First in, first out: nodes leave in the order they were found.`, { op: lifo ? `pop() → ${u}` : `dequeue() → ${u}`, out: [u] })
      if (lifo) box.pop(); else box.shift()
      visited.push(u); order.push(u)
      push(box, u, null, 3, `Visit ${u}.`)
      for (const { v } of neighbors(graph, u)) {
        push(box, u, [u, v], 4, `Inspect edge ${u} — ${v}.`)
        if (!marked.has(v)) {
          marked.add(v); box.push(v); tree.push([u, v])
          push(box, u, [u, v], 5, `${v} is new: mark it and ${lifo ? 'push it' : 'enqueue it'}.`, { op: lifo ? `push(${v})` : `enqueue(${v})`, hot: [v] })
        }
      }
    }
    push([], null, null, 1, `${lifo ? 'Stack' : 'Queue'} empty. Order: ${order.join(' → ')}.${lifo ? ' Same code as BFS, but the stack made it go deep like DFS.' : ''}`, { op: `${name} empty` })
    return steps
  }

  if (algorithm === 'dfs') {
    const marked = new Set<string>()
    const stack: string[] = []
    hood = () => ({ kind: 'callstack', items: stack.map(v => ({ key: v, label: v, sub: `dfs(${v})` })) })
    const dfs = (u: string, parent: string | null) => {
      stack.push(u); marked.add(u); visited.push(u); order.push(u)
      if (parent) tree.push([parent, u])
      push(stack, u, parent ? [parent, u] : null, 1, `Enter ${u}: mark and visit.`, { op: `call dfs(${u})`, hot: [u] })
      for (const { v } of neighbors(graph, u)) {
        push(stack, u, [u, v], 2, `Inspect edge ${u} — ${v}.`)
        if (!marked.has(v)) {
          push(stack, u, [u, v], 4, `${v} is unvisited: recurse into ${v}.`)
          dfs(v, u)
        } else push(stack, u, [u, v], 3, `${v} already visited. Skip.`)
      }
      push(stack, u, null, 5, `${u} finished. Return to ${stack[stack.length - 2] ?? 'the caller'}.`, { op: `return from dfs(${u})`, out: [u] })
      stack.pop()
    }
    push([], null, null, 0, `Call dfs(${start}). Each call waits on the call stack until its neighbors are done.`)
    dfs(start, null)
    push([], null, null, 5, `DFS order: ${order.join(' → ')}.`, { op: 'call stack empty' })
    return steps
  }

  if (algorithm === 'dijkstra') {
    dist = Object.fromEntries(graph.nodes.map(n => [n.id, Infinity]))
    dist[start] = 0
    const parent: Record<string, string> = {}
    const pq = minHeap<string>()
    let seq = 0
    hood = () => ({ kind: 'heap', items: pq.a.map(e => ({ key: e.key, label: e.val, sub: String(e.pri) })) })
    const front = () => [...new Set(pq.a.filter(e => !visited.includes(e.val)).map(e => e.val))]
    push([], null, null, 0, `All distances ∞ except ${start} = 0.`)
    const k0 = `${start}#${seq++}`
    pq.push({ key: k0, pri: 0, tie: start, val: start })
    push(front(), null, null, 1, `Push (0, ${start}) into the min-heap.`, { op: `push(${start}:0)`, hot: [k0] })
    while (pq.a.length) {
      push(front(), null, null, 2, `Heap: ${pq.a.map(e => `${e.val}:${e.pri}`).join(', ')}. The smallest is always at the root.`)
      const top = pq.pop(), u = top.val
      if (visited.includes(u)) {
        push(front(), null, null, 3, `Extract ${u}:${top.pri}, but ${u} is already settled with ${dist[u]}. Stale entry: skip it.`, { op: `extract-min → ${u}:${top.pri} (stale)`, out: [top.key] })
        continue
      }
      visited.push(u); order.push(u)
      if (parent[u]) tree.push([parent[u], u])
      push(front(), u, parent[u] ? [parent[u], u] : null, 3, `Extract ${u} (dist ${dist[u]}) from the root. It is now settled.`, { op: `extract-min → ${u}:${top.pri}`, out: [top.key] })
      for (const { v, w } of neighbors(graph, u)) {
        if (visited.includes(v)) continue
        push(front(), u, [u, v], 4, `Edge ${u} → ${v}, weight ${w}.`)
        const cand = dist[u] + w
        if (cand < dist[v]) {
          const old = dist[v]
          dist[v] = cand; parent[v] = u
          const key = `${v}#${seq++}`
          pq.push({ key, pri: cand, tie: v, val: v })
          push(front(), u, [u, v], 6, `${dist[u]} + ${w} = ${cand} < ${old === Infinity ? '∞' : old}: update dist[${v}] and push (${cand}, ${v}). It sifts up past larger keys.`, { op: `push(${v}:${cand})`, hot: [key] })
        } else push(front(), u, [u, v], 5, `${dist[u]} + ${w} = ${cand} ≥ ${dist[v]}: no improvement.`)
      }
    }
    push([], null, null, 2, `Heap empty. Shortest distances from ${start} are final.`, { op: 'heap empty' })
    return steps
  }

  const edgeLabel = (e: GraphEdge) => `${e.a}-${e.b}:${e.w}`
  const total = () => tree.reduce((s, [a, b]) => s + (graph.edges.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))?.w ?? 0), 0)

  if (algorithm === 'kruskal') {
    const sorted = [...graph.edges].sort((x, y) => x.w - y.w || edgeLabel(x).localeCompare(edgeLabel(y)))
    const ids = graph.nodes.map(n => n.id).sort()
    const parent: Record<string, string> = Object.fromEntries(ids.map(v => [v, v]))
    const rank: Record<string, number> = Object.fromEntries(ids.map(v => [v, 0]))
    let made = false
    hood = () => ({ kind: 'uf', items: made ? ids.map(v => ({ key: v, label: v, sub: parent[v] })) : [] })
    const find = (x: string): { root: string; hops: number } => {
      let r = x, hops = 0
      while (parent[r] !== r) { r = parent[r]; hops++ }
      let c = x
      while (parent[c] !== r && c !== r) { const nx = parent[c]; parent[c] = r; c = nx }
      return { root: r, hops }
    }
    let rest = sorted.map(edgeLabel)
    push(rest, null, null, 0, `Sort all ${sorted.length} edges by weight: ${rest.slice(0, 6).join(', ')}${rest.length > 6 ? ', …' : ''}.`)
    made = true
    push(rest, null, null, 1, `Every vertex starts in its own set (parent = itself).`, { op: `make-set × ${ids.length}` })
    for (const e of sorted) {
      rest = rest.slice(1)
      push(rest, null, [e.a, e.b], 2, `Next cheapest edge: ${e.a} — ${e.b} (weight ${e.w}).`)
      const fa = find(e.a), fb = find(e.b)
      push(rest, null, [e.a, e.b], 3, `find(${e.a}) = ${fa.root}, find(${e.b}) = ${fb.root}.`, { op: `find(${e.a}) = ${fa.root} · find(${e.b}) = ${fb.root}`, hot: [fa.root, fb.root] })
      if (fa.root === fb.root) {
        push(rest, null, [e.a, e.b], 5, `Same set: ${e.a} and ${e.b} are already connected, so this edge would close a cycle. Skip.`, { op: 'same root → skip' })
        continue
      }
      const [hi, lo] = rank[fa.root] >= rank[fb.root] ? [fa.root, fb.root] : [fb.root, fa.root]
      parent[lo] = hi
      if (rank[hi] === rank[lo]) rank[hi]++
      tree.push([e.a, e.b])
      for (const v of [e.a, e.b]) if (!visited.includes(v)) visited.push(v)
      order.push(`${e.a}-${e.b}`)
      push(rest, null, [e.a, e.b], 4, `Different sets: union them (${lo} now points to ${hi}) and add ${e.a} — ${e.b}. Tree weight ${total()}.`, { op: `union(${fa.root}, ${fb.root})`, hot: [lo, hi] })
      if (tree.length === ids.length - 1) { push(rest, null, null, 6, `${tree.length} edges = V − 1: the tree spans every vertex. Remaining edges can be ignored.`); break }
    }
    const comps = ids.filter(v => find(v).root === v).length
    push([], null, null, 6, comps > 1 ? `Done. The graph is disconnected, so this is a forest of ${comps} trees, total weight ${total()}.` : `Minimum spanning tree complete: ${tree.length} edges, total weight ${total()}.`, { op: 'done' })
    return steps
  }

  // prim
  const inTree = new Set<string>()
  const pq = minHeap<{ u: string; v: string; w: number }>()
  hood = () => ({ kind: 'heap', items: pq.a.map(e => ({ key: e.key, label: `${e.val.u}${e.val.v}`, sub: String(e.pri) })) })
  const front = () => [...new Set(pq.a.map(e => e.val.v).filter(v => !inTree.has(v)))]
  const addEdges = (u: string, line: number) => {
    for (const { v, w } of neighbors(graph, u)) {
      if (inTree.has(v)) continue
      const key = `${u}${v}`
      pq.push({ key, pri: w, tie: key, val: { u, v, w } })
      push(front(), u, [u, v], line, `Push edge ${u} — ${v} (weight ${w}) into the min-heap.`, { op: `push(${u}${v}:${w})`, hot: [key] })
    }
  }
  inTree.add(start); visited.push(start); order.push(start)
  push([], start, null, 0, `Start the tree at ${start}.`)
  addEdges(start, 0)
  while (pq.a.length) {
    push(front(), null, null, 1, `Heap: ${pq.a.map(e => `${e.val.u}${e.val.v}:${e.pri}`).join(', ')}.`)
    const top = pq.pop(), { u, v, w } = top.val
    if (inTree.has(v)) {
      push(front(), null, [u, v], 3, `Extract ${u} — ${v} (${w}), but ${v} is already in the tree. Skip.`, { op: `extract-min → ${u}${v}:${w} (skip)`, out: [top.key] })
      continue
    }
    push(front(), null, [u, v], 2, `Cheapest edge leaving the tree: ${u} — ${v} (weight ${w}).`, { op: `extract-min → ${u}${v}:${w}`, out: [top.key] })
    inTree.add(v); visited.push(v); order.push(v); tree.push([u, v])
    push(front(), v, [u, v], 4, `Add ${v} to the tree. Tree weight ${total()}.`)
    addEdges(v, 5)
  }
  const missed = graph.nodes.length - inTree.size
  push([], null, null, 6, missed ? `Heap empty. ${missed} vertex${missed === 1 ? ' is' : 'es are'} unreachable from ${start}, so the tree covers only this component (weight ${total()}).` : `Minimum spanning tree complete: ${tree.length} edges, total weight ${total()}.`, { op: 'heap empty' })
  return steps
}
