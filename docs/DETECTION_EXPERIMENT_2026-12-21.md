# Can we detect a model trained on Oxiverse data? — four runs, and a correction

**Date:** 2026-12-21 · **Harness:** `scripts/provenance/detect_experiment.py`, `scratch/provenance/experiment_{2,3}_*.py`
**Raw:** `results.json`, `results_1pct.json`, `results_matched.json`, `results_matched_300doc_3ep.json`
**Cost:** ~25 min total, CPU only, PyTorch 2.16 CPU.

The first result I reported said corpus-level detection was overwhelming (p ≈ 10⁻²¹). **That number was inflated by a bad control and is retracted below.** This document supersedes the first version and records both the mistake and the corrected numbers.

---

## Setup

| Element | Run 1 | Run 4 |
|---|---|---|
| Corpus | 4,208 simplewiki paragraphs, 25–60 words | same |
| Owner set | 300 paragraphs (10%) | 30 paragraphs (1%) |
| Background | 2,700 paragraphs | 2,970 |
| Referral model | 600 disjoint paragraphs | same |
| Model | word-level LSTM, emb 64 / hidden 128, vocab 6,000, 1–3 epochs | same |
| Signal | Δ = loss_referee − loss_suspect per paragraph | same |
| Test | Welch t, owner Δ vs negative-class Δ | same |
| **Negative class** | **random never-trained paragraphs** | **topic-matched never-trained paragraphs** (nearest neighbour by TF-IDF cosine) |

## Results

| # | Condition | Share | Epochs | Control | AUC | p | TPR @5% FPR |
|---|---|---|---|---|---|---|---|
| 1 | clean, verbatim | 10% | 3 | random | 0.719 | 1.9e-21 | 13.3% |
| 2 | adversary paraphrase (rule-based) | 10% | 3 | random | 0.695 | 4.2e-18 | 16.3% |
| 3 | watermark, verbatim | 10% | 3 | random | 0.696 | 9.7e-18 | 13.7% |
| 4 | watermark + paraphrase | 10% | 3 | random | 0.695 | 5.4e-17 | 13.0% |
| 5 | clean, verbatim | 1% | 1 | random | 0.614 | 0.026 | 16.7% |
| 6 | **LLM paraphrase** | 1% | 1 | random | 0.627 | 0.035 | 20.0% |
| 7 | **clean, verbatim** | 1% | 1 | **topic-matched** | 0.578 | 0.14 | 10.0% |
| 8 | **LLM paraphrase** | 1% | 1 | **topic-matched** | 0.578 | 0.16 | 3.3% |
| 9 | **clean, verbatim** | 10% | 3 | **topic-matched** | 0.580 | 6.8e-4 | 11.0% |

## The correction

Runs 1–6 used random never-trained paragraphs as the negative class. That control is wrong for two reasons:

1. A referee trained on other simplewiki articles assigns lower loss to *any* in-domain paragraph, so part of the measured gap is "trained on text like this", not "trained on this text".
2. It made paraphrase look ineffective (rows 5 vs 6: 0.614 vs 0.627) — because the topic survives a rewrite even when the wording does not. That is the known failure mode of membership inference described in `TRAINING_DETECTION_SOTA.md`, reproduced here.

Run 7 fixes the control by pairing each owner paragraph with its nearest neighbour by TF-IDF cosine, drawn from paragraphs the suspect never saw. The honest number at 1% share and one epoch is **p = 0.14 — no detection at all**, with or without a paraphrase attack (run 8: p = 0.16).

Run 9 re-tests the setting that matters at a realistic share: 10%, three epochs, matched control. Result: **p = 6.8 × 10⁻⁴, AUC 0.580, per-document TPR 11% at a 5% false-positive budget.**

## What this actually means

