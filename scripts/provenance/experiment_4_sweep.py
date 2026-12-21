"""Experiment 4: detection floor across corpus share, and the effect of duplication.

Two questions the licence needs answered:

  1. At what share of a training mixture does corpus-level detection actually
     cross significance, with a topic-matched control? (1% no, 10% yes — where
     in between?)
  2. Does repetition rescue low-share detection? Kandpal et al. (2022) find a
     superlinear relation between duplication count and regeneration, so a
     corpus repeated 3x or 10x by a sloppy crawler may be detectable at a share
     where a single copy is not.

Mixture is held at 3,000 paragraphs throughout, epochs fixed at 3, control is
the TF-IDF nearest-neighbour paragraph from a never-trained pool, test is the
double difference against the referee.

Grounding for the design:
  - Kandpal et al., Deduplicating Training Data Mitigates Privacy Risks (ICML
    2022): sequences seen 10x are regenerated ~1000x more often than once.
  - Biderman et al., Quantifying Memorization (2023): log-linear in duplication,
    but with large variance across corpora.
  - When Is Benchmark Contamination Detectable? (arXiv 2608.07914): smallest
    detectable exposure fraction depends on audit size and power, not only on
    the signal — report the achieved FPR and the sample size with every claim.
"""
import json, os, statistics
from pathlib import Path

import numpy as np
import detect_experiment as E
from experiment_3_matched import vectors

HERE = Path(__file__).parent
MIX = 3000
EPOCHS = 3
REF_N = 600
SHARES = [0.005, 0.01, 0.02, 0.05, 0.10, 0.20]
DUP_SHARE = 0.01
DUPS = [1, 3, 10]


def run_condition(paras, owner_n, dup, voc, referee):
    owner = paras[:owner_n]
    background = paras[owner_n:owner_n + (MIX - owner_n)]
    pool = paras[MIX + REF_N:]                       # never trained
    words = sorted({w for t in owner + pool for w in E.tokenize(t)})
    Mo, Mp = vectors(owner, words), vectors(pool, words)
    ctrls = [pool[int(np.argmax(Mp @ Mo[i]))] for i in range(len(owner))]

    train = list(background)
    for _ in range(dup):
        train.extend(owner)

    suspect = E.train(train, voc, epochs=EPOCHS)
    a = E.para_loss(suspect, voc, [E.dewatermark(t) for t in owner])
    b = E.para_loss(suspect, voc, [E.dewatermark(t) for t in ctrls])
    ra = E.para_loss(referee, voc, [E.dewatermark(t) for t in owner])
    rb = E.para_loss(referee, voc, [E.dewatermark(t) for t in ctrls])
    n = min(len(a), len(b), len(ra), len(rb))
    d_owner = [(b[i] - a[i]) for i in range(n)]          # within-suspect: owner vs matched
    d_ref = [(rb[i] - ra[i]) for i in range(n)]          # same contrast, model that saw neither
    # double difference
    dd = [d_owner[i] - d_ref[i] for i in range(n)]
    # null distribution for the double difference: bootstrap signs of dd itself is
    # circular, so use the referee-side spread as the noise scale
    t = E.welch(d_owner, d_ref)
    thr = sorted(d_ref)[int(0.95 * len(d_ref)) - 1]
    return {"n_docs": n, "dup": dup,
            "auc_vs_referee": round(E.auc(d_owner, d_ref), 3),
            "mean_dd": round(statistics.mean(dd), 4),
            "t": round(t, 2),
            "p": E.p_from_t(t, 2 * n - 2),
            "tpr_at_5pct": round(sum(1 for d in d_owner if d > thr) / n, 3)}


def main():
    paras = E.load_paras()
    referee_bg = paras[MIX:MIX + REF_N]
    voc = E.build_vocab([paras[:MIX] + referee_bg + paras[MIX + REF_N:]])
    print("referee...", flush=True)
    referee = E.train(referee_bg, voc, epochs=EPOCHS)

    out = {"share_curve": {}, "duplication": {}}

    for s in SHARES:
        owner_n = max(10, int(round(s * MIX)))
        print(f"\n[share {s:.3%} -> {owner_n} docs]", flush=True)
        r = run_condition(paras, owner_n, 1, voc, referee)
        out["share_curve"][f"{s:.3f}"] = r
        print("   ", r, flush=True)

    for dup in DUPS:
        owner_n = int(round(DUP_SHARE * MIX))
        print(f"\n[1% share, dup {dup}x]", flush=True)
        r = run_condition(paras, owner_n, dup, voc, referee)
        out["duplication"][f"dup{dup}"] = r
        print("   ", r, flush=True)

    (HERE / "results_sweep.json").write_text(json.dumps(out, indent=2))
    print("\nwrote results_sweep.json", flush=True)


if __name__ == "__main__":
    main()
