import { complexity as sortComplexity, pseudocode as sortPseudocode } from './sorting'
import type { Algorithm } from './sorting'
import { searchComplexity, searchPseudocode } from './searching'
import type { SearchAlgorithm } from './searching'
import { graphComplexity, graphPseudocode } from './graph'
import type { GraphAlgorithm } from './graph'
import { dpComplexity, dpPseudocode } from './dp'
import type { DPAlgorithm } from './dp'
import { PSEUDOCODE as dsPseudocode } from '../structures/ds'
import type { StructId } from '../structures/ds'

export type Section = 'algorithms' | 'structures'
export type Category = 'sorting' | 'searching' | 'graph' | 'dp' | 'linear' | 'hashing' | 'trees'
export type ModuleId = Algorithm | SearchAlgorithm | GraphAlgorithm | DPAlgorithm | StructId
export type Difficulty = 'beginner' | 'intermediate' | 'advanced'
// Ordered label -> cost. Algorithms use best/average/worst/space; structures list their operations.
export type Complexity = Record<string, string>

export type ModuleDef = {
  id: ModuleId
  section: Section
  category: Category
  en: string
  zh: string
  tagEn: string
  tagZh: string
  complexity: Complexity
  pseudocode: string[]
  difficulty: Difficulty
}

export const categories: { id: Category; en: string; zh: string; section: Section }[] = [
  { id: 'sorting', en: 'SORTING', zh: '排序演算法', section: 'algorithms' },
  { id: 'searching', en: 'SEARCHING', zh: '搜尋演算法', section: 'algorithms' },
  { id: 'graph', en: 'GRAPH ALGORITHMS', zh: '圖形演算法', section: 'algorithms' },
  { id: 'dp', en: 'DYNAMIC PROGRAMMING', zh: '動態規劃', section: 'algorithms' },
  { id: 'linear', en: 'LINEAR STRUCTURES', zh: '線性結構', section: 'structures' },
  { id: 'hashing', en: 'HASHING', zh: '雜湊', section: 'structures' },
  { id: 'trees', en: 'TREES', zh: '樹', section: 'structures' }
]

export const COMPLEXITY_LABELS: Record<string, [string, string]> = {
  best: ['BEST', '最佳'], average: ['AVG', '平均'], worst: ['WORST', '最差'], space: ['SPACE', '空間'],
  access: ['ACCESS', '存取'], search: ['SEARCH', '搜尋'], insert: ['INSERT', '插入'], delete: ['DELETE', '刪除'],
  prepend: ['PREPEND', '前插'], append: ['APPEND', '後插'], push: ['PUSH', '推入'], pop: ['POP', '彈出'], peek: ['PEEK', '查看'],
  enqueue: ['ENQUEUE', '入列'], dequeue: ['DEQUEUE', '出列'], extract: ['EXTRACT', '取出'],
  prefix: ['PREFIX', '前綴'], find: ['FIND', '尋找'], union: ['UNION', '合併'], connected: ['CONNECTED', '連通']
}

const sort = (id: Algorithm, en: string, zh: string): Omit<ModuleDef, 'difficulty'> =>
  ({ id, section: 'algorithms', category: 'sorting', en, zh, tagEn: 'COMPARISON-BASED SORTING', tagZh: '比較式排序', complexity: sortComplexity[id], pseudocode: sortPseudocode[id] })
const search = (id: SearchAlgorithm, en: string, zh: string, tagEn: string, tagZh: string): Omit<ModuleDef, 'difficulty'> =>
  ({ id, section: 'algorithms', category: 'searching', en, zh, tagEn, tagZh, complexity: searchComplexity[id], pseudocode: searchPseudocode[id] })
const graph = (id: GraphAlgorithm, en: string, zh: string, tagEn: string, tagZh: string): Omit<ModuleDef, 'difficulty'> =>
  ({ id, section: 'algorithms', category: 'graph', en, zh, tagEn, tagZh, complexity: graphComplexity[id], pseudocode: graphPseudocode[id] })
const dp = (id: DPAlgorithm, en: string, zh: string, tagEn: string, tagZh: string): Omit<ModuleDef, 'difficulty'> =>
  ({ id, section: 'algorithms', category: 'dp', en, zh, tagEn, tagZh, complexity: dpComplexity[id], pseudocode: dpPseudocode[id] })

export const difficulties: { id: Difficulty; en: string; zh: string }[] = [
  { id: 'beginner', en: 'BEGINNER', zh: '入門' },
  { id: 'intermediate', en: 'INTERMEDIATE', zh: '中級' },
  { id: 'advanced', en: 'ADVANCED', zh: '進階' }
]

const ds = (id: StructId, category: Category, en: string, zh: string, tagEn: string, tagZh: string, complexity: Complexity): Omit<ModuleDef, 'difficulty'> =>
  ({ id, section: 'structures', category, en, zh, tagEn, tagZh, complexity, pseudocode: dsPseudocode[id] })

const DIFFICULTY: Record<ModuleId, Difficulty> = {
  bubble: 'beginner', selection: 'beginner', insertion: 'beginner', merge: 'intermediate', quick: 'intermediate', heapsort: 'advanced',
  linear: 'beginner', binary: 'intermediate', jump: 'intermediate', exponential: 'intermediate',
  bfs: 'intermediate', dfs: 'intermediate', dijkstra: 'advanced', kruskal: 'advanced', prim: 'advanced',
  fib: 'beginner', knapsack: 'advanced', lcs: 'advanced', edit: 'advanced', coin: 'intermediate',
  deque: 'beginner', trie: 'intermediate', unionfind: 'advanced',
  array: 'beginner', linkedlist: 'intermediate', stack: 'beginner', queue: 'beginner',
  hashtable: 'intermediate', bst: 'advanced', heap: 'intermediate'
}

