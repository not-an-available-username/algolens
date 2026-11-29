export type Step = {
  array: number[]
  comparing: number[]
  swapped: number[]
  sorted: number[]
  line: number
  description: string
  labels?: [string, string]   // names for comparing[0] / comparing[1] when they differ by step
}

export type Algorithm = 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick' | 'heapsort'

export const pseudocode: Record<Algorithm, string[]> = {
  bubble: [
    'for i = 0 to n - 1',
    '  for j = 0 to n - i - 2',
    '    if A[j] > A[j + 1]',
    '      swap(A[j], A[j + 1])',
    'return A'
  ],
  selection: [
    'for i = 0 to n - 1',
    '  min = i',
    '  for j = i + 1 to n - 1',
    '    if A[j] < A[min]: min = j',
    '  swap(A[i], A[min])',
    'return A'
  ],
  insertion: [
    'for i = 1 to n - 1',
    '  key = A[i]',
    '  j = i - 1',
    '  while j >= 0 and A[j] > key',
    '    A[j + 1] = A[j]; j--',
    '  A[j + 1] = key',
    'return A'
  ],
  merge: [
    'split array into halves',
    'sort left half recursively',
    'sort right half recursively',
    'merge both sorted halves',
    'return merged array'
  ],
  quick: [
    'quickSort(lo, hi): if lo >= hi: return',
    '  pivot = A[hi];  i = lo',
    '  for j = lo to hi - 1',
    '    if A[j] < pivot: swap(A[i], A[j]); i++',
    '  swap(A[i], A[hi])   // pivot lands in place',
    '  quickSort(lo, i - 1);  quickSort(i + 1, hi)',
    'return A'
  ],
  heapsort: [
    'for i = n/2 - 1 down to 0: siftDown(i, n)   // build max-heap',
    'for end = n - 1 down to 1',
    '  swap(A[0], A[end])   // largest goes to the back',
    '  siftDown(0, end)',
    'siftDown(i, size): c = larger child of i',
    '  if A[c] > A[i]: swap(A[i], A[c]); i = c; repeat',
    'return A'
  ]
}

