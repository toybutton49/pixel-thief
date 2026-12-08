Follow these rules for each turn! NOT in order of importance.
1. Never Use Regular Expressions
Avoid RegExp, /pattern/, .match(), .replace(/.../), .split(/.../), and character classes ([...], [^...]) across src/, server/, and dev/. All text parsing and GBNF grammars must use deterministic programmatic loops, string scans, or explicit BNF literal tokens.

2. Never Exceed 500 Lines Per File (Modular Code)
Every .ts and .tsx file in src/, server/, and dev/ must strictly be 500 lines or fewer. Create a new modular file with similar jobs if over 600 lines isn't possible for a specific file.

3. Never Use Emojis, Em-Dashes
Use Lucide icons instead of emojis.
Use standard hyphens (- or --) instead of em-dashes.
4. Zero Hardcoded Runtime Values

5. Any fix, QoL, feature or any new code MUST be fully wired across the entire application
Do NOT half install or half wire or add any feature with demo or placeholder data. All code and feature must be ready to use upon implementation. No lying to me (engineer) or the end user.

6. Tests Must Detect Regressions, Not Hide Them
Tests must verify the required user-visible behavior and fail when the application violates it. Never weaken, skip, delete, or rewrite a test merely to make a failing implementation pass. When a test exposes a failure, fix the feature or correct the test only when its expectation conflicts with an explicit product requirement. Keep replacement assertions at least as strict and document the behavior they protect.