const base: Omit<ModuleDef, 'difficulty'>[] = [
  sort('bubble', 'Bubble Sort', '氣泡排序'),
  sort('selection', 'Selection Sort', '選擇排序'),
  sort('insertion', 'Insertion Sort', '插入排序'),
  sort('merge', 'Merge Sort', '合併排序'),
  sort('quick', 'Quick Sort', '快速排序'),
  sort('heapsort', 'Heap Sort', '堆積排序'),
  search('linear', 'Linear Search', '線性搜尋', 'SEQUENTIAL SCAN', '循序掃描'),
  search('binary', 'Binary Search', '二分搜尋', 'DIVIDE AND CONQUER / SORTED', '分治法 / 已排序'),
  search('jump', 'Jump Search', '跳躍搜尋', 'BLOCK JUMP / SORTED', '區塊跳躍 / 已排序'),
  search('exponential', 'Exponential Search', '指數搜尋', 'DOUBLING + BINARY / SORTED', '倍增 + 二分 / 已排序'),
  graph('bfs', 'Breadth-First Search', '廣度優先搜尋', 'TRAVERSAL / QUEUE', '走訪 / 佇列'),
  graph('dfs', 'Depth-First Search', '深度優先搜尋', 'TRAVERSAL / RECURSION', '走訪 / 遞迴'),
  graph('dijkstra', "Dijkstra's Shortest Path", 'Dijkstra 最短路徑', 'WEIGHTED / PRIORITY QUEUE', '加權 / 優先佇列'),
  graph('kruskal', "Kruskal's Minimum Spanning Tree", 'Kruskal 最小生成樹', 'MST / UNION-FIND', '最小生成樹 / 併查集'),
  graph('prim', "Prim's Minimum Spanning Tree", 'Prim 最小生成樹', 'MST / PRIORITY QUEUE', '最小生成樹 / 優先佇列'),
  dp('fib', 'Fibonacci (Tabulation)', '費氏數列（表格法）', '1D TABLE', '一維表格'),
  dp('knapsack', '0/1 Knapsack', '0/1 背包問題', '2D TABLE / OPTIMIZATION', '二維表格 / 最佳化'),
  dp('lcs', 'Longest Common Subsequence', '最長共同子序列', '2D TABLE / STRINGS', '二維表格 / 字串'),
  dp('edit', 'Edit Distance', '編輯距離', '2D TABLE / STRINGS', '二維表格 / 字串'),
  dp('coin', 'Coin Change', '找零問題', '1D TABLE / OPTIMIZATION', '一維表格 / 最佳化'),
  ds('array', 'linear', 'Array', '陣列', 'CONTIGUOUS / INDEXED', '連續記憶體 / 索引', { access: 'O(1)', search: 'O(n)', insert: 'O(n)', delete: 'O(n)' }),
  ds('linkedlist', 'linear', 'Linked List', '鏈結串列', 'NODES + POINTERS', '節點 + 指標', { access: 'O(n)', search: 'O(n)', prepend: 'O(1)', append: 'O(n)' }),
  ds('stack', 'linear', 'Stack', '堆疊', 'LIFO / LAST IN, FIRST OUT', '後進先出', { push: 'O(1)', pop: 'O(1)', peek: 'O(1)', space: 'O(n)' }),
  ds('queue', 'linear', 'Queue', '佇列', 'FIFO / CIRCULAR BUFFER', '先進先出 / 環形緩衝', { enqueue: 'O(1)', dequeue: 'O(1)', peek: 'O(1)', space: 'O(n)' }),
  ds('deque', 'linear', 'Deque', '雙端佇列', 'DOUBLE-ENDED / RING BUFFER', '雙端 / 環形緩衝', { push: 'O(1)', pop: 'O(1)', peek: 'O(1)', space: 'O(n)' }),
  ds('hashtable', 'hashing', 'Hash Table', '雜湊表', 'SEPARATE CHAINING', '鏈結法', { search: 'O(1)', insert: 'O(1)', delete: 'O(1)', worst: 'O(n)' }),
  ds('bst', 'trees', 'Binary Search Tree', '二元搜尋樹', 'LEFT < NODE < RIGHT', '左 < 節點 < 右', { search: 'O(log n)', insert: 'O(log n)', delete: 'O(log n)', worst: 'O(n)' }),
  ds('heap', 'trees', 'Binary Heap', '二元堆積', 'MIN-HEAP / COMPLETE TREE', '最小堆積 / 完全樹', { peek: 'O(1)', insert: 'O(log n)', extract: 'O(log n)', space: 'O(n)' }),
  ds('trie', 'trees', 'Trie', '字典樹', 'PREFIX TREE / ONE LETTER PER EDGE', '前綴樹 / 每邊一個字母', { insert: 'O(L)', search: 'O(L)', prefix: 'O(L)', space: 'O(ΣL)' }),
  ds('unionfind', 'trees', 'Union-Find', '併查集', 'DISJOINT SETS / FOREST', '互斥集合 / 森林', { find: 'O(α(n))', union: 'O(α(n))', connected: 'O(α(n))', space: 'O(n)' })
]

export const modules: ModuleDef[] = base.map(m => ({ ...m, difficulty: DIFFICULTY[m.id] }))

export const byCategory = (c: Category) => modules.filter(m => m.category === c)
export const bySection = (s: Section) => modules.filter(m => m.section === s)
export const sectionCategories = (s: Section) => categories.filter(c => c.section === s)
export const getModule = (id: ModuleId) => modules.find(m => m.id === id)!