export function generateSteps(input: number[], algorithm: Algorithm): Step[] {
  const a = [...input]
  const steps: Step[] = []
  const sorted: number[] = []
  const push = (comparing: number[], swapped: number[], line: number, description: string, labels?: [string, string]) =>
    steps.push({ array: [...a], comparing, swapped, sorted: [...sorted], line, description, ...(labels ? { labels } : {}) })

  push([], [], 0, 'Initial array loaded. Ready to execute.')
  if (algorithm === 'bubble') {
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        push([j, j + 1], [], 2, `Compare ${a[j]} and ${a[j + 1]}.`)
        if (a[j] > a[j + 1]) {
          ;[a[j], a[j + 1]] = [a[j + 1], a[j]]
          push([j, j + 1], [j, j + 1], 3, `Swap: ${a[j + 1]} and ${a[j]}.`)
        }
      }
      sorted.unshift(a.length - i - 1)
      push([], [], 1, `${a[a.length - i - 1]} is now in its final position.`)
    }
  } else if (algorithm === 'selection') {
    for (let i = 0; i < a.length; i++) {
      let min = i
      push([i], [], 1, `Assume ${a[min]} is the minimum.`)
      for (let j = i + 1; j < a.length; j++) {
        push([j, min], [], 3, `Compare ${a[j]} with current minimum ${a[min]}.`)
        if (a[j] < a[min]) { min = j; push([min], [], 3, `${a[min]} is the new minimum.`) }
      }
      if (min !== i) {
        ;[a[i], a[min]] = [a[min], a[i]]
        push([i, min], [i, min], 4, `Place ${a[i]} into position ${i}.`)
      }
      sorted.push(i)
    }
  } else if (algorithm === 'insertion') {
    for (let i = 1; i < a.length; i++) {
      const key = a[i]
      let j = i - 1
      push([i], [], 1, `Store ${key} as the key.`)
      while (j >= 0 && a[j] > key) {
        push([j, j + 1], [], 3, `Shift ${a[j]} one position to the right.`)
        a[j + 1] = a[j]
        push([j, j + 1], [j, j + 1], 4, `Move ${a[j + 1]} to index ${j + 1}.`)
        j--
      }
      a[j + 1] = key
      push([j + 1], [j + 1], 5, `Insert ${key} at index ${j + 1}.`)
    }
    for (let i = 0; i < a.length; i++) sorted.push(i)
  } else if (algorithm === 'quick') {
    const quick = (lo: number, hi: number): void => {
      if (lo > hi) return
      if (lo === hi) { sorted.push(lo); push([lo], [], 0, `Range [${lo}] has one element: ${a[lo]} is already in place.`, ['k', 'k']); return }
      const pivot = a[hi]
      let i = lo
      push([hi], [], 1, `Partition [${lo}..${hi}] around pivot ${pivot} (the last element).`, ['pivot', 'pivot'])
      for (let j = lo; j < hi; j++) {
        push([j, hi], [], 3, `Is ${a[j]} < pivot ${pivot}?`, ['j', 'pivot'])
        if (a[j] < pivot) {
          if (i !== j) {
            ;[a[i], a[j]] = [a[j], a[i]]
            push([i, j], [i, j], 3, `Yes: swap it into the "smaller" zone at index ${i}.`, ['i', 'j'])
          } else push([j], [], 3, `Yes, and it is already in the "smaller" zone.`, ['i', 'i'])
          i++
        }
      }
      if (i !== hi) { ;[a[i], a[hi]] = [a[hi], a[i]]; push([i, hi], [i, hi], 4, `Swap pivot ${pivot} into index ${i}. Everything left of it is smaller, everything right is not.`, ['i', 'pivot']) }
      else push([hi], [], 4, `Pivot ${pivot} is already at index ${i}.`, ['pivot', 'pivot'])
      sorted.push(i)
      push([], [], 5, `${pivot} is final. Recurse on [${lo}..${i - 1}] and [${i + 1}..${hi}].`)
      quick(lo, i - 1); quick(i + 1, hi)
    }
    quick(0, a.length - 1)
  } else if (algorithm === 'heapsort') {
    const sift = (start: number, size: number) => {
      let i = start
      for (;;) {
        const l = 2 * i + 1, r = l + 1
        if (l >= size) return
        const c = r < size && a[r] > a[l] ? r : l
        push([i, c], [], 4, `Larger child of ${a[i]} is ${a[c]}.`, ['i', 'child'])
        if (a[c] <= a[i]) return
        ;[a[i], a[c]] = [a[c], a[i]]
        push([i, c], [i, c], 5, `${a[i]} > ${a[c]}: swap, the larger value rises.`, ['i', 'child'])
        i = c
      }
    }
    push([], [], 0, `Build a max-heap: sift down every parent, from the last one up to the root.`)
    for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) sift(i, a.length)
    push([0], [], 0, `Max-heap ready: the largest value ${a[0]} is at the root.`, ['max', 'max'])
    for (let end = a.length - 1; end >= 1; end--) {
      ;[a[0], a[end]] = [a[end], a[0]]
      sorted.unshift(end)
      push([0, end], [0, end], 2, `Swap the max ${a[end]} to index ${end}. It is final.`, ['root', 'end'])
      sift(0, end)
    }
    sorted.unshift(0)
  } else {
    const mergeSort = (lo: number, hi: number): void => {
      if (hi - lo <= 1) return
      const mid = Math.floor((lo + hi) / 2)
      mergeSort(lo, mid); mergeSort(mid, hi)
      const left = a.slice(lo, mid), right = a.slice(mid, hi)
      let i = 0, j = 0, k = lo
      while (i < left.length && j < right.length) {
        push([lo + i, mid + j], [], 3, `Compare ${left[i]} and ${right[j]}.`)
        a[k++] = left[i] <= right[j] ? left[i++] : right[j++]
        push([k - 1], [k - 1], 3, `Write ${a[k - 1]} into the merged range.`)
      }
      while (i < left.length) { a[k++] = left[i++]; push([k - 1], [k - 1], 3, `Copy remaining value ${a[k - 1]}.`) }
      while (j < right.length) { a[k++] = right[j++]; push([k - 1], [k - 1], 3, `Copy remaining value ${a[k - 1]}.`) }
    }
    mergeSort(0, a.length)
    for (let i = 0; i < a.length; i++) sorted.push(i)
  }
  push([], [], 0, 'Execution complete. The array is sorted.')
  return steps
}

export const complexity: Record<Algorithm, { best: string; average: string; worst: string; space: string }> = {
  bubble: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  selection: { best: 'O(n²)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  insertion: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  merge: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
  quick: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)' },
  heapsort: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)' }
}