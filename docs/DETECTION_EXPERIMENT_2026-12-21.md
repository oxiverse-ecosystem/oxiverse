# Can we detect a model trained on Oxiverse data? — first replication

**Date:** 2026-12-21 · **Script:** `scratch/provenance/detect_experiment.py` · **Raw:** `scratch/provenance/results.json`, `run4.log`
**Cost:** ~13 minutes, CPU only, PyTorch 2.16 CPU, no GPU.

Purpose: before writing "we may test you" into OCL v1.3, check whether the claim holds at all at the scale Oxiverse actually operates — a few hundred documents, not a frontier corpus.

---

## Setup

| Element | Value |
|---|---|
| Corpus | 4,208 paragraphs from simplewiki (`ravana/data/corpora/simplewiki.jsonl`), 25–60 words each |
| Owner set | 300 paragraphs ("Oxiverse Research Data") |
| Background | 2,700 paragraphs (the rest of the trainer's web crawl) |
| Referee model | identical architecture, trained on 600 disjoint paragraphs, never saw the owner set |
| Suspect model | trained on background **+** owner set |
| Model | word-level LSTM, emb 64 / hidden 128, vocab 6,000, 3 epochs, Adam 3e-3 |
| Signal | per-paragraph mean token loss `Δ = loss_referee − loss_suspect`; Δ > 0 means the suspect model recognises the paragraph |
| Corpus-level test | Welch t-test, Δ over 300 owner paragraphs vs 300 never-trained held-out paragraphs |
| Per-document test | threshold set at the 95th percentile of Δ **on held-out paragraphs only**, so the achieved FPR is honest |

Four conditions, same owner text, only the pre-processing differs.

## Results

| Condition | AUC | Welch t | p | TPR @ 5% FPR (per doc) | FPR achieved |
|---|---|---|---|---|---|
| **A** clean, verbatim | 0.719 | 9.44 | 1.9 × 10⁻²¹ | 13.3% | 5.0% |
| **B** adversary paraphrased (rule-based) | 0.695 | 8.59 | 4.2 × 10⁻¹⁸ | 16.3% | 5.0% |
| **C** rare-token watermark, verbatim | 0.696 | 8.50 | 9.7 × 10⁻¹⁸ | 13.7% | 5.0% |
| **D** watermark + paraphrase | 0.695 | 8.30 | 5.4 × 10⁻¹⁷ | 13.0% | 5.0% |

## What this means

1. **Corpus-level detection works, and it works without any watermark.** Three hundred documents were enough to get p ≈ 10⁻²¹ that a suspect model had seen them — because the model assigns visibly lower loss to text it was trained on than a referee does.
2. **Per-document detection is weak.** AUC ≈ 0.72 means a single paragraph is *not* evidence; only the aggregate is. Any licence claim must be phrased at corpus level ("our corpus is in the training mixture"), never per-sentence.
3. **The rare-token watermark added nothing here.** C is statistically indistinguishable from A (0.696 vs 0.719, and slightly worse). At this scale verbatim memorisation already dominates the signal, so a mark has no headroom to show. This does **not** refute the watermarking literature; it says a mark only earns its keep in the regime that literature targets — a large corpus where your text is a small fraction, or a model that has been paraphrased/deduplicated, where plain loss-gap detection is unavailable.
4. **My paraphrase attack was too weak to be a real test.** B barely moved (0.719 → 0.695). The proxy swaps synonyms and reorders clauses; a 2026 LLM rewrite does far more. Read B as an *upper bound* on detectability, not a demonstration that paraphrase fails. Pan et al. (ACL 2025) show targeted paraphrase eliminating inherited watermarks; this experiment does not contradict that, it just didn't implement it.
5. **Direction of bias, stated plainly.** Both the owner set (300 of 3,000 training paragraphs ≈ 10%) and 3 epochs of training push toward *easier* detection than a real case. The 10⁻²¹ figure is not a prediction about a 10-trillion-token pretraining run; the literature's best evidence there is 1B parameters / 10B tokens.

## Consequence for OCL v1.3

The clause should claim exactly what was measured: **corpus-level statistical evidence of membership at a stated confidence, with a control set and a stated false-positive rate** — and should not claim per-model certainty, per-document proof, or that the watermark is what catches anyone. That is the wording now in Section 12(e) of the draft.

## Next experiment (if wanted)

Same harness, but the adversary rewrites with a real instruction-tuned model, and the owner set is 1% of the mixture instead of 10% with a single epoch. That is the regime that decides whether marking is worth maintaining at all.
