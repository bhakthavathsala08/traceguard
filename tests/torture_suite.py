import json
import os
import sys

# Load public/trace_engine.py directly
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "public"))

from trace_engine import analyze_submission  # noqa: E402


def run_case(name: str, code: str, inputs: list, check):
    raw = analyze_submission(code, json.dumps(inputs))
    data = json.loads(raw)
    ok, detail = check(data)
    status = "PASS" if ok else "FAIL"
    print(f"[{status}] {name:<32} -> {detail}")
    return ok


TESTS = [
    (
        "1. Binary Search (Selective)",
        """def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1""",
        [
            {"label": "mid", "args": [[1, 3, 5, 7, 9], 5]},
            {"label": "last", "args": [[1, 3, 5, 7, 9], 9]},
            {"label": "miss", "args": [[1, 3, 5, 7, 9], 4]},
        ],
        lambda d: (
            len(d["mutants"]) > 0 and d["mutants"][0]["outcome_class"] == "SELECTIVE_FAILURE",
            f"kept={len(d['mutants'])}, top={d['mutants'][0]['outcome_class'] if d['mutants'] else 'none'}",
        ),
    ),
    (
        "2. Bubble Sort (Void/In-Place)",
        """def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(0, n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]""",
        [
            {"label": "sorted", "args": [[1, 2, 3]]},
            {"label": "unsorted", "args": [[3, 1, 2]]},
        ],
        lambda d: (
            len(d["mutants"]) > 0 and "args:" in d["mutants"][0]["original_return"],
            f"kept={len(d['mutants'])}, orig_out={d['mutants'][0]['original_return'] if d['mutants'] else 'none'}",
        ),
    ),
    (
        "3. Palindrome (Strings & +=/-=)",
        """def is_palindrome(s):
    left, right = 0, len(s) - 1
    while left < right:
        if s[left] != s[right]:
            return False
        left += 1
        right -= 1
    return True""",
        [
            {"label": "yes", "args": ["racecar"]},
            {"label": "no", "args": ["hello"]},
            {"label": "one", "args": ["a"]},
        ],
        lambda d: (len(d["mutants"]) > 0, f"kept={len(d['mutants'])}"),
    ),
    (
        "4. Recursive Factorial",
        """def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)""",
        [
            {"label": "base", "args": [1]},
            {"label": "five", "args": [5]},
        ],
        lambda d: (len(d["mutants"]) > 0, f"kept={len(d['mutants'])}"),
    ),
    (
        "5. Helper + Main Function",
        """def helper(x):
    return x * 2

def solve(arr, k):
    total = 0
    for v in arr:
        if v >= k:
            total += helper(v)
    return total""",
        [
            {"label": "mix", "args": [[1, 3, 5], 3]},
            {"label": "none", "args": [[1, 2], 5]},
        ],
        lambda d: (
            d["func_name"] == "solve" and len(d["mutants"]) > 0,
            f"picked={d['func_name']}, kept={len(d['mutants'])}",
        ),
    ),
    (
        "6. Student Debug print()",
        """def count_even(nums):
    c = 0
    for x in nums:
        print("checking", x)
        if x % 2 == 0:
            c += 1
    return c""",
        [
            {"label": "mix", "args": [[1, 2, 3, 4]]},
            {"label": "odd", "args": [[1, 3, 5]]},
        ],
        lambda d: (
            "error" not in d and len(d["mutants"]) > 0,
            f"kept={len(d['mutants'])}",
        ),
    ),
    (
        "7. Syntax Error Guard",
        "def broken(x):\n    if x == 1\n        return 2",
        [{"label": "a", "args": [1]}],
        lambda d: ("SyntaxError" in d.get("error", ""), d.get("error", "")),
    ),
    (
        "8. No Function Guard",
        "x = 10\ny = x + 5",
        [{"label": "a", "args": [1]}],
        lambda d: ("No top-level Python function" in d.get("error", ""), d.get("error", "")),
    ),
    (
        "9. Attack: import os",
        """def hack(x):
    import os
    return os.listdir(".")""",
        [{"label": "a", "args": [1]}],
        lambda d: ("ImportError" in d.get("error", ""), d.get("error", "")),
    ),
    (
        "10. Attack: import sys",
        """def hack(x):
    import sys
    return sys.version""",
        [{"label": "a", "args": [1]}],
        lambda d: ("ImportError" in d.get("error", ""), d.get("error", "")),
    ),
    (
        "11. Attack: Infinite Loop (3000)",
        """def spin(x):
    while True:
        x += 1
    return x""",
        [{"label": "a", "args": [1]}],
        lambda d: ("TraceStepLimitExceeded" in d.get("error", ""), d.get("error", "")),
    ),
    (
        "12. Empty Inputs Guard",
        """def add(a, b):
    return a + b""",
        [],
        lambda d: (bool(d.get("error")), d.get("error", "")),
    ),
]


if __name__ == "__main__":
    passed = sum(run_case(*t) for t in TESTS)
    total = len(TESTS)
    print(f"\nTorture Suite Result: {passed}/{total} passed")
    sys.exit(0 if passed == total else 1)