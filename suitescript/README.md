# McNish Water — Demo Data Loader

## What This Script Does

A single SuiteScript 2.1 Scheduled Script that creates all demo data for the AquaClear 500 GPM RO System project. Run it once and your demo environment is populated.

**Records created (~65 total):**

| Phase | Records | Count |
|-------|---------|-------|
| A | GL Accounts (revenue, COGS, contract asset/liability, WIP) | 15 |
| B | Vendors (Membrane Supply Co, Industrial Vessel Corp, etc.) | 5 |
| C | Inventory Items (BOM components: membranes, pumps, vessels, etc.) | 6 |
| D | Service Items + Kit Item + Assembly Item (with BOM) | 6 |
| E | Customer (AquaClear Municipal Utilities) | 1 |
| F | Employees (Sarah Chen, Mike Torres) | 2 |
| G | Project + Project Tasks (7 ETO phases) | 8 |
| H | Sales Order (5 lines, $1,250,000) | 1 |
| I | Work Order (linked to assembly + project) | 1 |
| J | Time Entries (engineering + fabrication, Apr–Sep 2026) | ~8 |
| K | Vendor Bills (materials + subcontractors, Apr–Sep 2026) | ~12 |
| L | Expense Reports (site visits, travel) | ~4 |
| M | Supplemental Journal Entries (to hit monthly cost targets) | ~6 |

## Prerequisites (Manual — Do These First)

These cannot be automated via SuiteScript:

### 1. Feature Enablement (~15 min)
Enable all features listed in Phase 1 of the implementation plan:
- Projects, Project Management, Job Costing, Project Budgets, Project Profitability
- Time Tracking, Expense Reports
- Revenue Recognition, Advanced Revenue Management (ARM)
- Assemblies/Work Orders, Inventory, Manufacturing Routing, Work Centers
- Billing Schedules

### 2. Accounting Preferences (~5 min)
- Use Account Numbers: Checked
- Labor Cost from Time: Checked
- Expense Cost from Expense Reports: Checked

### 3. ARM Configuration (~30 min)
This is the most critical manual step:

**ARM Preferences** (Setup > Accounting > Revenue Management > Revenue Management Preferences):
- Revenue Arrangement Creation: From Sales Order
- Default Fair Value Source: Fair Value Formula
- Allocation Method: Relative Fair Value

**Revenue Recognition Rules** (create 5 rules):
1. Percent Complete - Cost to Cost (Equipment)
2. Point in Time - Installation Complete
3. Point in Time - Event Based (Training)
4. Ratable - Service Period (Warranty)
5. Point in Time - Delivery (Spare Parts)

**Fair Value Formulas** (create 5 formulas):
1. Equipment - Expected Cost Plus Margin ($1,050,000)
2. Installation - Expected Cost Plus Margin ($78,000)
3. Training - Observable SSP ($25,000)
4. Warranty - Observable SSP ($75,000)
5. Spare Parts - Observable SSP ($42,000)

**Element Mappings** (create 5 mappings linking items → rules → formulas)

See Phase 4 of the implementation plan for detailed instructions.

### 4. Work Centers & Routing (~10 min)
Create 4 work centers and 1 manufacturing routing per Section 4.3–4.4 of the plan. The script will attempt to link the routing to the work order, but if work centers/routings aren't set up, the work order will still be created without operations.

## Deployment Steps

### Step 1: Upload the Script File
1. In NetSuite, navigate to **Documents > Files > SuiteScripts**
2. Create a folder called **McNish** (or any name)
3. Upload `mcnish_demo_loader.js` into that folder

### Step 2: Create the Script Record
1. Navigate to **Customization > Scripting > Scripts > New**
2. Select **Scheduled** as the script type
3. Fill in:
   - **Name:** McNish Demo Data Loader
   - **ID:** `_mcnish_demo_loader`
   - **Script File:** Select the uploaded file
4. Save

### Step 3: Create a Deployment
1. On the Script record, go to the **Deployments** subtab
2. Click **New Deployment**
3. Fill in:
   - **Title:** McNish Demo Data Loader
   - **ID:** `_mcnish_demo_loader`
   - **Status:** Not Scheduled
   - **Log Level:** DEBUG (important — lets you see all the output)
   - **Execute As Role:** Administrator
4. Save

### Step 4: Run It
1. Open the deployment record
2. Click **Execute Now** (under the Actions menu or at the top of the page)
3. Wait ~1-2 minutes for execution

### Step 5: Check Results
1. On the deployment record, click the **Execution Log** subtab
2. Review the log entries:
   - **AUDIT** entries = successful record creations (with internal IDs)
   - **ERROR** entries = failures (with error messages)
   - **SUMMARY** entry = final count of all records created
   - **NEXT STEPS** entry = remaining manual steps

## After Running the Script

1. **Verify ARM Arrangement** — Navigate to Transactions > Financial > Revenue Arrangements. Confirm a Revenue Arrangement was auto-created from the Sales Order with 5 revenue elements.

2. **Set Warranty Dates** — Open the Revenue Arrangement, click into the Extended Warranty element, set Start Date to 12/01/2026 and End Date to 11/30/2028.

3. **Configure Billing Schedule** — Open the Sales Order, set up the 5 milestone billing schedule (20%/30%/30%/15%/5%).

4. **Set Project EAC** — If the script couldn't set the Estimated Cost field, open the project record and set it to $875,000.

5. **Set Percent Complete Method** — On the project record, set the percent complete calculation to Cost-Based.

6. **Process Revenue Recognition** — For each month (Apr–Sep), run Transactions > Financial > Revenue Recognition > Process Revenue Plans.

7. **EAC Update** — After processing June rev rec, update the project EAC to $890,000 to demonstrate the cost overrun impact. After processing July, update to $880,000 for the favorable adjustment.

## Idempotency

The script is safe to run multiple times:
- **Accounts and Items:** Checked by account number / item ID before creating. If they exist, they are reused.
- **Customer, Employees, Vendors:** Searched by name before creating.
- **Transactional records** (SO, WO, time entries, vendor bills, JEs): New records are created on each run. If you need to start fresh, void/delete the previously created transactions first.

## Troubleshooting

| Issue | Solution |
|-------|---------|
| Script fails on account creation | Some account types (DeferRevenue) may not be available in all accounts. Check the error log and create the account manually. |
| Assembly item fails to save | BOM components (inventory items) must be created first. Check Phase C log entries. |
| Sales Order fails | Ensure the customer and all items were created successfully. Check Phases D and E. |
| Time entries don't post to project | Verify Job Costing feature is enabled and the project link is set correctly. |
| ARM arrangement not auto-created | Verify ARM is enabled and Element Mappings are configured (manual prerequisite). |
| Expense report fails | Expense categories may need to be set up. Check if default categories exist in your account. |
| Subsidiary errors | The script auto-detects OneWorld. If your demo account has multiple subsidiaries, you may need to edit the `getSubsidiary()` function to select the correct one. |
