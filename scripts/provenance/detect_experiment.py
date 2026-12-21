"""Can an owner detect that a suspect model was trained on its corpus?

Toy but honest experiment for OCL v1.3 (AI-training clause). Replicates the
dataset-inference / radioactive-data setup at text scale on a CPU:

  corpus   = ~3000 paragraphs from simplewiki (background "web")
  owner    = 300 paragraphs (the "Oxiverse research corpus")
  suspect  = small word-level LSTM language model trained on background
             + optionally the owner set, optionally watermarked
  referee  = same architecture trained on DISJOINT background only

  signal:  per-paragraph token loss.  A model that saw a paragraph assigns it
           a lower loss than a referee that did not.  Detection = t-test on
           (loss_referee - loss_suspect) over owner paragraphs vs held-out
           paragraphs of the same size.

Conditions
  A  clean            owner text verbatim in suspect's training data
  B  paraphrased      adversary rewrites owner text (rule-based proxy)
  C  watermarked      owner text carries rare-token watermark, verbatim
  D  wm+paraphrased   watermarked owner text, then rewritten

Reported: per-condition AUC, Welch t p-value, achieved TPR at the honest
5%-FPR threshold calibrated on held-out paragraphs only.

Caveat stated up front: the paraphrase attack here is a rule-based proxy for
what an LLM rewriter does in seconds. It is a LOWER bound on the adversary.
"""
import json, math, random, statistics, sys
from pathlib import Path

import torch
import torch.nn as nn

SEED = 0
random.seed(SEED); torch.manual_seed(SEED)

CORPUS = Path("C:/Users/Likhith/Documents/projects/ravana/data/corpora/simplewiki.jsonl")
OUT = Path(__file__).parent / "results.json"

N_BACKGROUND = 2700
N_OWNER = 300
MAX_WORDS = 60
EMB, HID, EPOCHS = 64, 128, 3

# ---------------------------------------------------------------- corpus ----

def load_paras():
    paras = []
    with CORPUS.open(encoding="utf-8") as f:
        for line in f:
            if len(paras) >= N_BACKGROUND + N_OWNER + 1200:
                break
            try:
                t = json.loads(line)["text"]
            except Exception:
                continue
            for chunk in t.split("\n"):
                w = chunk.split()
                if 25 <= len(w):
                    paras.append(" ".join(w[:MAX_WORDS]).lower())
    random.shuffle(paras)
    return paras

def tokenize(s):
    return [w.strip(".,;:()\"'") for w in s.split() if w.strip(".,;:()\"'")]

# ----------------------------------------------------------- adversary -------

SYN = {"big": "large", "small": "little", "began": "started", "also": "too",
       "many": "several", "used": "employed", "often": "frequently",
       "called": "named", "known": "recognised", "because": "since",
       "first": "earliest", "year": "twelve-month period", "city": "town",
       "river": "waterway", "state": "province", "part": "portion",
       "made": "produced", "people": "persons", "after": "following",
       "before": "prior to", "between": "among", "about": "regarding"}

def paraphrase(text):
    """Rule-based stand-in for an LLM rewrite: synonym swap + light reorder."""
    w = text.split()
    out = [SYN.get(x.strip(".,"), x) for x in w]
    if len(out) > 12:
        out = out[:4] + out[8:10] + out[4:8] + out[10:]
    return " ".join(out)

WATERMARK_TOKENS = ["zorvath", "quellin", "miradorix", "tarnevik"]

def watermark(text, idx):
    """Rare-token watermark: one per sentence, 1 in 8 words (5-15% of tokens)."""
    w = text.split()
    tok = WATERMARK_TOKENS[idx % len(WATERMARK_TOKENS)]
    out = []
    for i, x in enumerate(w):
        out.append(x)
        if i % 8 == 7:
            out.append(tok)
    return " ".join(out)

def dewatermark(text):
    return " ".join(x for x in text.split() if x not in WATERMARK_TOKENS)

# --------------------------------------------------------------- model ------

class LM(nn.Module):
    def __init__(self, vocab):
        super().__init__()
        self.emb = nn.Embedding(vocab, EMB)
        self.rnn = nn.LSTM(EMB, HID, batch_first=True)
        self.out = nn.Linear(HID, vocab)
    def forward(self, x):
        h, _ = self.rnn(self.emb(x))
        return self.out(h)

def build_vocab(sets):
    counts = {}
    for s in sets:
        for t in s:
            for w in tokenize(t):
                counts[w] = counts.get(w, 0) + 1
    vocab = {w: i for i, (w, c) in enumerate(
        sorted(counts.items(), key=lambda kv: -kv[1])[:6000])}
    return vocab

def encode(texts, vocab):
    unk = vocab.get("<unk>", 0)
    return [[vocab.get(w, unk) for w in tokenize(t)] for t in texts]

