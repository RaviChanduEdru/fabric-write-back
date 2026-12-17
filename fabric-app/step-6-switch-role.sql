-- With one account you can play both roles. Run one line, then reload the page.

-- Make me a leader
INSERT dbo.leader (Email) VALUES (SUSER_SNAME());

-- Back to store manager
DELETE dbo.leader WHERE Email = SUSER_SNAME();
