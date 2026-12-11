import ast
import copy
import json
import sys

MAX_STEPS = 3000

BLOCKED_MODULES = {
    "os", "sys", "subprocess", "shutil", "socket", "pathlib",
    "importlib", "builtins", "js", "pyodide", "ctypes",
    "pickle", "marshal", "io", "urllib", "http",
}


class TraceStepLimitExceeded(Exception):
    pass


def _safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    root = name.split(".")[0]
    if root in BLOCKED_MODULES:
        raise ImportError(f"SecurityPolicy: '{name}' is blocked in TraceGuard sandbox")
    return __import__(name, globals, locals, fromlist, level)


def _noop_print(*args, **kwargs):
    return None


SAFE_BUILTINS = {
    "abs": abs, "all": all, "any": any, "bin": bin, "bool": bool,
    "chr": chr, "dict": dict, "divmod": divmod, "enumerate": enumerate,
    "filter": filter, "float": float, "frozenset": frozenset,
    "hex": hex, "int": int, "isinstance": isinstance, "issubclass": issubclass,
    "iter": iter, "len": len, "list": list, "map": map, "max": max,
    "min": min, "next": next, "oct": oct, "ord": ord, "pow": pow,
    "print": _noop_print, "range": range, "repr": repr, "reversed": reversed,
    "round": round, "set": set, "slice": slice, "sorted": sorted,
    "str": str, "sum": sum, "tuple": tuple, "type": type, "zip": zip,
    "Exception": Exception, "ValueError": ValueError, "TypeError": TypeError,
    "IndexError": IndexError, "KeyError": KeyError,
    "ZeroDivisionError": ZeroDivisionError, "StopIteration": StopIteration,
    "AssertionError": AssertionError, "RuntimeError": RuntimeError,
    "RecursionError": RecursionError,
    "__build_class__": __build_class__,
    "__import__": _safe_import,
}


def _snapshot_locals(frame_locals):
    snap = {}
    for k, v in frame_locals.items():
        if k.startswith("__") or callable(v):
            continue
        try:
            snap[k] = repr(v)[:80]
        except Exception:
            snap[k] = "<unprintable>"
    return snap


def _run_traced(source_code: str, func_name: str, raw_args: list):
    sandbox_globals = {"__builtins__": SAFE_BUILTINS}
    compiled = compile(source_code, "<student_code>", "exec")
    exec(compiled, sandbox_globals)

    fn = sandbox_globals.get(func_name)
    if not callable(fn):
        return {
            "ok": False,
            "return_val": "None",
            "post_args": repr(raw_args),
            "error_type": "NameError",
            "trace": [],
        }

    call_args = copy.deepcopy(raw_args)
    trace = []
    step_counter = 0

    def tracer(frame, event, arg):
        nonlocal step_counter
        if frame.f_code.co_filename != "<student_code>":
            return tracer
        if event == "line":
            step_counter += 1
            if step_counter > MAX_STEPS:
                raise TraceStepLimitExceeded(f"Exceeded {MAX_STEPS} execution steps")
            trace.append({
                "step": step_counter,
                "line_no": frame.f_lineno,
                "locals": _snapshot_locals(frame.f_locals),
            })
        return tracer

    sys.settrace(tracer)
    try:
        result = fn(*call_args)
        return {
            "ok": True,
            "return_val": repr(result),
            "post_args": repr(call_args),
            "error_type": None,
            "trace": trace,
        }
    except Exception as exc:
        return {
            "ok": False,
            "return_val": "None",
            "post_args": repr(call_args),
            "error_type": type(exc).__name__,
            "trace": trace,
        }
    finally:
        sys.settrace(None)


def _select_target_function(funcs: list, raw_inputs: list) -> str:
    if len(funcs) == 1 or not raw_inputs:
        return funcs[-1].name

    sample_args = raw_inputs[0].get("args", [])
    expected_argc = len(sample_args)
    matching = [
        fn for fn in funcs
        if len(fn.args.args) - len(fn.args.defaults) <= expected_argc <= len(fn.args.args)
    ]
    return matching[-1].name if matching else funcs[-1].name


