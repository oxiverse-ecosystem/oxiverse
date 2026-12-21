# Detecting Whether a Closed Model Was Trained on a Specific Dataset

**Status:** research brief for OCL v1.3 (feeds the watermarking task) · **2026-12-21**

## 0. The claim we are entitled to make

Oxiverse may claim:

> "We retain the artefacts and run the statistical tests necessary to produce **evidence** of training-set inclusion, at a stated false-positive rate, for data we published in a particular form at a particular time. We do not claim to prove a negative, and a null result does not mean our data was not used."

The field moved between 2023 and 2026 from "membership inference works" to "it measured distribution shift; dataset-level testing is the defensible primitive."

---

## 1. Membership inference on LLMs

**Min-k% Prob (Shi et al., ICLR 2024, arXiv:2310.16789).** Average log-likelihood of a text's *k*% least likely tokens: unseen text supposedly carries outlier tokens a memorised text does not. On WikiMIA it reports a **7.4% gain over prior methods**. The number that matters more: Min-k% reaches **AUC ≈ 0.7 on WikiMIA but ≈ 0.5 — chance — on IID train/validation splits of the Pile** (Maini et al., NeurIPS 2024, arXiv:2406.06443). WikiMIA detects *time*, not membership.

**LiRA (Carlini et al., IEEE S&P 2022, arXiv:2112.03570).** Likelihood-ratio attack with shadow models. On CIFAR-10: **8.4% TPR at 0.1% FPR**, **2.2% at 0.001%**, versus **0.0%** for loss thresholding. Two caveats: it needs many shadow models from the same distribution, untrainable for a closed frontier model; and under a 2026 realistic protocol (anti-overfitting, shadow-calibrated thresholds, priors ≤10%) CIFAR-10 TPR@0.1% FPR falls from **10.27% to 2.72%**, and from **3.96% to 0.25%** at 0.001% (Jebreel et al., PoPETs 2026, arXiv:2603.07567).

**The weakness is structural.** Duan et al. (COLM 2024, arXiv:2402.07841) evaluated MIAs from **160M to 12B** parameters on the Pile: they "barely outperform random guessing for most settings." Causes: a huge dataset with few iterations per example, and an **inherently fuzzy boundary between members and non-members** — after one epoch over trillions of tokens, a memorised document and a near-duplicate it never saw score almost identically. Meeus et al. (SaTML 2025 SoK, arXiv:2406.17975) show all six post-hoc MIA datasets carry distribution shift a model-less bag-of-words classifier can detect.

That is what hurts a licensor. Carlini et al. (2022, arXiv:2202.07646) establish three **log-linear** relationships: memorisation grows with model capacity, with **duplication count**, and with prompt context length. Signal concentrates in duplicated boilerplate and syndicated copy, and thins for **unique prose appearing once** — precisely what a small licensor owns. zlib-ratio scoring is consistently among the weakest baselines; reference-model attacks are "highly fragile in relation to the data distribution used to train reference models" (Mattern et al., ACL Findings 2023, arXiv:2305.18462).

---

## 2. Extraction attacks as evidence

Carlini et al. (USENIX Security 2021, arXiv:2012.07805) recovered **hundreds of verbatim sequences** from GPT-2 — PII, IRC logs, code, 128-bit UUIDs — some appearing in **exactly one** training document. Nasr et al. (2023, arXiv:2311.17035) scaled to production: **gigabytes** of training data from open and semi-open models, and from ChatGPT via a divergence attack eliciting training data at **150×** the normal rate. Alignment does not remove memorisation.

Extraction is the strongest *evidence* and weakest *instrument*: you cannot choose which document comes out. Extracting a specific protected corpus is plausible only when most of these hold:

- **Duplication** — widely mirrored, so a canonical passage exists in thousands of near-identical copies.
- **Long unique strings** — identifiers, tables, code, unusual proper nouns; GPT-2 yielded UUIDs and code on a single occurrence.
- **Low-perplexity, formulaic content** — API docs, statutes, standards, schemas, changelogs, in continuation-favourable format. Chat-tuned models resist continuation, hence divergence attacks.

"Ask the model to reproduce my book" does **not** work: a prose monograph appears once, is high-perplexity, and sits at the bottom of the memorisation curve. Reporting a fuzzy near-match as extraction is the classic way to lose a case.

---

## 3. Dataset-level attribution

**Dataset inference (Maini, Yaghini, Papernot, ICLR 2021, arXiv:2104.10706)** asked instead whether a model carries private knowledge of a dataset, aggregated by hypothesis test: >99% confidence from 50 exposed points on CIFAR-10/100, SVHN and ImageNet, p = 10⁻³ from 10 samples.

