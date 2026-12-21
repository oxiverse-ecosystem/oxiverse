# OCL v1.3 — draft changes: Research Data, Model Training, and Provenance

Status: **draft for review, not published.** v1.2 remains the operative text until this is adopted.
Base document: `LICENSE` (OCL v1.2) and https://oxiverse.com/license.

Evidence base: `docs/PROVENANCE_WATERMARKING.md`, `docs/TRAINING_DETECTION_SOTA.md`,
`docs/DATA_LICENSE_LANDSCAPE.md`, and the toy replication in
`scratch/provenance/detect_experiment.py` (results in `scratch/provenance/results.json`).

---

## 0. What v1.3 changes, in one place

| # | Change | Why |
|---|---|---|
| 1 | New **Section 12** (Research Data & Model Training) | v1.2 regulates code and self-hosting; it says nothing about a closed model training on Oxiverse *data*. This is the gap. |
| 2 | Training split: **prohibited for closed/proprietary models, permitted for genuinely open-weight models** with attribution and reporting | Matches the intent: open weights may learn from us; closed models may not take without asking. |
| 3 | **Marking + detection reservation** clause | Converts "we suspect you used it" into "we can test, and here is the confidence we claim." |
| 4 | **Disclosure split**: obligation is public, method is not | Publishing the detector is an oracle that only helps an evader. Publishing the duty is what makes breach enforceable. |
| 5 | **Audit and reporting** rights, records retention | A detection claim with no right to look at records is unenforceable in practice. |
| 6 | **Machine-readable reservation** (`Content-Usage`, robots.txt, DSM Art. 4(3)) | Only reservation with legal force in any jurisdiction (EU). |
| 7 | New **Section 13** (consequences specific to data misuse) | v1.2's termination clause is about code; data breach needs deletion-of-derived-models language. |
| 8 | **No paid exception** — closed-model training is prohibited outright (decided 2026-12-21) | A priced Data Training Licence was drafted and rejected: no price, no sale. Section 12(i) now says no offering of any kind creates permission. |

Nothing in v1.2 is weakened. Sections 1–11 keep their numbering so existing references stay valid.

---

## 1. Amendments to existing sections

### 1.1 Header tagline (line 2 of the document)

v1.2:
> *Source-Available • Non-Commercial Community Use • Paid API (Free Tier) • Paid Closed-Source Self-Hosting Commercial License Available • Full-Source Self-Hosting Free (OCL or OSI-Approved OSS) • Privacy-by-Design Required*

v1.3:
> *Source-Available • Non-Commercial Community Use • Paid API (Free Tier) • Paid Closed-Source Self-Hosting Commercial License Available • Full-Source Self-Hosting Free (OCL or OSI-Approved OSS) • No Closed-Model Training on Oxiverse Research Data • Marked & Testable • Privacy-by-Design Required*

### 1.2 Section 1(a) — grant, add the data carve-out

Insert after "(a) use, copy, modify, and run the Software;":

> The rights in this Section 1 extend to the Software. They do **not** extend to Oxiverse Research Data (Section 12), which is licensed separately and only as Section 12 permits.

### 1.3 Section 2 — Non-Commercial Purpose

Insert as a new bullet in "Non-Commercial Purpose expressly excludes":

> - Training, fine-tuning, distilling, or otherwise improving any model on Oxiverse Research Data except as Section 12 expressly permits — **including** for a Non-Commercial Purpose where the resulting model is or may be released under closed terms.

### 1.4 Section 10 — License Versions

Insert after the "Each version is self-contained" paragraph:

> Version 1.3 adds Section 12 (Research Data & Model Training) and Section 13 (Data Misuse Consequences). Projects adopted under v1.2 are not required to adopt v1.3; however, **Research Data released on or after the v1.3 publication date is released under v1.3 only**, regardless of the version a downloader adopted for the Software.

---

## 2. New Section 12 — Research Data & Model Training

