import type { ModuleId } from './registry'

export type Rating = 'easy' | 'medium' | 'hard'
export type Problem = { num: number; title: string; slug: string; rating: Rating; en: string; zh: string }

export const problemUrl = (p: Problem) => `https://leetcode.com/problems/${p.slug}/`

// Related practice, easiest first. Free problems only.
export const practice: Record<ModuleId, Problem[]> = {
  bubble: [
    { num: 1051, title: 'Height Checker', slug: 'height-checker', rating: 'easy', en: 'Write the sort yourself, then count what moved', zh: '自己寫排序，再計算移動了幾個' },
    { num: 283, title: 'Move Zeroes', slug: 'move-zeroes', rating: 'easy', en: 'Bubble the zeroes to the end, then do it in one pass', zh: '把零冒泡到尾端，再改成一次掃描' },
    { num: 2938, title: 'Separate Black and White Balls', slug: 'separate-black-and-white-balls', rating: 'medium', en: 'Count adjacent swaps without simulating them', zh: '不模擬，直接計算相鄰交換次數' },
    { num: 1536, title: 'Minimum Swaps to Arrange a Binary Grid', slug: 'minimum-swaps-to-arrange-a-binary-grid', rating: 'medium', en: 'Bubble whole rows into position', zh: '以相鄰交換把整列移到定位' }
  ],
  selection: [
    { num: 747, title: 'Largest Number At Least Twice of Others', slug: 'largest-number-at-least-twice-of-others', rating: 'easy', en: 'One selection pass: find the maximum', zh: '一輪選擇：找出最大值' },
    { num: 2418, title: 'Sort the People', slug: 'sort-the-people', rating: 'easy', en: 'Select the tallest, swap both arrays together', zh: '選出最高者，同步交換兩個陣列' },
    { num: 969, title: 'Pancake Sorting', slug: 'pancake-sorting', rating: 'medium', en: 'Select the max, then flip it into place', zh: '選出最大值，再翻轉到定位' },
    { num: 215, title: 'Kth Largest Element in an Array', slug: 'kth-largest-element-in-an-array', rating: 'medium', en: 'Why select everything if you only need k?', zh: '只要第 k 個，何必全部選完？' }
  ],
  insertion: [
    { num: 1389, title: 'Create Target Array in the Given Order', slug: 'create-target-array-in-the-given-order', rating: 'easy', en: 'Practice shifting to make room', zh: '練習移動元素騰出空位' },
    { num: 147, title: 'Insertion Sort List', slug: 'insertion-sort-list', rating: 'medium', en: 'The same algorithm on a linked list', zh: '在鏈結串列上做插入排序' },
    { num: 57, title: 'Insert Interval', slug: 'insert-interval', rating: 'medium', en: 'Insert into already-sorted data', zh: '插入已排序的資料' },
    { num: 406, title: 'Queue Reconstruction by Height', slug: 'queue-reconstruction-by-height', rating: 'medium', en: 'Sort first, then insert by position', zh: '先排序，再依位置插入' }
  ],
  merge: [
    { num: 88, title: 'Merge Sorted Array', slug: 'merge-sorted-array', rating: 'easy', en: 'The merge step on its own', zh: '單獨練習合併步驟' },
    { num: 912, title: 'Sort an Array', slug: 'sort-an-array', rating: 'medium', en: 'Implement the full O(n log n) sort', zh: '實作完整的 O(n log n) 排序' },
    { num: 148, title: 'Sort List', slug: 'sort-list', rating: 'medium', en: 'Merge sort on a linked list', zh: '在鏈結串列上做合併排序' },
    { num: 493, title: 'Reverse Pairs', slug: 'reverse-pairs', rating: 'hard', en: 'Count pairs while you merge', zh: '在合併時計算配對' }
  ],
  linear: [
    { num: 2942, title: 'Find Words Containing Character', slug: 'find-words-containing-character', rating: 'easy', en: 'The basic scan, collecting every match', zh: '基本掃描，收集所有符合項' },
    { num: 1295, title: 'Find Numbers with Even Number of Digits', slug: 'find-numbers-with-even-number-of-digits', rating: 'easy', en: 'Scan with a custom match test', zh: '用自訂條件掃描' },
    { num: 485, title: 'Max Consecutive Ones', slug: 'max-consecutive-ones', rating: 'easy', en: 'Carry state while you scan', zh: '掃描時記錄狀態' },
    { num: 442, title: 'Find All Duplicates in an Array', slug: 'find-all-duplicates-in-an-array', rating: 'medium', en: 'Scan once without extra memory', zh: '不用額外空間掃描一次' }
  ],
  binary: [
    { num: 704, title: 'Binary Search', slug: 'binary-search', rating: 'easy', en: 'Exactly what you just watched', zh: '就是剛才看到的演算法' },
    { num: 35, title: 'Search Insert Position', slug: 'search-insert-position', rating: 'easy', en: 'Where lo lands when the target is missing', zh: '找不到目標時 lo 停在哪裡' },
    { num: 33, title: 'Search in Rotated Sorted Array', slug: 'search-in-rotated-sorted-array', rating: 'medium', en: 'Decide which half is still sorted', zh: '判斷哪一半仍然有序' },
    { num: 875, title: 'Koko Eating Bananas', slug: 'koko-eating-bananas', rating: 'medium', en: 'Binary search on the answer', zh: '對答案做二分搜尋' }
  ],
  jump: [
    { num: 744, title: 'Find Smallest Letter Greater Than Target', slug: 'find-smallest-letter-greater-than-target', rating: 'easy', en: 'Jump by blocks, then scan back', zh: '區塊跳躍，再回頭掃描' },
    { num: 69, title: 'Sqrt(x)', slug: 'sqrtx', rating: 'easy', en: 'Jump over candidates, then narrow down', zh: '跳過候選值，再縮小範圍' },
    { num: 74, title: 'Search a 2D Matrix', slug: 'search-a-2d-matrix', rating: 'medium', en: 'Each row is one jump block', zh: '每一列就是一個跳躍區塊' },
    { num: 34, title: 'Find First and Last Position of Element in Sorted Array', slug: 'find-first-and-last-position-of-element-in-sorted-array', rating: 'medium', en: 'Jump to the block, then find both edges', zh: '跳到區塊，再找出兩端' }
  ],
  bfs: [
    { num: 1971, title: 'Find if Path Exists in Graph', slug: 'find-if-path-exists-in-graph', rating: 'easy', en: 'Plain traversal with a queue', zh: '用佇列做基本走訪' },
    { num: 994, title: 'Rotting Oranges', slug: 'rotting-oranges', rating: 'medium', en: 'Start from many sources at once', zh: '同時從多個起點出發' },
    { num: 1091, title: 'Shortest Path in Binary Matrix', slug: 'shortest-path-in-binary-matrix', rating: 'medium', en: 'Levels are distances', zh: '層數就是距離' },
    { num: 127, title: 'Word Ladder', slug: 'word-ladder', rating: 'hard', en: 'Build the graph as you search', zh: '一邊搜尋一邊建圖' }
  ],
  dfs: [
    { num: 733, title: 'Flood Fill', slug: 'flood-fill', rating: 'easy', en: 'The simplest recursive traversal', zh: '最簡單的遞迴走訪' },
    { num: 200, title: 'Number of Islands', slug: 'number-of-islands', rating: 'medium', en: 'One DFS per connected component', zh: '每個連通區塊做一次 DFS' },
    { num: 207, title: 'Course Schedule', slug: 'course-schedule', rating: 'medium', en: 'Use the stack to spot cycles', zh: '利用堆疊偵測環' },
    { num: 417, title: 'Pacific Atlantic Water Flow', slug: 'pacific-atlantic-water-flow', rating: 'medium', en: 'Search backwards from the goal', zh: '從目標反向搜尋' }
  ],
  dijkstra: [
    { num: 743, title: 'Network Delay Time', slug: 'network-delay-time', rating: 'medium', en: 'Textbook Dijkstra', zh: '標準的 Dijkstra' },
    { num: 1514, title: 'Path with Maximum Probability', slug: 'path-with-maximum-probability', rating: 'medium', en: 'Maximize a product instead of a sum', zh: '把最小和改成最大乘積' },
    { num: 1631, title: 'Path With Minimum Effort', slug: 'path-with-minimum-effort', rating: 'medium', en: 'Change what path cost means', zh: '改變路徑成本的定義' },
    { num: 778, title: 'Swim in Rising Water', slug: 'swim-in-rising-water', rating: 'hard', en: 'Always settle the lowest water level', zh: '永遠先確定最低水位' }
  ],
  fib: [
    { num: 509, title: 'Fibonacci Number', slug: 'fibonacci-number', rating: 'easy', en: 'Exactly the table you just watched', zh: '就是剛才看到的表格' },
    { num: 70, title: 'Climbing Stairs', slug: 'climbing-stairs', rating: 'easy', en: 'Fibonacci in disguise', zh: '換個說法的費氏數列' },
    { num: 746, title: 'Min Cost Climbing Stairs', slug: 'min-cost-climbing-stairs', rating: 'easy', en: 'Two lookups, now take the min', zh: '同樣查兩格，改取最小值' },
    { num: 198, title: 'House Robber', slug: 'house-robber', rating: 'medium', en: 'Two lookups with a choice', zh: '查兩格並做選擇' }
  ],
  knapsack: [
    { num: 416, title: 'Partition Equal Subset Sum', slug: 'partition-equal-subset-sum', rating: 'medium', en: 'Can the bag hit exactly half?', zh: '背包能否剛好裝到一半？' },
    { num: 494, title: 'Target Sum', slug: 'target-sum', rating: 'medium', en: 'Count the ways to fill the bag', zh: '計算裝滿背包的方法數' },
    { num: 474, title: 'Ones and Zeroes', slug: 'ones-and-zeroes', rating: 'medium', en: 'A bag with two capacities', zh: '有兩種容量的背包' },
    { num: 879, title: 'Profitable Schemes', slug: 'profitable-schemes', rating: 'hard', en: 'Capacity plus a profit threshold', zh: '容量再加上獲利門檻' }
  ],
  lcs: [
    { num: 1143, title: 'Longest Common Subsequence', slug: 'longest-common-subsequence', rating: 'medium', en: 'Exactly the table you just watched', zh: '就是剛才看到的表格' },
    { num: 583, title: 'Delete Operation for Two Strings', slug: 'delete-operation-for-two-strings', rating: 'medium', en: 'Everything outside the LCS gets deleted', zh: '刪掉 LCS 以外的字元' },
    { num: 712, title: 'Minimum ASCII Delete Sum for Two Strings', slug: 'minimum-ascii-delete-sum-for-two-strings', rating: 'medium', en: 'The same table with weights', zh: '同樣的表格，加上權重' },
    { num: 1092, title: 'Shortest Common Supersequence', slug: 'shortest-common-supersequence', rating: 'hard', en: 'Walk the table back to build a string', zh: '回溯表格來建構字串' }
  ]
}
