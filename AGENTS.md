# AGENTS.md — Bellagio & Sovereign Memory Universe (ond.AI Governance)

## Architecture & Governance Rules
1. **Strict `< 500` LOC Budget**: Every `.js`, `.mjs`, and `.py` file must remain strictly `< 500` lines of code, enforced via `python3 scripts/validate_governance.py`.
2. **Zero Private Data in Git**: All personal emails, flight PNRs, hotel booking numbers, Strava telemetry caches, and personal photos reside exclusively in `/Users/joao/Library/Application Support/PerformanceOS/memory-universe/` outside Git.
3. **Biometric Lift & Penthouse Enclave**: Level 36 Penthouse access is guarded by the `"Forbidden pass, you need a key"` biometric WebAuthn Touch ID gate (`web/src/penthouse-vault.js`, `web/src/penthouse-vault-ui.js`, `web/src/navigation.js`).
4. **Dynamic Temporal & Multi-Source Memory Bridge**: `tools/memory_universe_bridge.py` (`serve.py`) dynamically queries local Mac data sources (`PerformanceOS` PostgreSQL, `gmail` CLI, local Photos vault, and Project <-> Memory Graph) for any `[from, to]` date range via `/api/memory-universe/context`.