> ### 12. Research Data, Model Training, and Provenance
>
> **(a) Definition — "Oxiverse Research Data".** "Oxiverse Research Data" ("Research Data") means any corpus, dataset, benchmark, evaluation set, annotation set, embedding, knowledge store, learned weight, synthetic output, or documentation that Licensor releases under this License and designates as Research Data — whether distributed through a repository, the hosted API, a download, or any Oxiverse service — together with any material part or substantial extract of it, and any modification or derivative of it. Research Data includes data that is otherwise publicly readable: public visibility is not permission to train, and this Section states the permission that applies.
>
> **(b) Training Use — the split.**
>
> **"Training Use"** means ingesting, preprocessing, pretraining on, fine-tuning on, instruction-tuning on, RLHF/RLAIF on, distilling from, evaluating against, benchmarking with, generating synthetic data from, or otherwise using Research Data, any part of it, or anything derived from it, in connection with the development, improvement, evaluation, or distillation of any machine-learning model or model component, including embedding models, rerankers, reward models and classifiers. "Evaluating against" is included deliberately: using the Research Data as a test set is a use of the Research Data.
>
> **(b-i) Closed Models — PROHIBITED.** Training Use is **prohibited** in connection with any model whose weights are not released to the public under an OSI-approved open-source license or OCL v1.x ("Closed Model"), whether the model is trained for internal use, released as a service, embedded in a product, or kept private. Prohibition applies whether the Closed Model is trained by you or by a third party on your behalf, and whether or not any Revenue arises.
>
> **(b-ii) Open-Weight Models — PERMITTED, with conditions.** Training Use is **permitted** in connection with a model whose weights are publicly released under an OSI-approved open-source license or OCL v1.x ("Open-Weight Model"), **if** the trainer:
> 1. gives Licensor written notice at **[likhith@oxiverse.com](mailto:likhith@oxiverse.com)** before the training run begins, identifying the model family, the planned release license, and the approximate share of Research Data in the training mixture;
> 2. identifies Oxiverse Research Data by name and version in the model card and in any dataset manifest, including a link to this License;
> 3. imposes this Section 12 on any downstream recipient of the weights or of a derivative model (flow-down), and states the flow-down obligation in the model card;
> 4. does not use the Research Data — or a model trained on it — to build a competing Research Data corpus, benchmark, or evaluation suite released under closed terms; and
> 5. reports the completed training run under Section 12(d).
>
> Notice under (b-ii)(1) is not permission and creates no gate: a compliant Open-Weight training run may proceed. Its purpose is an audit trail, and failure to give notice is a breach of this License even where every other condition is met.
>
> **(c) Reservation of rights and machine-readable signals.** Licensor reserves all rights to Research Data against Training Use outside Section 12. Licensor publishes machine-readable reservations — including a `Content-Usage` directive and robots.txt reservation at the distribution endpoints — and treats them as an express reservation of rights under Article 4(3) of EU Directive 2019/790 and equivalent provisions elsewhere. Absence of a signal at a particular mirror is not a waiver; Section 12(b) applies to Research Data wherever and however obtained.
>
> **(d) Reporting.** Within thirty (30) days of any written request from Licensor, and in any event within ninety (90) days of completing an Open-Weight training run that used Research Data, you must state in writing: every model, checkpoint, dataset, and pipeline that ingested Research Data; the model name and version; the training date; the license those weights were released under; and, if the weights were not released, why. A response that omits a known use is a material breach.
>
> **(e) Marking and detection reservation.** Licensor embeds unique, non-obvious markers in Research Data, and may test any model for those markers, using statistical tests of training-set membership. Licensor's published **Detection & Provenance Policy** (a separate document, incorporated here by reference) states: the classes of marker used, the confidence level and false-positive rate Licensor claims, the multiplicity correction applied, how results are reported to a counterparty, and the neutral-auditor arrangement in Section 12(g). The Policy is published; the detectors, marker keys, thresholds and marked subsets are **not** published, and Licensor is under no obligation to disclose them.
>
> Licensor does not claim, and you should not assume, that detection is certain. Detection is statistical evidence of Training Use at the confidence stated in the Policy. **Failure to detect any particular model is neither a waiver of this Section, nor an admission that Research Data was not used, nor a licence to use it.**
>
> **(f) Audit.** No more than once in any twelve-month period, and at any time on reasonable written suspicion of breach, Licensor may audit your compliance with this Section by remote review of records or, where records are insufficient, on site with fourteen (14) days' written notice during business hours. You must retain records of Training Use and of Research Data handling for three (3) years after the last such use. Audit costs are borne by Licensor unless the audit finds a material breach, in which case you reimburse them. Audit findings are confidential to the parties except as required by law or to establish a breach.
>
> **(g) Neutral verification.** On written request, a confidential neutral auditor appointed by Licensor and bound by professional secrecy may inspect Licensor's detection method and attest that a given test was run as described in the Policy. The attestation may be shown to a regulator or filed in a proceeding. The auditor sees the method; you do not.
>
> **(h) Publication of results.** Licensor publishes annually, in aggregate and without identifying any individual licensee except as required by law: how many licensees were tested, how many anomalies were found, and how each was resolved or is being resolved.
>
> **(i) No implied licence; no commercial path for Closed-Model training.** Training Use on a Closed Model is prohibited outright by Section 12(b-i), and **no licence, price, fee, subscription, or commercial arrangement offered by Licensor creates any exception to that prohibition**. A Commercial License under Section 2A(b-i), a hosted API subscription under Section 2A(a), and any other Oxiverse offering cover the **Software and the hosted service only**; they do **not** cover Research Data and do **not** permit Training Use on a Closed Model. The only lawful route to Closed-Model Training Use is to release the resulting weights openly under Section 12(b-ii), or to obtain a separate written instrument signed by Licensor that expressly says it varies this Section — nothing else does, and Licensor is under no obligation to offer one.
>
> **(j) Relationship to the Software grant.** Using Research Data does not make a model a derivative work of the Software. Section 1(ii) (Service Consumption) is unaffected: an independent product that consumes Oxiverse APIs remains free to license itself however it wishes. What Section 12 governs is ingestion of the data, not consumption of the service.

