-- The list of reasons people can pick
CREATE TABLE dbo.reason (
    Reason     varchar(30) NOT NULL PRIMARY KEY,
    SortOrder  int         NOT NULL
);
INSERT INTO dbo.reason (Reason, SortOrder) VALUES
    ('Weather', 1), ('Staffing', 2), ('Equipment', 3),
    ('Stock-out', 4), ('Competition', 5), ('Target too high', 6);

-- One row for every reason somebody saves
CREATE TABLE dbo.miss_reason (
    ReasonID   int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    CafeID     varchar(10)   NOT NULL,
    MissDate   date          NOT NULL,
    Reason     varchar(30)   NOT NULL REFERENCES dbo.reason (Reason),
    Comment    nvarchar(500) NULL,
    EnteredBy  nvarchar(200) NOT NULL,
    EnteredAt  datetime2(0)  NOT NULL DEFAULT SYSUTCDATETIME()
);
