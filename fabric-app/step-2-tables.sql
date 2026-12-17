-- 1. The database writes down who saved, when the app sends no name (step-3-schema.ts stops the app from sending one)
ALTER TABLE dbo.miss_reason ADD DEFAULT SUSER_SNAME() FOR EnteredBy;

-- 2. Leadership: the people who see every café
CREATE TABLE dbo.leader (Email nvarchar(200) NOT NULL PRIMARY KEY);

-- 3. One row for every decision leadership makes
CREATE TABLE dbo.reason_review (
    ReviewID    int IDENTITY(1,1) NOT NULL PRIMARY KEY,
    ReasonID    int           NOT NULL REFERENCES dbo.miss_reason (ReasonID),
    Decision    varchar(12)   NOT NULL CHECK (Decision IN ('Accepted', 'Challenged')),
    Note        nvarchar(300) NULL,
    ReviewedBy  nvarchar(200) NOT NULL DEFAULT SUSER_SNAME(),
    ReviewedAt  datetime2(0)  NOT NULL DEFAULT SYSUTCDATETIME()
);
