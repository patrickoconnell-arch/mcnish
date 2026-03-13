# McNish Water — NetSuite Demo Implementation Project

## Project Overview
Building a NetSuite demo environment for McNish Water, an Engineer-to-Order (ETO) manufacturer of custom water treatment machines. The demo showcases ASC 606 revenue recognition, project accounting, and manufacturing workflows using a $1.25M AquaClear Municipal Utilities contract (500 GPM Reverse Osmosis System).

## Key Files

### Documentation
- `mcnish_rev_rec.md` — Original business requirements (ETO context, ASC 606 analysis, project accounting needs, example scenario)
- `standards.md` — NetSuite SuiteCloud development standards (SuiteScript 2.x patterns, SDF, naming conventions)
- `McNish_Water_NetSuite_Demo_Implementation_Plan.md` — Main deliverable (~1600 lines). Comprehensive 11-phase configuration guide with demo walkthrough script.
- `McNish_Water_NetSuite_Demo_Implementation_Plan.docx` — Word doc version of the plan
- `McNish_WIP_Cost_Recognition_Implementation_Plan.md` — WIP-based cost recognition engine plan (Approach C). Replaces Phase 8-9 of the main plan with full WIP flow. Includes Suitelet specs, custom record/list definitions, GL entry references, and demo walkthrough script.
- `McNish_Water_Demo_Setup_Instructions.docx` — Simplified setup guide with high-level process flow and step-by-step instructions

### SDF Project (ready to deploy)
- `mcnish-sdf/` — SuiteCloud Development Framework project
  - `src/FileCabinet/SuiteScripts/McNish/mcnish_demo_loader.js` — Scheduled Script that creates ~65 demo records. Now posts costs to WIP sub-accounts (1401-1405) and creates Labor Applied JEs (Phase N).
  - `src/FileCabinet/SuiteScripts/McNish/mcnish_wip_engine.js` — Suitelet: WIP Cost Recognition Engine. Interactive % complete calculator with JE preview, cost recognition posting, and audit log.
  - `src/Objects/customscript_mcnish_demo_loader.xml` — Demo loader script + deployment
  - `src/Objects/customscript_mcnish_wip_engine.xml` — WIP engine Suitelet + deployment
  - `src/Objects/customrecord_mcnish_wip_recog_log.xml` — Custom record: WIP Cost Recognition Log (17 fields, audit trail)
  - `src/FileCabinet/SuiteScripts/McNish/mcnish_pct_complete_calc.js` — Suitelet: Project % Complete Calculator. Queries posting transactions (Bill, Bill Credit, Assembly Build, Expense Report, Journal) to derive cost-to-date, calculates % complete (CTD/EAC), and writes the result to the project's percentcompleteoverride sublist.
  - `src/FileCabinet/SuiteScripts/McNish/mcnish_pct_complete_calc_cs.js` — Client script for % Complete Calculator (Recalculate/Back buttons)
  - `src/Objects/customscript_mcnish_pct_calc.xml` — % Complete Calculator Suitelet + deployment
  - `src/Objects/customlist_mcnish_recog_pattern.xml` — Custom list: Recognition Pattern (Over-Time / Point-in-Time / Ratable)
  - `src/manifest.xml`, `src/deploy.xml` — SDF project config
  - Deploy with: `cd mcnish-sdf && npm install && npx suitecloud account:setup && npx suitecloud project:deploy`

### Legacy (can be ignored)
- `suitescript/` — Standalone versions of the script + README before SDF packaging

## Resolved Business Decisions (All 14)
1. All fixed-price contracts
2. Installation is a distinct performance obligation (5-element ARM model)
3. SSP method: Expected cost plus margin
4. EAC updates: Monthly
5. Labor rates: Standard cost (loaded rates including burden)
6. Single entity (no OneWorld)
7. No retainage
8. 1-year standard assurance warranty + optional extended service warranty
9. No liquidated damages
10. Current system: Spreadsheets (clean start, no migration)
11. Change orders: Formal CO, cumulative catch-up treatment in ARM
12. Overhead: Burden rate baked into employee cost rates
13. Spare parts: Standardized kits (Kit item type)
14. Manufacturing: In-house with routings (work centers, 6-operation routing)

