// Data structures as step-by-step programs.
// A module starts from some initial contents, then runs a short program of operations
// ("push 15, pop, peek"). Every operation records snapshots the visualizer can play back.

export type StructId = 'array' | 'linkedlist' | 'stack' | 'queue' | 'deque' | 'hashtable' | 'bst' | 'heap' | 'trie' | 'unionfind'
export type Item = { id: number; v: string }
export type Tone = 'hot' | 'cmp' | 'ok' | 'bad' | 'new' | 'path'
export type Ptr = { label: string; slot?: number; id?: number; tone?: 'hot' | 'cold' }
export type LNode = { id: number; v: string; next: number | null }
export type TNode = { id: number; v: string; x: number; depth: number; parent: number | null }

export type DSStep = {
  line: number
  description: string
  op: number                 // index into the program; -1 = initial contents, ops.length = finished
  opText: string
  slots?: (Item | null)[]    // array, stack, queue, heap
  nodes?: LNode[]            // linked list, in display order
  head?: number | null
  buckets?: Item[][]         // hash table
  tree?: TNode[]             // bst, trie, union-find forest
  ends?: number[]            // trie: ids of nodes that end a word
  tones: Record<number, Tone>       // by item id
  slotTones: Record<number, Tone>   // by slot / bucket index
  ptrs: Ptr[]
  float: { v: string; note: string } | null
  vars: [string, string][]
  stat: [number, number]
  mark: '' | 'op' | 'ok' | 'miss' | 'err'
}

type ArgKind = 'none' | 'value' | 'index' | 'index value' | 'key' | 'word' | 'pair'
export type OpDef = { name: string; arg: ArgKind; aliases?: string[] }
export type ParsedOp = { name: string; args: string[]; text: string }

export const LIMITS = { array: 10, stack: 8, queue: 6, deque: 8, list: 8, buckets: 7, keys: 14, bst: 15, heap: 15, trie: 30, words: 10, uf: 10, ops: 24 }

export const OPS: Record<StructId, OpDef[]> = {
  array: [{ name: 'get', arg: 'index' }, { name: 'set', arg: 'index value' }, { name: 'insert', arg: 'index value' }, { name: 'delete', arg: 'index', aliases: ['remove'] }, { name: 'search', arg: 'value', aliases: ['find'] }],
  linkedlist: [{ name: 'prepend', arg: 'value', aliases: ['addfirst', 'push'] }, { name: 'append', arg: 'value', aliases: ['addlast', 'add'] }, { name: 'find', arg: 'value', aliases: ['search'] }, { name: 'remove', arg: 'value', aliases: ['delete'] }, { name: 'reverse', arg: 'none' }],
  stack: [{ name: 'push', arg: 'value' }, { name: 'pop', arg: 'none' }, { name: 'peek', arg: 'none', aliases: ['top'] }],
  queue: [{ name: 'enqueue', arg: 'value', aliases: ['enq', 'push', 'offer'] }, { name: 'dequeue', arg: 'none', aliases: ['deq', 'poll'] }, { name: 'peek', arg: 'none', aliases: ['front'] }],
  hashtable: [{ name: 'put', arg: 'key', aliases: ['insert', 'add'] }, { name: 'get', arg: 'key', aliases: ['find', 'search', 'contains'] }, { name: 'remove', arg: 'key', aliases: ['delete'] }],
  bst: [{ name: 'insert', arg: 'value', aliases: ['add'] }, { name: 'search', arg: 'value', aliases: ['find'] }, { name: 'delete', arg: 'value', aliases: ['remove'] }, { name: 'inorder', arg: 'none', aliases: ['traverse'] }],
  heap: [{ name: 'insert', arg: 'value', aliases: ['push', 'add'] }, { name: 'extract', arg: 'none', aliases: ['extractmin', 'pop', 'poll'] }, { name: 'peek', arg: 'none', aliases: ['min', 'top'] }],
  deque: [{ name: 'pushfront', arg: 'value', aliases: ['addfirst', 'unshift', 'offerfirst'] }, { name: 'pushback', arg: 'value', aliases: ['addlast', 'push', 'offerlast'] }, { name: 'popfront', arg: 'none', aliases: ['shift', 'pollfirst'] }, { name: 'popback', arg: 'none', aliases: ['pop', 'polllast'] }, { name: 'peekfront', arg: 'none', aliases: ['front', 'first'] }, { name: 'peekback', arg: 'none', aliases: ['back', 'last'] }],
  trie: [{ name: 'insert', arg: 'word', aliases: ['add'] }, { name: 'search', arg: 'word', aliases: ['find', 'contains'] }, { name: 'prefix', arg: 'word', aliases: ['startswith', 'starts'] }, { name: 'remove', arg: 'word', aliases: ['delete'] }],
  unionfind: [{ name: 'union', arg: 'pair', aliases: ['merge', 'join'] }, { name: 'find', arg: 'value', aliases: ['root'] }, { name: 'connected', arg: 'pair', aliases: ['same', 'issame'] }]
}

export const DEFAULTS: Record<StructId, { init: string; program: string }> = {
  array: { init: '12, 45, 7, 23, 56, 89', program: 'get 2, insert 1 31, delete 3, search 89, search 5' },
  linkedlist: { init: '12, 45, 7, 23', program: 'prepend 3, append 99, find 7, remove 45, reverse' },
  stack: { init: '4, 8', program: 'push 15, push 16, peek, pop, pop, push 42' },
  queue: { init: '5, 9, 2', program: 'enqueue 7, dequeue, enqueue 1, enqueue 8, dequeue, enqueue 3, enqueue 6, enqueue 4' },
  hashtable: { init: 'apple, kiwi, plum, fig', program: 'put lime, put pear, get fig, get mango, remove kiwi' },
  bst: { init: '50, 30, 70, 20, 40, 60, 80', program: 'insert 35, search 60, delete 30, delete 50, inorder' },
  heap: { init: '5, 9, 7, 12, 10', program: 'insert 3, peek, extract, extract, insert 8' },
  deque: { init: '5, 9', program: 'pushback 7, pushfront 3, pushfront 1, popback, peekfront, popfront, pushback 4, peekback' },
  trie: { init: 'car, cat, cart, dog', program: 'insert care, search cat, search ca, prefix ca, insert do, remove cart' },
  unionfind: { init: '8', program: 'union 0 1, union 2 3, union 1 3, union 4 5, find 3, connected 0 2, connected 0 4, union 5 6, union 6 3, find 6' }
}

export const PSEUDOCODE: Record<StructId, string[]> = {
  array: [
    '// get(i) · set(i, x)',
    'if i < 0 or i >= n: error',
    'return a[i]   ·   a[i] = x',
    '// insert(i, x)',
    'if n == capacity: error "full"',
    'for j = n-1 down to i: a[j+1] = a[j]',
    'a[i] = x;  n = n + 1',
    '// delete(i)',
    'for j = i to n-2: a[j] = a[j+1]',
    'a[n-1] = empty;  n = n - 1',
    '// search(x)',
    'for i = 0 to n-1: if a[i] == x: return i',
    'return -1'
  ],
  linkedlist: [
    '// prepend(x)',
    'node = new Node(x);  node.next = head',
    'head = node',
    '// append(x)',
    'cur = head;  while cur.next: cur = cur.next',
    'cur.next = new Node(x)',
    '// find(x)',
    'cur = head;  while cur and cur.val != x: cur = cur.next',
    '// remove(x)',
    'prev = null;  cur = head;  walk until cur.val == x',
    'prev.next = cur.next   (or head = cur.next)',
    '// reverse()',
    'prev = null;  cur = head',
    'while cur: nxt = cur.next; cur.next = prev; prev = cur; cur = nxt',
    'head = prev'
  ],
  stack: [
    '// push(x)',
    'if top == capacity - 1: error "overflow"',
    'top = top + 1;  a[top] = x',
    '// pop()',
    'if top == -1: error "underflow"',
    'x = a[top];  top = top - 1;  return x',
    '// peek()',
    'return a[top]'
  ],
  queue: [
    '// enqueue(x)',
    'if size == capacity: error "full"',
    'a[rear] = x',
    'rear = (rear + 1) mod capacity;  size++',
    '// dequeue()',
    'if size == 0: error "empty"',
    'x = a[front];  a[front] = empty',
    'front = (front + 1) mod capacity;  size--',
    '// peek()',
    'return a[front]'
  ],
  hashtable: [
    '// put(key)',
    'b = hash(key) mod m',
    'for e in bucket[b]: if e == key: return',
    'bucket[b].append(key)',
    '// get(key)',
    'b = hash(key) mod m',
    'for e in bucket[b]: if e == key: return e',
    'return not found',
    '// remove(key)',
    'b = hash(key) mod m;  find key in bucket[b]',
    'unlink key from the chain'
  ],
  bst: [
    '// insert(x)',
    'cur = root;  go left if x < cur.val, else right',
    'attach new Node(x) where the path ends',
    '// search(x)',
    'cur = root;  while cur: compare x with cur.val',
    'return cur   (null = not found)',
    '// delete(x)',
    'find node;  if leaf: remove it',
    'if one child: replace node with that child',
    'if two children: copy successor, delete successor',
    '// inorder()',
    'inorder(left);  visit(node);  inorder(right)'
  ],
  heap: [
    '// insert(x)',
    'a.append(x);  i = last index',
    'while i > 0 and a[i] < a[parent(i)]:',
    '    swap(a[i], a[parent(i)]);  i = parent(i)',
    '// extractMin()',
    'min = a[0];  a[0] = a.pop()',
    'while a child of i is smaller than a[i]:',
    '    swap a[i] with its smaller child',
    'return min',
    '// peek()',
    'return a[0]'
  ],
  deque: [
    '// pushFront(x)',
    'if size == capacity: error "full"',
    'front = (front - 1) mod cap;  a[front] = x;  size++',
    '// pushBack(x)',
    'if size == capacity: error "full"',
    'a[(front + size) mod cap] = x;  size++',
    '// popFront()',
    'if size == 0: error "empty"',
    'x = a[front];  front = (front + 1) mod cap;  size--',
    '// popBack()',
    'if size == 0: error "empty"',
    'x = a[(front + size - 1) mod cap];  size--',
    '// peekFront() · peekBack()',
    'return a[front]   ·   a[(front + size - 1) mod cap]'
  ],
  trie: [
    '// insert(word)',
    'node = root',
    'for ch in word: if node has no child ch: create it',
    '    node = node.child[ch]',
    'node.isEnd = true',
    '// search(word) · prefix(p)',
    'node = root;  for ch: node = node.child[ch], or fail',
    'search → node.isEnd    ·    prefix → true',
    '// remove(word)',
    'walk to the last letter;  node.isEnd = false',
    'prune childless nodes that do not end a word'
  ],
  unionfind: [
    '// find(x)',
    'while parent[x] != x: x = parent[x]',
    'point every node on the path straight at the root',
    'return root',
    '// union(a, b)',
    'ra = find(a);  rb = find(b);  if ra == rb: return',
    'hang the lower-rank root under the higher one',
    '// connected(a, b)',
    'return find(a) == find(b)'
  ]
}

