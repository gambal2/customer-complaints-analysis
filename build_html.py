"""Rebuild complaints_dashboard.html, the standalone version that opens without Python.

Run:  .venv/bin/python build_html.py
"""
import json

from complaints_dashboard import HERE, PRESETS, WEEKLY

data = {
    "weeks": [[f"{week:%Y-%m-%d}", int(row.Open), int(row.Closed)] for week, row in WEEKLY.iterrows()],
    "presets": list(PRESETS.items()),
}
page = (HERE / "dashboard_template.html").read_text(encoding="utf-8")
page = page.replace("__CSS__", (HERE / "assets" / "dashboard.css").read_text(encoding="utf-8"))
page = page.replace("__DATA__", json.dumps(data, separators=(",", ":")))
(HERE / "complaints_dashboard.html").write_text(page, encoding="utf-8")
print(f"Wrote complaints_dashboard.html ({len(page) / 1000:.0f} KB, {len(WEEKLY)} weeks)")
