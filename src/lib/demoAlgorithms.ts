export interface DemoAlgorithm {
  id: string;
  name: string;
  filename: string;
  code: string;
}

export const DEMO_ALGORITHMS: DemoAlgorithm[] = [
  {
    id: "binary-search",
    name: "Binary Search",
    filename: "binary_search.py",
    code: `def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1
`,
  },
  {
    id: "fibonacci",
    name: "Fibonacci (Iterative)",
    filename: "fibonacci.py",
    code: `def fibonacci(n):
    if n <= 1:
        return n
    a, b = 0, 1
    for _ in range(2, n + 1):
        a, b = b, a + b
    return b
`,
  },
  {
    id: "two-sum",
    name: "Two Sum",
    filename: "two_sum.py",
    code: `def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []
`,
  },
];