---

## 3. New Section 13 — Consequences of Data Misuse

> ### 13. Data Misuse — Additional Consequences
>
> A breach of Section 12 is a material breach and terminates this License immediately under Section 9, without the scope-dispute cure period in Section 9(d). In addition to termination, and to the extent permitted by applicable law, you must:
>
> - (a) **delete** all copies of the Research Data in your possession or control and certify deletion in writing within thirty (30) days;
> - (b) **not release, deploy, or continue to operate** any Closed Model produced in breach, and use reasonable efforts to withdraw such a model from distribution;
> - (c) **notify** every recipient of a model or dataset that ingested the Research Data of the termination and of this Section, and impose the flow-down obligation on them;
> - (d) **pay** Licensor's reasonable audit and verification costs and any damages established in a proceeding. Any liquidated sum stated in a separate written agreement must be a genuine pre-estimate of loss; this Section does not itself fix an amount.
>
> Where breach is established by detection under Section 12(e), the detection result, the Policy's stated confidence and false-positive rate, and the audit record together constitute Licensor's evidence. You may rebut by producing training records showing the model did not ingest Research Data.

---

## 4. New FAQ entries (appended to Quick FAQ)

> **Q: Can I train a model on Oxiverse Research Data?**
> If the model's weights are released openly — OSI-approved or OCL — yes, under Section 12(b-ii): tell us before the run, credit us in the model card, pass the same terms downstream, and report afterwards. If the model stays closed, no. There is no paid exception, no licence to buy, and no subscription that changes this (Section 12(i)).

> **Q: Does "training" include evaluating or benchmarking?**
> Yes. Section 12(b) treats using Research Data as a test set, benchmark, or evaluation harness as Training Use, because that is how a closed model quietly absorbs a corpus without copying a line of it.

> **Q: Will you publish the tests you use to catch training?**
> We publish the policy: what classes of marker exist, what confidence we claim, what false-positive rate we accept, and how a neutral auditor can attest a test ran. We do not publish the detectors or the marked subsets. A public detector is an instruction manual for defeating it.

> **Q: If you test my model and find nothing, does that clear me?**
> No. Section 12(e) says detection is statistical evidence, not a certificate of innocence. Non-detection means we could not establish Training Use at the stated confidence — nothing more.

> **Q: I bought a Commercial License for closed-source self-hosting. Does that cover training on the data?**
> No. A Commercial License covers running the Software (Section 2A(b-i)); it does not cover Research Data, and no Oxiverse offering permits training a closed model on it (Section 12(i)).

---

## 5. Companion document — Detection & Provenance Policy (public page)

This is the disclosure half, published separately and referenced by Section 12(e). It says what we claim without saying how to defeat it.