1. **A 10% share of our text in a training mixture is detectable at corpus level, at about 10⁻³ — not 10⁻²¹.** Three orders of magnitude weaker than the first run suggested, and still evidence: "this corpus was in the mixture" is supportable.
2. **At 1% share with a single epoch it is not detectable at all** (p = 0.14). Any clause wording that implies we can catch a small-token-contribution model is unsupportable.
3. **The per-document signal is always weak** (AUC 0.58–0.72, TPR 11–13% at 5% FPR). No single paragraph is evidence. Only the aggregate is.
4. **The watermark still shows no benefit.** Runs 3 and 4 are indistinguishable from 1 and 2. Verbatim memorisation dominates at this scale; a mark would need the regime the literature targets — a large corpus where our text is a small fraction — which is precisely the regime (run 7) where detection failed anyway.
5. **The LLM paraphrase did not help the adversary at 1% share, and did not hurt detection.** It removed 93% of the four-grams (mean retention 7.4%) and changed the result by nothing. Interpretation: at low share there was never a lexical signal to remove. This does not contradict Pan et al. (ACL 2025) — their result is about watermark removal at higher share, a regime this run did not reach.
6. **The matched control is only as good as the match** (mean nearest-neighbour cosine 0.26). Residual topic difference can still inflate p; treat 6.8 × 10⁻⁴ as an upper bound on our evidence, not a precise figure.

## Consequence for OCL v1.3

The detection clause must claim the corrected, narrow thing: corpus-level membership evidence **where Oxiverse data is a substantial share of a training mixture (order 10%, not 1%)**, reported as a p-value against a matched control. It must not claim per-document proof, must not imply catching small contributions, and must not cite the retracted 10⁻²¹ figure. Section 12(e) and the published Policy say this; both were edited after run 9.

## Next experiment, if marking is ever pursued

Repeat run 9 with a 1% share but a **pre-registered paraphrase-pair watermark** (STAMP-style: release one of several rewritings, keep the others) rather than a rare-token mark. That is the only design in the literature with a reported clean null at sub-0.1% share, and the only one that could rescue detection below 10%.

---

# Part 2 — share curve and duplication (same day, `experiment_4_sweep.py`)

Mixture held at 3,000 paragraphs, 3 epochs, TF-IDF matched control throughout, referee on 600 disjoint paragraphs. Raw: `results_sweep.json`, `run8.log`.

## Share curve

| Share of mixture | Owner docs | AUC | Welch p | TPR @5% FPR |
|---|---|---|---|---|
| 0.5% | 15 | 0.622 | 0.091 | 26.7% |
| 1% | 30 | 0.613 | 0.062 | 16.7% |
| 2% | 60 | 0.634 | 0.0063 | 18.3% |
| 5% | 150 | 0.595 | 0.0026 | 13.3% |
| 10% | 300 | 0.582 | 4.9e-4 | 10.3% |
| 20% | 600 | 0.585 | 5.9e-7 | 8.5% |

**The AUC does not move.** It sits at 0.58–0.63 across a 40× change in share. What changes is the number of documents we can put into the test, so the p-value falls because the audit gets more evidence — not because the signal gets stronger. This is the "power, not signal" distinction in *When Is Benchmark Contamination Detectable?* (arXiv 2608.07914): the smallest detectable exposure fraction depends on audit size and power, not on the per-item effect alone.

Consequence: **there is no single share threshold to publish.** The honest statement is "detectable when share × number of protected documents is large enough", and any published claim must carry n with it.

## Duplication — the finding that matters

Same 1% share, same 30 documents, only the number of passes over them changes:

| Passes over the 1% owner set | AUC | Welch p | TPR @5% FPR |
|---|---|---|---|
| 1× | 0.631 | 0.052 | 20.0% |
| 3× | 0.762 | 6.2e-5 | 33.3% |
| **10×** | **0.986** | **1.0e-35** | **93.3%** |

Ten passes turns a marginal result into near-certainty. This is the superlinear duplication effect of Kandpal et al. (ICML 2022) — sequences seen ten times are regenerated orders of magnitude more often than sequences seen once — reproduced at our scale.

**Practical reading for enforcement:** a corpus at 1% of a training mixture is undetectable when ingested once, and trivially detectable when a sloppy pipeline ingests it ten times. Mirrors, reposts, quotation, and re-crawls are the normal case, so the realistic threat is closer to the 3×–10× row than to the 1× row.

## What changes in the licence

The Policy sentence becomes: detection is claimed at corpus level, scales with how often the corpus was ingested as well as its share, and every finding is reported with the audit's sample size and achieved false-positive rate. No threshold number is published, because the sweep shows there isn't a stable one.
