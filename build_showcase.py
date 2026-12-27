"""Build index.html, the project showcase page.

Run:  .venv/bin/python build_showcase.py

Code and outputs come from Consumer_Complaints_Tracking.ipynb and chart data from the workbook,
so re-running this keeps the page in step with the project. Design files are in showcase/.
"""
import base64
import html
import io
import json
import re

import pandas as pd
from PIL import Image
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import PythonLexer

from complaints_dashboard import HERE, WEEKLY

SRC = HERE / "showcase"
DATASET_URL = "https://maven-datasets.s3.amazonaws.com/Financial+Consumer+Complaints/Customer_Complaints.zip"
NAV = [("dataset", "Dataset"), ("brief", "Brief"), ("objective-1", "Objective 1"), ("objective-2", "Objective 2"),
       ("objective-3", "Objective 3"), ("dashboard", "Dashboard"), ("answer", "Answer")]
RESPONSES = {  # full name -> short name for small screens; "In progress" comes last
    "Closed with explanation": "Explanation", "Closed with monetary relief": "Money relief",
    "Closed with non-monetary relief": "Other relief", "Closed": "Closed only", "In progress": "In progress",
}
DOWN = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" '
        'aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>')
LETTER = '<rect x="-15" y="-10" width="30" height="20" rx="3" fill="{}"/><path d="M-14-8L0 3 14-8" fill="none" stroke="#10191d" stroke-width="2"/>'
POST = ('<div class="post" aria-hidden="true"><svg viewBox="0 0 1600 96" fill="none"><path d="M-40 60C220 10 420 90 700 48S1240 12 1640 56" '
        f'stroke="rgba(143,196,189,.4)" stroke-width="1.5" stroke-dasharray="3 9" stroke-linecap="round"/><g>{LETTER.format("#dcc48d")}</g>'
        f'<g class="b">{LETTER.format("#8fc4bd")}</g></svg></div>')


# ---------------------------------------------------------------- notebook
CELLS = [c for c in json.loads((HERE / "Consumer_Complaints_Tracking.ipynb").read_text())["cells"] if c["cell_type"] == "code"]


def cell(start):
    """The one code cell containing this text."""
    found = [c for c in CELLS if start in "".join(c["source"])]
    assert len(found) == 1, f"{len(found)} cells contain {start!r}"
    return found[0]


def source(c):
    return "".join(c["source"])


def lines(c, *needles):
    """Full lines of a cell that contain each text, without their indent."""
    return "\n".join(next(x for x in source(c).splitlines() if n in x).strip() for n in needles)


def data_uri(data, kind):
    return f"data:image/{kind};base64," + base64.b64encode(data).decode()


def file_uri(name, kind):
    return data_uri((SRC / name).read_bytes(), kind)


def code_panel(text, title="Python"):
    body = highlight(text, PythonLexer(), HtmlFormatter(nowrap=True)).rstrip()
    return (f'<div class="code"><header>{title}<button class="copy" type="button">Copy</button></header>'
            f'<pre tabindex="0" aria-label="Python code">{body}</pre></div>')


def outputs(c, alt=""):
    parts = []
    for out in c["outputs"]:
        data = out.get("data", {})
        if out["output_type"] == "stream":
            parts.append(f'<pre tabindex="0" aria-label="Output">{html.escape("".join(out["text"]).strip())}</pre>')
        elif "image/png" in data:
            image = Image.open(io.BytesIO(base64.b64decode(data["image/png"]))).convert("RGB")
            buffer = io.BytesIO()
            image.save(buffer, "WEBP", quality=88)
            parts.append(f'<img src="{data_uri(buffer.getvalue(), "webp")}" width="{image.width}" height="{image.height}" loading="lazy" alt="{alt}">')
        elif "text/html" in data:
            markup = "".join(data["text/html"])
            if table := re.search(r"<table.*</table>", markup, re.S):
                clean = re.sub(r' (border|class|style)="[^"]*"', "", table[0])
                parts.append(f'<div class="tbl" tabindex="0" role="region" aria-label="Output table">{clean}</div>')
            else:
                parts.append(f'<div class="kpi-html">{markup}</div>')
        elif "text/plain" in data:
            parts.append(f'<pre tabindex="0" aria-label="Output">{html.escape("".join(data["text/plain"]))}</pre>')
    return f'<div class="out"><span>Output</span>{"".join(parts)}</div>' if parts else ""


