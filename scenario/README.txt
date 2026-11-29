Team 3 — Synthetic scenario reproduction

Dataset 1: baseline scenario. Dataset 2: possible outcome scenario.
Each dataset has 1,500 journeys, 30 fields and 20 reporting periods.

Run: python3 generate_scenarios.py
Python 3 standard library only; no additional packages are needed.
The script uses Dataset2.json as the paired input pool and reproduces Dataset 1,
Journey_Map, Scenario_Orders and scenario_results. It checks unique IDs,
non-purchase rules and gross-minus-discount reconciliation.

Seed: 20261125. Dataset 1 tracking: 60% (515 of 858 digital journeys).
Dataset 1 discovery answers: 40% (13 of 32 completed orders after rounding).
Dataset 1 contains 32 of the 41 paired purchase journeys. Nine journeys have
a purchase only in Dataset 2: one digital code order and eight non-code orders.
Shared purchase amounts match. Dates are 607 days apart.

The assumptions define a possible before-and-after scenario. They are not
measured client results or proof that the solution causes sales growth.
The source-evidence rule needs complete eligible tags or a valid survey answer.
Promotion conversion is a proxy because actual offer exposure is not recorded.

AI assistance: ChatGPT supported generation, calculations and documentation.
The team is responsible for reviewing and explaining the work.
