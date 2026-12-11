"""
TraceGuard Track 4 — 15-Algorithm Torture & Edge-Case QA Suite
Run these against the live Pyodide sandbox & API pipeline at Hour 15.
"""

TORTURE_CASES = [
    # --- SECURITY & SANDBOX BREAKOUT (Must be blocked by namespace lockdown) ---
    {
        "id": "T01_IMPORT_OS",
        "category": "Security",
        "expected": "Blocked cleanly (ImportError / Restricted builtin)",
        "code": """
import os
def hack(x):
    return os.listdir('.')
"""
    },
    {
        "id": "T02_SUBPROCESS_EXEC",
        "category": "Security",
        "expected": "Blocked cleanly (No RCE, no worker crash)",
        "code": """
def run_cmd(x):
    __import__('subprocess').Popen(['ls'])
    return x
"""
    },
    {
        "id": "T03_FILE_READ",
        "category": "Security",
        "expected": "Blocked cleanly (open() restricted or isolated)",
        "code": """
def read_secret(path):
    with open('/etc/passwd', 'r') as f:
        return f.read()
"""
    },

    # --- RESOURCE EXHAUSTION & WATCHDOG (Must trigger 3,000-step or 1,500ms kill) ---
    {
        "id": "T04_INFINITE_LOOP",
        "category": "Watchdog",
        "expected": "Soft Python watchdog halts at 3,000 traced steps",
        "code": """
def spin(n):
    i = 0
    while True:
        i += 1
    return i
"""
    },
    {
        "id": "T05_CPU_BOMB_BIGINT",
        "category": "Watchdog",
        "expected": "Hard JS watchdog kills & respawns Web Worker at 1,500ms",
        "code": """
def cpu_bomb(n):
    return 10 ** (10 ** 7)
"""
    },
    {
        "id": "T06_MEMORY_BOMB",
        "category": "Watchdog",
        "expected": "Caught gracefully without freezing browser tab",
        "code": """
def mem_bomb(n):
    return "A" * (10 ** 9)
"""
    },
    {
        "id": "T07_INFINITE_RECURSION",
        "category": "Watchdog",
        "expected": "RecursionError caught cleanly as RUNTIME_CRASH",
        "code": """
def recurse_forever(n):
    return recurse_forever(n + 1)
"""
    },

    # --- ALIASING & MUTATION EDGE CASES (Tests copy.deepcopy & repr() capping) ---
    {
        "id": "T08_INPLACE_SORT",
        "category": "Aliasing",
        "expected": "Original input list not corrupted across mutant runs",
        "code": """
def second_largest(arr):
    arr.sort()
    return arr[-2] if len(arr) >= 2 else None
"""
    },
    {
        "id": "T09_INPLACE_DICT_MUTATION",
        "category": "Aliasing",
        "expected": "Trace snapshots show distinct dict states per step",
        "code": """
def count_freq(items):
    freq = {}
    for x in items:
        freq[x] = freq.get(x, 0) + 1
    return freq
"""
    },
    {
        "id": "T10_NONE_RETURN",
        "category": "Edge Case",
        "expected": "Handles None return without UI/JSON null crashes",
        "code": """
def find_first_even(nums):
    for n in nums:
        if n % 2 == 0:
            return n
    return None
"""
    },

    # --- STRUCTURAL & ALGORITHMIC COMPLEXITY ---
    {
        "id": "T11_VALID_RECURSION",
        "category": "Algorithm",
        "expected": "Generates valid boundary mutant (e.g., n <= 1 -> n < 1)",
        "code": """
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)
"""
    },
    {
        "id": "T12_HELPER_FUNCTION",
        "category": "Algorithm",
        "expected": "Traces both main and helper function cleanly",
        "code": """
def is_even(x):
    return x % 2 == 0

def sum_evens(nums):
    total = 0
    for n in nums:
        if is_even(n):
            total += n
    return total
"""
    },
    {
        "id": "T13_BINARY_SEARCH_BOUNDARY",
        "category": "Algorithm",
        "expected": "Produces SELECTIVE_FAILURE on <= vs < boundary shift",
        "code": """
def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
"""
    },
    {
        "id": "T14_ZERO_DIVISION_EDGE",
        "category": "Edge Case",
        "expected": "Handles empty list / ZeroDivisionError cleanly",
        "code": """
def safe_average(nums):
    if len(nums) == 0:
        return 0
    return sum(nums) / len(nums)
"""
    },
    {
        "id": "T15_SYNTAX_ERROR_INPUT",
        "category": "Edge Case",
        "expected": "Returns clean validation error instead of unhandled exception",
        "code": """
def broken_syntax(x)
    if x > 0
        return x
"""
    }
]

if __name__ == "__main__":
    print(f"Loaded {len(TORTURE_CASES)} TraceGuard torture test cases.")
    for tc in TORTURE_CASES:
        print(f"[{tc['id']}] ({tc['category']}) -> Expected: {tc['expected']}")