**LLM Dataset Inference (Maini, Jia, Papernot, Dziedzic, NeurIPS 2024, arXiv:2406.06443)** is the version that matters. It requires a **private validation set from the same distribution as the suspect set**, learns which MIA features separate the two on one half, and t-tests the other. On Pile subsets with Pythia: **p < 0.1 for train-vs-validation, p > 0.5 on validation-vs-validation controls (no false positives), using 1,000 sequences.** That control is the point — the only design here reporting a matched negative.

**Watermarking converts detection into proof.** STAMP (Rastogi, Maini, Pruthi, ICML 2025, arXiv:2504.13416) releases one watermarked rephrase publicly, keeps siblings private, and compares likelihoods with paired tests; it detects datasets constituting **<0.001% of training tokens appearing once**. Hence the sibling watermarking task: **you cannot reliably test after the fact, so arrange for inclusion to be testable in advance.**

**Laundering.** Li et al. (2026, arXiv:2604.01904) formalise *data laundering*: the provider trains on semantics-preserving paraphrases, so memorisation signals never appear on your originals and "the originals were never used" becomes technically arguable. Their Synthesis Data Reversion recovers signal by inferring the likely transformation, evaluated on MIMIR against Pythia, Llama-2 and Falcon — but only if you can guess the transformation family. Detecting paraphrased or translated protected data remains benchmark-scale, not operational.

---

## 4. Blunt verdict

| Technique | Verdict | Evidence |
|---|---|---|
| **Min-k% Prob on web-scale models** | **Works only under favourable conditions** — usually a temporal shift | 7.4% gain on WikiMIA; AUC ≈0.5 on IID Pile splits |
| **zlib / compression ratio** | **Does not work** standalone | Weakest baseline family (2310.16789, 2305.18462, 2406.06443) |
| **Reference-model attacks** | **Works only under favourable conditions** — fragile to reference mismatch | 2305.18462 |
| **LiRA** | **Works** on small classifiers; **does not transfer** to closed LLMs | 8.4% → 2.72% TPR@0.1% FPR |
| **Per-document MIA on LLMs** | **Does not work** at licence-grade confidence | "Barely outperform random guessing," 160M–12B |
| **Dataset inference with matched control** | **Works** where a private IID validation set exists | p<0.1 vs p>0.5 control, 1,000 sequences |
| **Pre-committed watermarking** | **Works** — the only technique with a clean null | <0.001% of tokens, single occurrence |
| **Extraction as proof** | **Works only under favourable conditions**; proves *some* training data, not *yours* | 2012.07805, 2311.17035 |
| **Detecting laundered/paraphrased use** | **Aspirational** — benchmarks only | 2604.01904 |

**On false positives.** For any test whose null is "text from a similar distribution the model never saw," false-positive risk is the dominant term, not a rounding error. The standard benchmarks were built so false positives are nearly unmeasurable (2406.17975). At low FPR the *thresholded* vulnerable sets do not reproduce across training seeds — the same document is flagged in one run and not the next (2603.07567). Cross-examination will ask for your control set, multiplicity correction and seed variance. Without all three, a detection claim is worth less than no claim, because it is falsifiable in an afternoon.

**On legal framing.** Casper et al. (FAccT 2024, arXiv:2401.14446) show black-box access is insufficient for rigorous audit conclusions. A p-value is a **likelihood ratio under stated assumptions**, never a probability that training occurred; the exchangeability assumption behind every test here is what opposing counsel attacks.

---

## 5. Practical protocol for a small licensor

**Artefacts to keep, from day one** — cheap now, impossible to reconstruct later:

1. **Two disjoint, same-distribution corpora.** A *suspect set* (what you published) and a *private validation set* never published anywhere: drafts, cut chapters, internal versions. Minimum ~1,000 sequences.
2. **Provable publication timestamps** — signed commits, notarised hashes, archive captures, DOIs. Every MIA result is contestable as temporal shift unless you prove what existed when.
3. **Un-watermarked original plus watermarked siblings** with recorded secret keys, if you adopt STAMP-class pre-commitment.
4. **Provenance and a duplication census** — authorship, edit history, mirror count, which dataset dumps contain your text. This predicts detection probability better than any model test.

**Tests, in order:**

