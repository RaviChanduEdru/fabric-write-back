-- Run these one at a time, as a store manager and not as a leader (see step-6-switch-role.sql)

-- 1. A reason for a café that isn't yours. Expected: refused, with the name only_your_own_cafe. KV02 is Whitefield; pick one you don't manage.
INSERT dbo.miss_reason (CafeID, MissDate, Reason) VALUES ('KV02', '2026-12-05', 'Weather');

-- 2. Accept your own reason. Put one of your own ReasonIDs in place of 2. Expected: refused. With the access from permissions.sql, the message
-- says that the INSERT permission was denied. If the person can add rows there, it gives the name only_leadership_decides.
INSERT dbo.reason_review (ReasonID, Decision) VALUES (2, 'Accepted');

-- 3. Read the table. Expected: only your own café. Make sure that the table has a reason from another café first, or this proves nothing.
SELECT ReasonID, CafeID, MissDate, Reason, Comment FROM dbo.miss_reason ORDER BY ReasonID;
