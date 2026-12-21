"""Experiment 2: 1% share, single epoch, real LLM paraphrase attack.

Reuses the harness in detect_experiment.py. Differences from run 4:
  - owner set is 30 paragraphs in a 3,000-paragraph mixture (1%, not 10%)
  - one epoch, not three
  - the paraphrase is produced by an instruction-tuned model, not a synonym map
    (scratch/provenance/owner30_paraphrased.json; mean 4-gram retention 7.4%)

This is the regime that decides whether keeping markers is worth the trouble:
if corpus-level detection survives at 1% after an LLM rewrite, the clause can
lean on detection; if it does not, the clause must lean on audit and contract.
"""
import json, statistics
from pathlib import Path

import detect_experiment as E

HERE = Path(__file__).parent
OWNER_N = 30
BG_N = 2970
REF_N = 600


def main():
    E.EPOCHS = 1
    paras = E.load_paras()
    owner = paras[:OWNER_N]
    background = paras[OWNER_N:OWNER_N + BG_N]
    referee_bg = paras[OWNER_N + BG_N:OWNER_N + BG_N + REF_N]
    heldout = paras[OWNER_N + BG_N + REF_N:OWNER_N + BG_N + REF_N + OWNER_N]
    print(f"owner {len(owner)} / background {len(background)} / heldout {len(heldout)}", flush=True)

    par = json.loads((HERE / "owner30_paraphrased.json").read_text())
    assert len(par) == OWNER_N, len(par)
    wm = [E.watermark(t, i) for i, t in enumerate(owner)]

    voc = E.build_vocab([background + wm + referee_bg + heldout + par])
    print("referee...", flush=True)
    referee = E.train(referee_bg, voc, epochs=1)
    print("referee done", flush=True)

    results = {}
    for name, train_set in [("A_clean_1pct", owner), ("B_llm_paraphrased_1pct", par)]:
        print(f"\n[{name}] suspect on {len(background)}+{len(train_set)}", flush=True)
        suspect = E.train(background + train_set, voc, epochs=1)
        ls_owner = E.para_loss(suspect, voc, [E.dewatermark(t) for t in train_set])
        ls_held = E.para_loss(suspect, voc, heldout)
        lr_owner = E.para_loss(referee, voc, [E.dewatermark(t) for t in train_set])
        lr_held = E.para_loss(referee, voc, heldout)
        n = min(len(ls_owner), len(lr_owner), len(ls_held), len(lr_held))
        d_owner = [lr_owner[i] - ls_owner[i] for i in range(n)]
        d_held = [lr_held[i] - ls_held[i] for i in range(n)]
        thr = sorted(d_held)[int(0.95 * len(d_held)) - 1]
        t = E.welch(d_owner, d_held)
        r = {"n": n, "auc": round(E.auc(d_owner, d_held), 3), "t": round(t, 2),
             "p": E.p_from_t(t, 2 * n - 2),
             "tpr_at_5pct": round(sum(1 for d in d_owner if d > thr) / n, 3),
             "mean_gap_owner": round(statistics.mean(d_owner), 4),
             "mean_gap_heldout": round(statistics.mean(d_held), 4)}
        results[name] = r
        print("   ", r, flush=True)

    (HERE / "results_1pct.json").write_text(json.dumps(results, indent=2))
    print("\nwrote results_1pct.json", flush=True)


if __name__ == "__main__":
    main()