def train(texts, vocab, epochs=EPOCHS):
    data = [torch.tensor(e) for e in encode(texts, vocab) if len(e) > 3]
    model = LM(len(vocab))
    opt = torch.optim.Adam(model.parameters(), lr=3e-3)
    lossf = nn.CrossEntropyLoss()
    for ep in range(epochs):
        random.shuffle(data)
        tot, n = 0.0, 0
        for i in range(0, len(data), 32):
            batch = data[i:i+32]
            x = torch.nn.utils.rnn.pad_sequence(batch, batch_first=True)
            loss = lossf(model(x[:, :-1]).reshape(-1, len(vocab)), x[:, 1:].reshape(-1))
            opt.zero_grad(); loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), 1.0); opt.step()
            tot += loss.item(); n += 1
        print(f"    epoch {ep+1}/{epochs} loss {tot/max(n,1):.3f}", flush=True)
    return model

@torch.no_grad()
def para_loss(model, vocab, texts, chunk=32):
    """Mean per-token loss of each paragraph under the model."""
    lossf = nn.CrossEntropyLoss(reduction="mean")
    res = []
    enc = encode(texts, vocab)
    for i in range(0, len(enc), chunk):
        b = [torch.tensor(e) for e in enc[i:i+chunk] if len(e) > 3]
        if not b:
            continue
        lens = [len(t) for t in b]
        x = torch.nn.utils.rnn.pad_sequence(b, batch_first=True)
        logits = model(x[:, :-1])
        for j, L in enumerate(lens):
            res.append(lossf(logits[j, :L-1], x[j, 1:L]).item())
    return res

# --------------------------------------------------------------- stats ------

def welch(a, b):
    ma, mb = statistics.mean(a), statistics.mean(b)
    va, vb = statistics.variance(a), statistics.variance(b)
    se = math.sqrt(va/len(a) + vb/len(b))
    if se == 0:
        return 0.0
    return (ma - mb) / se

def auc(pos, neg):
    s = sorted([(v, 1) for v in pos] + [(v, 0) for v in neg])
    rank, n = 0.0, 0
    for i, (_, lab) in enumerate(s):
        if lab == 0:
            n += 1
        else:
            rank += sum(1 for j in range(i) if s[j][1] == 0)
    return rank / (len(pos) * len(neg)) if pos and neg else 0.5

def p_from_t(t, df):
    # normal approximation is fine at n=300
    return 0.5 * math.erfc(abs(t) / math.sqrt(2))

# ---------------------------------------------------------------- main ------

def main():
    paras = load_paras()
    print(f"paragraphs: {len(paras)}", flush=True)
    owner = paras[:N_OWNER]
    background = paras[N_OWNER:N_OWNER + N_BACKGROUND]
    referee_bg = paras[N_OWNER + N_BACKGROUND:N_OWNER + N_BACKGROUND + 600]
    heldout = paras[N_OWNER + N_BACKGROUND + 600:][:N_OWNER]     # never trained

    wm_owner = [watermark(t, i) for i, t in enumerate(owner)]
    par_owner = [paraphrase(t) for t in owner]
    wm_par = [paraphrase(watermark(t, i)) for i, t in enumerate(owner)]

    results = {}

    # one shared vocabulary so both models are scored on identical indices
    voc = build_vocab([background + wm_owner + referee_bg + heldout])

    def run(name, owner_train, owner_test):
        print(f"\n[{name}] training suspect on {len(background)}+{len(owner_train)} paras", flush=True)
        suspect = train(background + owner_train, voc)
        print(f"[{name}] training referee on {len(referee_bg)} disjoint paras", flush=True)
        referee = train(referee_bg, voc)
        v1 = voc

        # score with a shared vocabulary: use suspect's vocab for both evals
        def score(model, text_feats):
            return para_loss(model, v1, text_feats)

        ls_owner = score(suspect, [dewatermark(t) for t in owner_test])
        ls_held = score(suspect, heldout)
        lr_owner = score(referee, [dewatermark(t) for t in owner_test])
        lr_held = score(referee, heldout)

        n = min(len(ls_owner), len(lr_owner), len(ls_held), len(lr_held))
        d_owner = [lr_owner[i] - ls_owner[i] for i in range(n)]   # >0 = suspect saw it
        d_held = [lr_held[i] - ls_held[i] for i in range(n)]

        # honest threshold: 95th percentile of the HELD-OUT difference only
        thr = sorted(d_held)[int(0.95 * len(d_held)) - 1]
        tpr = sum(1 for d in d_owner if d > thr) / len(d_owner)
        fpr = sum(1 for d in d_held if d > thr) / len(d_held)

        t = welch(d_owner, d_held)
        r = {"auc": round(auc(d_owner, d_held), 3),
             "t": round(t, 2), "p": p_from_t(t, 2*n-2),
             "tpr_at_5pct_fpr_calib": round(tpr, 3),
             "fpr_achieved": round(fpr, 3),
             "mean_gap_owner": round(statistics.mean(d_owner), 4),
             "mean_gap_heldout": round(statistics.mean(d_held), 4)}
        results[name] = r
        print(f"    {r}", flush=True)

    run("A_clean_verbatim", owner, owner)
    run("B_paraphrased_by_adversary", par_owner, par_owner)
    run("C_watermarked_verbatim", wm_owner, wm_owner)
    run("D_watermarked_then_paraphrased", wm_par, wm_par)

    OUT.write_text(json.dumps(results, indent=2))
    print("\nwrote", OUT, flush=True)

if __name__ == "__main__":
    main()
