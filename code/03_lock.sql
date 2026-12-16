-- Who manages which café? SUSER_SNAME() is the person signed in right now.
CREATE TABLE dbo.cafe_manager (
    Email   nvarchar(200) NOT NULL,
    CafeID  varchar(10)   NOT NULL,
    PRIMARY KEY (Email, CafeID)
);
INSERT INTO dbo.cafe_manager (Email, CafeID) VALUES (SUSER_SNAME(), 'KV07');
