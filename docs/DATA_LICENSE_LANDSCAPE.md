# Data Licence Landscape: Restricting AI Training on Oxiverse Data

**Status:** research survey for OCL v1.3 drafting. **Not legal advice.**
**Date:** 21 December 2026
**Scope:** how existing licences and data agreements restrict AI training; whether publishing detection methodology helps or hurts enforceability; Indian-law background; recommended clause architecture.

---

## 1. What already exists, and how it is worded

**Creative Commons NonCommercial.** CC BY-NC 4.0 defines NonCommercial as "not primarily intended for or directed towards commercial advantage or monetary compensation" — a use test, not a user test. CC's guidance for training data reads it broadly: where NC material is in the training set, "all stages, from copying the data during training to sharing the trained model, must not be for commercial gain" ([CC](https://creativecommons.org/using-cc-licensed-works-for-ai-training-2/)). CC then undercuts its own reading. The 2023 statement: "the licenses do not supersede existing limitations and exceptions… you cannot use the licenses to prohibit a use if it is otherwise permitted" ([CC, 2023](https://creativecommons.org/2023/08/18/understanding-cc-licenses-and-generative-ai/)). The 2025 primer: "using a more restrictive CC license in an effort to prevent AI training is not an effective approach," because "the CC license conditions have limited application to machine reuse" ([CC, 2025](https://creativecommons.org/2025/05/15/understanding-cc-licenses-and-ai-training-a-legal-primer/)). NC is the weakest instrument available: it is a copyright licence, so it dies wherever training is excepted; it turns on an undefined commerciality test applied to a model rather than a copy; and it has no detection or reporting hook. Do not model OCL on it.

