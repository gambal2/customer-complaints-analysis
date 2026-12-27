# Customer Complaints Analysis

I turned 62,516 complaints about Bank of America into a report that separates open cases from closed ones, week by week. Only 2.4% are still open, and every one of those arrived in the last ten weeks of the data.

[View the project page](https://gambal2.github.io/customer-complaints-analysis/) or open the [interactive dashboard](https://gambal2.github.io/customer-complaints-analysis/complaints_dashboard.html).

![Customer Complaints Analysis](Customer_Complaints_Analysis_Thumbnail.png)

## The project

For this guided project I played a Business Intelligence Developer in the bank's Compliance department. The team gets consumer complaints from the Consumer Financial Protection Bureau (CFPB) and needs to know what's still open before anything becomes overdue.

The data runs from May 2017 to August 2023, one row per complaint. The brief is written for an Excel report with a pivot table and a timeline. I did it in Python instead, with pandas for the calculations and matplotlib for the charts.

A normal week brings in about 178 complaints. The week of July 10, 2023 brought 714, four times that. The data doesn't say what happened, but the effect is easy to see: 1,064 of the 2,007 complaints from the July weeks were still open when the data ends.

The oldest open ones had been waiting 63 days by then. If I were on that team, I'd start with those.

I also built the report as an interactive dashboard, in both HTML and Python, where you drag a timeline and the totals and chart follow.

**Tools:** Python, pandas, matplotlib, Plotly, Dash, HTML, CSS, JavaScript

## Objectives, tasks and how I solved them

### Objective 1: Create calculated columns

**Create a Status column that flags complaints as "Open" or "Closed" based on the values in the Company Response to Consumer column**<br>
There are five possible responses. "In progress" means the complaint is open and the other four are different ways of closing it. I ran a cross-tab afterward to check that every response landed on the right side.

**Create a Week start column with the date for the corresponding Monday of each Date received**<br>
pandas numbers the days from 0 for Monday, so subtracting that number from the date always gets you back to Monday. I tested it on the example in the brief: January 4, 2023 becomes January 2.

**Extract the Year, Month, and Day of the Week start column**<br>
These come from Week start and not from Date received. Otherwise a week that crosses two months would split in half.

**Change the formula for the Month column so that it returns the text for the month name in the "mmm" format**<br>
Plain text sorts April first. I made the month an ordered category, so it reads "Jan", "Feb", "Mar" and stays in that order.

![Calendar showing July 12, 2023 mapped to Monday, July 10](screenshots/202.png)

### Objective 2: Calculate top-level KPIs

**Calculate the count of Complaint ID by Status, including the grand total**<br>
A pivot table did this, with `margins=True` for the total: 1,494 open, 61,022 closed, 62,516 altogether.

**Place the results, or KPIs, in a single row with "Complaints:" to their left**<br>
**Add a title on top ("Consumer Complaints Tracking") and apply formatting to the title & KPIs**<br>
One function handles both. It takes any slice of the data, so I could reuse the same header for every period.

**Insert a timeline with the Week start field to filter the results**<br>
Excel has a timeline control for this. My version is a small function that takes a first and last month and keeps the weeks that start between them.

![Complaint responses grouped into open and closed for July 2023](screenshots/203.png)

### Objective 3: Visualize the weekly trend

**Calculate the count of Complaint ID by Status (columns) and Year, Month, and Day (rows) and create a stacked column chart with the results to visualize the weekly trend**<br>
The pivot has 331 rows, one per week, and its total matches the row count of the file.

**Connect the chart to the Week start timeline filter**<br>
The data is filtered once, then the same rows go to the KPIs and the chart. They can't disagree.

**Place the "Open" column in the chart at the baseline to improve readability**<br>
I drew Open first and started Closed where Open ends. With a flat base you can compare the open counts from one week to the next.

**Use the colors in the "Open" and "Closed" KPIs as a legend for the chart and apply additional formatting and alignment to finalize the report**<br>
Both colors are set in one place and shared, orange for Open and blue for Closed. The KPI boxes already explain the chart, so it doesn't need its own legend.

![Weekly complaints in 2023 with open complaints at the baseline](screenshots/204.png)

### Final question: What is the total number of complaints if you filter the "Week start" column to dates in July 2023?

**2,007.** Five Mondays fall in July: 230 + 714 + 377 + 320 + 366. Filtering on Date received gives 1,743, which is the easy mistake here. Week start leaves out July 1 and 2 and brings in August 1 to 6.

### Interactive dashboard

![Interactive dashboard](screenshots/205.png)

## Files

| File | What it is |
|---|---|
| `Consumer_Complaints_Tracking.ipynb` | The full analysis, with outputs |
| `complaints_dashboard.html` | Interactive dashboard, opens in a browser |
| `complaints_dashboard.py` | The same dashboard in Python (Dash) |
| `index.html` | The project page |
| `build_html.py`, `build_showcase.py` | Scripts that build the two HTML pages |
| `Consumer_Complaints.xlsx` | The data, with a data dictionary |

## Run it

```bash
pip install -r requirements.txt
python complaints_dashboard.py
```

Then open http://127.0.0.1:8051.

## Data

Consumer complaints about Bank of America, from the [Maven Analytics dataset](https://maven-datasets.s3.amazonaws.com/Financial+Consumer+Complaints/Customer_Complaints.zip). This was a guided project.