def _generate_mutants(source_code: str):
    tree = ast.parse(source_code)
    source_lines = source_code.splitlines()
    candidates = []
    seen_sources = {source_code.strip()}

    cmp_swaps = {
        ast.LtE: ast.Lt,
        ast.Lt: ast.LtE,
        ast.GtE: ast.Gt,
        ast.Gt: ast.GtE,
    }
    op_swaps = {
        ast.Eq: ast.NotEq,
        ast.NotEq: ast.Eq,
        ast.Add: ast.Sub,
        ast.Sub: ast.Add,
    }

    for idx, node in enumerate(ast.walk(tree)):
        line_no = getattr(node, "lineno", None)
        if not line_no or line_no > len(source_lines):
            continue

        if isinstance(node, ast.Compare) and len(node.ops) == 1:
            op_type = type(node.ops[0])
            if op_type in cmp_swaps:
                mut_tree = copy.deepcopy(tree)
                target = list(ast.walk(mut_tree))[idx]
                target.ops[0] = cmp_swaps[op_type]()
                mut_src = ast.unparse(mut_tree)
                if mut_src.strip() not in seen_sources:
                    seen_sources.add(mut_src.strip())
                    candidates.append((line_no, "BOUNDARY_SHIFT", mut_src))

            elif op_type in op_swaps:
                mut_tree = copy.deepcopy(tree)
                target = list(ast.walk(mut_tree))[idx]
                target.ops[0] = op_swaps[op_type]()
                mut_src = ast.unparse(mut_tree)
                if mut_src.strip() not in seen_sources:
                    seen_sources.add(mut_src.strip())
                    candidates.append((line_no, "OPERATOR_SWAP", mut_src))

        elif isinstance(node, ast.BinOp) and type(node.op) in op_swaps:
            mut_tree = copy.deepcopy(tree)
            target = list(ast.walk(mut_tree))[idx]
            target.op = op_swaps[type(node.op)]()
            mut_src = ast.unparse(mut_tree)
            if mut_src.strip() not in seen_sources:
                seen_sources.add(mut_src.strip())
                candidates.append((line_no, "OPERATOR_SWAP", mut_src))

        elif isinstance(node, ast.AugAssign) and type(node.op) in (ast.Add, ast.Sub):
            mut_tree = copy.deepcopy(tree)
            target = list(ast.walk(mut_tree))[idx]
            target.op = ast.Sub() if isinstance(node.op, ast.Add) else ast.Add()
            mut_src = ast.unparse(mut_tree)
            if mut_src.strip() not in seen_sources:
                seen_sources.add(mut_src.strip())
                candidates.append((line_no, "OPERATOR_SWAP", mut_src))

        elif isinstance(node, ast.If):
            mut_tree = copy.deepcopy(tree)
            target = list(ast.walk(mut_tree))[idx]
            target.test = ast.UnaryOp(op=ast.Not(), operand=target.test)
            ast.fix_missing_locations(mut_tree)
            mut_src = ast.unparse(mut_tree)
            if mut_src.strip() not in seen_sources:
                seen_sources.add(mut_src.strip())
                candidates.append((line_no, "CONDITION_INVERT", mut_src))

        elif (
            isinstance(node, ast.Call)
            and isinstance(node.func, ast.Name)
            and node.func.id == "range"
            and len(node.args) >= 1
        ):
            mut_tree = copy.deepcopy(tree)
            target = list(ast.walk(mut_tree))[idx]
            last_arg = target.args[-1]
            target.args[-1] = ast.BinOp(
                left=last_arg, op=ast.Sub(), right=ast.Constant(value=1)
            )
            ast.fix_missing_locations(mut_tree)
            mut_src = ast.unparse(mut_tree)
            if mut_src.strip() not in seen_sources:
                seen_sources.add(mut_src.strip())
                candidates.append((line_no, "BOUND_SHIFT", mut_src))

    return candidates


def _find_divergence(orig_trace: list, mut_trace: list):
    limit = min(len(orig_trace), len(mut_trace))
    for i in range(limit):
        o = orig_trace[i]
        m = mut_trace[i]
        if o["line_no"] != m["line_no"] or o["locals"] != m["locals"]:
            return {
                "step": o["step"],
                "line_no": o["line_no"],
                "orig_locals": o["locals"],
                "mut_locals": m["locals"],
            }
    if len(orig_trace) != len(mut_trace) and limit > 0:
        last_o = orig_trace[limit - 1]
        last_m = mut_trace[limit - 1]
        return {
            "step": last_o["step"],
            "line_no": last_o["line_no"],
            "orig_locals": last_o["locals"],
            "mut_locals": last_m["locals"],
        }
    return None