**RAIL / OpenRAIL-M.** CreativeML OpenRAIL-M §5: "The restrictions set forth in Attachment A are considered Use-based restrictions… Use may include creating any content with, finetuning, updating, running, training, evaluating and/or reparametrizing the Model" ([text](https://huggingface.co/spaces/CompVis/stable-diffusion-license)). RAIL restricts **use of the model**, not **ingestion of the data**, and says so: "'Data'… **is not licensed under this License**" (same definition in [BigScience OpenRAIL-M](https://www.licenses.ai/blog/2022/8/26/bigscience-open-rail-m-license) and DeepSeek). A data licensor cannot wield it unless it also owns the model. Its transferable idea is the flow-down: distributors must include the restrictions "as an enforceable provision" in any downstream agreement.

**Model licences.** Llama 3 banned training outright: "You will not use the Llama Materials or any output or results… to improve any other large language model" ([Llama 3](https://dev.meta.ai/llama/llama3/license)). **Llama 4 deleted that covenant**, leaving a branding duty: use outputs "to create, train, fine tune, or otherwise improve an AI model… you shall also include 'Llama' at the beginning of any such AI model name" ([Llama 4](https://github.com/meta-llama/llama-models/blob/main/models/llama4/LICENSE)). Restriction migrated from contract to Acceptable Use Policy — a measurable retreat by the largest publisher in the field. Gemma keeps the flow-down — redistributors "must include the use restrictions… as an enforceable provision in any agreement" ([§3.1](https://gemma.ai/resources/terms/)) — with content parked in a separately-referenced [Prohibited Use Policy](https://gemma.ai/resources/prohibited-use/), so Google can change the rules without reissuing the licence. DeepSeek is a near-verbatim RAIL descendant, Data excluded, users bound: "You shall require all of Your users… to comply" ([LICENSE-MODEL](https://huggingface.co/deepseek-ai/DeepSeek-V3/blob/main/LICENSE-MODEL)).

**MITNC.** The sharpest drafting technique in the wild: ban a *party*, not a use. "(b) Excluded Uses. All rights are reserved against any Excluded Party with respect to accessing, copying, crawling, scraping, indexing, ingesting, training on, pretraining on, post-training on, fine-tuning on, reinforcing on, distilling from, evaluating on, benchmarking on, generating synthetic data from…" ([the-shop/mitnc](https://github.com/the-shop/mitnc/blob/main/LICENSE)), extending to "trained weights, datasets, or benchmarks derived from the Work." Not OSI open source, and purely contractual — it bites only where the excluded party took the work under the licence. But that enumeration (ingest, pretrain, post-train, fine-tune, RL, distil, evaluate, benchmark, synthesise) is the best template for closing the "we only evaluated it" gap.

**Preference signals.** The vocabulary is converging. IETF AIPREF defines the terms and carriage: `Content-Usage: train-ai=n` as an HTTP header or a robots.txt line ([vocab](https://datatracker.ietf.org/doc/html/draft-ietf-aipref-vocab/), [attach](https://datatracker.ietf.org/doc/draft-ietf-aipref-attach/)), and requires that preferences travel with the model when it is distributed. Registry opt-outs remain the weakest link: Spawning's Do Not Train registry reported large volumes and claims Stability and Hugging Face honoured it, but its front-end has been on a maintenance page through 2026 and Spawning conceded opt-outs are "treated as voluntary in most jurisdictions" ([tracker](https://datalicenses.org/initiatives/do-not-train-registry/)). Cloudflare says the same about its own Content Signals: they "express preferences; they are not technical countermeasures," and "some companies might simply ignore them" ([Cloudflare](https://blog.cloudflare.com/control-content-use-for-ai-training/)).

The one place a signal has legal force is the EU. DSM Directive Art. 4(3) conditions the TDM exception on the use not having "been expressly reserved by their rightholders in an appropriate manner, such as machine-readable means in the case of content made publicly available online" ([2019/790](https://eur-lex.europa.eu/eli/dir/2019/790/oj/eng)); recital 18 adds "metadata and terms and conditions of a website." AI Act Art. 53(1)(c) then obliges GPAI providers to comply with "a reservation of rights expressed pursuant to Article 4(3)" ([Art. 53](https://artificialintelligenceact.eu/article/53/)). That is the only jurisdiction where a robots.txt line is more than etiquette.

---

## 2. Data-licence instruments, and what actually enforces

**Works.** (i) **Privity at download** — a signed DUA or clickwrap accepted before bytes move converts a copyright question into a contract question. (ii) **Model reporting**, now externally mandated in the EU by AI Act Art. 53(1)(d) ("sufficiently detailed summary about the content used for training"); a licensor can require the same summary contractually, creating a written admission to test against. (iii) **Audit rights** with records-keeping and remote inspection — enforceable as process even when conduct is disputed. (iv) **Certification** by a third party: Fairly Trained audits developers against published criteria ([fairlytrained.org](https://www.fairlytrained.org/certifications)) — small scale, but the only working audited provenance mark. (v) **Technical canaries** — a unique string or watermark tested later by log-probability anomaly, the cheapest detection instrument available and standard practice in benchmarks.

**Paper.** (i) Bans on unknown third parties with no privity: *Meta v. Bright Data* (N.D. Cal. 2024) held scraping logged-out public pages did not breach Meta's terms because no contract was formed ([order](https://www.govinfo.gov/content/pkg/USCOURTS-cand-3_23-cv-00077/pdf/USCOURTS-cand-3_23-cv-00077-7.pdf)). (ii) "You may not train" with no detection capability — an obligation you cannot observe is a norm, not a term. (iii) Claims over facts as such; a compilation right does not reach raw records. (iv) Retrospective injunctions against a trained model — technically and commercially implausible. (v) Weight escrow: sounds strong, but the licensor rarely has the expertise or a contractual trigger to inspect, and no public precedent shows it proving training.

Bottom line: **contract plus audit right plus a canary is enforceable; a prohibition alone is a press release.**

---

## 3. Disclosure: the method, the obligation, or the results?

**SynthID.** The mechanism is described publicly and the SynthID-Text reference implementation is open source ([repo](https://github.com/google-deepmind/synthid-text), [paper](https://doi.org/10.1038/s41586-024-08025-4)), but production keys are private and the public interface is a *verifier*: upload a file to [SynthID Detector](https://deepmind.google/models/synthid/) and get a yes/no. Capability claims are published; the operational detector is not. This is the closest existing model to "we may test."

**Benchmark canaries.** Methodology fully public — "a model assigning an unusual log probability to these strings is evidence that BIG-bench task data was included" — and the GUID is published in every file ([BIG-bench](https://github.com/google/BIG-bench/blob/main/docs/doc.md)). It works because the canary is a *detection* device rather than a *protection* device and the sanction is reputational. Failure mode: a widely quoted canary becomes a string models learn to expect, degrading its evidential value.

**Security literature.** The SDMI challenge showed a public detector is an oracle — competitors used the published detector as feedback to strip the watermark ([Craver et al., USENIX 2001](https://static.usenix.org/publications/library/proceedings/sec01/craver.pdf)). Watermarking security theory formalises it: security rests in the key, not the algorithm, and detector access enables sensitivity and oracle attacks ([Cayre, Fontaine & Furon](https://inria.hal.science/inria-00083329v1/document)). Publishing a full detector hands over the removal recipe.

**Yet secrecy is not free.** A secret test invites "your test is unreliable" and "you never said how compliance would be judged." An unexplained assertion of detection is weak evidence, and a defendant will demand disclosure — at which point the method becomes public *and* the licensor looks evasive.

Mature assurance regimes (financial audit, safety certification, C2PA) resolve this the same way: **publish the obligation, the assurance level and the process; keep the instrument secret; let a neutral third party see it under NDA and attest to the process.** Publish aggregate results — licensees tested, anomalies found, resolved — as a deterrent. Do not publish per-licensee findings: defamation risk, confidentiality, and it tips off evaders.

So: **(b) + (c) as a hybrid**, with a narrow slice of (a) — enough methodology to make the claim credible and falsifiable, not enough to defeat it.

---

## 4. Indian law: a short, uncertain survey

**Copyright in a compilation.** The Copyright Act 1957 protects "literary work," defined in s.2(o) to include "computer programmes, tables and compilations," with copyright subsisting under s.13(1)(a) ([Act](https://www.copyright.gov.in/documents/copyrightrules1957.pdf)). India has **no sui generis database right** (unlike Directive 96/9/EC), so protection turns on originality in selection or arrangement. *Eastern Book Co. v. D.B. Modak*, (2008) 1 SCC 1 rejected "sweat of the brow" and required skill and judgment ([judgment](https://indiankanoon.org/doc/1062099/)). Compilations of factual data have still been protected where substantial skill went in — *Burlington Home Shopping v. Rajnish Chibber* (Delhi HC 1995) treated a customer database as an original literary work ([judgment](https://indiankanoon.org/doc/130087/)). For RAVANA corpora: the arrangement, annotation and taxonomy are protectable; individual facts and raw records largely are not.

**Fair dealing / TDM.** s.52(1)(a) permits "a fair dealing with any work, not being a computer programme, for the purposes of (i) private or personal use, including research." **India has no TDM exception.** Whether commercial AI training falls inside "research" or general fair dealing is unsettled; commentary reads s.52 expansively while flagging the absence of any TDM provision ([JIPR](https://or.niscpr.res.in/index.php/JIPR/article/download/12652/3870)). Treat fair dealing as a live risk to any copyright-only theory.

**Contract.** The Indian Contract Act 1872 supplies the route: s.10 (agreement, consideration, lawful object), s.23 (object opposed to public policy), s.27 (agreements in restraint of trade are void). A field-of-use ban on training sits awkwardly near s.27, though IP licences are usually analysed as conditional grants rather than restraints of trade. **I am uncertain how an Indian court would treat a perpetual worldwide training ban against s.27** — this needs counsel. Privity is decisive: the restriction binds only a party who accepted it, which is why signed DUAs and API-key terms beat website notices.

**IT Act 2000.** s.43 (unauthorised access, downloading, damage) and s.43A give a civil route where access was unauthorised, but they do not reach lawful-but-breach-of-contract ingestion; s.66 is a poor fit. If any corpus holds personal data, the DPDP Act 2023 independently constrains training and requires a lawful basis — a separate track from copyright.

**Uncertainty flags:** no Indian judgment squarely on AI training as fair dealing; no Indian authority on contractual anti-training clauses; s.27's interaction with data licences untested.

---

## 5. Recommendation

**Most deterrence per unit of disclosure: publish the obligation and the assurance claim, publish the existence and statistical character of the test, keep the detector secret, publish aggregate results annually.** That is the SynthID pattern applied to a licence, hardened with the RAIL flow-down and the MITNC enumeration.

Reasoning: a published obligation is what makes breach actionable and what a court looks for. A published assurance level ("we test; the test has a stated false-positive rate") is what makes the claim credible and survives the "unreliable test" defence. A secret detector preserves discriminating power against evaders. Aggregate publication creates reputational cost without inviting evasion or defamation. Full methodology disclosure (a) converts a detection tool into an evasion manual — the one option with clearly negative expected value. Obligation-only (b alone) is cheap but weak in court. Results-only (c alone) is slow, gameable and unfalsifiable.

### Recommended clause skeleton

- **Grant limited by purpose.** You may use the Data for research, evaluation and internal benchmarking. You may not use it to train, fine-tune, distil, RLHF, or otherwise improve any model; "use" includes evaluation, benchmark construction and synthetic-data generation.
- **Flow-down.** If you pass the Data or anything derived from it to anyone else, you must impose these same terms in a written agreement they accept, and tell us who they are.
- **Notice before training.** Any use touching training requires written notice at least 30 days beforehand and our written permission. Silence is not permission.
- **Reporting.** Within 30 days of a written request you must state in writing every model, dataset and pipeline that has ingested the Data — model name, version, training date.
- **Audit.** Once a year, and on reasonable suspicion of breach, we may audit your records remotely or on site with 14 days' notice; retain records for three years after last use.
- **We may test, and here is what we claim.** We embed unique, non-obvious markers in the Data and test models for them. We claim detection at a stated confidence level with a stated false-positive rate. We do not publish the detector, and failure to detect any particular model is neither a waiver nor an admission that it was not trained on the Data.
- **What we publish.** Annually, in aggregate: licensees tested, anomalies found, how resolved. Nothing about an individual licensee except as required by law.
- **Consequences.** Breach terminates the licence immediately, requires deletion of the Data and of models trained on it, and entitles us to audit costs plus liquidated damages of a stated amount, set as a genuine pre-estimate.
- **Third-party verification.** A confidential neutral auditor appointed by us may inspect the detection method and attest that tests ran as described; the attestation may be shown to regulators and courts.
- **Machine-readable reservation.** We publish `Content-Usage: train-ai=n` and a robots.txt reservation, and treat that as an express reservation for EU Directive 2019/790 Art. 4(3).

**Omit:** any claim that the Data is "licensed" for training with conditions attached (invites a fair-use fight you may lose); any false-positive-free or detect-all promise; any liquidated sum you cannot justify as a pre-estimate; and any wording that reads as a restraint on a licensee's trade generally rather than a condition of this grant.

---

### Sources

Primary texts linked inline. Additional: [CC preference signals](https://creativecommons.org/2024/08/23/six-insights-on-preference-signals-for-ai-training/) · [Llama 4 AUP](https://dev.meta.ai/llama/llama4/use-policy) · [Thomson Reuters v. Ross, 3d Cir. 2026](https://www.govinfo.gov/content/pkg/USCOURTS-ca3-25-02153/pdf/USCOURTS-ca3-25-02153-0.pdf) — headnotes copyrightable, training use not fair use; the strongest recent pro-rightsholder data-training holding, though it concerns annotated editorial material rather than raw facts.
