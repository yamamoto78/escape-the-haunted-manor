# Kiroween 2026 — STEP 1 VERIFICATION REPORT

**Status: BLOCKED at Step 1 (Kiro login required). No app code built — deliberately, per task instruction not to build without Kiro.**

Date verified: 2026-11-28 ~16:25–16:30 CST
Deadline: 2026-12-05 06:00 CST (Dec 4, 2:00pm PT), no extensions.

## What was verified WORKING

1. **Kiro CLI installs and runs on this VM.**
   - Installed via official script: `curl -fsSL https://cli.kiro.dev/install | bash`
   - Binary: `/home/hatch/.local/bin/kiro-cli`, version **3.7.0** (build 2026-11-27)
   - `kiro-cli --version`, `--help`, and `diagnostic` all pass on Ubuntu 24.04.5 LTS, Node v24.22.1, npm 10.9.4.
   - `kiro-cli whoami` → "Not logged in".

2. **No regional block for mainland China found.**
   - Kiroween rules (https://kiroween.devpost.com/rules, read 2026-11-28): China is NOT in the excluded-residents list (excluded: Quebec, Argentina, Brazil, Italy, Philippines, Russia, Cuba, Iran, North Korea, Syria, Belarus, Crimea, DNR, LNR, UAE, OFAC-sanctioned). Rules do carry a "Regional Restrictions" clause: Kiro features/models may vary by region, entrant is responsible for complying.
   - Kiro pricing FAQ (kiro.dev/pricing): **China IS listed** among supported billing-address countries for paid plans.
   - Caveat: not yet proven that every AI model works from China — that can only be tested after login.

## The blocker: Kiro login (needs the USER, in their browser)

- `kiro-cli chat` refuses unauthenticated: "Not logged in. Set the KIRO_API_KEY environment variable or run `kiro-cli login` first."
- Login options: free tier via AWS Builder ID, or social login (Google / GitHub), or Pro via Identity Center.
- A device-flow login was started and works mechanically — it printed a browser URL + code — but it must be confirmed by the user in their own browser, and the attempt was terminated after 90s with no confirmation.
  - Code issued 2026-11-28 ~16:27 CST: `PGGW-VSVJ`, URL `https://view.awsapps.com/start/#/device?user_code=PGGW-VSVJ`
  - **Treat this code as expired** (device codes last ~10–15 min and the login process was killed). Re-run to get a fresh one.

## How to unblock (for the parent / user)

On this VM, run one of:
- `export PATH="$HOME/.local/bin:$PATH"; kiro-cli login --license free --use-device-flow`
  (free tier, AWS Builder ID — user creates/signs in with their email in the browser)
- `kiro-cli login --social github --use-device-flow`
  (probably simplest: user already has GitHub @yamamoto78)
- Or set a `KIRO_API_KEY` env var (key must be created by the user in their Kiro account; do NOT share the raw key in chat — use the secure flow).

Then verify with `kiro-cli whoami` and a test prompt, e.g.:
`kiro-cli chat --no-interactive "Say hello in one word"`

Once login works, re-run this task: build the app in this directory (`~/workspace/devpost/kiroween/`) using Kiro, so the `/.kiro` directory contains genuine Kiro-produced specs/steering/hooks.

## Also flag (needs user/parent, not this VM)

- **Kiro hackathon credits:** 4,000 free credits via a Google Form, request deadline **Tue Dec 1, 2026 12:00pm PT** (Dec 2, 04:00 CST). Requires the Kiro user ID / AWS account ID — only available after login. Allow 48 business hours for review.
- **Devpost account:** already created (username yamamoto78, https://devpost.com/yamamoto78) but onboarding is paused at birth month + birth year — user must supply their real birth month/year (never invent it).
- **Submission checklist (all still missing):** app code (not built), public GitHub repo with `/.kiro` at root, demo video <3 min on public YouTube, Devpost submission form (category + bonus selection + "how Kiro was used" writeup), working app URL.

## What was NOT done

- No app code written; no GitHub repo created; no Devpost submission attempted; no account created; no payment; no wallet connected; no private key/seed entered anywhere.
- No personal information invented.