## Architecture Highlights (WIP Flow — Approach C)
- **Cost side:** ALL project costs flow through WIP sub-accounts (1401-1405) on the balance sheet during the month. At month-end, the WIP Recognition Engine Suitelet calculates % complete, previews the cost recognition JE, and posts costs from WIP to COGS (5100-5500) on user approval.
- **Revenue side:** Service Items on SO → ARM Revenue Arrangement (5 elements) → Revenue Plans. ARM reads % complete from the project record (written by the Suitelet).
- **Bridge:** The Suitelet queries WIP balances via two search paths: (1) project-coded transactions (vendor bills, JEs, expense reports) and (2) work order transactions linked to the project (WO Issue, WO Completion). This ensures both direct costs and manufacturing costs are captured.
- **Billing:** Decoupled from revenue. 5 milestones (20/30/30/15/5%) post to Deferred Revenue.
- **Audit trail:** Custom record `customrecord_mcnish_wip_recog_log` stores period-by-period calculation details.

### WIP Sub-Account Structure
- 1401 WIP - Direct Labor (85% of burdened rate)
- 1402 WIP - Materials (also used by WO Issue via assembly item WIP account)
- 1403 WIP - Subcontractor
- 1404 WIP - Overhead / Burden (15% of burdened rate)
- 1405 WIP - Travel & Expense
- 2100 Accrued Project Labor (credit side of Labor Applied JEs)

## What the Script Automates vs. Manual Steps
**Demo loader creates:** GL accounts + WIP sub-accounts, items (service/inventory/kit/assembly with BOM and WIP account), vendors, customer, employees, project + 7 tasks, sales order (5 lines), work order, time entries, vendor bills → WIP accounts, expense reports → WIP, supplemental JEs → WIP, Labor Applied JEs (Phase N)

**WIP Engine Suitelet does:** Queries WIP balances, calculates % complete, previews cost recognition JE, writes % complete to project, creates cost recognition JE (WIP → COGS), creates audit log record. Supports over-time (cost-to-cost) and point-in-time recognition patterns.

**% Complete Calculator Suitelet does:** Queries posting transactions (Bill, Bill Credit, Assembly Build, Expense Report, Journal) filtered by project to derive cost-to-date. Pulls EAC from project budget fields (custentity_c2c_cost_budget_labor + custentity_c2c_cost_budget_nonlabor). Calculates % complete (CTD/EAC). Allows EAC override and recalculation. Writes % complete to the project's percentcompleteoverride sublist for the selected accounting period.

**Must be done manually:** Feature enablement, ARM preferences, 5 rev rec rules, 5 fair value formulas, 5 element mappings, 4 work centers, 1 manufacturing routing, billing schedule on SO, warranty dates on revenue element, run WIP Recognition Engine monthly, run % Complete Calculator monthly, run ARM Process Revenue Plans monthly

## Demo Scenario Numbers
- Contract: $1,250,000 total, 5 performance obligations
- Equipment Build: $1,033,465 allocated (over-time, cost-to-cost)
- Installation: $76,772 (point-in-time)
- Training: $24,606 (point-in-time)
- Warranty: $73,819 (ratable over 24 months)
- Spare Parts: $41,338 (point-in-time)
- EAC: $875K → $890K (June overrun) → $880K (August favorable)
- Monthly cost targets: Apr $65K, May $160K, Jun $300K, Jul $480K, Aug $640K, Sep $770K

## Preferences
- Ask clarifying questions one at a time
- Provide reasoning for configuration decisions
- Avoid customization/scripting unless absolutely required
- When updating the .md plan, also regenerate the .docx