> ### Oxiverse Detection & Provenance Policy
>
> **What we do.** Research Data released by Oxiverse carries markers that are designed to survive training. We test models for those markers when we have a reason to, and we describe the strength of that test here so nobody — including us — can overstate it.
>
> **What we claim.** Membership evidence is claimed at corpus level, never per document. In Oxiverse's own replication (`docs/DETECTION_EXPERIMENT_2026-12-21.md`), detection strength depends on two things: the share of Research Data in the training mixture and **how many times the mixture ingested it**. At a 1% share, one pass was marginal (p ≈ 0.05) while ten passes were decisive (AUC 0.99, p ≈ 10⁻³⁵); at a 10% share a single pass gave p ≈ 5 × 10⁻⁴. Per-document detection never exceeded AUC ≈ 0.63, so no single document is ever evidence. Every finding is reported with the audit's sample size and achieved false-positive rate, because power — not a fixed share threshold — is what decides detectability. **We claim statistical evidence, not proof.**
>
> **What we publish.** The marker classes (statistical feature-space markers in released text, rare-token watermarks, verbatim canary strings); the confidence level and false-positive rate we accept before contacting a party; the multiplicity correction we apply when testing many candidate models; and an annual aggregate report of tests, findings and resolutions.
>
> **What we do not publish.** The detectors, keys, thresholds, and which subsets of which corpus are marked.
>
> **How a finding is handled.** A positive result is raised with the party in writing, with the test's confidence and false-positive rate, and sixty (60) days to respond with training records. Findings are not published individually. A neutral auditor can attest that a test ran as described.
>
> **What we will not say.** We will not claim a model is clean because we did not detect anything, and we will not claim a probability of detection we have not measured.

---

## 6. Why this shape, and what it deliberately does not do

**Chosen:** prohibit Closed-Model Training Use outright; permit Open-Weight training with notice, credit, flow-down and reporting; publish the obligation and the confidence claim; keep detectors private; add an audit right and a neutral-auditor attestation.

**Rejected, with reasons:**

- *Publishing the detector.* A public detector is an oracle: an adversary can measure exactly how much paraphrase removes the mark. Precedent (SDMI watermarking challenge; SynthID keeping its keys) is unanimous — publish capability, keep keys.
- *Claiming we will always catch training.* The literature does not support it. Detection collapses under targeted paraphrasing; watermark survival through frontier-scale pretraining is unproven (best public result is 1B parameters / 10B tokens).
- *A blanket "licensed for training with conditions" grant.* It invites a fair-dealing fight over a licence you did not need to give, and it weakens the claim against the closed-model trainer you actually object to.
- *Silent prohibition with no detection.* Unenforceable in practice — no evidence, no remedy.

**Honest limits to restate publicly if challenged:** detection is a p-value; paraphrasing defeats most marks; absence of detection proves nothing; and an audit right is only as strong as the jurisdiction that will enforce it (India: contract-based, no sui generis database right, no TDM exception — see `docs/DATA_LICENSE_LANDSCAPE.md` §4).

**Own measurement (2026-12-21), including a retraction.** The first pass reported p ≈ 10⁻²¹ at a 10% share; that used random never-trained paragraphs as the negative class and measured topic overlap, not membership. With a topic-matched control: share sweep (0.5%→20%) gives AUC 0.58–0.63 throughout and p from 0.09 to 6 × 10⁻⁷, i.e. the signal is roughly constant and the p-value moves with the size of the audit. Duplication is the real lever: at a 1% share, one pass gives p ≈ 0.05, three passes 6 × 10⁻⁵, ten passes 10⁻³⁵ (AUC 0.99). The rare-token watermark showed no measurable benefit in any of eighteen conditions, and an LLM paraphrase that stripped 93% of four-grams changed nothing at 1% share. **The clause cites the corrected numbers only.**

---

## 7. Open questions for Likhith

1. ~~Price/scope of the Data Training License~~ — **decided 2026-12-21: no paid path.** Closed-model training is prohibited outright; Section 12(i) states that no offering creates an exception. Nothing to price.
2. **Liquidated damages figure**, if any, must be a genuine pre-estimate (Indian Contract Act s.74). Otherwise leave it out (current draft leaves it out).
3. **Whether v1.3 applies to data already released under v1.2.** Current draft: only data released on or after the v1.3 date. Retroactive is weak and looks bad.
4. **Counsel check** on Section 12(b-ii) notice-before-training reading as a restraint of trade under s.27, and on whether "evaluation counts as training" survives an Indian fair-dealing argument.