def full(c, alt=""):
    return code_panel(source(c)) + outputs(c, alt)


def task(titles, text, *panels):
    tick = ('<svg class="tick" viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="13" stroke="#48747a" stroke-width="2"/>'
            '<path pathLength="1" d="M8 14.5l4 4 8-9" stroke="#dcc48d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>')
    heads = "".join(f'<div class="q">{tick}<h3>{t}</h3></div>' for t in titles)
    return f'<article class="task rv"><div class="what">{heads}<p>{text}</p></div><div class="how">{"".join(panels)}</div></article>'


def tasks():
    """Task wording as given in the project, beside the notebook code that answers it."""
    setup, check = cell("df = pd.read_excel"), cell('print(df[["Date received"')
    kpi, chart = cell("def kpi_row"), cell("def weekly_chart")
    chart_code, report_code = source(chart).split("def report", 1)
    report_code = "def report" + report_code
    load = f'<details class="more"><summary>Imports, loading and first checks</summary><div class="how">{full(setup)}{full(check)}</div></details>'
    one = [
        task(["Create a Status column that flags complaints as “Open” or “Closed” based on the values in the Company Response to Consumer column"],
             "“In progress” means Open and everything else is Closed. The cross-tab confirms that every response landed in the right status.",
             load, full(cell('df["Status"] = in_progress'))),
        task(["Create a Week start column with the date for the corresponding Monday of each Date received"],
             "<code>day_of_week</code> is 0 on Monday, so subtracting that many days always lands on Monday. I tested it with the brief’s own example, then checked every row.",
             full(cell('df["Week start"] = df["Date received"]'))),
        task(["Extract the Year, Month, and Day of the Week start column"],
             "Pulling the parts from Week start, not Date received, keeps all seven days of a week under one label.",
             full(cell('df["Day"] = '))),
        task(["Change the formula for the Month column so that it returns the text for the month name in the “mmm” format"],
             "Plain text would sort April first. An ordered category shows “Jan” and “Feb” but keeps them in calendar order.",
             full(cell("MONTHS = ["))),
    ]
    two = [
        task(["Calculate the count of Complaint ID by Status, including the grand total"],
             "A pivot table counts the IDs, and <code>margins=True</code> adds the grand total.", full(cell("status_pivot ="))),
        task(["Place the results, or KPIs, in a single row with “Complaints:” to their left",
              "Add a title on top (“Consumer Complaints Tracking”) and apply formatting to the title &amp; KPIs"],
             "One function builds the title and the KPI row from any slice of the data, so the same header works for every period.", full(kpi)),
        task(["Insert a timeline with the Week start field to filter the results"],
             "This does the job of Excel’s timeline: give it a first and last month and it keeps the weeks that start between them.", full(cell("def timeline"))),
    ]
    baseline = lines(chart, 'ax.bar(weeks.index, weeks["Open"]', 'ax.bar(weeks.index, weeks["Closed"]')
    three = [
        task(["Calculate the count of Complaint ID by Status (columns) and Year, Month, and Day (rows) and create a stacked column chart with the results to visualize the weekly trend"],
             "The pivot has one row for each of the 331 weeks, and its total matches the row count of the file. The chart function draws the same counts.",
             full(cell("weekly_pivot =")), code_panel(chart_code.strip())),
        task(["Connect the chart to the Week start timeline filter"],
             "<code>report</code> filters once and hands the same rows to the KPIs and the chart, so the two always agree.",
             code_panel(report_code), outputs(chart, "Stacked columns of weekly complaints from May 2017 to August 2023, peaking at 714 in July 2023")),
        task(["Place the “Open” column in the chart at the baseline to improve readability"],
             "Open is drawn first and Closed starts where Open ends. With a flat baseline, open counts can be compared from week to week.",
             code_panel(baseline, "The two lines that do it"), full(cell('report("2023-01", "2023-08")'), "Weekly complaints in 2023 with open complaints at the baseline")),
        task(["Use the colors in the “Open” and “Closed” KPIs as a legend for the chart and apply additional formatting and alignment to finalize the report"],
             "Both colors are set once and shared by the KPI tiles and the chart, so the tiles double as the legend. Light gridlines, a labeled peak and no extra borders finish it.",
             code_panel(lines(setup, "OPEN, CLOSED =") + "\n\n# KPI tiles\n" + lines(kpi, 'tiles = [("Total"', '("Closed", counts')
                        + "\n\n# Chart\n" + baseline, "Where the colors are shared")),
    ]
    answer = full(cell('print("Answer:"')) + full(cell("received_in_july ="))
    return "".join(one), "".join(two), "".join(three), answer


