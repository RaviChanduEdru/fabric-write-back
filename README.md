# Write-back in Microsoft Fabric: code and sample data

The files used in my write-back videos. Both videos save to the same kind of table in a SQL database in Fabric, in two different ways. The company, Kaapivara Café, and all the data are made up.

| Folder | What it is for |
|---|---|
| `data` | the sample data, shared by both videos |
| `power-bi` | [Video 1](https://youtu.be/qXi3QY_Im9I): write-back from a Power BI report, with a button |
| `fabric-app` | Video 2: write-back with a Fabric App. The files will be added with that video. |

## Sample data (folder `data`)
Video 1 starts with a report and a semantic model that already have these four tables:

| File | What it holds |
|---|---|
| `cafe.csv` | 10 cafés |
| `dim_date.csv` | one row for each day |
| `daily_sales.csv` | sales for each café and day |
| `daily_target.csv` | the sales target for each café and day |

You can also use your own report. Just change the table and column names in the code.

## Video 1: Power BI (folder `power-bi`), in the order of the video

Watch the full setup: **[How to do write-back in Power BI: full setup](https://youtu.be/qXi3QY_Im9I)** (21 minutes)

[![Watch the video: write back in Power BI](https://img.youtube.com/vi/qXi3QY_Im9I/hqdefault.jpg)](https://youtu.be/qXi3QY_Im9I)

| File | Where it goes | Change this |
|---|---|---|
| `01_tables.sql` | New Query in your SQL database | |
| `02_save_reason.py` | your user data functions item | `YOUR_ALIAS` |
| `05_measures.dax` | two new measures in the semantic model, one at a time | |
| `03_lock.sql` | New Query in your SQL database | `KV07`, the café you manage |
| `04_save_reason_locked.py` | replaces the code from file 02 | `YOUR_ALIAS` |
| `06_role_filter.dax` | the role filter on the **cafe_manager** table (changed after the video, see below) | |
| `07_live_table.py` | one cell in a Fabric notebook, in the same workspace | the three names at the top |

### The role filter changed on 17 December 2026

In the video, the filter is on the `cafe` table and uses `CALCULATETABLE`. That filter works until you add the live table from file 07. After that, people in the role get an error instead of numbers. Microsoft's page on [CALCULATETABLE](https://learn.microsoft.com/dax/calculatetable-function-dax) says it isn't supported in DirectQuery mode in row-level security rules. As the owner you don't see the error, because the role doesn't apply to you.

Set it up like this instead:

1. In **Manage security roles**, remove the filter from the `cafe` table and save.
2. Create a relationship from `cafe_manager[CafeID]` to `cafe[CafeID]`: many to one, cross-filter direction **Both**, and tick **Apply security filter in both directions**.
3. Put the filter from file 06 on the `cafe_manager` table and save.
4. Refresh the semantic model.

I tested this with a second account and with the live table in the model. The store manager saw only their own café, and the owner still saw all ten. My model is Direct Lake, and its connections to OneLake use a fixed identity with single sign-on off, so the store manager doesn't need access to the data in OneLake.

### The live table

Run file 07 last. It needs the capacity setting XMLA Endpoint on Read Write, and a one-time sign-in under the model's data source credentials.

To keep the code easy to read, files 02, 03, 04 and 06 use the person's sign-in name. A sign-in name can change, so for real work match people on their account ID instead.

Microsoft's page on this: [Understand translytical task flows](https://learn.microsoft.com/power-bi/create-reports/translytical-task-flow-overview)
