# Right of Reply | Rights Election Apportionment

A synthetic custody-operations lab. When holders amend or revoke voluntary rights elections, which instructions are still valid at close, and how should a limited pool of extra shares be divided?

**[Open the interactive dashboard](https://rpate2000.github.io/rights-election-apportionment/)** · No sign-in or customer data.

The request ladder shows original extra demand, eligible extra demand, and awarded shares in exact units on a common scale. Resolve a late revocation with the grace control, then compare proportional and receipt-time priority. With the same demand and pool the total awarded can be identical even when individual allocations differ; compare account rows or export both scenarios to see the distribution. Cohort and minimum-request filters only change the view and never reallocate shares. The filtered export is complete; the visible table shows the first 15 matches.

## Dataset and audit

The published demo runs on **540 synthetic custody positions and 1,620 instructions** across three sample issues. The reproducible full dataset streams **6,000,000 synthetic facts** (seed 27183):

| Fact | Grain | Count |
|---|---|---:|
| Entitlement position | issue × custody account at the snapshot | 1,500,000 |
| Election instruction | issue × custody account × instruction sequence | 4,500,000 |

Thirty issues × 50,000 accounts; each position supplies a basic entitlement limit and three ordered instruction records (original, amendment, and revocation), with varied relative times, requests and custody channels. Exactly one latest valid instruction is selected at or before the effective cutoff; same-minute ties use sequence. Proportional distribution floors each allocation, then awards residual units by largest remainder with stable account-ID tie-breaks. Receipt priority uses earliest winning valid instruction, with account ID as tie-breaker. Basic rights and the extra-share pool are separate.

At the synthetic 90-minute cutoff the full audit found **113,461 originals, 691,880 amendments and 694,659 revocations**. Both allocation policies awarded 3,000,030 extra shares total across 30 full issues at 100,001 available each. The audit checks exact conservation and that no award can exceed the account's extra request across both policies. No raw employer/client data or large files are published; the full corpus is generated and evaluated in Python, not loaded by the browser.

## Skills demonstrated

| Skill | Evidence |
|---|---|
| Voluntary corporate action controls, effective cutoff, election lineage | [model.py](model.py), [test-model.py](test-model.py) |
| Deterministic capped allocation and conservation | [model.py](model.py), [audit.json](audit.json) |
| Decision UX, reactive scenario controls, accessibility and evidence export | [index.html](index.html), [app.js](app.js), [test-browser.cjs](test-browser.cjs) |

## Reproduce

```bash
python3 model.py
python3 model.py --audit
python3 test-model.py
python3 -m http.server 8000
# Then open http://localhost:8000
```

For the optional browser checks, install Playwright in an isolated local npm environment and install its Chromium, or set CHROMIUM_PATH to an installed Chromium. Run `node test-browser.cjs`.

**Limits:** This demonstrates fictional custody allocation rules, not an issuer's terms, an actual corporate action, or production work. It deliberately excludes proration across intermediaries, cash/funding validation, FX, taxation, local market holidays, cross-issue dependencies, precision beyond integer shares and post-close cancellations. The browser uses a declared subset and does not produce full-corpus results.
