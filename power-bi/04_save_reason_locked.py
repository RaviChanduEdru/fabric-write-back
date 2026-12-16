import datetime
import fabric.functions as fn

udf = fn.UserDataFunctions()


@udf.connection(argName="sqlDB", alias="YOUR_ALIAS")
@udf.context(argName="ctx")
@udf.function()
def save_reason(sqlDB: fn.FabricSqlConnection, ctx: fn.UserDataFunctionContext,
                cafeId: str, missDate: str, reason: str, comment: str = "") -> str:
    # 1. Check the inputs
    if not cafeId:
        raise fn.UserThrownError("Select one café first.")
    if not reason:
        raise fn.UserThrownError("Pick a reason first.")
    try:
        day = datetime.date.fromisoformat(missDate)
    except (TypeError, ValueError):
        raise fn.UserThrownError("Select one day first.")
    if len(comment) > 500:
        raise fn.UserThrownError("Keep the comment under 500 characters.")

    # 2. Who pressed the button?
    user = ctx.executing_user["PreferredUsername"]

    # 3. Save one row
    connection = sqlDB.connect()
    cursor = connection.cursor()
    cursor.execute("SELECT 1 FROM dbo.cafe_manager WHERE Email = ? AND CafeID = ?", (user, cafeId))
    if cursor.fetchone() is None:
        connection.close()
        raise fn.UserThrownError("You can only explain days for your own café.")
    cursor.execute(
        "INSERT INTO dbo.miss_reason (CafeID, MissDate, Reason, Comment, EnteredBy) VALUES (?, ?, ?, ?, ?)",
        (cafeId, day, reason, comment, user))
    connection.commit()
    connection.close()

    # 4. Tell the person it worked
    return f"Saved: {cafeId}, {day:%d %b}, {reason}."
