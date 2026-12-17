-- READING. A café is yours if you manage it. Leadership gets every café.
CREATE FUNCTION dbo.my_cafe (@CafeID varchar(10))
RETURNS TABLE WITH SCHEMABINDING AS
RETURN SELECT 1 AS ok
       WHERE EXISTS (SELECT 1 FROM dbo.cafe_manager WHERE Email = SUSER_SNAME() AND CafeID = @CafeID)
          OR EXISTS (SELECT 1 FROM dbo.leader WHERE Email = SUSER_SNAME());
GO
CREATE FUNCTION dbo.my_reason (@ReasonID int)
RETURNS TABLE WITH SCHEMABINDING AS
RETURN SELECT 1 AS ok FROM dbo.miss_reason AS m CROSS APPLY dbo.my_cafe(m.CafeID) AS c WHERE m.ReasonID = @ReasonID;
GO
CREATE SECURITY POLICY dbo.only_my_cafes
    ADD FILTER PREDICATE dbo.my_cafe(CafeID) ON dbo.miss_reason,
    ADD FILTER PREDICATE dbo.my_reason(ReasonID) ON dbo.reason_review;
GO
-- SAVING. Managers explain their own café. Only leadership decides.
-- Keeping the report button from video 1? This rule checks the account that connects to the database. For the function that may not be
-- the person who pressed, so test the button with a second person.
CREATE FUNCTION dbo.i_manage (@CafeID varchar(10)) RETURNS bit AS
BEGIN
    RETURN CASE WHEN EXISTS (SELECT 1 FROM dbo.cafe_manager WHERE Email = SUSER_SNAME() AND CafeID = @CafeID) THEN 1 ELSE 0 END;
END;
GO
CREATE FUNCTION dbo.i_lead (@ReasonID int) RETURNS bit AS
BEGIN
    RETURN CASE WHEN EXISTS (SELECT 1 FROM dbo.leader WHERE Email = SUSER_SNAME()) THEN 1 ELSE 0 END;
END;
GO
ALTER TABLE dbo.miss_reason WITH NOCHECK ADD CONSTRAINT only_your_own_cafe CHECK (dbo.i_manage(CafeID) = 1);
ALTER TABLE dbo.reason_review WITH NOCHECK ADD CONSTRAINT only_leadership_decides CHECK (dbo.i_lead(ReasonID) = 1);
