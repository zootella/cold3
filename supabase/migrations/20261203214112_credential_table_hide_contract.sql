-- Contract phase of removing the hide column from credential_table, the last table that had it. The
-- deploy has landed: nothing deployed reads the column, sets it, or sends it on an insert, so dropping
-- it can't break a request whichever side of the push it lands on. The scaffolding default goes with
-- the column, and so does every index that named it, credential1 through credential4, credential13,
-- and credential15, which Postgres drops as dependents; their successors from the expansion push,
-- credential16 through credential20, already serve every read, and the unique indexes credential21
-- through credential24 never named the column and stay. After this, no table has a hide column, every
-- table's margins are row_tag and row_tick, a row is edited when its data changes and deleted when its
-- absence is the truth, and ledger_table alone is the history.
ALTER TABLE credential_table DROP COLUMN hide;