1. **Verbatim extraction sweep.** Prompt with distinctive prefixes from your most formulaic, most-duplicated passages; score longest common substring. A 200-token verbatim match is strong evidence; a paraphrase is not.
2. **Dataset inference with a matched control.** Learn feature weights on half your split, t-test the other half, and **report the validation-vs-validation control p-value alongside**. If the control is not clean, stop — you have nothing.
3. **Min-k% / reference-model scores only as corroboration**, with the temporal-shift control disclosed, plus a laundering probe: flat originals with hot LLM-paraphrased variants is evidence of laundering; say so rather than report a null.
4. **Seed and multiplicity discipline.** Fix seeds, run ≥3, apply Benjamini–Hochberg across documents, pre-register α. Niu, Ge & Huang (2026, arXiv:2611.26264) give finite-sample-valid document-level p-values and FDR control under conditional exchangeability.

**How to state confidence** — one sentence, three clauses, no adjectives:

> "Under a pre-registered test with α = 0.01, using N documents and a same-distribution private control that returned p = [control], we observe a likelihood ratio of [X] in favour of inclusion. This is statistical evidence of training-set inclusion at a 1% false-positive rate under the assumption that our validation set is exchangeable with our published set. It is not proof, and it does not exclude training on paraphrased or transformed versions of our data."

That sentence is defensible. "We proved they trained on our data" is not, and it will be dismantled.

---

## Evidentiary strength ranking

Ranked by what survives cross-examination, not what is publishable. **First: pre-committed watermarking** — the only technique with a genuine null hypothesis and immunity to the distribution-shift critique, since the watermark is yours and its absence is meaningful; it must be done before training, making it a licence obligation rather than a forensic hope. **Second: verbatim extraction of long, distinctive, duplicated strings** — crude and rare, but hard to argue with when you hold a 200-token exact match; it proves only that *something* of yours was in the corpus, and cannot be aimed. **Third: dataset inference with a matched negative control** — the most principled post-hoc method and the only one reporting its own false-positive rate, but hostage to a private IID validation set. **Fourth: per-document Min-k% and reference-model scores** — corroboration only, because the published AUCs mostly measure publication date. **Fifth: zlib-ratio and perplexity thresholding** — does not work; do not put it in a filing. **Sixth: detection of paraphrased or laundered use** — real in benchmarks, unproven in the field, and the first thing a determined provider would defeat; a research line, never a contractual assurance.

---

## References

1. Shi et al. *Detecting Pretraining Data from Large Language Models.* ICLR 2024. https://arxiv.org/abs/2310.16789
2. Carlini et al. *Membership Inference Attacks From First Principles.* IEEE S&P 2022. https://arxiv.org/abs/2112.03570
3. Carlini et al. *Quantifying Memorization Across Neural Language Models.* ICLR 2023. https://arxiv.org/abs/2202.07646
4. Carlini et al. *Extracting Training Data from Large Language Models.* USENIX Security 2021. https://arxiv.org/abs/2012.07805
5. Nasr et al. *Scalable Extraction of Training Data from (Production) Language Models.* 2023. https://arxiv.org/abs/2311.17035
6. Maini, Yaghini, Papernot. *Dataset Inference: Ownership Resolution in Machine Learning.* ICLR 2021. https://arxiv.org/abs/2104.10706
7. Maini, Jia, Papernot, Dziedzic. *LLM Dataset Inference: Did you train on my dataset?* NeurIPS 2024. https://arxiv.org/abs/2406.06443
8. Duan et al. *Do Membership Inference Attacks Work on Large Language Models?* COLM 2024. https://arxiv.org/abs/2402.07841
9. Meeus et al. *SoK: Membership Inference Attacks on LLMs are Rushing Nowhere (and How to Fix It).* SaTML 2025. https://arxiv.org/abs/2406.17975
10. Mattern et al. *Membership Inference Attacks against Language Models via Neighbourhood Comparison.* ACL Findings 2023. https://arxiv.org/abs/2305.18462
11. Rastogi, Maini, Pruthi. *STAMP Your Content: Proving Dataset Membership via Watermarked Rephrasings.* ICML 2025. https://arxiv.org/abs/2504.13416
12. Li, Ye, Li, Liu. *Combating Data Laundering in LLM Training.* 2026 (preprint). https://arxiv.org/abs/2604.01904
13. Jebreel et al. *Revisiting the LiRA Membership Inference Attack Under Realistic Assumptions.* PoPETs 2026(3). https://arxiv.org/abs/2603.07567
14. Niu, Ge, Huang. *A Statistical Framework for Training Data Auditing of Large Language Models.* 2026 (preprint). https://arxiv.org/abs/2611.26264
15. Casper et al. *Black-Box Access is Insufficient for Rigorous AI Audits.* ACM FAccT 2024. https://arxiv.org/abs/2401.14446