export const STAT_LABELS: Record<StructId, [string, string]> = {
  array: ['READS', 'SHIFTS'], linkedlist: ['VISITS', 'RELINKS'], stack: ['PUSHES', 'POPS'], queue: ['ENQUEUED', 'DEQUEUED'],
  hashtable: ['HASHES', 'PROBES'], bst: ['COMPARES', 'HEIGHT'], heap: ['COMPARES', 'SWAPS'],
  deque: ['PUSHES', 'POPS'], trie: ['VISITS', 'NEW NODES'], unionfind: ['HOPS', 'UNIONS']
}

// ---------------- parsing ----------------
const isNum = (s: string) => /^-?\d{1,3}$/.test(s)
const isKey = (s: string) => /^[A-Za-z0-9_-]{1,10}$/.test(s)
export const isWord = (s: string) => /^[A-Za-z]{1,8}$/.test(s)

export function parseValues(id: StructId, text: string): string[] {
  const all = text.split(/[,\s]+/).map(s => s.trim())
  if (id === 'trie') return all.filter(isWord).map(w => w.toLowerCase())
  return all.filter(s => id === 'hashtable' ? isKey(s) : isNum(s))
}

export function parseProgram(id: StructId, text: string): { ops: ParsedOp[]; errors: string[] } {
  const ops: ParsedOp[] = [], errors: string[] = []
  for (const raw of text.split(/[,;\n]+/)) {
    const parts = raw.trim().split(/\s+/).filter(Boolean)
    if (!parts.length) continue
    const word = parts[0].toLowerCase().replace(/[()]/g, '')
    const def = OPS[id].find(o => o.name === word || o.aliases?.includes(word))
    if (!def) { errors.push(`unknown operation "${parts[0]}"`); continue }
    const args = parts.slice(1)
    const need = def.arg === 'none' ? 0 : def.arg === 'index value' || def.arg === 'pair' ? 2 : 1
    if (args.length < need) { errors.push(`${def.name} needs ${def.arg}`); continue }
    const use = args.slice(0, need).map(a => def.arg === 'word' ? a.toLowerCase() : a)
    if (def.arg === 'key' ? !isKey(use[0]) : def.arg === 'word' ? !isWord(use[0]) : use.some(a => !isNum(a))) { errors.push(`bad argument in "${raw.trim()}"`); continue }
    if (ops.length >= LIMITS.ops) { errors.push(`only the first ${LIMITS.ops} operations run`); break }
    ops.push({ name: def.name, args: use, text: [def.name, ...use].join(' ') })
  }
  return { ops, errors }
}

// ---------------- recorder ----------------
type Extra = Partial<Pick<DSStep, 'tones' | 'slotTones' | 'ptrs' | 'float' | 'mark'>> & { vars?: [string, string][] }

function recorder(state: () => Partial<DSStep>, baseVars: () => [string, string][]) {
  const steps: DSStep[] = []
  const stat: [number, number] = [0, 0]
  let op = -1, opText = 'load', fresh = false
  return {
    steps, stat,
    begin(i: number, text: string) { op = i; opText = text; fresh = true },
    snap(line: number, description: string, x: Extra = {}) {
      const mark = x.mark ?? (fresh ? 'op' : '')
      fresh = false
      steps.push({
        line, description, op, opText,
        ...state(),
        tones: x.tones ?? {}, slotTones: x.slotTones ?? {}, ptrs: x.ptrs ?? [], float: x.float ?? null,
        vars: [['op', opText], ...baseVars(), ...(x.vars ?? [])],
        stat: [stat[0], stat[1]], mark
      })
    }
  }
}

let nextId = 1
const item = (v: string): Item => ({ id: nextId++, v })

export function generateDSSteps(id: StructId, initText: string, programText: string): DSStep[] {
  nextId = 1
  const init = parseValues(id, initText)
  const { ops } = parseProgram(id, programText)
  const gen = { array: genArray, linkedlist: genList, stack: genStack, queue: genQueue, deque: genDeque, hashtable: genHash, bst: genBST, heap: genHeap, trie: genTrie, unionfind: genUnionFind }[id]
  return gen(init, ops)
}

const num = (s: string) => Number(s)

