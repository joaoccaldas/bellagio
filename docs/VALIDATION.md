# Validation & Repeatable Verification Recipes

## 1. Governance & Line-Count Validation
```bash
python3 scripts/validate_governance.py
```
Verifies all code files are `< 500` LOC, zero private PII/booking tokens exist in Git, and zero hardcoded `localhost` URLs exist in `web/src/` or `worlds/`.

## 2. Web Bundle Build & Local Memory Universe Bridge
```bash
cd web && node build.mjs
python3 serve.py 8844
```
