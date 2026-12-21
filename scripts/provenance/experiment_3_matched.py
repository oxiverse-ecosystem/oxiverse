"""Experiment 3: topic-matched control.

Experiment 2 used never-trained paragraphs drawn at random as the negative
class. That confounds two things:

    "the suspect trained on THIS text"   vs   "the suspect trained on text LIKE this"

A referee trained on other simplewiki articles still assigns lower loss to any
in-domain paragraph, so a random control gives a signal that survives
paraphrase because the topic survives paraphrase. Any licence claim resting on
that number would be wrong.

This run fixes the control: each owner paragraph is paired with its
nearest neighbour by TF-IDF cosine similarity, drawn from paragraphs the
suspect certainly never saw. Same test, same models, only the negative class
changes.
"""
import json, os, statistics
from pathlib import Path

import numpy as np
import detect_experiment as E

HERE = Path(__file__).parent
OWNER_N = int(os.environ.get('OWNER_N', '30'))
EPOCHS = int(os.environ.get('EPOCHS', '1'))
BG_N = 3000 - OWNER_N


def vectors(texts, vocab_words):
    idx = {w: i for i, w in enumerate(vocab_words)}
    M = np.zeros((len(texts), len(idx)), dtype=np.float32)
    for r, t in enumerate(texts):
        for w in E.tokenize(t):
            j = idx.get(w)
            if j is not None:
                M[r, j] += 1.0
    # tf-idf, l2 normalised
    df = (M > 0).sum(axis=0)
    idf = np.log((1 + len(texts)) / (1 + df)) + 1.0
    M = M * idf
    n = np.linalg.norm(M, axis=1, keepdims=True)
    n[n == 0] = 1.0
    return M / n


def main():
    paras = E.load_paras()
    owner = paras[:OWNER_N]
    background = paras[OWNER_N:OWNER_N + BG_N]
    referee_bg = paras[OWNER_N + BG_N:OWNER_N + BG_N + 600]
    unused = paras[OWNER_N + BG_N + 600:]           # never trained, never scored before

    par = json.loads((HERE / "owner30_paraphrased.json").read_text()) if OWNER_N == 30 else []
    pool = unused
    print(f"owner {len(owner)} background {len(background)} control pool {len(pool)}", flush=True)

    words = sorted({w for t in owner + par + pool for w in E.tokenize(t)})
    Mo, Mp, Mpool = vectors(owner, words), vectors(par, words), vectors(pool, words)

    # matched control: nearest pool paragraph for each owner/paraphrased doc
    ctrl_o = [pool[int(np.argmax(Mpool @ Mo[i]))] for i in range(len(owner))]
    ctrl_p = [pool[int(np.argmax(Mpool @ Mp[i]))] for i in range(len(par))]
    sim_o = [float((Mpool @ Mo[i]).max()) for i in range(len(owner))]
    print(f"mean nearest-neighbour cosine: {statistics.mean(sim_o):.3f}", flush=True)

    voc = E.build_vocab([background + owner + par + referee_bg + pool])
    print("referee...", flush=True)
    referee = E.train(referee_bg, voc, epochs=EPOCHS)

    def gap(model, texts, ctrls):
        a = E.para_loss(model, voc, [E.dewatermark(t) for t in texts])
        b = E.para_loss(model, voc, [E.dewatermark(t) for t in ctrls])
        n = min(len(a), len(b))
        return [b[i] - a[i] for i in range(n)]

    results = {}
    conds = [(f"A_clean_{OWNER_N}doc_matched", owner, ctrl_o)]
    if par:
        conds.append((f"B_llm_paraphrased_{OWNER_N}doc_matched", par, ctrl_p))
    for name, texts, ctrls in conds:
        print(f"\n[{name}]", flush=True)
        suspect = E.train(background + texts, voc, epochs=EPOCHS)
        d_owner = gap(suspect, texts, ctrls)
        # referee plays the role of "a model that trained on neither"
        d_ref = gap(referee, texts, ctrls)
        t = E.welch(d_owner, d_ref)
        thr = sorted(d_ref)[int(0.95 * len(d_ref)) - 1]
        r = {"n": len(d_owner),
             "auc_vs_matched_control": round(E.auc(d_owner, d_ref), 3),
             "mean_gap_owner": round(statistics.mean(d_owner), 4),
             "mean_gap_control": round(statistics.mean(d_ref), 4),
             "t_owner_vs_referee": round(t, 2),
             "p": E.p_from_t(t, 2 * len(d_owner) - 2),
             "tpr_at_5pct": round(sum(1 for d in d_owner if d > thr) / len(d_owner), 3)}
        results[name] = r
        print("   ", r, flush=True)

    fname = f"results_matched_{OWNER_N}doc_{EPOCHS}ep.json"
    (HERE / fname).write_text(json.dumps(results, indent=2))
    print("\nwrote", fname, flush=True)


if __name__ == "__main__":
    main()