def analyze_submission(code: str, inputs_json: str) -> str:
    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        return json.dumps({
            "func_name": "unknown",
            "telemetry": {"total_generated": 0, "filtered_dead": 0, "filtered_infinite": 0, "kept": 0},
            "mutants": [],
            "error": f"SyntaxError on line {exc.lineno}: {exc.msg}",
        })

    funcs = [n for n in tree.body if isinstance(n, ast.FunctionDef)]
    if not funcs:
        return json.dumps({
            "func_name": "unknown",
            "telemetry": {"total_generated": 0, "filtered_dead": 0, "filtered_infinite": 0, "kept": 0},
            "mutants": [],
            "error": "No top-level Python function found.",
        })

    raw_inputs = json.loads(inputs_json)
    func_name = _select_target_function(funcs, raw_inputs)
    source_lines = code.splitlines()

    baseline = []
    for item in raw_inputs:
        args = item.get("args", [])
        res = _run_traced(code, func_name, args)
        if res["ok"]:
            baseline.append((args, res))
        elif res["error_type"] in ("ImportError", "TraceStepLimitExceeded"):
            return json.dumps({
                "func_name": func_name,
                "telemetry": {"total_generated": 0, "filtered_dead": 0, "filtered_infinite": 0, "kept": 0},
                "mutants": [],
                "error": f"Blocked or timed out during baseline run: {res['error_type']}",
            })

    if not baseline:
        return json.dumps({
            "func_name": func_name,
            "telemetry": {"total_generated": 0, "filtered_dead": 0, "filtered_infinite": 0, "kept": 0},
            "mutants": [],
            "error": "Original function failed on all candidate inputs.",
        })

    candidates = _generate_mutants(code)
    filtered_dead = 0
    filtered_infinite = 0
    kept_records = []

    priority_map = {
        "SELECTIVE_FAILURE": 1,
        "RUNTIME_CRASH": 2,
        "NON_TERMINATION": 3,
        "TOTAL_FAILURE": 4,
    }

    for line_no, operator, mut_src in candidates:
        passing = []
        failing = []
        infinite_count = 0
        crash_count = 0

        for args, orig_res in baseline:
            mut_res = _run_traced(mut_src, func_name, args)
            args_str = "(" + ", ".join(repr(a) for a in args) + ")"
            is_equivalent = (
                mut_res["ok"]
                and mut_res["return_val"] == orig_res["return_val"]
                and mut_res["post_args"] == orig_res["post_args"]
            )
            if is_equivalent:
                passing.append(args_str)
            else:
                failing.append((args_str, orig_res, mut_res))
                if mut_res["error_type"] == "TraceStepLimitExceeded":
                    infinite_count += 1
                elif not mut_res["ok"]:
                    crash_count += 1

        if not failing:
            filtered_dead += 1
            continue

        if infinite_count == len(failing) and len(passing) == 0:
            filtered_infinite += 1
            continue

        if infinite_count > 0:
            outcome_class = "NON_TERMINATION"
        elif crash_count > 0:
            outcome_class = "RUNTIME_CRASH"
        elif len(passing) > 0:
            outcome_class = "SELECTIVE_FAILURE"
        else:
            outcome_class = "TOTAL_FAILURE"

        fail_str, orig_res, mut_res = failing[0]
        mut_lines = mut_src.splitlines()
        orig_line_txt = source_lines[line_no - 1].strip() if line_no <= len(source_lines) else ""
        mut_line_txt = mut_lines[line_no - 1].strip() if line_no <= len(mut_lines) else orig_line_txt

        orig_out = orig_res["return_val"]
        mut_out = mut_res["return_val"]
        if orig_out == "None" and orig_res["post_args"] != mut_res["post_args"]:
            orig_out = f"None (args: {orig_res['post_args']})"
            mut_out = f"None (args: {mut_res['post_args']})"

        kept_records.append({
            "priority": priority_map[outcome_class],
            "mutant_id": "",
            "line_no": line_no,
            "original_line": orig_line_txt,
            "mutated_line": mut_line_txt,
            "operator": operator,
            "outcome_class": outcome_class,
            "passing_inputs": passing,
            "failing_input": fail_str,
            "original_return": orig_out,
            "mutated_return": mut_out,
            "error_type": mut_res["error_type"],
            "first_divergence": _find_divergence(orig_res["trace"], mut_res["trace"]),
            "orig_trace_preview": orig_res["trace"][:12],
            "mut_trace_preview": mut_res["trace"][:12],
        })

    kept_records.sort(key=lambda r: (r["priority"], r["line_no"]))
    top_mutants = kept_records[:3]
    for i, rec in enumerate(top_mutants, start=1):
        rec["mutant_id"] = f"m_0{i}"

    return json.dumps({
        "func_name": func_name,
        "telemetry": {
            "total_generated": len(candidates),
            "filtered_dead": filtered_dead,
            "filtered_infinite": filtered_infinite,
            "kept": len(top_mutants),
        },
        "mutants": top_mutants,
    })