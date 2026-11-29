"""Read-only checks of packaged files, records and scenario reproduction.

Run from the project folder: python tools/check_data.py
Uses only the Python standard library. Does not change a dataset.
"""
from pathlib import Path
from decimal import Decimal
import csv
import hashlib
import importlib.util
import json
import sys

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "dist" if (ROOT / "dist").exists() else ROOT
INTEGER_FIELDS = {
    "Touchpoint_Count", "Impressions", "Clicks", "Sessions", "Converted", "Units"
}
MONEY_FIELDS = {
    "Gross_Revenue_USD", "Discount_USD", "Net_Revenue_USD",
    "Marketing_Cost_Allocated_USD"
}


def read_csv(name):
    with (WEB / "data" / f"{name}.csv").open(encoding="utf-8-sig", newline="") as file:
        rows = list(csv.DictReader(file))
    for row in rows:
        for key, value in row.items():
            if key in INTEGER_FIELDS:
                row[key] = int(value)
            elif key in MONEY_FIELDS:
                row[key] = float(value)
            elif value == "":
                row[key] = None
    return rows


def check(condition, message):
    if not condition:
        raise ValueError(message)


def main():
    hashes = json.loads((ROOT / "tests" / "fixed_data_sha256.json").read_text())
    for relative, expected in hashes.items():
        actual = hashlib.sha256((WEB / relative).read_bytes()).hexdigest()
        check(actual == expected, f"File differs from the packaged snapshot: {relative}")
    print("PASS: four fixed data files match their SHA-256 snapshots.")

    text = (WEB / "data.js").read_text(encoding="utf-8").strip()
    check(text.startswith("const PROJECT_DATA=") and text.endswith(";"), "Unexpected data.js wrapper")
    browser_data = json.loads(text.split("=", 1)[1][:-1])
    for name, expected_orders in [("Dataset1", 32), ("Dataset2", 41)]:
        rows = read_csv(name)
        scenario_rows = json.loads((ROOT / "scenario" / f"{name}.json").read_text())
        check(rows == browser_data[name] == scenario_rows, f"{name}: CSV, browser and scenario records differ")
        check(len(rows) == 1500 and all(len(r) == 30 for r in rows), f"{name}: expected 1500 rows and 30 fields")
        check(len({r["Journey_ID"] for r in rows}) == len(rows), f"{name}: duplicate journey ID")
        orders = [r for r in rows if r["Converted"] == 1]
        check(len(orders) == expected_orders, f"{name}: unexpected order count")
        check(all(r["Order_ID"] for r in orders), f"{name}: missing order ID")
        check(len({r["Order_ID"] for r in orders}) == len(orders), f"{name}: duplicate order ID")
        for r in rows:
            gross, discount, net = (Decimal(str(r[k])) for k in ["Gross_Revenue_USD", "Discount_USD", "Net_Revenue_USD"])
            check(gross >= 0 and discount >= 0 and net >= 0, f"{name}: negative amount")
            check(gross - discount == net, f"{name}: revenue does not reconcile")
            if r["Converted"] == 0:
                check(r["Order_ID"] is None and gross == discount == net == 0, f"{name}: non-purchase has order or revenue")
        print(f"PASS: {name}: 1500 journeys, 30 fields, {len(orders)} orders; records and money agree.")

    spec = importlib.util.spec_from_file_location("scenario_generator", ROOT / "scenario" / "generate_scenarios.py")
    generator = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(generator)
    before, _, mapping, additional = generator.generate(browser_data["Dataset2"])
    check(before == browser_data["Dataset1"], "Seeded scenario does not reproduce Dataset 1")
    check(mapping == json.loads((ROOT / "scenario" / "Journey_Map.json").read_text()), "Journey mapping differs")
    check(additional == json.loads((ROOT / "scenario" / "Scenario_Orders.json").read_text()), "Additional order records differ")
    check(len(additional) == 9, "Expected nine additional scenario orders")
    gross_gap = sum(Decimal(str(r["Gross"])) for r in additional)
    discount_gap = sum(Decimal(str(r["Discount"])) for r in additional)
    check(gross_gap == Decimal("447.10"), "Unexpected gross revenue bridge")
    check(discount_gap == Decimal("21.18"), "Unexpected discount bridge")
    check(gross_gap - discount_gap == Decimal("425.92"), "Unexpected net revenue bridge")
    print("PASS: seeded scenario, journey mapping and nine-order revenue bridge reproduce exactly.")
    print("All data checks passed. No dataset was changed.")


if __name__ == "__main__":
    main()
