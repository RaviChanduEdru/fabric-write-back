# Write-back in Microsoft Fabric: code and sample data

The files used in my write-back videos. Both videos save to the same kind of table in a SQL database in Fabric, in two different ways. The company, Kaapivara Café, and all the data are made up.

| Folder | What it is for |
|---|---|
| `data` | the sample data, shared by both videos |
| `power-bi` | [Video 1](https://youtu.be/qXi3QY_Im9I): write-back from a Power BI report, with a button |
| `fabric-app` | [Video 2](https://youtu.be/gC2kTFMFHDY): write-back with a Fabric App, where a store manager saves a reason and a leader can ask back |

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

## Video 2: Fabric App (folder `fabric-app`), in the order of the video

Watch the full setup: **[How to do write-back with a Fabric App: full setup](https://youtu.be/gC2kTFMFHDY)** (27 minutes)

[![Watch the video: write back with a Fabric App](https://img.youtube.com/vi/gC2kTFMFHDY/hqdefault.jpg)](https://youtu.be/gC2kTFMFHDY)

Every file has the number of its step. The `.sql` files go into the database, and the `.ts` and `.tsx` files go into the project.

**Before you start:** you need the `reason`, `miss_reason` and `cafe_manager` tables from video 1. If you didn't build video 1, run `power-bi/01_tables.sql` and `power-bi/03_lock.sql` in a SQL database in Fabric first. You also need a semantic model with the `cafe` and `dim_date` tables and the measure **Attainment %**, [Node.js](https://nodejs.org) on your computer, and a workspace on Fabric capacity.

The measures, if your model doesn't have them yet:

```dax
Net Sales = SUM ( daily_sales[NetSales] )
Target = SUM ( daily_target[TargetNetSales] )
Attainment % = DIVIDE ( [Net Sales], [Target] )
```

Relate `cafe` and `dim_date` to `daily_sales` and `daily_target`, on `CafeID` and `Date`.

| Step | File | Where it goes |
|---|---|---|
| all | `commands.txt` | every command in the video, in order; replace what is inside `< >` |
| 2 | `step-2-tables.sql` | New Query in your SQL database |
| 3 | `step-3-schema.ts` | replaces everything in `rayfin/connectors/cafedb/schema.ts` |
| 4 | `step-4-list.tsx` | replaces everything in `packages/frontend/src/App.tsx` |
| 5 | `step-5-save.tsx` | replaces everything in `App.tsx` again |
| 6 | `step-6-answer.tsx` | replaces everything in `App.tsx` again |
| 6 | `step-6-switch-role.sql` | lets you play both roles with one account |
| 7 | `step-7-rules.sql` | New Query in your SQL database: who can read and who can save |
| 7 | `step-7-test.sql` | three tests, one at a time, as a store manager |
| Publish | `permissions.sql` | one block for each person; replace `person@yourcompany.com` |
| Extra | `ask-ai-filter-buttons.txt` | the prompt for the filter buttons |

### Good to know

- **The sales numbers need their own rule.** Step 7 protects the reasons and the decisions in the SQL database. The numbers come from the semantic model, so use the role from video 1, with the [new role filter](#the-role-filter-changed-on-17-december-2026).
- **Each person needs access to three things:** the app, the semantic model and the tables. Don't make them a contributor in the workspace for this, because that opens the whole database.
- **The report button from video 1** can stop working for other cafés after step 7, because the rule checks the account that connects to the database. Test it with a second person.
- **Sign-in names can change.** The files use them to stay easy to read. For real work, match people on their account ID.

Microsoft's pages on this: [Fabric Apps overview](https://learn.microsoft.com/fabric/apps/overview), [Connect Fabric apps to Fabric data](https://learn.microsoft.com/fabric/apps/connectors) and [Share an app](https://learn.microsoft.com/fabric/apps/share-app)
