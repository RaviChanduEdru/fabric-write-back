# Write-back in Power BI: code and sample data

The files used in the video "How to do write-back in Power BI". The company, Kaapivara Café, and all the data are made up.

## Sample data (folder `data`)
The video starts with a report and a semantic model that already have these four tables:

| File | What it holds |
|---|---|
| `cafe.csv` | 10 cafés |
| `dim_date.csv` | one row for each day |
| `daily_sales.csv` | sales for each café and day |
| `daily_target.csv` | the sales target for each café and day |

You can also use your own report. Just change the table and column names in the code.

## Code (folder `code`), in the order of the video

| File | Where it goes | Change this |
|---|---|---|
| `01_tables.sql` | New Query in your SQL database | |
| `02_save_reason.py` | your user data functions item | `YOUR_ALIAS` |
| `05_measures.dax` | two new measures in the semantic model, one at a time | |
| `03_lock.sql` | New Query in your SQL database | `KV07`, the café you manage |
| `04_save_reason_locked.py` | replaces the code from file 02 | `YOUR_ALIAS` |
| `06_role_filter.dax` | the role filter on the cafe table | |
| `07_live_table.py` | one cell in a Fabric notebook, in the same workspace | the three names at the top |

Run file 07 last. It needs the capacity setting XMLA Endpoint on Read Write, and a one-time sign-in under the model's data source credentials.
