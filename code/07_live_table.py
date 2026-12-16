# Adds the saved reasons to the model a second time, read live from the SQL database.
# Paste this into one cell of a Fabric notebook, in the same workspace, and run it once.
# Do this last: afterwards the model page no longer lets you add tables from the OneLake catalog.
# It needs the capacity setting "XMLA Endpoint" on Read Write.
# After the first run: model settings > Data source credentials > sign in once.
import sempy.fabric as fabric

MODEL = "Kaapivara Sales"       # your semantic model
DATABASE = "cafe_writeback"     # your SQL database
TABLE = "miss_reason_live"      # the new table

# 1. Find the database
url = f"/v1/workspaces/{fabric.get_workspace_id()}/sqlDatabases"
databases = fabric.FabricRestClient().get(url).json()["value"]
db = next(d for d in databases if d["displayName"] == DATABASE)["properties"]
server = db["serverFqdn"].split(",")[0]

# 2. Open the model so we can change it
tom = fabric.create_tom_server(dataset=MODEL, readonly=False)
import Microsoft.AnalysisServices.Tabular as TOM
model = tom.Databases.GetByName(MODEL).Model

# 3. Add the table. DirectQuery means: ask the database every time
table = TOM.Table()
table.Name = TABLE
columns = {"ReasonID": "Int64", "CafeID": "String", "MissDate": "DateTime", "Reason": "String",
           "Comment": "String", "EnteredBy": "String", "EnteredAt": "DateTime"}
for name, kind in columns.items():
    column = TOM.DataColumn()
    column.Name = name
    column.SourceColumn = name
    column.DataType = getattr(TOM.DataType, kind)
    column.SummarizeBy = getattr(TOM.AggregateFunction, "None")
    table.Columns.Add(column)
table.Columns["MissDate"].FormatString = "d mmm yyyy"

source = TOM.MPartitionSource()
source.Expression = f'''let
    Source = Sql.Database("{server}", "{db["databaseName"]}"),
    Rows = Source{{[Schema="dbo", Item="miss_reason"]}}[Data]
in
    Rows'''
partition = TOM.Partition()
partition.Name = TABLE
partition.Mode = TOM.ModeType.DirectQuery
partition.Source = source
table.Partitions.Add(partition)
model.Tables.Add(table)

# 4. Link it to the cafe and the date, like the first table
for column, other, key in [("CafeID", "cafe", "CafeID"), ("MissDate", "dim_date", "Date")]:
    link = TOM.SingleColumnRelationship()
    link.Name = f"{TABLE}_{other}"
    link.FromColumn = table.Columns[column]
    link.ToColumn = model.Tables[other].Columns[key]
    model.Relationships.Add(link)

model.SaveChanges()
print(TABLE, "is in the model")
