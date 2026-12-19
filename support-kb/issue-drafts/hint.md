# Booking v3 shows a month-first date hint to day-first tenants

**Coverage:** 33 unique reports merged into #4471 across 3 tenants.

Booking v3 displays `MM/DD/YYYY` while the form parses dates according to the tenant's day-first locale. A customer following the hint can type `04/07/2026` for 7 April and get 4 July. Examples include R-41230 and R-41241.

Derive the hint from the same locale and format as the parser. Verify that a day-first tenant sees `DD/MM/YYYY` and that following the hint produces the intended booking date. Check that the month-first hint still works for month-first tenants.
