"""Consumer Complaints Tracking: the Python (Dash) version of the dashboard.

Run:   .venv/bin/python complaints_dashboard.py
Open:  http://127.0.0.1:8051
"""
from pathlib import Path

import pandas as pd
import plotly.graph_objects as go
from dash import Dash, Input, Output, ctx, dcc, html

HERE = Path(__file__).resolve().parent
OPEN, CLOSED = "#f47230", "#257de0"
INK, INK2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif'


# ---------------------------------------------------------------- data
def load_weekly():
    """One row per week start (Monday) with its Open, Closed and Total complaints."""
    df = pd.read_excel(HERE / "Consumer_Complaints.xlsx",
                       usecols=["Complaint ID", "Date received", "Company response to consumer"])
    in_progress = df["Company response to consumer"].eq("In progress")
    df["Status"] = in_progress.map({True: "Open", False: "Closed"})
    received = df["Date received"]
    df["Week start"] = received - pd.to_timedelta(received.dt.day_of_week, unit="D")
    weekly = df.pivot_table(index="Week start", columns="Status", values="Complaint ID",
                            aggfunc="count", fill_value=0)[["Open", "Closed"]]
    weekly["Total"] = weekly.sum(axis=1)
    return weekly


WEEKLY = load_weekly()
MONTHS = pd.period_range(WEEKLY.index.min(), WEEKLY.index.max(), freq="M")
LAST = len(MONTHS) - 1

# Name -> first and last month, as positions in MONTHS
PRESETS = {
    "All dates": [0, LAST],
    "Last 12 months": [LAST - 11, LAST],
    "2023": [MONTHS.get_loc("2023-01"), LAST],
    "July 2023": [MONTHS.get_loc("2023-07")] * 2,
}


def select(first, last):
    """Weeks whose start date falls in the chosen months."""
    month = WEEKLY.index.to_period("M")
    return WEEKLY[(month >= MONTHS[first]) & (month <= MONTHS[last])]


def period_text(first, last):
    names = [MONTHS[i].strftime("%b %Y") for i in (first, last)]
    return names[0] if first == last else " – ".join(names)


# ---------------------------------------------------------------- chart
def weekly_chart(weeks):
    span = 7 * len(weeks)
    day = 24 * 3600 * 1000
    # At most about 24px on a full-width page. Past three years the gaps are under a pixel
    # and render unevenly, so the columns touch instead.
    width = (7 if len(weeks) > 156 else min(5.6, 24 / 1100 * span)) * day
    gap = 1 if len(weeks) <= 60 else 0
    fig = go.Figure()
    # Traces stack in order, so Open comes first to sit on the baseline
    for status, color in (("Open", OPEN), ("Closed", CLOSED)):
        fig.add_bar(x=weeks.index, y=weeks[status], name=status, width=width, marker_color=color,
                    marker_line=dict(color="#ffffff", width=gap),
                    hovertemplate="<b>%{y:,}</b> " + status + "<extra></extra>")
    fig.add_scatter(x=weeks.index, y=weeks["Total"], mode="markers", marker_opacity=0,
                    hovertemplate="<b>%{y:,}</b> Total<extra></extra>")
    peak = weeks["Total"].idxmax()
    fig.add_annotation(x=peak, y=weeks.loc[peak, "Total"], text=f"{weeks.loc[peak, 'Total']:,}",
                       showarrow=False, yshift=10, font=dict(size=13, color=INK))
    fig.update_layout(barmode="stack", showlegend=False, hovermode="x unified", height=400,
                      margin=dict(l=44, r=8, t=24, b=36), font=dict(family=FONT, size=12, color=INK2),
                      plot_bgcolor="#ffffff", paper_bgcolor="#ffffff",
                      hoverlabel=dict(bgcolor="#ffffff", bordercolor=AXIS, font=dict(color=INK, size=13)))
    pad = pd.Timedelta(days=3.5)
    fig.update_xaxes(range=[weeks.index.min() - pad, weeks.index.max() + pad], showgrid=False,
                     linecolor=AXIS, showspikes=False, hoverformat="Week of %b %-d, %Y", fixedrange=True)
    if len(weeks) <= 10:
        fig.update_xaxes(tickvals=weeks.index, tickformat="%b %-d")
    fig.update_yaxes(gridcolor=GRID, zeroline=False, tickformat=",", nticks=6,
                     range=[0, weeks["Total"].max() * 1.1], fixedrange=True)
    return fig


def weekly_table(weeks):
    head = html.Tr([html.Th(c, scope="col") for c in ("Year", "Month", "Day", "Open", "Closed", "Total")])
    rows = [html.Tr([html.Td(d.year), html.Td(d.strftime("%b")), html.Td(d.day),
                     *[html.Td(f"{v:,}") for v in (r.Open, r.Closed, r.Total)]])
            for d, r in zip(weeks.index, weeks.itertuples())]
    return html.Table([html.Thead(head), html.Tbody(rows)])


# ---------------------------------------------------------------- page
def kpi(name):
    return html.Div(className=f"kpi {name.lower()}",
                    children=[html.Span(name, className="kpi-label"), html.Span(id=f"kpi-{name}", className="kpi-value")])


app = Dash(__name__, title="Consumer Complaints Tracking")
app.layout = html.Main(className="page", children=[
    html.H1("Consumer Complaints Tracking"),
    html.Section(className="timeline", children=[
        html.Div(className="timeline-head", children=[
            html.Div([html.Span("Week start", className="timeline-label"), html.Strong(id="period")]),
            html.Div(className="presets", children=[html.Button(name, id=f"preset-{i}") for i, name in enumerate(PRESETS)]),
        ]),
        dcc.RangeSlider(id="months", min=0, max=LAST, step=1, value=[0, LAST], allow_direct_input=False,
                        marks={i: str(m.year) for i, m in enumerate(MONTHS) if m.month == 1}),
    ]),
    html.Section(className="kpis", children=[
        html.H2("Complaints:"), kpi("Total"), kpi("Open"), kpi("Closed")]),
    html.Section(className="card", children=[
        html.H2("Complaints by week"),
        html.P("Weeks start on Monday. Column colors match the Open and Closed totals above.", className="note"),
        dcc.Graph(id="chart", config={"displayModeBar": False, "responsive": True},
                  style={"height": 400}),
        html.Details([html.Summary("Show the weekly table"), html.Div(id="table", className="table-wrap")]),
    ]),
    html.P("Open means the company response is “In progress”; every other response is Closed. "
           "The data ends on Monday, Aug 28, 2023, so the last week holds a single day.", className="note"),
])


@app.callback(Output("months", "value"), [Input(f"preset-{i}", "n_clicks") for i in range(len(PRESETS))],
              prevent_initial_call=True)
def use_preset(*_):
    return list(PRESETS.values())[int(ctx.triggered_id.split("-")[1])]


@app.callback(Output("period", "children"), Output("kpi-Total", "children"), Output("kpi-Open", "children"),
              Output("kpi-Closed", "children"), Output("chart", "figure"), Output("table", "children"),
              *[Output(f"preset-{i}", "className") for i in range(len(PRESETS))],
              Input("months", "value"))
def refresh(months):
    weeks = select(*months)
    totals = weeks.sum()
    chosen = ["on" if months == value else "" for value in PRESETS.values()]
    return (period_text(*months), *[f"{totals[c]:,}" for c in ("Total", "Open", "Closed")],
            weekly_chart(weeks), weekly_table(weeks), *chosen)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8051, debug=False)
