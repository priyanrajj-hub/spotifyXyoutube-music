import json
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

from app.search.engine import search_engine  # noqa: E402


def main() -> int:
    eval_file = Path(__file__).parent / "search_eval.json"
    cases = json.loads(eval_file.read_text(encoding="utf-8"))

    top1_hits = 0
    top3_hits = 0
    latencies = []
    failures = []

    for c in cases:
        res = search_engine.search(c["query"], limit=5)
        latencies.append(res["latencyMs"])
        ids = [r["id"] for r in res["results"]]
        if ids and ids[0] == c["expectedId"]:
            top1_hits += 1
        if c["expectedId"] in ids[:3]:
            top3_hits += 1
        else:
            failures.append((c["query"], c["expectedId"], ids[:3]))

    total = len(cases)
    top1_acc = (top1_hits / total) * 100
    top3_acc = (top3_hits / total) * 100
    median_ms = statistics.median(latencies)
    p95_ms = sorted(latencies)[int(total * 0.95) - 1]

    print(f"Total Queries : {total}")
    print(f"Top-1 Accuracy: {top1_acc:.2f}% ({top1_hits}/{total})")
    print(f"Top-3 Accuracy: {top3_acc:.2f}% ({top3_hits}/{total})")
    print(f"Median Latency: {median_ms:.2f} ms")
    print(f"p95 Latency   : {p95_ms:.2f} ms")

    if failures:
        print("\nSample Top-3 Misses:")
        for q, exp, got in failures[:5]:
            print(f"  query='{q}' expected={exp} got={got}")

    passed = top1_acc >= 90.0 and top3_acc >= 97.0 and p95_ms < 400.0
    print(f"\nEVAL HARNESS RESULT: {'PASS' if passed else 'FAIL'}")
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