# ---------------------------------------------------------------- data
def preview(df, rows=10):
    """The first rows of the workbook, every column, as an HTML table."""
    head = df.head(rows)
    longest = {c: head[c].astype(str).str.len().max() for c in head}
    size = {c: ' class="long xl"' if n > 60 else ' class="long"' if n > 30 else "" for c, n in longest.items()}

    def show(column, value):
        if pd.isna(value):
            return '<td class="blank">blank</td>'
        text = f"{value:%Y-%m-%d}" if isinstance(value, pd.Timestamp) else html.escape(str(value))
        if column == df.columns[0]:
            return f'<th scope="row">{text}</th>'
        return f'<td{size[column]}>{text}</td>'

    top = "".join(f'<th scope="col">{html.escape(c)}</th>' for c in df.columns)
    body = "".join("<tr>" + "".join(show(c, r[c]) for c in df.columns) + "</tr>" for _, r in head.iterrows())
    return f"<table><thead><tr>{top}</tr></thead><tbody>{body}</tbody></table>"


def page_data():
    df = pd.read_excel(HERE / "Consumer_Complaints.xlsx")
    is_open = df["Company response to consumer"].eq("In progress")
    received = df["Date received"]
    month = (received - pd.to_timedelta(received.dt.day_of_week, unit="D")).dt.to_period("M")
    months = pd.period_range(month.min(), month.max(), freq="M")
    assert set(df["Company response to consumer"]) == set(RESPONSES)
    by_response = pd.crosstab(month, df["Company response to consumer"]).reindex(months, fill_value=0)
    days = pd.date_range("2023-06-26", "2023-08-06")
    by_day = pd.DataFrame({"open": received[is_open].value_counts(), "closed": received[~is_open].value_counts()}).reindex(days).fillna(0).astype(int)
    data = {"weeks": [[f"{w:%Y-%m-%d}", int(r.Open), int(r.Closed)] for w, r in WEEKLY.iterrows()],
            "days": by_day.to_numpy().tolist(),
            "responses": [{"name": n, "short": s, "counts": by_response[n].tolist()} for n, s in RESPONSES.items()]}

    first_open = received[is_open].min()
    recent = WEEKLY[WEEKLY.index >= first_open - pd.Timedelta(days=6)]
    wait = (received.max() - first_open).days
    findings = [(f"{WEEKLY['Total'].max() / WEEKLY['Total'].median():.0f}×", f"The week of July 10, 2023 was the busiest, at four times the median week of {WEEKLY['Total'].median():.0f}."),
                (f"{recent['Open'].sum() / recent['Total'].sum():.0%}", "of complaints from the week of June 26, 2023 onward were still open. Before that week, none were."),
                (f"{wait} days", "is how long the oldest open complaints had waited when the data ends. They are the ones to clear first.")]
    july = WEEKLY.loc["2023-07", "Total"]
    assert july.sum() == 2007
    return {
        "data": json.dumps(data, separators=(",", ":")).replace("<", "\\u003c"),
        "preview": preview(df),
        "findings": "".join(f"<li><b>{v}</b>{t}</li>" for v, t in findings),
        "sumup": "".join(f'<div><b>{v}</b><i style="--h:{v / july.max():.3f};--n:{i}"></i>{d:%b} {d.day}</div>' for i, (d, v) in enumerate(july.items())),
    }


def build():
    one, two, three, answer = tasks()
    values = page_data() | {
        "css": (SRC / "style.css").read_text(), "js": (SRC / "app.js").read_text(),
        "photo": file_uri("photo.jpg", "jpeg"), "python": file_uri("python.png", "png"), "logo": file_uri("logo.png", "png"),
        "nav": "".join(f'<li><a href="#{i}">{t}</a></li>' for i, t in NAV),
        "down": DOWN, "post": POST, "dataset_url": DATASET_URL,
        "tasks1": one, "tasks2": two, "tasks3": three, "answer": answer,
    }
    page = re.sub(r"\{\{(\w+)\}\}", lambda m: values[m[1]], (SRC / "template.html").read_text())
    (HERE / "index.html").write_text(page, encoding="utf-8")
    print(f"Wrote index.html ({len(page) / 1e3:,.0f} KB)")


if __name__ == "__main__":
    build()
