-- One block per person. Use the sign-in name exactly as the database sees it (that person runs SELECT SUSER_SNAME())
-- First share the database with them (Read). These lines then say which tables they can use.

-- Everyone who uses the app: read
GRANT SELECT ON dbo.reason        TO [person@yourcompany.com];
GRANT SELECT ON dbo.miss_reason   TO [person@yourcompany.com];
GRANT SELECT ON dbo.reason_review TO [person@yourcompany.com];
GRANT SELECT ON dbo.cafe_manager  TO [person@yourcompany.com];
GRANT SELECT ON dbo.leader        TO [person@yourcompany.com];

-- Store managers: save a reason
GRANT INSERT ON dbo.miss_reason   TO [person@yourcompany.com];

-- Leadership: save a decision
GRANT INSERT ON dbo.reason_review TO [person@yourcompany.com];