// ---------------- array ----------------
function genArray(init: string[], ops: ParsedOp[]) {
  const cap = LIMITS.array
  const a: (Item | null)[] = Array.from({ length: cap }, (_, i) => i < init.length ? item(init[i]) : null)
  let n = Math.min(init.length, cap)
  const R = recorder(() => ({ slots: [...a] }), () => [['n', String(n)], ['capacity', String(cap)]])
  R.snap(-1, `Array loaded: ${n} of ${cap} slots used. Every slot sits at base + i × size, so any index is one jump away.`)
  const bounds = (i: number, hi: number) => {
    if (i >= 0 && i < hi) return true
    R.snap(1, `Index ${i} is out of bounds (valid: 0..${hi - 1}).`, { slotTones: i >= 0 && i < cap ? { [i]: 'bad' } : {}, mark: 'err', vars: [['i', String(i)]] })
    return false
  }
  ops.forEach((o, k) => {
    R.begin(k, o.text)
    const i = num(o.args[0])
    if (o.name === 'get' || o.name === 'set') {
      R.snap(1, `Check that 0 ≤ ${i} < n = ${n}.`, { ptrs: i >= 0 && i < cap ? [{ label: 'i', slot: i }] : [], vars: [['i', String(i)]] })
      if (!bounds(i, n)) return
      R.stat[0]++
      if (o.name === 'get') {
        R.snap(2, `a[${i}] = ${a[i]!.v}. One address calculation, no searching: O(1).`, { tones: { [a[i]!.id]: 'ok' }, ptrs: [{ label: 'i', slot: i, tone: 'hot' }], mark: 'ok', vars: [['i', String(i)], ['return', a[i]!.v]] })
      } else {
        const old = a[i]!.v
        a[i] = { id: a[i]!.id, v: o.args[1] }
        R.snap(2, `Overwrite a[${i}]: ${old} → ${o.args[1]}. Also O(1).`, { tones: { [a[i]!.id]: 'new' }, ptrs: [{ label: 'i', slot: i, tone: 'hot' }], mark: 'ok', vars: [['i', String(i)], ['x', o.args[1]]] })
      }
    } else if (o.name === 'insert') {
      const x = o.args[1]
      R.snap(4, `Is there room? n = ${n}, capacity = ${cap}.`, { vars: [['i', String(i)], ['x', x]] })
      if (n === cap) { R.snap(4, `The array is full, so ${x} cannot be inserted. (A dynamic array would copy everything into a bigger block here.)`, { mark: 'err' }); return }
      if (!bounds(i, n + 1)) return
      for (let j = n - 1; j >= i; j--) {
        a[j + 1] = a[j]; a[j] = null; R.stat[1]++
        R.snap(5, `Shift a[${j}] = ${a[j + 1]!.v} one slot right to make room.`, { tones: { [a[j + 1]!.id]: 'hot' }, ptrs: [{ label: 'j', slot: j + 1 }, { label: 'i', slot: i, tone: 'cold' }], vars: [['j', String(j)], ['x', x]] })
      }
      a[i] = item(x); n++
      R.snap(6, `Write ${x} into a[${i}]. ${R.stat[1] ? 'Every shifted element was work: inserting near the front is O(n).' : 'Nothing had to move — inserting at the end is cheap.'}`, { tones: { [a[i]!.id]: 'new' }, ptrs: [{ label: 'i', slot: i, tone: 'hot' }], mark: 'ok', vars: [['i', String(i)], ['x', x]] })
    } else if (o.name === 'delete') {
      R.snap(1, `Check that 0 ≤ ${i} < n = ${n}.`, { ptrs: i >= 0 && i < cap ? [{ label: 'i', slot: i }] : [], vars: [['i', String(i)]] })
      if (!bounds(i, n)) return
      const gone = a[i]!
      R.snap(8, `Remove a[${i}] = ${gone.v}. The gap has to be closed.`, { tones: { [gone.id]: 'bad' }, ptrs: [{ label: 'i', slot: i, tone: 'hot' }], vars: [['i', String(i)]] })
      a[i] = null
      for (let j = i; j < n - 1; j++) {
        a[j] = a[j + 1]; a[j + 1] = null; R.stat[1]++
        R.snap(8, `Shift a[${j + 1}] = ${a[j]!.v} one slot left.`, { tones: { [a[j]!.id]: 'hot' }, ptrs: [{ label: 'j', slot: j }], vars: [['j', String(j)]] })
      }
      n--
      R.snap(9, `n is now ${n}. Deleting from the front shifts everything; deleting the last element shifts nothing.`, { mark: 'ok' })
    } else {
      const x = o.args[0]
      for (let j = 0; j < n; j++) {
        R.stat[0]++
        const hit = a[j]!.v === x
        R.snap(11, hit ? `a[${j}] = ${x}. Found at index ${j}.` : `a[${j}] = ${a[j]!.v} ≠ ${x}, keep scanning.`, { tones: { [a[j]!.id]: hit ? 'ok' : 'cmp' }, ptrs: [{ label: 'i', slot: j, tone: hit ? 'hot' : undefined }], mark: hit ? 'ok' : undefined, vars: [['x', x], ['i', String(j)], ...(hit ? [['return', String(j)]] as [string, string][] : [])] })
        if (hit) return
      }
      R.snap(12, `Scanned all ${n} elements, ${x} is not here. Unsorted search is O(n).`, { mark: 'miss', vars: [['x', x], ['return', '-1']] })
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations.`, { mark: '' })
  return R.steps
}

// ---------------- linked list ----------------
function genList(init: string[], ops: ParsedOp[]) {
  let nodes: LNode[] = init.slice(0, LIMITS.list).map(v => ({ ...item(v), next: null }))
  nodes.forEach((nd, i) => { nd.next = nodes[i + 1]?.id ?? null })
  let head: number | null = nodes[0]?.id ?? null
  const R = recorder(() => ({ nodes: nodes.map(nd => ({ ...nd })), head }), () => [['length', String(nodes.length)], ['head', head === null ? 'null' : get(head).v]])
  const get = (id: number) => nodes.find(nd => nd.id === id)!
  const walk = () => { const out: LNode[] = []; let c = head; while (c !== null && out.length <= nodes.length) { const nd = get(c); out.push(nd); c = nd.next } return out }
  R.snap(-1, `List loaded: ${nodes.length} nodes. Each node only knows where the next one is.`)
  ops.forEach((o, k) => {
    R.begin(k, o.text)
    const x = o.args[0]
    if ((o.name === 'prepend' || o.name === 'append') && nodes.length >= LIMITS.list) { R.snap(1, `This demo holds at most ${LIMITS.list} nodes.`, { mark: 'err' }); return }
    if (o.name === 'prepend') {
      const nd: LNode = { ...item(x), next: null }
      nodes = [nd, ...nodes]
      R.snap(1, `Create a new node ${x}.`, { tones: { [nd.id]: 'new' }, ptrs: [{ label: 'node', id: nd.id, tone: 'hot' }] })
      nd.next = head; R.stat[1]++
      R.snap(1, `Point node.next at the old head${head === null ? ' (null — the list was empty)' : ` (${get(head).v})`}.`, { tones: { [nd.id]: 'new' }, ptrs: [{ label: 'node', id: nd.id, tone: 'hot' }] })
      head = nd.id
      R.snap(2, `head = node. No other node moved: prepend is O(1).`, { tones: { [nd.id]: 'ok' }, ptrs: [{ label: 'head', id: nd.id, tone: 'hot' }], mark: 'ok' })
    } else if (o.name === 'append') {
      const nd: LNode = { ...item(x), next: null }
      if (head === null) {
        nodes = [nd]; head = nd.id; R.stat[1]++
        R.snap(5, `The list was empty, so the new node becomes head.`, { tones: { [nd.id]: 'new' }, ptrs: [{ label: 'head', id: nd.id, tone: 'hot' }], mark: 'ok' })
        return
      }
      let cur = get(head)
      R.stat[0]++
      R.snap(4, `Start at head (${cur.v}). There is no tail pointer, so we must walk.`, { tones: { [cur.id]: 'hot' }, ptrs: [{ label: 'cur', id: cur.id, tone: 'hot' }] })
      while (cur.next !== null) {
        cur = get(cur.next); R.stat[0]++
        R.snap(4, `cur = cur.next → ${cur.v}.`, { tones: { [cur.id]: 'hot' }, ptrs: [{ label: 'cur', id: cur.id, tone: 'hot' }] })
      }
      nodes = [...nodes, nd]
      R.snap(5, `cur.next is null, so ${cur.v} is the last node. Create ${x}.`, { tones: { [cur.id]: 'hot', [nd.id]: 'new' }, ptrs: [{ label: 'cur', id: cur.id, tone: 'hot' }] })
      cur.next = nd.id; R.stat[1]++
      R.snap(5, `Link ${cur.v}.next → ${x}. The walk made append O(n).`, { tones: { [nd.id]: 'ok' }, ptrs: [{ label: 'cur', id: cur.id }], mark: 'ok' })
    } else if (o.name === 'find') {
      let c = head
      while (c !== null) {
        const nd = get(c); R.stat[0]++
        const hit = nd.v === x
        R.snap(7, hit ? `${nd.v} == ${x}. Found it.` : `${nd.v} ≠ ${x}, follow next.`, { tones: { [nd.id]: hit ? 'ok' : 'cmp' }, ptrs: [{ label: 'cur', id: nd.id, tone: 'hot' }], mark: hit ? 'ok' : undefined })
        if (hit) return
        c = nd.next
      }
      R.snap(7, `Reached null: ${x} is not in the list. No index to jump to, so search is O(n).`, { mark: 'miss' })
    } else if (o.name === 'remove') {
      let prev: LNode | null = null, c = head
      while (c !== null) {
        const nd = get(c); R.stat[0]++
        const hit = nd.v === x
        R.snap(9, hit ? `Found ${x}.` : `${nd.v} ≠ ${x}, move prev and cur forward.`, { tones: { [nd.id]: hit ? 'bad' : 'cmp' }, ptrs: [...(prev ? [{ label: 'prev', id: prev.id }] : []), { label: 'cur', id: nd.id, tone: 'hot' }] })
        if (hit) {
          if (prev) { prev.next = nd.next } else head = nd.next
          R.stat[1]++
          R.snap(10, prev ? `${prev.v}.next skips over ${x} — it is no longer reachable.` : `${x} was the head, so head moves to the next node.`, { tones: { [nd.id]: 'bad' }, ptrs: prev ? [{ label: 'prev', id: prev.id, tone: 'hot' }] : (head !== null ? [{ label: 'head', id: head, tone: 'hot' }] : []) })
          nodes = nodes.filter(m => m.id !== nd.id)
          R.snap(10, `Node ${x} is gone. Unlinking itself was O(1); finding it was the O(n) part.`, { mark: 'ok' })
          return
        }
        prev = nd; c = nd.next
      }
      R.snap(9, `Reached null: ${x} is not in the list, nothing removed.`, { mark: 'miss' })
    } else {
      let prev: LNode | null = null, c = head
      R.snap(12, `prev = null, cur = head.`, { ptrs: head !== null ? [{ label: 'cur', id: head, tone: 'hot' }] : [] })
      while (c !== null) {
        const cur = get(c), nxt = cur.next
        R.stat[0]++
        R.snap(13, `Remember nxt = ${nxt === null ? 'null' : get(nxt).v}, then flip ${cur.v}.next back to ${prev ? prev.v : 'null'}.`, { tones: { [cur.id]: 'hot' }, ptrs: [...(prev ? [{ label: 'prev', id: prev.id }] : []), { label: 'cur', id: cur.id, tone: 'hot' }, ...(nxt !== null ? [{ label: 'nxt', id: nxt, tone: 'cold' as const }] : [])] })
        cur.next = prev ? prev.id : null; R.stat[1]++
        prev = cur; c = nxt
        R.snap(13, `Arrow flipped. Move prev and cur one step.`, { tones: { [cur.id]: 'ok' }, ptrs: [{ label: 'prev', id: cur.id }, ...(c !== null ? [{ label: 'cur', id: c, tone: 'hot' as const }] : [])] })
      }
      head = prev ? prev.id : null
      R.snap(14, `head = prev. Every arrow now points the other way.`, { ptrs: head !== null ? [{ label: 'head', id: head, tone: 'hot' }] : [] })
      nodes = walk().map(nd => ({ ...nd }))
      R.snap(14, `Reversed in one pass with three pointers: O(n) time, O(1) extra space.`, { mark: 'ok', ptrs: head !== null ? [{ label: 'head', id: head, tone: 'hot' }] : [] })
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations.`, { mark: '' })
  return R.steps
}

// ---------------- stack ----------------
function genStack(init: string[], ops: ParsedOp[]) {
  const cap = LIMITS.stack
  const a: (Item | null)[] = Array.from({ length: cap }, (_, i) => i < init.length ? item(init[i]) : null)
  let top = Math.min(init.length, cap) - 1
  const R = recorder(() => ({ slots: [...a] }), () => [['top', String(top)], ['size', String(top + 1)]])
  const topPtr = (tone?: 'hot' | 'cold'): Ptr[] => top >= 0 ? [{ label: 'top', slot: top, tone }] : []
  R.snap(-1, `Stack loaded with ${top + 1} items. Only the top is ever touched.`, { ptrs: topPtr() })
  ops.forEach((o, k) => {
    R.begin(k, o.text)
    if (o.name === 'push') {
      const x = o.args[0]
      R.snap(1, `Is top (${top}) at the last slot (${cap - 1})?`, { ptrs: topPtr(), vars: [['x', x]] })
      if (top === cap - 1) { R.snap(1, `Stack overflow: all ${cap} slots are used.`, { mark: 'err', ptrs: topPtr('hot') }); return }
      top++; a[top] = item(x); R.stat[0]++
      R.snap(2, `top = ${top}; a[${top}] = ${x}. O(1) — nothing else moves.`, { tones: { [a[top]!.id]: 'new' }, ptrs: topPtr('hot'), mark: 'ok', vars: [['x', x]] })
    } else if (o.name === 'pop') {
      R.snap(4, `Is the stack empty (top = ${top})?`, { ptrs: topPtr() })
      if (top < 0) { R.snap(4, `Stack underflow: nothing to pop.`, { mark: 'err' }); return }
      const x = a[top]!
      R.snap(5, `Read the top value: ${x.v}.`, { tones: { [x.id]: 'bad' }, ptrs: topPtr('hot'), vars: [['x', x.v]] })
      a[top] = null; top--; R.stat[1]++
      R.snap(5, `Return ${x.v}; top drops to ${top}. Last in, first out.`, { ptrs: topPtr('hot'), mark: 'ok', vars: [['return', x.v]] })
    } else {
      if (top < 0) { R.snap(7, `The stack is empty, there is no top to peek at.`, { mark: 'err' }); return }
      R.snap(7, `peek → ${a[top]!.v}. Looks without removing.`, { tones: { [a[top]!.id]: 'ok' }, ptrs: topPtr('hot'), mark: 'ok', vars: [['return', a[top]!.v]] })
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations.`, { mark: '', ptrs: topPtr() })
  return R.steps
}

// ---------------- queue (circular buffer) ----------------
function genQueue(init: string[], ops: ParsedOp[]) {
  const cap = LIMITS.queue
  const a: (Item | null)[] = Array.from({ length: cap }, (_, i) => i < init.length ? item(init[i]) : null)
  let size = Math.min(init.length, cap), front = 0, rear = size % cap
  const R = recorder(() => ({ slots: [...a] }), () => [['front', String(front)], ['rear', String(rear)], ['size', String(size)]])
  const ptrs = (hot?: 'front' | 'rear'): Ptr[] => [{ label: 'front', slot: front, tone: hot === 'front' ? 'hot' : 'cold' }, { label: 'rear', slot: rear, tone: hot === 'rear' ? 'hot' : undefined }]
  R.snap(-1, `Queue loaded: ${size} items in a ring of ${cap} slots. Items leave from front and join at rear.`, { ptrs: ptrs() })
  ops.forEach((o, k) => {
    R.begin(k, o.text)
    if (o.name === 'enqueue') {
      const x = o.args[0]
      R.snap(1, `Is the ring full? size = ${size}, capacity = ${cap}.`, { ptrs: ptrs(), vars: [['x', x]] })
      if (size === cap) { R.snap(1, `The queue is full, ${x} cannot join.`, { mark: 'err', ptrs: ptrs('rear') }); return }
      a[rear] = item(x)
      R.snap(2, `Write ${x} at rear (slot ${rear}).`, { tones: { [a[rear]!.id]: 'new' }, ptrs: ptrs('rear'), vars: [['x', x]] })
      const wrapped = rear === cap - 1
      rear = (rear + 1) % cap; size++; R.stat[0]++
      R.snap(3, wrapped ? `rear wraps around to slot 0 — the freed space at the start gets reused.` : `rear moves to slot ${rear}. O(1).`, { ptrs: ptrs('rear'), mark: 'ok' })
    } else if (o.name === 'dequeue') {
      R.snap(5, `Is the queue empty? size = ${size}.`, { ptrs: ptrs() })
      if (size === 0) { R.snap(5, `The queue is empty, nothing to dequeue.`, { mark: 'err' }); return }
      const x = a[front]!
      R.snap(6, `Take ${x.v} from the front. First in, first out.`, { tones: { [x.id]: 'bad' }, ptrs: ptrs('front'), vars: [['x', x.v]] })
      a[front] = null
      const wrapped = front === cap - 1
      front = (front + 1) % cap; size--; R.stat[1]++
      R.snap(7, wrapped ? `front wraps around to slot 0. Return ${x.v}.` : `front moves to slot ${front}. Nothing shifted: O(1). Return ${x.v}.`, { ptrs: ptrs('front'), mark: 'ok', vars: [['return', x.v]] })
    } else {
      if (size === 0) { R.snap(9, `The queue is empty.`, { mark: 'err' }); return }
      R.snap(9, `peek → ${a[front]!.v}, the next to leave.`, { tones: { [a[front]!.id]: 'ok' }, ptrs: ptrs('front'), mark: 'ok', vars: [['return', a[front]!.v]] })
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations.`, { mark: '', ptrs: ptrs() })
  return R.steps
}

// ---------------- hash table (separate chaining) ----------------
export function hashOf(key: string, m: number): { b: number; note: string } {
  if (/^-?\d+$/.test(key)) { const k = Number(key); const b = ((k % m) + m) % m; return { b, note: `${k} mod ${m} = ${b}` } }
  const sum = [...key].reduce((s, c) => s + c.charCodeAt(0), 0)
  const b = sum % m
  return { b, note: `sum of char codes ${sum} mod ${m} = ${b}` }
}

function genHash(init: string[], ops: ParsedOp[]) {
  const m = LIMITS.buckets
  const buckets: Item[][] = Array.from({ length: m }, () => [])
  let count = 0
  for (const k of init) {
    if (count >= LIMITS.keys) break
    const { b } = hashOf(k, m)
    if (!buckets[b].some(e => e.v === k)) { buckets[b].push(item(k)); count++ }
  }
  const R = recorder(() => ({ buckets: buckets.map(c => [...c]) }), () => [['n', String(count)], ['m', String(m)], ['load α', (count / m).toFixed(2)]])
  R.snap(-1, `Table loaded: ${count} keys in ${m} buckets. The hash picks the bucket; colliding keys share a chain.`)
  ops.forEach((o, k) => {
    R.begin(k, o.text)
    const key = o.args[0]
    const { b, note } = hashOf(key, m)
    const line = o.name === 'put' ? 1 : o.name === 'get' ? 5 : 9
    R.stat[0]++
    R.snap(line, `hash("${key}"): ${note} → bucket ${b}${buckets[b].length ? ` (already holds ${buckets[b].length})` : ''}.`, { float: { v: key, note: `→ ${b}` }, slotTones: { [b]: 'hot' }, vars: [['key', key], ['b', String(b)]] })
    let found: Item | null = null
    for (const e of buckets[b]) {
      R.stat[1]++
      const hit = e.v === key
      R.snap(o.name === 'put' ? 2 : o.name === 'get' ? 6 : 9, hit ? `"${e.v}" matches.` : `"${e.v}" ≠ "${key}" — a collision, keep walking the chain.`, { float: { v: key, note: `→ ${b}` }, slotTones: { [b]: 'hot' }, tones: { [e.id]: hit ? (o.name === 'remove' ? 'bad' : 'ok') : 'cmp' }, vars: [['key', key], ['b', String(b)]] })
      if (hit) { found = e; break }
    }
    if (o.name === 'put') {
      if (found) { R.snap(2, `"${key}" is already stored, nothing to add.`, { tones: { [found.id]: 'ok' }, slotTones: { [b]: 'hot' }, mark: 'ok' }); return }
      if (count >= LIMITS.keys) { R.snap(3, `This demo table holds at most ${LIMITS.keys} keys.`, { mark: 'err' }); return }
      const e = item(key); buckets[b].push(e); count++
      R.snap(3, `Append "${key}" to bucket ${b}. Load factor is now ${(count / m).toFixed(2)} — short chains keep lookups O(1) on average.`, { tones: { [e.id]: 'new' }, slotTones: { [b]: 'hot' }, mark: 'ok', vars: [['key', key], ['b', String(b)]] })
    } else if (o.name === 'get') {
      if (found) R.snap(6, `get("${key}") → found in bucket ${b} after ${buckets[b].indexOf(found) + 1} comparison(s), not ${count}.`, { tones: { [found.id]: 'ok' }, slotTones: { [b]: 'hot' }, mark: 'ok', vars: [['return', key]] })
      else R.snap(7, `End of chain: "${key}" is not in the table. Only bucket ${b} had to be checked.`, { slotTones: { [b]: 'hot' }, mark: 'miss', vars: [['return', 'null']] })
    } else {
      if (!found) { R.snap(9, `"${key}" is not in the table, nothing removed.`, { slotTones: { [b]: 'hot' }, mark: 'miss' }); return }
      buckets[b] = buckets[b].filter(e => e !== found); count--
      R.snap(10, `Unlink "${key}" from bucket ${b}.`, { slotTones: { [b]: 'hot' }, mark: 'ok' })
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations.`, { mark: '' })
  return R.steps
}

// ---------------- binary search tree ----------------
type BNode = { id: number; v: number; left: number | null; right: number | null }

function genBST(init: string[], ops: ParsedOp[]) {
  const map = new Map<number, BNode>()
  let root: number | null = null
  const node = (id: number) => map.get(id)!
  const height = (id: number | null): number => id === null ? 0 : 1 + Math.max(height(node(id).left), height(node(id).right))
  const layout = (): TNode[] => {
    const out: TNode[] = []
    let rank = 0
    const total = map.size
    const visit = (id: number | null, depth: number, parent: number | null) => {
      if (id === null) return
      const nd = node(id)
      visit(nd.left, depth + 1, id)
      out.push({ id, v: String(nd.v), x: (rank + .5) / Math.max(1, total), depth, parent })
      rank++
      visit(nd.right, depth + 1, id)
    }
    visit(root, 0, null)
    return out
  }
  const insertQuiet = (v: number) => {
    if (map.size >= LIMITS.bst) return
    const it = item(String(v)), nd: BNode = { id: it.id, v, left: null, right: null }
    if (root === null) { map.set(nd.id, nd); root = nd.id; return }
    let c = node(root)
    for (;;) {
      if (v === c.v) return
      const side = v < c.v ? 'left' : 'right'
      if (c[side] === null) { map.set(nd.id, nd); c[side] = nd.id; return }
      c = node(c[side]!)
    }
  }
  init.forEach(v => insertQuiet(num(v)))
  const R = recorder(() => ({ tree: layout() }), () => [['nodes', String(map.size)], ['height', String(height(root))]])
  const syncHeight = () => { R.stat[1] = height(root) }
  syncHeight()
  R.snap(-1, `Tree loaded: ${map.size} nodes, height ${height(root)}. Left subtree < node < right subtree, everywhere.`)

  // Walk down comparing; returns [found, parent, path]
  const descend = (v: number, line: number, verb: string) => {
    const path: number[] = []
    let c = root, parent: number | null = null
    while (c !== null) {
      const nd = node(c); R.stat[0]++
      const tones: Record<number, Tone> = Object.fromEntries(path.map(p => [p, 'path' as Tone]))
      if (v === nd.v) {
        tones[c] = verb === 'delete' ? 'bad' : 'ok'
        R.snap(line, `${v} == ${nd.v}. Found it after ${path.length + 1} comparison(s).`, { tones, ptrs: [{ label: 'cur', id: c, tone: 'hot' }], vars: [['x', String(v)], ['cur', String(nd.v)]] })
        return { found: c, parent, path }
      }
      tones[c] = 'hot'
      const dir = v < nd.v ? 'left' : 'right'
      R.snap(line, `${v} ${v < nd.v ? '<' : '>'} ${nd.v} → go ${dir}${nd[dir] === null ? ' (empty)' : ''}.`, { tones, ptrs: [{ label: 'cur', id: c, tone: 'hot' }], vars: [['x', String(v)], ['cur', String(nd.v)]] })
      path.push(c); parent = c; c = nd[dir]
    }
    return { found: null as number | null, parent, path }
  }
  const replaceChild = (parent: number | null, oldId: number, newId: number | null) => {
    if (parent === null) root = newId
    else { const p = node(parent); if (p.left === oldId) p.left = newId; else p.right = newId }
  }

  ops.forEach((o, k) => {
    R.begin(k, o.text)
    if (o.name === 'inorder') {
      const out: string[] = [], seen: Record<number, Tone> = {}
      const visit = (id: number | null) => {
        if (id === null) return
        visit(node(id).left)
        out.push(String(node(id).v)); seen[id] = 'ok'
        R.snap(11, `Visit ${node(id).v}. In-order visits a BST in sorted order.`, { tones: { ...seen, [id]: 'hot' }, ptrs: [{ label: 'visit', id, tone: 'hot' }], vars: [['out', `[${out.join(', ')}]`]] })
        visit(node(id).right)
      }
      if (root === null) { R.snap(11, `The tree is empty.`, { mark: 'err' }); return }
      visit(root)
      R.snap(11, `In-order result: ${out.join(', ')} — sorted, for free.`, { tones: seen, mark: 'ok', vars: [['out', `[${out.join(', ')}]`]] })
      return
    }
    const v = num(o.args[0])
    if (o.name === 'insert') {
      if (map.size >= LIMITS.bst) { R.snap(1, `This demo tree holds at most ${LIMITS.bst} nodes.`, { mark: 'err' }); return }
      if (root === null) {
        insertQuiet(v); syncHeight()
        R.snap(2, `The tree was empty: ${v} becomes the root.`, { tones: { [root!]: 'new' }, mark: 'ok' })
        return
      }
      const r = descend(v, 1, 'insert')
      if (r.found !== null) { R.snap(2, `${v} is already in the tree, nothing to insert.`, { tones: { [r.found]: 'ok' }, mark: 'ok' }); return }
      insertQuiet(v); syncHeight()
      const added = [...map.values()].find(nd => nd.v === v)!
      R.snap(2, `Attach ${v} as the ${v < node(r.parent!).v ? 'left' : 'right'} child of ${node(r.parent!).v}. Cost = depth of the path: ${r.path.length} comparisons.`, { tones: { [added.id]: 'new', ...Object.fromEntries(r.path.map(p => [p, 'path' as Tone])) }, mark: 'ok' })
    } else if (o.name === 'search') {
      const r = descend(v, 4, 'search')
      if (r.found !== null) R.snap(5, `search(${v}) → found. A balanced tree needs only about log₂ n comparisons.`, { tones: { [r.found]: 'ok' }, mark: 'ok', vars: [['return', String(v)]] })
      else R.snap(5, `Fell off the tree: ${v} is not here.`, { tones: Object.fromEntries(r.path.map(p => [p, 'path' as Tone])), mark: 'miss', vars: [['return', 'null']] })
    } else {
      const r = descend(v, 7, 'delete')
      if (r.found === null) { R.snap(7, `${v} is not in the tree, nothing to delete.`, { mark: 'miss' }); return }
      const target = node(r.found)
      if (target.left === null && target.right === null) {
        R.snap(7, `${v} is a leaf: just cut it off.`, { tones: { [target.id]: 'bad' } })
        replaceChild(r.parent, target.id, null); map.delete(target.id); syncHeight()
        R.snap(7, `Leaf removed.`, { mark: 'ok' })
      } else if (target.left === null || target.right === null) {
        const child = (target.left ?? target.right)!
        R.snap(8, `${v} has one child (${node(child).v}): the child moves up into its place.`, { tones: { [target.id]: 'bad', [child]: 'hot' } })
        replaceChild(r.parent, target.id, child); map.delete(target.id); syncHeight()
        R.snap(8, `${node(child).v} took ${v}'s place. The BST order still holds.`, { tones: { [child]: 'ok' }, mark: 'ok' })
      } else {
        R.snap(9, `${v} has two children. Its in-order successor (smallest value on the right) can replace it.`, { tones: { [target.id]: 'bad' } })
        let sp = target.id, s = target.right!
        R.stat[0]++
        R.snap(9, `Step right to ${node(s).v}, then go left as far as possible.`, { tones: { [target.id]: 'bad', [s]: 'hot' }, ptrs: [{ label: 'succ', id: s, tone: 'hot' }] })
        while (node(s).left !== null) {
          sp = s; s = node(s).left!; R.stat[0]++
          R.snap(9, `Left to ${node(s).v}.`, { tones: { [target.id]: 'bad', [s]: 'hot' }, ptrs: [{ label: 'succ', id: s, tone: 'hot' }] })
        }
        const sv = node(s).v
        target.v = sv
        R.snap(9, `Copy the successor's value ${sv} into the node.`, { tones: { [target.id]: 'new', [s]: 'bad' }, ptrs: [{ label: 'succ', id: s }] })
        replaceChild(sp, s, node(s).right); map.delete(s); syncHeight()
        R.snap(9, `Remove the old successor node (it had no left child). Done in O(height).`, { tones: { [target.id]: 'ok' }, mark: 'ok' })
      }
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations. Height ${height(root)} for ${map.size} nodes.`, { mark: '' })
  return R.steps
}

// ---------------- binary min-heap ----------------
export const heapLayout = (n: number) => Array.from({ length: n }, (_, k) => {
  const depth = Math.floor(Math.log2(k + 1)), p = k - (2 ** depth - 1)
  return { x: (p + .5) / 2 ** depth, depth, parent: k === 0 ? null : Math.floor((k - 1) / 2) }
})

function genHeap(init: string[], ops: ParsedOp[]) {
  const a: Item[] = []
  const less = (i: number, j: number) => num(a[i].v) < num(a[j].v)
  const swap = (i: number, j: number) => { [a[i], a[j]] = [a[j], a[i]] }
  for (const v of init) {
    if (a.length >= LIMITS.heap) break
    a.push(item(v))
    let i = a.length - 1
    while (i > 0 && less(i, Math.floor((i - 1) / 2))) { swap(i, Math.floor((i - 1) / 2)); i = Math.floor((i - 1) / 2) }
  }
  const R = recorder(() => ({ slots: [...a] }), () => [['n', String(a.length)], ['min', a[0]?.v ?? '—']])
  R.snap(-1, `Min-heap loaded: ${a.length} items. Every parent ≤ its children, so the minimum is always at index 0.`)
  ops.forEach((o, k) => {
    R.begin(k, o.text)
    if (o.name === 'insert') {
      if (a.length >= LIMITS.heap) { R.snap(1, `This demo heap holds at most ${LIMITS.heap} items.`, { mark: 'err' }); return }
      a.push(item(o.args[0]))
      let i = a.length - 1
      R.snap(1, `Append ${o.args[0]} at the next free spot (index ${i}) to keep the tree complete.`, { tones: { [a[i].id]: 'new' }, ptrs: [{ label: 'i', slot: i, tone: 'hot' }], vars: [['i', String(i)]] })
      while (i > 0) {
        const p = Math.floor((i - 1) / 2)
        R.stat[0]++
        if (!less(i, p)) {
          R.snap(2, `${a[i].v} ≥ parent ${a[p].v}: the heap order holds. Stop.`, { tones: { [a[i].id]: 'ok', [a[p].id]: 'cmp' }, ptrs: [{ label: 'i', slot: i }, { label: 'parent', slot: p, tone: 'cold' }], vars: [['i', String(i)], ['parent', String(p)]] })
          break
        }
        R.snap(2, `${a[i].v} < parent ${a[p].v}: out of order.`, { tones: { [a[i].id]: 'hot', [a[p].id]: 'cmp' }, ptrs: [{ label: 'i', slot: i, tone: 'hot' }, { label: 'parent', slot: p, tone: 'cold' }], vars: [['i', String(i)], ['parent', String(p)]] })
        swap(i, p); R.stat[1]++
        R.snap(3, `Swap them: ${a[p].v} bubbles up to index ${p}.`, { tones: { [a[p].id]: 'hot' }, ptrs: [{ label: 'i', slot: p, tone: 'hot' }], vars: [['i', String(p)]] })
        i = p
      }
      R.snap(2, `Insert finished after at most log₂ n swaps. Min is ${a[0].v}.`, { tones: { [a[0].id]: 'ok' }, mark: 'ok' })
    } else if (o.name === 'extract') {
      if (!a.length) { R.snap(5, `The heap is empty.`, { mark: 'err' }); return }
      const min = a[0]
      R.snap(5, `The minimum is the root: ${min.v}.`, { tones: { [min.id]: 'bad' }, ptrs: [{ label: 'min', slot: 0, tone: 'hot' }], vars: [['popped', min.v]] })
      const last = a.pop()!
      if (!a.length) { R.snap(8, `It was the only item. Return ${min.v}.`, { mark: 'ok', vars: [['return', min.v]] }); return }
      a[0] = last
      R.snap(5, `Move the last item (${last.v}) to the root to fill the hole.`, { tones: { [last.id]: 'hot' }, ptrs: [{ label: 'i', slot: 0, tone: 'hot' }], vars: [['i', '0'], ['popped', min.v]] })
      let i = 0
      for (;;) {
        const l = 2 * i + 1, r = l + 1
        if (l >= a.length) { R.snap(6, `${a[i].v} has no children. Stop.`, { tones: { [a[i].id]: 'ok' }, ptrs: [{ label: 'i', slot: i }], vars: [['i', String(i)]] }); break }
        let c = l
        R.stat[0]++
        if (r < a.length) { R.stat[0]++; if (less(r, l)) c = r }
        const kids: Record<number, Tone> = { [a[l].id]: 'cmp', ...(r < a.length ? { [a[r].id]: 'cmp' } : {}) }
        if (!less(c, i)) {
          R.snap(6, `Smaller child ${a[c].v} ≥ ${a[i].v}: the heap order holds. Stop.`, { tones: { ...kids, [a[i].id]: 'ok' }, ptrs: [{ label: 'i', slot: i }], vars: [['i', String(i)]] })
          break
        }
        R.snap(6, `Smaller child is ${a[c].v} < ${a[i].v}.`, { tones: { ...kids, [a[i].id]: 'hot', [a[c].id]: 'hot' }, ptrs: [{ label: 'i', slot: i, tone: 'hot' }, { label: 'child', slot: c, tone: 'cold' }], vars: [['i', String(i)], ['child', String(c)]] })
        swap(i, c); R.stat[1]++
        R.snap(7, `Swap: ${a[c].v} sinks to index ${c}.`, { tones: { [a[c].id]: 'hot' }, ptrs: [{ label: 'i', slot: c, tone: 'hot' }], vars: [['i', String(c)]] })
        i = c
      }
      R.snap(8, `Return ${min.v}. New minimum: ${a[0].v}. O(log n).`, { tones: { [a[0].id]: 'ok' }, mark: 'ok', vars: [['return', min.v]] })
    } else {
      if (!a.length) { R.snap(10, `The heap is empty.`, { mark: 'err' }); return }
      R.snap(10, `peek → ${a[0].v}. The minimum is always at index 0: O(1).`, { tones: { [a[0].id]: 'ok' }, ptrs: [{ label: 'min', slot: 0, tone: 'hot' }], mark: 'ok', vars: [['return', a[0].v]] })
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations.`, { mark: '' })
  return R.steps
}

export function randomInit(id: StructId): string {
  const r = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))
  const nums = (n: number) => Array.from({ length: n }, () => r(1, 99)).join(', ')
  if (id === 'hashtable') {
    const words = ['apple', 'kiwi', 'plum', 'fig', 'lime', 'pear', 'mango', 'grape', 'peach', 'lemon', 'melon', 'date', 'cherry', 'guava']
    return words.sort(() => Math.random() - .5).slice(0, r(3, 6)).join(', ')
  }
  if (id === 'trie') {
    const words = ['car', 'cart', 'care', 'cat', 'dog', 'dot', 'do', 'tea', 'ten', 'to', 'tree', 'trie', 'try', 'sun', 'sung', 'sum']
    return words.sort(() => Math.random() - .5).slice(0, r(3, 6)).join(', ')
  }
  if (id === 'unionfind') return String(r(6, 10))
  if (id === 'bst') return [...new Set(Array.from({ length: r(5, 9) }, () => r(1, 99)))].join(', ')
  return nums({ array: r(4, 7), linkedlist: r(3, 5), stack: r(1, 4), queue: r(1, 4), deque: r(1, 4), heap: r(4, 7) }[id as 'array'])
}

// ---------------- deque (ring buffer, open at both ends) ----------------
function genDeque(init: string[], ops: ParsedOp[]) {
  const cap = LIMITS.deque
  const a: (Item | null)[] = Array.from({ length: cap }, (_, i) => i < init.length ? item(init[i]) : null)
  let size = Math.min(init.length, cap), front = 0
  const back = () => (front + size - 1 + cap) % cap
  const R = recorder(() => ({ slots: [...a] }), () => [['front', String(front)], ['back', size ? String(back()) : '—'], ['size', String(size)]])
  const ptrs = (hot?: 'front' | 'back'): Ptr[] => {
    if (size === 0) return [{ label: 'front', slot: front, tone: 'cold' }]
    if (front === back()) return [{ label: 'front=back', slot: front, tone: hot ? 'hot' : 'cold' }]
    return [{ label: 'front', slot: front, tone: hot === 'front' ? 'hot' : 'cold' }, { label: 'back', slot: back(), tone: hot === 'back' ? 'hot' : undefined }]
  }
  R.snap(-1, `Deque loaded: ${size} items in a ring of ${cap} slots. Items can join or leave at either end in O(1).`, { ptrs: ptrs() })
  ops.forEach((o, k) => {
    R.begin(k, o.text)
    if (o.name === 'pushfront' || o.name === 'pushback') {
      const x = o.args[0], atFront = o.name === 'pushfront'
      R.snap(atFront ? 1 : 4, `Is the ring full? size = ${size}, capacity = ${cap}.`, { ptrs: ptrs(), vars: [['x', x]] })
      if (size === cap) { R.snap(atFront ? 1 : 4, `The deque is full, ${x} cannot join.`, { mark: 'err', ptrs: ptrs(atFront ? 'front' : 'back') }); return }
      let slot: number, note: string
      if (atFront) {
        const wrapped = front === 0
        front = (front - 1 + cap) % cap; slot = front
        note = wrapped ? `front steps back from slot 0 and wraps around to slot ${slot}.` : `front steps back to slot ${slot}.`
      } else {
        slot = (front + size) % cap
        note = front + size === cap ? `The slot after the back is past the end, so it wraps to slot 0.` : `It goes right behind the back, in slot ${slot}.`
      }
      a[slot] = item(x); size++; R.stat[0]++
      R.snap(atFront ? 2 : 5, `${note} Write ${x}. Nothing else moved: O(1).`, { tones: { [a[slot]!.id]: 'new' }, ptrs: ptrs(atFront ? 'front' : 'back'), mark: 'ok', vars: [['x', x]] })
    } else if (o.name === 'popfront' || o.name === 'popback') {
      const atFront = o.name === 'popfront'
      R.snap(atFront ? 7 : 10, `Is the deque empty? size = ${size}.`, { ptrs: ptrs() })
      if (size === 0) { R.snap(atFront ? 7 : 10, `The deque is empty, nothing to pop.`, { mark: 'err' }); return }
      const slot = atFront ? front : back(), x = a[slot]!
      R.snap(atFront ? 8 : 11, `Take ${x.v} from the ${atFront ? 'front' : 'back'} (slot ${slot}).`, { tones: { [x.id]: 'bad' }, ptrs: ptrs(atFront ? 'front' : 'back'), vars: [['x', x.v]] })
      a[slot] = null
      if (atFront) front = (front + 1) % cap
      size--; R.stat[1]++
      R.snap(atFront ? 8 : 11, `${atFront ? `front moves to slot ${front}` : 'size shrinks, so back moves one slot left'}. Return ${x.v}.`, { ptrs: ptrs(atFront ? 'front' : 'back'), mark: 'ok', vars: [['return', x.v]] })
    } else {
      const atFront = o.name === 'peekfront'
      if (size === 0) { R.snap(13, `The deque is empty.`, { mark: 'err' }); return }
      const x = a[atFront ? front : back()]!
      R.snap(13, `${o.name} → ${x.v}. Looks without removing.`, { tones: { [x.id]: 'ok' }, ptrs: ptrs(atFront ? 'front' : 'back'), mark: 'ok', vars: [['return', x.v]] })
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations.`, { mark: '', ptrs: ptrs() })
  return R.steps
}

// ---------------- trie (prefix tree) ----------------
type TrieNode = { id: number; ch: string; kids: Map<string, number>; end: boolean; parent: number | null }

function genTrie(init: string[], ops: ParsedOp[]) {
  const map = new Map<number, TrieNode>()
  const root = item('·').id
  map.set(root, { id: root, ch: '·', kids: new Map(), end: false, parent: null })
  const nd = (id: number) => map.get(id)!
  const sortedKids = (id: number) => [...nd(id).kids.keys()].sort().map(c => nd(id).kids.get(c)!)
  const wordsUnder = (id: number, pre: string): string[] => [...(nd(id).end ? [pre] : []), ...sortedKids(id).flatMap(k => wordsUnder(k, pre + nd(k).ch))]
  const endsUnder = (id: number): number[] => [...(nd(id).end ? [id] : []), ...sortedKids(id).flatMap(endsUnder)]
  const words = () => wordsUnder(root, '')
  const layout = (): TNode[] => {
    const leaves = (id: number): number => nd(id).kids.size ? sortedKids(id).reduce((s, k) => s + leaves(k), 0) : 1
    const total = leaves(root), out: TNode[] = []
    let cursor = 0
    const place = (id: number, depth: number): number => {
      const kids = sortedKids(id)
      let x: number
      if (!kids.length) { x = (cursor + .5) / total; cursor++ }
      else { const xs = kids.map(k => place(k, depth + 1)); x = (xs[0] + xs[xs.length - 1]) / 2 }
      out.push({ id, v: nd(id).ch, x, depth, parent: nd(id).parent })
      return x
    }
    place(root, 0)
    return out
  }
  const insertQuiet = (w: string) => {
    if (words().length >= LIMITS.words) return
    let cur = root, need = 0
    for (const c of w) { if (need || !nd(cur).kids.has(c)) need++; else cur = nd(cur).kids.get(c)! }
    if (map.size - 1 + need > LIMITS.trie) return
    cur = root
    for (const c of w) {
      if (!nd(cur).kids.has(c)) { const id = item(c).id; map.set(id, { id, ch: c, kids: new Map(), end: false, parent: cur }); nd(cur).kids.set(c, id) }
      cur = nd(cur).kids.get(c)!
    }
    nd(cur).end = true
  }
  init.forEach(insertQuiet)
  const R = recorder(() => ({ tree: layout(), ends: [...map.values()].filter(n => n.end).map(n => n.id) }), () => [['words', String(words().length)], ['nodes', String(map.size - 1)]])
  const cursorNote = (w: string, i: number) => i < 0 ? w : i >= w.length ? `${w} ✓` : `${w.slice(0, i)}[${w[i]}]${w.slice(i + 1)}`
  const pathTones = (path: number[]): Record<number, Tone> => Object.fromEntries(path.filter(p => p !== root).map(p => [p, 'path' as Tone]))
  R.snap(-1, `Trie loaded with ${words().length} words: ${words().join(', ') || '(none)'}. Words that start the same share one path from the root.`)

  // Follow w letter by letter. Returns the last node reached, or null with the failing index.
  const walk = (w: string, line: number) => {
    let cur = root
    const path = [root]
    R.snap(line, `Start at the root.`, { ptrs: [{ label: 'node', id: root, tone: 'hot' }], float: { v: w, note: cursorNote(w, 0) }, vars: [['word', w]] })
    for (let i = 0; i < w.length; i++) {
      const c = w[i]
      if (!nd(cur).kids.has(c)) return { node: null as number | null, path, fail: i }
      cur = nd(cur).kids.get(c)!; path.push(cur); R.stat[0]++
      R.snap(line, `Follow '${c}'.`, { tones: { ...pathTones(path.slice(0, -1)), [cur]: 'hot' }, ptrs: [{ label: 'node', id: cur, tone: 'hot' }], float: { v: w, note: cursorNote(w, i) }, vars: [['word', w], ['ch', c]] })
    }
    return { node: cur as number | null, path, fail: -1 }
  }

  ops.forEach((o, k) => {
    R.begin(k, o.text)
    const w = o.args[0]
    if (o.name === 'insert') {
      const exists = (() => { let c = root; for (const ch of w) { if (!nd(c).kids.has(ch)) return false; c = nd(c).kids.get(ch)! } return nd(c).end })()
      if (!exists && words().length >= LIMITS.words) { R.snap(1, `This demo trie holds at most ${LIMITS.words} words.`, { mark: 'err' }); return }
      let cur = root, created = 0
      const path = [root]
      R.snap(1, `Start at the root.`, { ptrs: [{ label: 'node', id: root, tone: 'hot' }], float: { v: w, note: cursorNote(w, 0) }, vars: [['word', w]] })
      for (let i = 0; i < w.length; i++) {
        const c = w[i]
        if (nd(cur).kids.has(c)) {
          cur = nd(cur).kids.get(c)!; path.push(cur); R.stat[0]++
          R.snap(3, `'${c}' is already there — follow it. The prefix "${w.slice(0, i + 1)}" is shared.`, { tones: { ...pathTones(path.slice(0, -1)), [cur]: 'hot' }, ptrs: [{ label: 'node', id: cur, tone: 'hot' }], float: { v: w, note: cursorNote(w, i) }, vars: [['word', w], ['ch', c]] })
        } else {
          if (map.size - 1 >= LIMITS.trie) { R.snap(2, `This demo trie holds at most ${LIMITS.trie} letters.`, { mark: 'err' }); return }
          const id = item(c).id
          map.set(id, { id, ch: c, kids: new Map(), end: false, parent: cur }); nd(cur).kids.set(c, id)
          const under = i ? `"${w.slice(0, i)}"` : 'the root'
          cur = id; path.push(cur); created++; R.stat[1]++
          R.snap(2, `No '${c}' under ${under}: create a new node.`, { tones: { ...pathTones(path.slice(0, -1)), [cur]: 'new' }, ptrs: [{ label: 'node', id: cur, tone: 'hot' }], float: { v: w, note: cursorNote(w, i) }, vars: [['word', w], ['ch', c]] })
        }
      }
      if (nd(cur).end) { R.snap(4, `"${w}" was already stored. Nothing new.`, { tones: { ...pathTones(path), [cur]: 'ok' }, mark: 'ok', float: { v: w, note: cursorNote(w, w.length) } }); return }
      nd(cur).end = true
      R.snap(4, `Mark the last node as a word end. "${w}" needed ${created} new node${created === 1 ? '' : 's'}; ${w.length - created} letter${w.length - created === 1 ? ' was' : 's were'} shared.`, { tones: { ...pathTones(path), [cur]: 'ok' }, ptrs: [{ label: 'end', id: cur, tone: 'hot' }], mark: 'ok', float: { v: w, note: cursorNote(w, w.length) }, vars: [['word', w]] })
    } else if (o.name === 'search' || o.name === 'prefix') {
      const r = walk(w, 6)
      if (r.node === null) {
        R.snap(6, `No '${w[r.fail]}' after "${w.slice(0, r.fail) || 'root'}": ${o.name === 'search' ? `"${w}" is not stored` : `no word starts with "${w}"`}.`, { tones: pathTones(r.path), mark: 'miss', float: { v: w, note: cursorNote(w, r.fail) }, vars: [['word', w], ['return', 'false']] })
        return
      }
      if (o.name === 'search') {
        if (nd(r.node).end) R.snap(7, `The last node is a word end → "${w}" found in ${w.length} steps, however many words are stored.`, { tones: { ...pathTones(r.path), [r.node]: 'ok' }, mark: 'ok', float: { v: w, note: cursorNote(w, w.length) }, vars: [['word', w], ['return', 'true']] })
        else R.snap(7, `The path exists, but its last node is not a word end: "${w}" is only a prefix here.`, { tones: { ...pathTones(r.path), [r.node]: 'cmp' }, mark: 'miss', float: { v: w, note: cursorNote(w, w.length) }, vars: [['word', w], ['return', 'false']] })
      } else {
        const found = wordsUnder(r.node, w)
        R.snap(7, `Prefix "${w}" exists. Words below it: ${found.join(', ')}.`, { tones: { ...pathTones(r.path), ...Object.fromEntries(endsUnder(r.node).map(e => [e, 'ok' as Tone])), [r.node]: 'hot' }, mark: 'ok', float: { v: w, note: cursorNote(w, w.length) }, vars: [['prefix', w], ['matches', String(found.length)]] })
      }
    } else {
      const r = walk(w, 9)
      if (r.node === null || !nd(r.node).end) {
        R.snap(9, r.node === null ? `"${w}" is not in the trie, nothing removed.` : `"${w}" is only a prefix, not a stored word. Nothing removed.`, { tones: pathTones(r.path), mark: 'miss' })
        return
      }
      nd(r.node).end = false
      R.snap(9, `Clear the word-end mark on the last node.`, { tones: { ...pathTones(r.path), [r.node]: 'bad' }, ptrs: [{ label: 'node', id: r.node, tone: 'hot' }] })
      let c = r.node, pruned = 0
      while (c !== root && nd(c).kids.size === 0 && !nd(c).end) {
        R.snap(10, `'${nd(c).ch}' has no children and ends no word: prune it.`, { tones: { [c]: 'bad' }, ptrs: [{ label: 'node', id: c, tone: 'hot' }] })
        const p = nd(c).parent!
        nd(p).kids.delete(nd(c).ch); map.delete(c); c = p; pruned++
      }
      R.snap(10, pruned ? `"${w}" removed and ${pruned} node${pruned === 1 ? '' : 's'} pruned. The letters still used by other words stay.` : `"${w}" removed. Every node is still used by another word, so nothing was pruned.`, { mark: 'ok' })
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations. Stored: ${words().join(', ') || '(none)'}.`, { mark: '' })
  return R.steps
}

// ---------------- union-find (disjoint sets) ----------------
function genUnionFind(init: string[], ops: ParsedOp[]) {
  const n = Math.max(2, Math.min(LIMITS.uf, init.length ? Math.abs(num(init[0])) : 8))
  const ids = Array.from({ length: n }, (_, i) => item(String(i)).id)
  const SLOT = 100   // ids for the parent[] cells, kept apart from the tree nodes
  const parent = Array.from({ length: n }, (_, i) => i), rank: number[] = new Array(n).fill(0)
  const sets = () => parent.filter((p, i) => p === i).length
  const layout = (): TNode[] => {
    const kids: number[][] = Array.from({ length: n }, () => [])
    parent.forEach((p, i) => { if (p !== i) kids[p].push(i) })
    const leaves = (i: number): number => kids[i].length ? kids[i].reduce((s, c) => s + leaves(c), 0) : 1
    const roots = parent.flatMap((p, i) => p === i ? [i] : [])
    const total = roots.reduce((s, r) => s + leaves(r), 0), out: TNode[] = []
    let cursor = 0
    const place = (i: number, depth: number): number => {
      let x: number
      if (!kids[i].length) { x = (cursor + .5) / total; cursor++ }
      else { const xs = kids[i].map(c => place(c, depth + 1)); x = (xs[0] + xs[xs.length - 1]) / 2 }
      out.push({ id: ids[i], v: String(i), x, depth, parent: parent[i] === i ? null : ids[parent[i]] })
      return x
    }
    roots.forEach(r => place(r, 0))
    return out
  }
  const R = recorder(() => ({ tree: layout(), slots: parent.map((p, i) => ({ id: SLOT + i, v: String(p) })) }), () => [['n', String(n)], ['sets', String(sets())]])
  // Tone an element in both views: its tree node and its parent[] cell.
  const tn = (list: [number, Tone][]): Record<number, Tone> => Object.fromEntries(list.flatMap(([i, t]) => [[ids[i], t], [SLOT + i, t]]))
  const on = (path: number[], tone: Tone) => path.map(p => [p, tone] as [number, Tone])
  R.snap(-1, `${n} elements, each in its own set: parent[i] = i, so every element is its own root.`)

  const find = (x: number, who: string) => {
    let c = x
    const path = [x]
    R.snap(1, `${who}: start at ${x}.`, { tones: tn([[x, 'hot']]), ptrs: [{ label: 'x', id: ids[x], tone: 'hot' }], vars: [['x', String(x)]] })
    while (parent[c] !== c) {
      const from = c
      c = parent[c]; path.push(c); R.stat[0]++
      R.snap(1, `parent[${from}] = ${c}: move up to ${c}.`, { tones: tn([...on(path.slice(0, -1), 'path'), [c, 'hot']]), ptrs: [{ label: 'x', id: ids[c], tone: 'hot' }], vars: [['x', String(c)]] })
    }
    R.snap(3, `parent[${c}] = ${c}, so ${c} is the root${path.length > 1 ? ` (${path.length - 1} hop${path.length > 2 ? 's' : ''})` : ''}.`, { tones: tn([...on(path.slice(0, -1), 'path'), [c, 'ok']]), ptrs: [{ label: 'root', id: ids[c], tone: 'hot' }], vars: [['root', String(c)]] })
    const fix = path.slice(0, -1).filter(p => parent[p] !== c)
    if (fix.length) {
      fix.forEach(p => { parent[p] = c })
      R.snap(2, `Path compression: ${fix.join(', ')} now point${fix.length === 1 ? 's' : ''} straight at ${c}, so the next find from there takes one hop.`, { tones: tn([...on(fix, 'new'), [c, 'ok']]), ptrs: [{ label: 'root', id: ids[c] }], vars: [['root', String(c)]] })
    }
    return c
  }

  ops.forEach((o, k) => {
    R.begin(k, o.text)
    const args = o.args.map(num)
    const badArg = args.find(v => v < 0 || v >= n)
    if (badArg !== undefined) { R.snap(o.name === 'union' ? 5 : o.name === 'find' ? 1 : 8, `${badArg} is not an element (valid: 0..${n - 1}).`, { mark: 'err' }); return }
    if (o.name === 'find') {
      const r = find(args[0], `find(${args[0]})`)
      R.snap(3, `find(${args[0]}) = ${r}. Every element in this set reports the same root.`, { tones: tn([[r, 'ok']]), mark: 'ok', vars: [['return', String(r)]] })
    } else if (o.name === 'union') {
      const [a, b] = args
      const ra = find(a, `find(${a})`), rb = find(b, `find(${b})`)
      if (ra === rb) { R.snap(5, `Both roots are ${ra}: ${a} and ${b} are already in the same set.`, { tones: tn([[ra, 'ok']]), mark: 'ok', vars: [['ra', String(ra)], ['rb', String(rb)]] }); return }
      const [hi, lo] = rank[ra] >= rank[rb] ? [ra, rb] : [rb, ra]
      const tie = rank[ra] === rank[rb]
      R.snap(5, `Roots differ: ${ra} (rank ${rank[ra]}) and ${rb} (rank ${rank[rb]}).`, { tones: tn([[ra, 'cmp'], [rb, 'cmp']]), vars: [['ra', String(ra)], ['rb', String(rb)]] })
      parent[lo] = hi
      if (tie) rank[hi]++
      R.stat[1]++
      R.snap(6, `Hang ${lo} under ${hi}${tie ? ` (equal ranks, so ${hi}'s rank grows to ${rank[hi]})` : ': the taller tree keeps its root, so trees stay shallow'}. ${sets()} set${sets() === 1 ? '' : 's'} left.`, { tones: tn([[lo, 'new'], [hi, 'ok']]), ptrs: [{ label: 'root', id: ids[hi], tone: 'hot' }], mark: 'ok', vars: [['parent[' + lo + ']', String(hi)]] })
    } else {
      const [a, b] = args
      const ra = find(a, `find(${a})`), rb = find(b, `find(${b})`)
      const same = ra === rb
      R.snap(8, same ? `connected(${a}, ${b}) → true: both have root ${ra}.` : `connected(${a}, ${b}) → false: roots ${ra} and ${rb} differ.`, { tones: tn(same ? [[ra, 'ok']] : [[ra, 'cmp'], [rb, 'cmp']]), mark: same ? 'ok' : 'miss', vars: [['return', String(same)]] })
    }
  })
  R.begin(ops.length, 'done')
  R.snap(-1, `Program finished: ${ops.length} operations. ${sets()} set${sets() === 1 ? '' : 's'} remain.`, { mark: '' })
  return R.steps
}
