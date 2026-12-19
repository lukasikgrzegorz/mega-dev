# Shared date parser reads day-first dates as month-first

**Coverage:** 379 unique reports merged into #4471 across 11 tenants.

The shared parser treats numeric dates as month-first regardless of the tenant's locale. For a day-first tenant, entering `07/04/2026` for 7 April can put the booking on 4 July. Examples include R-41200 and R-41201.

Use the tenant's date order when parsing numeric dates. Verify that `07/04/2026` becomes 7 April for a day-first tenant and July 4 for a month-first tenant.

Five reports the desk read as one-day moves are included in this count by the export's classification. Check those reports individually before closing them.
