# McNish Water -- NetSuite Demo Environment Implementation Plan

> **Client:** McNish Water (Engineer-to-Order manufacturer of custom water treatment machines)
> **Purpose:** Step-by-step configuration guide for building a NetSuite demo environment
> **Demo Scenario:** AquaClear Municipal Utilities -- Custom 500 GPM Reverse Osmosis System ($1.25M contract)
> **Date:** March 2026
> **Target Audience:** NetSuite consultant configuring the demo environment

---

## Table of Contents

1. [Implementation Sequence Overview](#1-implementation-sequence-overview)
2. [Phase 1: Feature Enablement](#2-phase-1-feature-enablement)
3. [Phase 2: Accounting Foundation](#3-phase-2-accounting-foundation)
4. [Phase 3: Item Setup](#4-phase-3-item-setup)
5. [Phase 4: Advanced Revenue Management Configuration](#5-phase-4-advanced-revenue-management-configuration)
6. [Phase 5: Customer and Project Setup](#6-phase-5-customer-and-project-setup)
7. [Phase 6: Sales Order and Revenue Arrangement](#7-phase-6-sales-order-and-revenue-arrangement)
8. [Phase 7: Billing Schedule Configuration](#8-phase-7-billing-schedule-configuration)
9. [Phase 8: Cost Accumulation Transactions](#9-phase-8-cost-accumulation-transactions)
10. [Phase 9: Revenue Recognition Processing](#10-phase-9-revenue-recognition-processing)
11. [Phase 10: Saved Searches and Reports](#11-phase-10-saved-searches-and-reports)
12. [Phase 11: Dashboard Configuration](#12-phase-11-dashboard-configuration)
13. [Demo Walkthrough Script](#13-demo-walkthrough-script)
14. [Areas Requiring Scripting](#14-areas-requiring-scripting)
15. [Open Questions for McNish Water](#15-open-questions-for-mcnish-water)
16. [Appendix A: GL Account Reference](#appendix-a-gl-account-reference)
17. [Appendix B: Item Reference](#appendix-b-item-reference)
18. [Appendix C: Work Center and Routing Reference](#appendix-c-work-center-and-routing-reference)

---

## 1. Implementation Sequence Overview

The configuration must follow this dependency order. Each phase builds on the prior.

```
Phase 1: Feature Enablement (prerequisites for everything else)
  |
Phase 2: Accounting Foundation (periods, COA, preferences)
  |
Phase 3: Item Setup (item types with rev rec templates)
  |
Phase 4: ARM Configuration (fair value, recognition rules, element mappings)
  |
Phase 5: Customer & Project Setup (AquaClear entity, project record, tasks, budgets)
  |
Phase 6: Sales Order & Revenue Arrangement (SO entry, ARM arrangement auto-creation)
  |
Phase 7: Billing Schedule (milestone billing on SO)
  |
Phase 8: Cost Accumulation (time entries, POs, expense reports, work orders)
  |
Phase 9: Revenue Recognition (monthly rev rec runs, journal posting)
  |
Phase 10: Saved Searches & Reports (WIP schedule, project profitability, backlog)
  |
Phase 11: Dashboard (executive and PM dashboards for the demo)
```

**Estimated configuration time:** 2--3 days for a consultant familiar with ARM and SRP.

---

## 2. Phase 1: Feature Enablement

Features must be enabled in a specific order because some features are prerequisites for others. NetSuite may require you to save and reload between enablements.

### 2.1 Core Financial Features

These should already be enabled in most demo accounts but verify each one.

| # | Feature | Navigation | Setting | Why |
|---|---------|-----------|---------|-----|
| 1 | **Multi-Currency** | Setup > Company > Enable Features > Company tab | Check "Multiple Currencies" | McNish may deal with international vendors; also required for ARM in some configurations |
| 2 | **Advanced Financials** | Setup > Company > Enable Features > Accounting tab | Check "Advanced Financials" -- this is the bundle, not a single checkbox | Unlocks advanced GL features, financial report builder |
| 3 | **Custom GL Lines** | Setup > Company > Enable Features > Accounting tab | Verify "Custom GL Lines Plug-in" is checked | May be needed for custom journal line handling |

### 2.2 Project Management (SRP) Features

| # | Feature | Navigation | Setting | Why |
|---|---------|-----------|---------|-----|
| 4 | **Projects** | Setup > Company > Enable Features > Company tab | Check "Projects" | Creates the Project record type; prerequisite for everything project-related |
| 5 | **Project Management** | Setup > Company > Enable Features > Company tab | Check "Project Management" | Enables project tasks, Gantt charts, resource allocation, project templates |
| 6 | **Job Costing** | Setup > Company > Enable Features > Accounting tab | Check "Job Costing" | Enables cost accumulation against projects; routes transaction costs to projects |
| 7 | **Project Budgets** | Setup > Company > Enable Features > Company tab | Check "Project Budgets" | Enables budget entry per project task and cost category for budget vs. actual tracking |
| 8 | **Project Profitability** | Setup > Company > Enable Features > Company tab | Check "Project Profitability" | Enables built-in project profitability reporting |

### 2.3 Time & Expense Features

| # | Feature | Navigation | Setting | Why |
|---|---------|-----------|---------|-----|
| 9 | **Time Tracking** | Setup > Company > Enable Features > Company tab | Check "Time Tracking" | Enables time entry records against projects/tasks; feeds labor costs into job costing |
| 10 | **Expense Reports** | Setup > Company > Enable Features > Employees tab | Check "Expense Reports" | Enables employee expense reports coded to projects |

### 2.4 Revenue Management Features

| # | Feature | Navigation | Setting | Why |
|---|---------|-----------|---------|-----|
| 11 | **Revenue Recognition** | Setup > Company > Enable Features > Accounting tab | Check "Revenue Recognition" | Base rev rec engine; prerequisite for ARM |
| 12 | **Advanced Revenue Management** | Setup > Company > Enable Features > Accounting tab | Check "Advanced Revenue Management (ARM)" | Enables revenue arrangements, fair value pricing, revenue elements, multi-element allocation per ASC 606 |

**IMPORTANT:** After enabling ARM, NetSuite will prompt for initial configuration. Do NOT configure ARM preferences yet -- that is covered in Phase 4. Just enable the feature and proceed.

### 2.5 Manufacturing / Work Order Features

| # | Feature | Navigation | Setting | Why |
|---|---------|-----------|---------|-----|
| 13 | **Assemblies/Work Orders** | Setup > Company > Enable Features > Items & Inventory tab | Check "Assembly Items" and "Work Orders" | Enables assembly item type and work order transactions for fabrication tracking |
| 14 | **Inventory** | Setup > Company > Enable Features > Items & Inventory tab | Verify "Inventory" is checked | Basic inventory management for materials |
| 15 | **Manufacturing Routing** | Setup > Company > Enable Features > Items & Inventory tab | Check "Manufacturing Routing" | Enables routing records with operation sequences, work centers, and per-operation labor tracking on work orders. Required because McNish manufactures in-house and needs operation-level visibility into fabrication steps. |
| 16 | **Work Centers** | Setup > Company > Enable Features > Items & Inventory tab | Check "Work Centers" (enabled automatically with Manufacturing Routing in some versions) | Defines physical production areas (e.g., welding bay, assembly floor) with labor rates and capacity. Work centers are assigned to routing operations. |

### 2.6 Billing Features

| # | Feature | Navigation | Setting | Why |
|---|---------|-----------|---------|-----|
| 17 | **Billing Schedules** | Setup > Company > Enable Features > Accounting tab | Check "Billing Schedules" | Enables milestone and recurring billing schedules on sales orders |

### 2.7 SuiteCloud Features (Required for Cost-to-Cost SuiteApp)

The Project Cost-to-Cost Percent Complete SuiteApp requires several SuiteCloud features to be enabled before installation.

| # | Feature | Navigation | Setting | Why |
|---|---------|-----------|---------|-----|
| 18 | **Custom Records** | Setup > Company > Enable Features > SuiteCloud tab | Check "Custom Records" | Required by the Cost-to-Cost SuiteApp for storing percent complete rules and execution logs |
| 19 | **Client SuiteScript** | Setup > Company > Enable Features > SuiteCloud tab | Check "Client SuiteScript" | Required by the Cost-to-Cost SuiteApp UI components |
| 20 | **Server SuiteScript** | Setup > Company > Enable Features > SuiteCloud tab | Check "Server SuiteScript" | Required by the Cost-to-Cost SuiteApp scheduled processing |

### 2.8 Analytics Features

| # | Feature | Navigation | Setting | Why |
|---|---------|-----------|---------|-----|
| 21 | **SuiteAnalytics Workbook** | Setup > Company > Enable Features > Analytics tab | Check "SuiteAnalytics Workbook" | Required by the Cost-to-Cost SuiteApp for custom criteria datasets |

### 2.9 Install the Project Cost-to-Cost Percent Complete SuiteApp

**IMPORTANT:** This SuiteApp provides the cost-to-cost percent complete calculation engine that feeds ARM's percent complete revenue recognition. It must be installed before configuring the project (Phase 5) and before processing revenue recognition (Phase 9).

**Prerequisites check:** Before installing, verify:
- Account is **NetSuite OneWorld** (required — single-entity accounts are not supported)
- **Project Management SKU** is active on the account
- **Project Accounting and Management Module** is active
- **Advanced Revenue Management (Essentials) Module** is active
- All features listed in Sections 2.1–2.8 above are enabled

**Installation steps:**
1. Navigate to **SuiteApps** (in the top navigation or via Customization > SuiteApps)
2. Search for **"Project Cost-to-Cost Percent Complete"**
3. Click the **Project Cost-to-Cost Percent Complete** tile
4. Click **Install** in the top right of the SuiteApp details page
5. The SuiteApp is automatically managed — updates are applied automatically when new features or improvements are released

**What gets installed:** The SuiteApp adds custom records, scripts, and UI pages including:
- A new record type for Cost Percent Complete Rules (Setup > Accounting > Project Cost Percent Complete)
- A processing page for updating percent complete (Transactions > Customers > Project Cost Percent Complete)
- Default datasets for actual labor, actual non-labor, budget labor, and budget non-labor costs
- A scheduled script for automated processing (optional)
- Execution log records for audit trail

### 2.10 Post-Enablement Verification

After enabling all features, navigate to Setup > Company > Enable Features and verify each tab. All features listed above should show as enabled. If any feature is grayed out, check whether a prerequisite feature or SuiteApp bundle is missing.

---

## 3. Phase 2: Accounting Foundation

### 3.1 Accounting Periods

**Navigation:** Setup > Accounting > Manage Accounting Periods

Create or verify monthly periods covering the full demo timeline:

| Period | Start | End | Status |
|--------|-------|-----|--------|
| Apr 2026 | 04/01/2026 | 04/30/2026 | Open |
| May 2026 | 05/01/2026 | 05/31/2026 | Open |
| Jun 2026 | 06/01/2026 | 06/30/2026 | Open |
| Jul 2026 | 07/01/2026 | 07/31/2026 | Open |
| Aug 2026 | 08/01/2026 | 08/31/2026 | Open |
| Sep 2026 | 09/01/2026 | 09/30/2026 | Open |
| Oct 2026 | 10/01/2026 | 10/31/2026 | Open |
| Nov 2026 | 11/01/2026 | 11/30/2026 | Open |
| Dec 2026 | 12/01/2026 | 12/31/2026 | Open |
| Jan 2027 | 01/01/2027 | 01/31/2027 | Open |
| Feb 2027 | 02/01/2027 | 02/28/2027 | Open |

**Why these dates:** The demo project runs April--December 2026. The extended warranty ratable recognition runs 24 months from commissioning, so periods through at least Dec 2028 would be needed for a full lifecycle demo, but the core demo only needs through Feb 2027 to show the pattern.

### 3.2 Accounting Preferences

**Navigation:** Setup > Accounting > Accounting Preferences

**General subtab:**
- **Use Account Numbers:** Checked (allows structured COA numbering for the demo)
- **Default Accounts Receivable:** Set to the standard A/R account (typically 1200 Accounts Receivable)

**Revenue Recognition subtab (appears after ARM is enabled):**
- **Revenue Recognition Journal Entry Approval:** Unchecked for demo (simplifies the demo flow; in production, this would be checked for SOX compliance)
- **Create Revenue Recognition Journal Entries:** "As Revenue Plans Are Updated" (enables automatic JE creation when rev rec schedules are processed)

**Project Accounting subtab:**
- **Labor Cost from Time:** Checked -- uses employee cost rate from time entries to calculate project labor cost
- **Expense Cost from Expense Reports:** Checked -- routes expense report amounts to project costs

### 3.3 Chart of Accounts -- New Accounts

**Navigation:** Setup > Accounting > Chart of Accounts > New

The following GL accounts must be created to support the ETO revenue recognition and project accounting flows. These are in addition to standard accounts that already exist in a NetSuite demo environment.

#### Revenue Accounts

| Account # | Account Name | Type | Subtype | Purpose |
|-----------|-------------|------|---------|---------|
| 4100 | Equipment Revenue | Income | Income | Over-time revenue recognized for custom equipment builds (design + fabrication) |
| 4200 | Training Revenue | Income | Income | Point-in-time revenue for operator training services |
| 4300 | Warranty Revenue | Income | Income | Ratable revenue for extended warranty obligations (all warranties are service-type) |
| 4400 | Spare Parts Revenue | Income | Income | Point-in-time revenue for spare parts kit delivery |
| 4500 | Installation Revenue | Income | Income | Point-in-time revenue for on-site installation services |

**Why separate revenue accounts:** ASC 606 requires disclosure of revenue by performance obligation category. Separate GL accounts make this trivial in financial reports and eliminate the need for custom reporting to disaggregate revenue. During the demo, this lets you show revenue building up in the Equipment Revenue account month over month while Training and Installation Revenue stay at zero until those services are delivered.

#### Cost of Goods Sold / Cost Accounts

| Account # | Account Name | Type | Subtype | Purpose |
|-----------|-------------|------|---------|---------|
| 5100 | Project Labor Cost | COGS | COGS | Labor costs posted from time entries against projects |
| 5200 | Project Material Cost | COGS | COGS | Materials consumed by work orders or issued to projects |
| 5300 | Project Subcontractor Cost | COGS | COGS | Subcontractor vendor bills coded to projects |
| 5400 | Project Overhead / Burden | COGS | COGS | Allocated overhead costs |
| 5500 | Project Travel & Expense | COGS | COGS | Expense reports coded to projects |

**Why separate cost accounts:** Project profitability reporting requires cost breakdowns by category. These accounts feed both the project P&L and the percentage-of-completion calculation.

#### Contract Asset and Liability Accounts (ASC 606)

| Account # | Account Name | Type | Subtype | Purpose |
|-----------|-------------|------|---------|---------|
| 1350 | Contract Assets (Underbillings) | Other Current Asset | Other Current Asset | Revenue recognized exceeds billings -- asset position |
| 1360 | Unbilled Receivable | Other Current Asset | Other Current Asset | Revenue earned but not yet invoiced; used by ARM rev rec JEs |
| 2350 | Contract Liabilities (Overbillings) | Other Current Liability | Other Current Liability | Billings exceed revenue recognized -- liability position (customer deposits, deferred revenue) |
| 2360 | Deferred Revenue | Other Current Liability | Deferred Revenue | Milestone billings posted here until revenue is recognized |

**Why both 1360 and 1350:** In ARM, the Unbilled Receivable (1360) is the debit side of the rev rec journal entry when revenue is recognized before billing. The Contract Assets account (1350) may be used for balance sheet presentation purposes depending on how McNish wants to present ASC 606 disclosures. For the demo, we use 1360 as the ARM Unbilled Receivable account and can discuss with McNish whether a separate reclassification entry to 1350 is needed for financial statement presentation.

#### Work in Process Account

| Account # | Account Name | Type | Subtype | Purpose |
|-----------|-------------|------|---------|---------|
| 1400 | Work in Process | Other Current Asset | Other Current Asset | Accumulates costs on open projects/work orders before cost of revenue recognition |

**Why WIP:** For ETO manufacturers, costs accumulate on the balance sheet as WIP during fabrication. As revenue is recognized via percentage of completion, a corresponding amount of cost is released from WIP to COGS. This is the fundamental mechanism that matches costs with revenue over time.

### 3.4 Accounting Preferences -- Account Mapping

**Navigation:** Setup > Accounting > Accounting Preferences > Items/Transactions subtab

- **Default Deferred Revenue Account:** 2360 Deferred Revenue
- **Default Unbilled Receivable Account:** 1360 Unbilled Receivable

These defaults are used by ARM when creating revenue recognition journal entries. They can be overridden at the item level.

---

## 4. Phase 3: Item Setup

Items are the transactional building blocks. Each performance obligation in the contract maps to an item on the Sales Order. The item type determines how NetSuite handles revenue recognition, cost flow, and billing.

### 4.1 Item Type Selection Rationale

| Performance Obligation | NetSuite Item Type | Rationale |
|----------------------|-------------------|-----------|
| RO System Equipment (design + fabrication) | **Service Item** (for the SO line) + **Assembly Item** (for the WO) | The SO line represents the contractual obligation; use a Service item because we are selling a custom-engineered outcome, not a stock item. The Assembly Item is used separately for the work order/build process. Revenue flows through the Service item on the SO; costs flow through the project. |
| Installation | **Service Item** | Distinct performance obligation — a qualified third party could perform the installation. Recognized point-in-time when installation is complete. |
| Operator Training | **Service Item** | Pure service delivery; no inventory component |
| Extended Warranty | **Service Item** | Stand-ready service obligation over time; no inventory. Note: McNish has no standard assurance warranty — all warranties are sold separately as service-type obligations. |
| Spare Parts Kit | **Kit Item** | Physical goods delivered; use a Kit item since McNish uses standardized spare parts kits with a predefined BOM of components |

**Architectural decision -- why Service Items for the equipment SO line:** In an ETO model, the equipment being sold is not a stocked inventory item. Each machine is unique. Using a Service item on the Sales Order cleanly separates the revenue side (SO with Service items driving ARM) from the cost/build side (Work Order with Assembly items driving inventory and job costing). Attempting to use an Assembly or Inventory item on the SO would create complications with COGS posting timing and ARM interaction. The project record is the bridge that connects SO revenue to WO costs.

**Architectural decision -- Installation as a distinct obligation:** McNish confirmed that installation is separable — a qualified third party could perform it. Under ASC 606, this means installation does not meet the criteria for combining with the equipment build. It must be identified as its own performance obligation with a separate SSP and point-in-time recognition when installation is complete.

### 4.2 Create Items

**Navigation:** Lists > Accounting > Items > New

#### Item 1: Custom Equipment Build (Service)

| Field | Value | Notes |
|-------|-------|-------|
| **Item Type** | Service (for Sale) | Select "Service" from the New Item dropdown |
| **Item Name/Number** | EQUIP-CUSTOM-BUILD | Descriptive code for custom equipment projects |
| **Display Name** | Custom Equipment Build | Appears on transactions |
| **Description** | Custom-engineered water treatment system -- design, fabrication, installation, and commissioning | |
| **Income Account** | 4100 Equipment Revenue | Revenue posts here |
| **Tax Schedule** | (set per jurisdiction) | |
| **Pricing subtab** | Base Price: leave blank or $0 | Price is set per contract on the SO; not a catalog item |
| **Revenue Recognition subtab** | See ARM configuration in Phase 4 | Revenue recognition is driven by ARM, not the legacy rev rec template |

**Revenue Recognition Template (on the item):** When ARM is enabled, the item-level "Revenue Recognition Template" field is superseded by ARM's Revenue Element configuration. You do NOT need to set legacy rev rec templates on these items. ARM handles all recognition rules through Revenue Elements and Revenue Recognition Rules (configured in Phase 4).

#### Item 2: Installation Services (Service)

| Field | Value |
|-------|-------|
| **Item Type** | Service (for Sale) |
| **Item Name/Number** | SVC-INSTALLATION |
| **Display Name** | Installation Services |
| **Description** | On-site mechanical, electrical, and plumbing installation of water treatment system |
| **Income Account** | 4500 Installation Revenue |

**Why a separate item:** Installation is a distinct performance obligation (confirmed by McNish). It needs its own item so ARM can create a separate Revenue Element with its own SSP allocation and point-in-time recognition rule.

#### Item 3: Operator Training (Service)

| Field | Value |
|-------|-------|
| **Item Type** | Service (for Sale) |
| **Item Name/Number** | SVC-TRAINING |
| **Display Name** | Operator Training |
| **Description** | On-site operator training for water treatment system operation and maintenance |
| **Income Account** | 4200 Training Revenue |

#### Item 4: Extended Warranty (Service)

| Field | Value |
|-------|-------|
| **Item Type** | Service (for Sale) |
| **Item Name/Number** | SVC-WARRANTY-EXT |
| **Display Name** | Extended Warranty |
| **Description** | Extended warranty coverage — sold as a separate service-type obligation |
| **Income Account** | 4300 Warranty Revenue |

**Note on warranty structure:** McNish has no standard assurance warranty included in the equipment price. All warranties are sold separately as optional service-type obligations. This means every warranty on a contract is a distinct performance obligation under ASC 606, recognized ratably over the warranty service period. There is no need for assurance warranty cost accrual.

#### Item 5: Spare Parts Kit (Kit Item)

| Field | Value |
|-------|-------|
| **Item Type** | Kit/Package |
| **Item Name/Number** | PARTS-SPARE-KIT |
| **Display Name** | Spare Parts Kit |
| **Description** | Standard spare parts kit for system maintenance |
| **Income Account** | 4400 Spare Parts Revenue |
| **COGS Account** | 5200 Project Material Cost |
| **Member Items** | Add standard spare components (filters, gaskets, O-rings, etc.) |

**Why Kit item:** McNish uses standardized spare parts kits with the same components for each machine type. A Kit item has a predefined BOM of member items, and NetSuite displays the kit as a single line on the SO while tracking individual components for inventory purposes.

#### Item 6: Assembly Item for Work Order (Build Side Only)

| Field | Value |
|-------|-------|
| **Item Type** | Assembly/Bill of Materials |
| **Item Name/Number** | ASSY-RO-500GPM |
| **Display Name** | 500 GPM RO System Assembly |
| **Description** | Assembly item for fabrication work order -- 500 GPM Reverse Osmosis System |
| **Income Account** | (leave default -- this item is not on the SO) |
| **COGS Account** | 5200 Project Material Cost |
| **Asset Account** | 1400 Work in Process |
| **BOM/Components subtab** | Add representative components (see below) |
| **Routing** | RO-500GPM-ROUTING (created in Section 4.4) |

**Routing link:** On the Assembly Item record, navigate to the Manufacturing subtab and set the **Manufacturing Routing** field to "RO-500GPM-ROUTING". This links the routing to the assembly so that work orders automatically populate with the defined operations. If the routing is not yet created, you can set this after completing Section 4.4.

**BOM Components for Demo Purposes:**

Create a few representative Inventory Items for the BOM to make the demo realistic:

| Component Item | Type | Description | Demo Qty | Unit Cost |
|----------------|------|-------------|----------|-----------|
| MAT-RO-MEMBRANE | Inventory | RO Membrane Elements (8" x 40") | 24 | $850 |
| MAT-PV-HOUSING | Inventory | Pressure Vessel Housing | 4 | $3,200 |
| MAT-HP-PUMP | Inventory | High-Pressure Pump Assembly | 2 | $12,500 |
| MAT-SS-FRAME | Inventory | Stainless Steel Skid Frame | 1 | $8,500 |
| MAT-CONTROLS | Inventory | PLC Control Panel Assembly | 1 | $15,000 |
| MAT-VALVES-KIT | Inventory | Valve and Piping Kit | 1 | $6,800 |

These components total approximately $95,300 in material -- sufficient to demonstrate the BOM concept. The remaining project costs come from labor, subcontractors, and additional material POs coded to the project.

**For each Inventory Item component, set:**
- Asset Account: 1400 Work in Process (or a standard Inventory Asset account)
- COGS Account: 5200 Project Material Cost
- Costing Method: Standard Cost (set standard cost to the unit cost values above)

### 4.3 Work Center Setup

McNish manufactures in-house and uses manufacturing routings to track fabrication operations. Work Centers must be created before Manufacturing Routings because routings reference work centers.

**Navigation:** Manufacturing > Setup > Work Centers > New

| Work Center | Description | Labor Rate ($/hr) | Overhead Rate ($/hr) | Machine Rate ($/hr) | Location |
|-------------|-------------|-------------------|---------------------|---------------------|----------|
| WC-WELD | Welding Bay | $55.00 | $15.00 | $10.00 | Shop Floor |
| WC-ASSY | Mechanical Assembly | $55.00 | $15.00 | $5.00 | Shop Floor |
| WC-ELEC | Electrical Integration | $65.00 | $15.00 | $5.00 | Shop Floor |
| WC-TEST | Test & QA Station | $65.00 | $15.00 | $20.00 | Test Lab |

**Work Center fields:**

| Field | Value | Notes |
|-------|-------|-------|
| **Name** | (per table above) | Descriptive name for the production area |
| **Labor Cost Rate** | (per table above) | Hourly labor rate for workers in this center; used to calculate labor cost per operation |
| **Overhead Rate** | (per table above) | Facility/overhead rate applied per labor hour in this center |
| **Machine Rate** | (per table above) | Machine time cost per hour (for equipment-intensive operations) |
| **Units of Capacity** | 8 (hours per day) | Defines available capacity for scheduling |

**Why separate work centers:** Work centers allow McNish to track labor costs by production area, calculate operation-level costs on work orders, and provide capacity visibility. The labor rates on work centers are used to cost routing operations -- this is separate from the employee-level loaded rates used for time entries against project tasks. For fabrication operations completed through work orders, the work center rate determines cost; for engineering and field work tracked via time entries, the employee rate determines cost.

### 4.4 Manufacturing Routing Setup

A Manufacturing Routing defines the sequence of operations required to build the assembly. The routing is linked to the Assembly Item and automatically populates on work orders.

**Navigation:** Manufacturing > Setup > Manufacturing Routings > New

#### Routing: 500 GPM RO System Build

| Field | Value |
|-------|-------|
| **Routing Name** | RO-500GPM-ROUTING |
| **Description** | Manufacturing routing for 500 GPM Reverse Osmosis System |
| **Assembly Item** | ASSY-RO-500GPM |

**Operations:**

| Op # | Operation Name | Work Center | Setup Time (hrs) | Run Time (hrs) | Description |
|------|---------------|-------------|-----------------|---------------|-------------|
| 10 | Frame Fabrication | WC-WELD | 4 | 40 | Cut, weld, and finish stainless steel skid frame |
| 20 | Membrane & Vessel Install | WC-ASSY | 2 | 32 | Mount pressure vessels on frame, install RO membrane elements |
| 30 | Piping & Valve Assembly | WC-ASSY | 2 | 48 | Install process piping, valves, fittings, and instrumentation |
| 40 | Pump Installation | WC-ASSY | 1 | 16 | Mount and align high-pressure pump assemblies, connect piping |
| 50 | Electrical & Controls | WC-ELEC | 4 | 56 | Wire PLC control panel, install sensors, VFDs, and control wiring |
| 60 | Factory Acceptance Test | WC-TEST | 2 | 24 | Hydrostatic testing, functional testing, performance verification |

**Total estimated routing hours:** 231 hours (setup + run)

**How routing costs flow:** When a work order is created for ASSY-RO-500GPM, NetSuite populates the operations from this routing. As each operation is completed (via the Work Order Completion screen), labor costs are calculated using the work center rates and posted to the project. For example, completing Operation 10 (Frame Fabrication) at WC-WELD posts: 44 hours × $55/hr labor = $2,420 labor + 44 hrs × $15/hr overhead = $660 overhead = $3,080 total for that operation.

**Operation completion and cost posting:**
- Operation costs post to **5100 Project Labor Cost** (labor component) and **5400 Project Overhead / Burden** (overhead component from work center rates)
- Material costs from BOM component issues post to **5200 Project Material Cost**
- All costs accumulate on the project and feed the cost-to-cost percent complete calculation

**IMPORTANT:** The routing-based labor costs are complementary to time entry-based costs. Routing operations capture shop floor fabrication labor through work order completions. Time entries capture engineering, field, and non-routing labor against project tasks. Both feed into the project's total actual cost for percent complete calculations. Ensure there is no double-counting -- shop floor workers completing routing operations should NOT also enter time against the same project tasks for the same work.

---

## 5. Phase 4: Advanced Revenue Management Configuration

ARM is the most complex configuration area. It must be set up before creating Sales Orders because ARM automatically creates Revenue Arrangements when qualifying transactions are saved.

### 5.1 ARM Preferences

**Navigation:** Setup > Accounting > Revenue Management > Revenue Management Preferences

| Preference | Setting | Rationale |
|------------|---------|-----------|
| **Enable Fair Value Formula** | Checked | Required for SSP-based allocation |
| **Revenue Arrangement Creation** | "From Sales Order" | Arrangements auto-create when SO is saved; this is the standard ETO pattern |
| **Default Fair Value Source** | "Fair Value Formula" | Use formula-driven SSP determination |
| **Revenue Plan Creation** | "From Revenue Arrangement" | Plans auto-create from arrangements |
| **Enable Manual Fair Value Override** | Checked | Allows demo of SSP override scenarios |
| **Allocation Method** | "Relative Fair Value" | ASC 606 requires relative SSP allocation |
| **Default Recognition Treatment for Contingent Revenue** | "Allocate" | Distributes transaction price across elements |

### 5.2 Revenue Recognition Rules

Revenue Recognition Rules define HOW revenue is recognized for each type of performance obligation. Create four rules, one for each recognition pattern.

**Navigation:** Setup > Accounting > Revenue Management > Revenue Recognition Rules > New

#### Rule 1: Percent Complete (Cost-to-Cost)

| Field | Value |
|-------|-------|
| **Name** | Percent Complete - Cost to Cost |
| **Revenue Recognition Method** | Percent Complete |
| **Percent Complete Source** | Project Percent Complete |
| **Revenue Account** | 4100 Equipment Revenue |
| **Deferred Revenue Account** | 2360 Deferred Revenue |

**Why "Project Percent Complete" as the source:** This is the critical setting that links ARM to the SRP project module. When the project's actual costs change relative to the EAC, the project percent complete updates, and ARM uses this to calculate how much equipment revenue to recognize. This is the cost-to-cost input method required by ASC 606 for ETO manufacturers.

**IMPORTANT PLATFORM NOTE:** The "Percent Complete" revenue recognition method with "Project Percent Complete" source requires that the Sales Order line item be linked to a Project. If the SO line is not linked to a project, ARM cannot source the percent complete and the rule will not function. This linkage is configured in Phase 6 when creating the Sales Order.

#### Rule 2: Point-in-Time (Installation)

| Field | Value |
|-------|-------|
| **Name** | Point in Time - Installation Complete |
| **Revenue Recognition Method** | Point in Time |
| **Revenue Recognition Event** | Manual |
| **Revenue Account** | 4500 Installation Revenue |
| **Deferred Revenue Account** | 2360 Deferred Revenue |

**Why a separate rule for installation:** Installation is a distinct performance obligation (McNish confirmed a third party could perform it). Revenue is recognized at the point installation is complete and accepted. Using "Manual" for the demo lets the consultant trigger recognition at the right moment. In production, this could be tied to a project task completion event or fulfillment record.

#### Rule 3: Point-in-Time (Training)

| Field | Value |
|-------|-------|
| **Name** | Point in Time - Event Based |
| **Revenue Recognition Method** | Point in Time |
| **Revenue Recognition Event** | Manual |
| **Revenue Account** | 4200 Training Revenue |
| **Deferred Revenue Account** | 2360 Deferred Revenue |

**Note on recognition event:** For Training and Spare Parts obligations, revenue is recognized when the service is delivered or goods are shipped. Using "Manual" for the demo lets the consultant control exactly when recognition fires during the demo walkthrough. In production, McNish would use a fulfillment-triggered approach.

#### Rule 4: Ratable Over Service Period

| Field | Value |
|-------|-------|
| **Name** | Ratable - Service Period |
| **Revenue Recognition Method** | Over Time - Even Periods |
| **Term Source** | Revenue Element |
| **Start Date Source** | Revenue Element Start Date |
| **End Date Source** | Revenue Element End Date |
| **Revenue Account** | 4300 Warranty Revenue |
| **Deferred Revenue Account** | 2360 Deferred Revenue |

**Why "Over Time - Even Periods":** The extended warranty is a stand-ready obligation that is recognized evenly (ratably) over the 24-month service period. The start/end dates on the Revenue Element control the recognition window.

#### Rule 5: Point-in-Time (Spare Parts)

| Field | Value |
|-------|-------|
| **Name** | Point in Time - Delivery |
| **Revenue Recognition Method** | Point in Time |
| **Revenue Recognition Event** | Manual |
| **Revenue Account** | 4400 Spare Parts Revenue |
| **Deferred Revenue Account** | 2360 Deferred Revenue |

### 5.3 Fair Value Formulas

Fair Value formulas establish the Standalone Selling Price (SSP) for each performance obligation. ASC 606 requires that the transaction price be allocated to performance obligations based on their relative SSPs.

**Navigation:** Setup > Accounting > Revenue Management > Fair Value Formulas > New

#### SSP Estimation Methodology: Expected Cost Plus Margin

McNish has confirmed that the **Expected Cost Plus Margin** method will be used for SSP estimation, particularly for the equipment build obligation. This is the most appropriate method for ETO manufacturers because:

- Each machine is custom — there is no directly observable standalone price
- McNish has reliable cost estimation capabilities (monthly EAC reviews)
- The formula is straightforward: `SSP = Estimated Cost + (Estimated Cost × Target Margin %)`
- This method is explicitly permitted under ASC 606-10-32-34

For the demo, we use direct amounts derived from this methodology. In production, the Fair Value Formulas should reference cost estimate fields dynamically where possible, and McNish must maintain a documented SSP policy for audit purposes.

#### Formula 1: Equipment Build SSP

| Field | Value |
|-------|-------|
| **Name** | Equipment - Expected Cost Plus Margin |
| **Fair Value Formula Type** | Amount |
| **Formula** | Custom Amount (direct entry for demo) |
| **Default Fair Value** | $1,050,000 |

**Derivation:** Estimated equipment build cost of ~$808,000 (total EAC $875K less installation, training, and warranty costs) + 30% target margin = ~$1,050,000. In production, this would be calculated per project from the EAC.

#### Formula 2: Installation SSP

| Field | Value |
|-------|-------|
| **Name** | Installation - Expected Cost Plus Margin |
| **Fair Value Formula Type** | Amount |
| **Default Fair Value** | $78,000 |

**Derivation:** Estimated installation cost of ~$60,000 + 30% target margin = $78,000. Installation is a distinct obligation — McNish confirmed a qualified third party could perform it.

#### Formula 3: Training SSP

| Field | Value |
|-------|-------|
| **Name** | Training - Observable SSP |
| **Fair Value Formula Type** | Amount |
| **Default Fair Value** | $25,000 |

**Rationale:** Training is offered as a standalone service with an observable standalone price. McNish charges $25,000 for 3-day on-site operator training when sold independently.

#### Formula 4: Extended Warranty SSP

| Field | Value |
|-------|-------|
| **Name** | Warranty - Observable SSP |
| **Fair Value Formula Type** | Amount |
| **Default Fair Value** | $75,000 |

**Rationale:** All warranties at McNish are sold separately as service-type obligations (no standard assurance warranty exists). The SSP is the price charged when the warranty is sold independently.

#### Formula 5: Spare Parts Kit SSP

| Field | Value |
|-------|-------|
| **Name** | Spare Parts - Observable SSP |
| **Fair Value Formula Type** | Amount |
| **Default Fair Value** | $42,000 |

**Rationale:** Standardized spare parts kits have a directly observable price based on McNish's published price list.

### 5.4 Revenue Element Mapping

Revenue Elements link items to their fair value rules and recognition rules. When ARM creates a Revenue Arrangement from a Sales Order, it uses these mappings to automatically generate the correct Revenue Elements.

**Navigation:** Setup > Accounting > Revenue Management > Element Mappings > New

| # | Source Item | Revenue Recognition Rule | Fair Value Formula | Element Type Label |
|---|-----------|------------------------|-------------------|-------------------|
| 1 | EQUIP-CUSTOM-BUILD | Percent Complete - Cost to Cost | Equipment - Expected Cost Plus Margin | Equipment Build |
| 2 | SVC-INSTALLATION | Point in Time - Installation Complete | Installation - Expected Cost Plus Margin | Installation |
| 3 | SVC-TRAINING | Point in Time - Event Based | Training - Observable SSP | Training |
| 4 | SVC-WARRANTY-EXT | Ratable - Service Period | Warranty - Observable SSP | Extended Warranty |
| 5 | PARTS-SPARE-KIT | Point in Time - Delivery | Spare Parts - Observable SSP | Spare Parts |

**How this works at transaction time:** When a Sales Order is saved with these items, ARM automatically:
1. Creates a Revenue Arrangement linked to the SO
2. Creates one Revenue Element per SO line, using the mappings above
3. Applies the Fair Value formulas to determine each element's SSP
4. Allocates the total transaction price across elements in proportion to their relative SSPs
5. Creates Revenue Plans based on the assigned Recognition Rules

### 5.5 Verify Allocation Math

Before proceeding, verify that the SSP allocation matches expectations:

| Element | SSP | SSP % | Allocated Amount (of $1,250,000) |
|---------|-----|-------|--------------------------------|
| Equipment Build | $1,050,000 | 82.68% | $1,033,465 |
| Installation | $78,000 | 6.14% | $76,772 |
| Training | $25,000 | 1.97% | $24,606 |
| Extended Warranty | $75,000 | 5.91% | $73,819 |
| Spare Parts Kit | $42,000 | 3.31% | $41,338 |
| **TOTAL** | **$1,270,000** | **100%** | **$1,250,000** |

**Note:** These allocations reflect the updated 5-element model with Installation as a distinct obligation. The SSPs are derived from McNish's expected cost plus margin methodology (equipment, installation) and observable standalone prices (training, warranty, spare parts). Small rounding differences may appear in NetSuite. ARM handles the rounding automatically, typically applying the rounding adjustment to the largest element (Equipment Build).

**Key change from original requirements document:** The original document combined installation with equipment, showing 4 obligations. With installation separated, the equipment allocation decreases (from ~$1.1M to ~$1.03M) and installation receives its own ~$77K allocation. This better reflects the distinct nature of each obligation under ASC 606.

---

## 6. Phase 5: Customer and Project Setup

### 6.1 Create the Customer Record

**Navigation:** Lists > Relationships > Customers > New

| Field | Value |
|-------|-------|
| **Company Name** | AquaClear Municipal Utilities |
| **Category** | (create "Municipal / Government" if not present) |
| **Status** | Customer - Closed Won |
| **Terms** | Net 30 |
| **Currency** | USD |
| **Address** | (enter a representative address for demo) |
| **Subsidiary** | (select primary subsidiary) |

### 6.2 Create the Project Record

**Navigation:** Lists > Relationships > Projects > New

**IMPORTANT:** In NetSuite, a Project is a sub-entity of a Customer. When you create a new Project, you must first select the parent Customer.

| Field | Value | Rationale |
|-------|-------|-----------|
| **Parent Customer** | AquaClear Municipal Utilities | Links project to customer for billing and reporting |
| **Project Name** | AquaClear - 500 GPM RO System | Descriptive name visible in all project reports |
| **Status** | In Progress | |
| **Start Date** | 04/01/2026 | Contract start |
| **Projected End Date** | 12/31/2026 | 9-month project |
| **Project Manager** | (select a demo employee) | |
| **Comments** | Custom 500 GPM Reverse Osmosis Water Treatment System. Contract value $1,250,000. Target margin 30%. | |
| **Percent Complete Override** | Leave blank | Will be calculated from cost-to-cost |
| **Estimated Cost** | $875,000 | This is the initial EAC -- total estimated cost at project inception |

### 6.3 Project Percent Complete Method — Cost-to-Cost SuiteApp Configuration

The project percent complete is calculated using the **Project Cost-to-Cost Percent Complete SuiteApp** (installed in Section 2.9). This SuiteApp provides a dedicated calculation engine that computes `% Complete = Actual Costs to Date / Cost Budget` and writes the result to the project's Percent Complete Override field, which ARM reads for revenue recognition.

#### Step 1: Create a Cost Percent Complete Rule

**Navigation:** Setup > Accounting > Project Cost Percent Complete > New

| Field | Value | Rationale |
|-------|-------|-----------|
| **Name** | Cost-to-Cost Standard | Descriptive name for the rule |
| **Default** | Checked | Makes this the default rule for all new projects |
| **Budget Basis** | Pre-defined Value from Project | Uses Labor Cost Budget + Non Labor Cost Budget fields on the project's Financial subtab. This is the simplest option and maps directly to the project's EAC. |
| **Actual Cost Basis** | Project Profitability | Pulls actual costs from the project's P&L subtab (requires Advanced Project Profitability). This automatically captures all costs posted to the project — time entries, vendor bills, expense reports, JE supplements, and work order costs. |

**Alternative Budget Basis options:**
- **Estimate at Completion (EAC):** Requires the Advanced Project Budgets feature. Uses the Total Sum row in the Budgeted Cost column from the project Budget subtab. Use this if you want task-level budget detail to feed the percent complete calculation.
- **Custom Criteria:** Requires SuiteAnalytics Workbook datasets. Use this for advanced scenarios where standard cost sources are insufficient.

**Save the rule.**

#### Step 2: Enable Cost-to-Cost on the Project Record

**Navigation:** Lists > Relationships > Projects > [Open the AquaClear project] > Financial subtab > Project Cost-to-Cost Percent Complete subtab

| Field | Value |
|-------|-------|
| **Labor Cost Budget** | $385,000 |
| **Non Labor Cost Budget** | $490,000 |
| **Enable Project Cost-to-Cost Percent Complete** | Checked |
| **Project Cost Percent Complete Rule** | Cost-to-Cost Standard (auto-selected if set as default) |

**Budget values:** Labor Cost Budget ($385,000) + Non Labor Cost Budget ($490,000) = $875,000, which matches the project EAC. When the EAC is revised (e.g., to $890,000 in June), update these budget fields accordingly to reflect the new estimate.

**Save the project.**

#### Step 3: Run the Percent Complete Update (Monthly)

This is a **period-end step** that must be performed before processing revenue plans. See Section 10.1 for the complete monthly close workflow.

**Navigation:** Transactions > Customers > Project Cost Percent Complete

1. Select the **Subsidiary** (McNish subsidiary)
2. Optionally filter by **Project** (AquaClear - 500 GPM RO System)
3. Select the **Accounting Period** (e.g., April 2026)
4. Check **Allow Percent Complete Override** if you want to manually adjust the calculated value
5. Click **Submit** to process

The SuiteApp calculates `Actual Cost to Date / Cost Budget` and writes the result to the project's **Percent Complete Override** sublist on the Financial subtab. ARM reads this value when revenue plans are processed.

**Post-processing verification:** Open the project record > Financial subtab > Project Cost-to-Cost Percent Complete subtab. Verify the Percent Complete Override sublist shows the correct period and cumulative percent complete value.

**Execution log:** An email notification is sent with details of successful and failed projects. View the execution log via the SuiteApp's log records for audit purposes.

**IMPORTANT — EAC Revisions:** When the EAC changes (e.g., from $875K to $890K in June), update **both** the Labor Cost Budget and Non Labor Cost Budget fields on the project's Financial subtab to reflect the new total before running the percent complete update. The split between labor and non-labor can be approximate — what matters is that the total equals the revised EAC.

### 6.4 Create Project Tasks

**Navigation:** On the Project record > Tasks subtab > New Task (or use the Project Task record)

Create tasks that represent the major phases of the ETO project:

| Task # | Task Name | Start Date | End Date | Estimated Hours | Estimated Cost | Predecessor |
|--------|-----------|-----------|---------|-----------------|---------------|-------------|
| 1 | Engineering Design | 04/01/2026 | 05/31/2026 | 400 | $120,000 | -- |
| 2 | Procurement | 04/15/2026 | 06/30/2026 | 80 | $320,000 | 1 (SS+15d) |
| 3 | Fabrication & Assembly | 06/01/2026 | 08/31/2026 | 600 | $280,000 | 2 (FS-15d) |
| 4 | Testing / FAT | 08/15/2026 | 09/15/2026 | 120 | $45,000 | 3 (FS-15d) |
| 5 | Shipping & Delivery | 09/15/2026 | 09/30/2026 | 20 | $25,000 | 4 |
| 6 | Installation | 10/01/2026 | 10/31/2026 | 200 | $60,000 | 5 |
| 7 | Commissioning | 11/01/2026 | 11/30/2026 | 120 | $25,000 | 6 |

**Total estimated cost across tasks: $875,000** (matches the project EAC)

**Task cost breakdown notes:**
- **Engineering Design ($120K):** Primarily labor -- design engineers at ~$75/hr loaded rate
- **Procurement ($320K):** Primarily materials (RO membranes, pumps, vessels, controls, valves, piping, instrumentation)
- **Fabrication ($280K):** Mix of shop labor (~$55/hr loaded) and additional materials/subcontractor costs
- **Testing/FAT ($45K):** QA labor, test materials, third-party inspection fees
- **Shipping ($25K):** Freight, rigging, transport insurance
- **Installation ($60K):** Field labor, subcontractor costs for mechanical/electrical/plumbing
- **Commissioning ($25K):** Commissioning engineer labor, startup materials

### 6.5 Project Budgets

**Navigation:** On the Project record > Budget subtab (or Transactions > Financial > Project Budgets)

Enter budget amounts by cost category for each task. NetSuite project budgets can be entered at the task level with the following cost categories:

| Task | Labor Budget | Material Budget | Expense Budget | Total |
|------|-------------|----------------|---------------|-------|
| Engineering Design | $100,000 | $0 | $20,000 | $120,000 |
| Procurement | $15,000 | $300,000 | $5,000 | $320,000 |
| Fabrication & Assembly | $180,000 | $80,000 | $20,000 | $280,000 |
| Testing / FAT | $30,000 | $5,000 | $10,000 | $45,000 |
| Shipping & Delivery | $5,000 | $0 | $20,000 | $25,000 |
| Installation | $35,000 | $5,000 | $20,000 | $60,000 |
| Commissioning | $20,000 | $0 | $5,000 | $25,000 |
| **TOTAL** | **$385,000** | **$390,000** | **$100,000** | **$875,000** |

### 6.6 Create Demo Employees

Create at least two employees for the demo to show time entry and resource allocation:

**Navigation:** Lists > Employees > New

| Employee | Title | Direct Rate | Burden Rate | Loaded Cost Rate | Department |
|----------|-------|------------|-------------|-----------------|------------|
| Sarah Chen | Lead Design Engineer | $55.00/hr | $20.00/hr | $75.00/hr | Engineering |
| Mike Torres | Fabrication Supervisor | $40.00/hr | $15.00/hr | $55.00/hr | Manufacturing |

**Set the cost rate:** On the Employee record > Human Resources tab > Compensation section, set the "Labor Cost" field to the **fully loaded rate** (direct + burden). This rate is used by the project costing engine to calculate labor costs from time entries.

### 6.7 Burden Rate Approach

McNish applies overhead as a burden rate per labor hour. The simplest configuration for both demo and production is to **include the burden in the standard cost rate** on each employee record:

- **Direct labor rate** = the employee's base hourly cost
- **Burden rate** = shop overhead, benefits, facilities, etc. allocated per hour
- **Loaded cost rate** = Direct + Burden (this is what's entered on the employee record)

**Why bake burden into the rate:** This approach requires zero additional configuration — every time entry automatically captures the fully burdened cost. The alternative (applying burden as a separate periodic journal entry or allocation rule) adds complexity with no benefit for cost-to-cost percent complete calculations. Since the EAC is also estimated using burdened rates, the percent complete calculation stays consistent.

**Rationale for the specific rates:** The loaded rates above ($75/hr engineering, $55/hr fabrication) include approximately 35-40% burden over direct labor. These are representative rates for the demo. In production, McNish would set rates based on their actual burden study.

**COGS posting:** All labor costs from time entries post to **5100 Project Labor Cost**, which inherently includes the burden component. If McNish needs to separately disclose direct labor vs. overhead for reporting, a custom field on the time entry or a separate burden allocation approach would be needed — but this is not required for the demo or for ASC 606 compliance.

---

## 7. Phase 6: Sales Order and Revenue Arrangement

### 7.1 Create the Sales Order

**Navigation:** Transactions > Sales > Enter Sales Orders > New

**Header Fields:**

| Field | Value |
|-------|-------|
| **Customer** | AquaClear Municipal Utilities |
| **Date** | 04/01/2026 |
| **PO #** | AQ-2026-0042 (representative customer PO number) |
| **Terms** | Net 30 |
| **Status** | Pending Fulfillment |
| **Memo** | Custom 500 GPM RO Water Treatment System - 9 month project |

**Line Items:**

| Line | Item | Description | Quantity | Rate | Amount | Project (Job) |
|------|------|-------------|----------|------|--------|--------------|
| 1 | EQUIP-CUSTOM-BUILD | 500 GPM RO System -- design, fabrication, commissioning | 1 | $1,033,465 | $1,033,465 | AquaClear - 500 GPM RO System |
| 2 | SVC-INSTALLATION | On-site installation -- mechanical, electrical, plumbing | 1 | $76,772 | $76,772 | AquaClear - 500 GPM RO System |
| 3 | SVC-TRAINING | Operator Training -- 3 days on-site | 1 | $24,606 | $24,606 | (leave blank or set to project) |
| 4 | SVC-WARRANTY-EXT | 2-Year Extended Warranty | 1 | $73,819 | $73,819 | (leave blank) |
| 5 | PARTS-SPARE-KIT | Standard Spare Parts Kit | 1 | $41,338 | $41,338 | (leave blank or set to project) |

**Total: $1,250,000**

**Note on line amounts:** The amounts on each SO line equal the ARM-allocated amounts (transaction price allocated by relative SSP). ARM will verify these allocations when it creates the Revenue Arrangement. If the SO line amounts do not match the SSP-based allocation, ARM will reallocate — so the amounts above are set to match the expected allocation for a clean demo.

**CRITICAL -- Project Link on Line 1:** The "Job" (Project) column on line 1 MUST be set to the "AquaClear - 500 GPM RO System" project. This is what enables ARM's Percent Complete revenue recognition rule to source the project's cost-to-cost percent complete. Without this link, the Equipment Build revenue element cannot calculate its recognition schedule.

**How to set the Project on a SO line:**
1. On the Sales Order, look for the "Job" column in the line items sublist
2. If the "Job" column is not visible, click "Customize" on the column headers and add it
3. Select "AquaClear - 500 GPM RO System" from the dropdown (it appears as a sub-entity under AquaClear Municipal Utilities)

### 7.2 Revenue Arrangement Auto-Creation

When you save the Sales Order, ARM automatically:

1. **Creates a Revenue Arrangement** -- Navigate to Transactions > Financial > Revenue Arrangements to view it
2. **Creates Revenue Elements** -- One for each SO line, mapped per the Element Mappings in Phase 4
3. **Applies Fair Value Allocation** -- Calculates relative SSP allocation and assigns allocated amounts
4. **Creates Revenue Plans** -- One plan per element, using the assigned Revenue Recognition Rule

**Post-save verification steps:**

1. Navigate to Transactions > Financial > Revenue Arrangements
2. Find the arrangement linked to SO for AquaClear
3. Open the arrangement and verify:
   - Five Revenue Elements are listed (Equipment Build, Installation, Training, Extended Warranty, Spare Parts)
   - Fair Values match SSPs ($1,050,000 / $78,000 / $25,000 / $75,000 / $42,000)
   - Allocated Amounts match expected values (~$1,033,465 / $76,772 / $24,606 / $73,819 / $41,338)
   - Each element has the correct Revenue Recognition Rule assigned
4. Click into the Equipment Build element and verify:
   - Revenue Recognition Rule = "Percent Complete - Cost to Cost"
   - Revenue Plan exists with status "In Progress"
   - The plan references the linked project

### 7.3 ARM Arrangement Modifications (Change Orders)

McNish uses a formal change order process that increases the total contract value. ARM supports this via Revenue Arrangement modifications.

**How change orders work in ARM:**

1. When a change order is approved, edit the original Sales Order to add or modify line items/amounts
2. ARM detects the SO change and prompts for a modification treatment:
   - **Prospective:** Treats the change as a new arrangement going forward (used when the CO adds truly new/distinct deliverables)
   - **Cumulative catch-up:** Reallocates the revised total transaction price across all existing elements and posts a catch-up adjustment (used when the CO modifies existing scope)
3. The Revenue Arrangement is updated with the new allocated amounts
4. Revenue Plans are recalculated accordingly

**Configuration for demo:**

**Navigation:** Setup > Accounting > Revenue Management > Revenue Management Preferences

| Preference | Setting | Rationale |
|------------|---------|-----------|
| **Allow Revenue Arrangement Modifications** | Checked | Enables the modification workflow when SOs are edited |
| **Default Modification Treatment** | Cumulative Catch-Up | Most change orders at McNish modify existing scope (e.g., equipment design changes), so cumulative catch-up is the appropriate default per ASC 606-10-25-13 |

**Demo talking point:** "When your project manager approves a $50,000 change order that increases the contract to $1.3 million, you simply edit the Sales Order. NetSuite automatically reallocates the new total across all performance obligations using the original SSP ratios and posts a cumulative catch-up revenue adjustment. The audit trail shows the original arrangement, the modification event, and the revised allocations."

### 7.4 Revenue Element -- Warranty Date Setup

For the Extended Warranty element, you need to set the recognition period:

1. Open the Revenue Arrangement
2. Click into the Extended Warranty Revenue Element
3. Set:
   - **Start Date:** 12/01/2026 (commissioning completion -- when warranty begins)
   - **End Date:** 11/30/2028 (24 months later)
4. Save

This tells ARM to recognize the warranty revenue ratably over 24 months starting December 2026.

---

## 8. Phase 7: Billing Schedule Configuration

Billing is decoupled from revenue recognition. Milestone invoices are based on contractual terms, not on when revenue is earned.

### 8.1 Billing Schedule Setup on the Sales Order

**Navigation:** Open the Sales Order > Billing subtab (or use the Billing Schedule record type)

There are two approaches to milestone billing in NetSuite:

**Approach A: Sales Order Billing Schedule (Recommended for Demo)**

On the Sales Order, navigate to the **Billing Schedule** subtab and create a milestone schedule:

| Milestone # | Milestone Description | Bill Date | Amount | Percentage |
|-------------|----------------------|-----------|--------|-----------|
| 1 | Contract Signing - Deposit | 04/01/2026 | $250,000 | 20% |
| 2 | Design Approval | 06/01/2026 | $375,000 | 30% |
| 3 | Ship-Ready (FAT Complete) | 09/15/2026 | $375,000 | 30% |
| 4 | Delivery to Site | 10/01/2026 | $187,500 | 15% |
| 5 | Final Acceptance | 12/01/2026 | $62,500 | 5% |

**Billing Schedule Type:** Fixed Bid Milestone

**How to configure:**
1. On the Sales Order, look for the "Billing Schedule" field (header level) or the Billing subtab
2. Select "Create New" billing schedule or select an existing milestone template
3. If creating new: Set type to "Milestone" and enter the five milestones above
4. The bill dates are approximate -- in practice, the project manager would trigger each milestone invoice when the event occurs

**IMPORTANT:** The Billing Schedule feature on Sales Orders may require the SO to use a single-line structure or may apply to the entire SO rather than individual lines. For an ETO contract where all milestones relate to the overall contract (not individual deliverables), this is appropriate. The billing schedule generates invoices against the SO for the specified amounts at each milestone.

**Approach B: Manual Invoice Creation (Simpler Alternative)**

If the Billing Schedule feature proves complex to configure for the demo, an alternative is to simply create Customer Invoices manually at each milestone point:
1. Create Invoice from Sales Order (Transactions > Sales > Create Invoices)
2. Adjust the invoice amount to match the milestone amount
3. This is simpler but less elegant in the demo

**Recommendation:** Try Approach A first. If the billing schedule configuration is problematic, fall back to Approach B for the demo and note that production would use a proper billing schedule.

### 8.2 Journal Entry Flow for Milestone Billing

When a milestone invoice is generated, the GL impact is:

```
Dr. 1200 Accounts Receivable        $250,000
   Cr. 2360 Deferred Revenue           $250,000
```

This posts the billing as a liability (deferred revenue) because the revenue has not yet been earned. As ARM recognizes revenue via the percent complete method, separate journal entries will:

```
Dr. 2360 Deferred Revenue            $XX,XXX
   Cr. 4100 Equipment Revenue           $XX,XXX
```

Or, if revenue recognized exceeds billings:

```
Dr. 1360 Unbilled Receivable         $XX,XXX
   Cr. 4100 Equipment Revenue           $XX,XXX
```

The net of Deferred Revenue (credit balance) and Unbilled Receivable (debit balance) determines whether the project is in an overbilled (contract liability) or underbilled (contract asset) position at any point in time.

---

## 9. Phase 8: Cost Accumulation Transactions

To demonstrate the percentage-of-completion method, you need to post costs against the project. These costs drive the percent complete calculation that ARM uses for equipment revenue recognition.

### 9.1 Time Entries (Labor Cost)

**Navigation:** Activities > Tracking > Track Time > New

Create time entries for demo employees against project tasks:

#### April 2026 Time Entries

| Employee | Task | Date | Hours | Notes |
|----------|------|------|-------|-------|
| Sarah Chen | Engineering Design | 04/07/2026 | 40 | Preliminary P&ID development |
| Sarah Chen | Engineering Design | 04/14/2026 | 40 | Detailed design -- membrane system |
| Sarah Chen | Engineering Design | 04/21/2026 | 40 | Controls specification |
| Sarah Chen | Engineering Design | 04/28/2026 | 40 | Design review and revisions |

**Labor cost calculation:** 160 hours x $75/hr = $12,000 labor for April
**Remaining April costs would come from:** Procurement of long-lead items, subcontractor quotes, design software licenses

**For the demo, create a representative set of time entries for each month to build up costs progressively.** You do not need to enter every individual time entry -- enough to show the pattern.

**Batch time entry tip:** Use Lists > Tracking > Time > Import to bulk-load time entries via CSV if you want to populate multiple months quickly.

### 9.2 Purchase Orders and Vendor Bills (Material Cost)

**Navigation:** Transactions > Purchases > Enter Purchase Orders

Create POs for major material purchases, coded to the project:

| PO Date | Vendor | Item | Amount | Project | Task |
|---------|--------|------|--------|---------|------|
| 04/15/2026 | Membrane Supply Co | RO Membrane Elements (24 ea) | $20,400 | AquaClear - 500 GPM RO | Procurement |
| 05/01/2026 | Industrial Vessel Corp | Pressure Vessel Housings (4 ea) | $12,800 | AquaClear - 500 GPM RO | Procurement |
| 05/15/2026 | Pump Systems Inc | HP Pump Assemblies (2 ea) | $25,000 | AquaClear - 500 GPM RO | Procurement |
| 05/15/2026 | Steel Fabricators LLC | SS Skid Frame | $8,500 | AquaClear - 500 GPM RO | Procurement |
| 06/01/2026 | Controls Direct | PLC Control Panel | $15,000 | AquaClear - 500 GPM RO | Procurement |

**CRITICAL -- Project Coding:** Each PO line must have the "Customer:Project" field set to "AquaClear Municipal Utilities : AquaClear - 500 GPM RO System" for the cost to flow to the project. The column is typically labeled "Customer" or "Job" on the PO line.

**Vendor Bills:** After POs are created, create corresponding Vendor Bills (Transactions > Payables > Enter Bills) to record the actual cost. The vendor bill is what posts the cost to the GL and to the project cost ledger.

### 9.3 Expense Reports (Travel & Misc Costs)

**Navigation:** Transactions > Employees > Enter Expense Reports

| Date | Employee | Category | Amount | Project | Task | Description |
|------|----------|----------|--------|---------|------|-------------|
| 04/20/2026 | Sarah Chen | Travel | $1,200 | AquaClear - 500 GPM RO | Engineering Design | Site visit -- preliminary survey |
| 06/15/2026 | Mike Torres | Travel | $800 | AquaClear - 500 GPM RO | Fabrication & Assembly | Vendor inspection trip |

### 9.4 Work Orders with Manufacturing Routing (Fabrication)

**Navigation:** Transactions > Manufacturing > Enter Work Orders

| Field | Value |
|-------|-------|
| **Assembly Item** | ASSY-RO-500GPM |
| **Quantity** | 1 |
| **Start Date** | 06/01/2026 |
| **End Date** | 08/31/2026 |
| **Customer:Project** | AquaClear Municipal Utilities : AquaClear - 500 GPM RO System |
| **Manufacturing Routing** | RO-500GPM-ROUTING (auto-populated from assembly item) |
| **Status** | In Process |

**When the Work Order is saved**, NetSuite automatically:
1. Pulls the BOM components from the assembly item
2. Populates the **Operations** subtab with the six routing operations from RO-500GPM-ROUTING
3. Each operation shows: work center, setup time, run time, and estimated cost

#### Work Order Operations Subtab

After saving, verify the Operations subtab shows:

| Op # | Operation | Work Center | Setup Hrs | Run Hrs | Est. Labor Cost | Status |
|------|-----------|-------------|-----------|---------|----------------|--------|
| 10 | Frame Fabrication | WC-WELD | 4 | 40 | $2,420 | Not Started |
| 20 | Membrane & Vessel Install | WC-ASSY | 2 | 32 | $1,870 | Not Started |
| 30 | Piping & Valve Assembly | WC-ASSY | 2 | 48 | $2,750 | Not Started |
| 40 | Pump Installation | WC-ASSY | 1 | 16 | $935 | Not Started |
| 50 | Electrical & Controls | WC-ELEC | 4 | 56 | $3,900 | Not Started |
| 60 | Factory Acceptance Test | WC-TEST | 2 | 24 | $1,690 | Not Started |

#### Completing Operations (Routing Steps)

As fabrication progresses, complete operations individually to post labor costs to the project:

**Navigation:** Transactions > Manufacturing > Work Order Completion (or on the Work Order > click "Complete Operation")

**Demo progression -- complete operations across months to match the cost buildup:**

| Month | Operations to Complete | Approx. Labor Cost Posted |
|-------|----------------------|--------------------------|
| Jun 2026 | Op 10 (Frame Fabrication) | ~$3,080 (labor + overhead) |
| Jul 2026 | Op 20 (Membrane Install), Op 30 (Piping) | ~$5,390 |
| Aug 2026 | Op 40 (Pump Install), Op 50 (Electrical) | ~$5,670 |
| Sep 2026 | Op 60 (FAT) | ~$1,950 |

**How to complete an operation:**
1. Open the Work Order
2. Navigate to the Operations subtab
3. Select the operation to complete
4. Enter actual hours (can differ from estimated for demo realism)
5. Mark the operation status as "Complete"
6. Save -- NetSuite posts labor cost (actual hours × work center labor rate) and overhead (actual hours × work center overhead rate) to the project

#### Work Order Issue (Material Consumption)

Separately from operation completion, issue BOM components to the work order to post material costs:

**Navigation:** Transactions > Manufacturing > Work Order Issue

1. Select the work order
2. Select components to issue (e.g., issue RO membranes and pressure vessels when Op 20 begins)
3. Issue components -- this moves materials from inventory to WIP (1400) and posts costs to the project via 5200 Project Material Cost

**Demo tip:** Issue materials in batches that align with the operation sequence:
- Before Op 10: Issue MAT-SS-FRAME (skid frame)
- Before Op 20: Issue MAT-RO-MEMBRANE, MAT-PV-HOUSING
- Before Op 40: Issue MAT-HP-PUMP
- Before Op 50: Issue MAT-CONTROLS, MAT-VALVES-KIT

#### Work Order Completion (Final Build)

When all operations are complete and all materials issued:

**Navigation:** Transactions > Manufacturing > Build Work Orders

1. Select the work order
2. Confirm all operations show "Complete" status
3. Build the assembly -- this completes the work order, moves the finished assembly out of WIP into finished goods (or directly to the project)
4. The work order status changes to "Built"

**Cost flow summary for the work order:**
- **Material costs** (BOM component issues): Dr. 5200 Project Material Cost / Cr. 1400 WIP
- **Labor costs** (operation completions): Dr. 5100 Project Labor Cost / Cr. work center labor accrual
- **Overhead costs** (operation completions): Dr. 5400 Project Overhead / Cr. work center overhead accrual
- All costs accumulate on the project record and feed the cost-to-cost percent complete

### 9.5 Monthly Cost Buildup for Demo

To match the demo scenario's month-by-month progression, post costs to achieve these cumulative totals:

| Period | Target Cumulative Cost | Costs to Enter This Period |
|--------|----------------------|---------------------------|
| Apr 2026 | $65,000 | $65,000 in labor, initial POs, design expenses |
| May 2026 | $160,000 | $95,000 in material receipts, continued engineering labor |
| Jun 2026 | $300,000 | $140,000 in materials, fabrication labor begins |
| Jul 2026 | $480,000 | $180,000 in heavy fabrication labor and materials |
| Aug 2026 | $640,000 | $160,000 in fabrication completion, testing prep |
| Sep 2026 | $770,000 | $130,000 in FAT, shipping prep, final assembly |

**Shortcut for the demo:** You do not need to enter dozens of individual transactions. Create a few representative transactions per month (1-2 time entries, 1-2 vendor bills, 1 expense report) and supplement with a direct Journal Entry coded to the project to reach the target cost total. For example:

```
Demo cost adjustment JE for April:
   Dr. 5100 Project Labor Cost       $12,000    (Sarah Chen time)
   Dr. 5200 Project Material Cost    $48,000    (POs/receipts)
   Dr. 5500 Project Travel           $5,000     (expense reports)
      Cr. Various payable/accrual accounts        $65,000

   Set "Name/Job" on each JE line to: AquaClear - 500 GPM RO System
```

**IMPORTANT:** Journal entries coded to a project DO accumulate in the project cost ledger, but they may not flow through the standard costing channels the same way time entries and vendor bills do. For the demo, this is acceptable. In production, all costs should flow through proper source transactions.

### 9.6 EAC Update (Estimate at Completion Revision)

The demo scenario shows an EAC change in June from $875,000 to $890,000, representing a cost overrun discovery.

**Navigation:** Open the Project record > Edit > Financial subtab > Project Cost-to-Cost Percent Complete subtab

Update the cost budget fields to reflect the revised EAC:
- **Non Labor Cost Budget:** Increase by $15,000 (from $490,000 to $505,000)
- **Total budget:** $385,000 (labor) + $505,000 (non-labor) = **$890,000**

Also update the **Estimated Cost** field (if used elsewhere for reporting) to $890,000.

**When to do this in the demo:** After posting June costs but before running the June Cost-to-Cost Percent Complete update and revenue recognition. This shows how a cost overrun impacts the percent complete and cascades through to revenue recognition.

**Percent complete impact:**
- At original EAC ($875K): $300,000 / $875,000 = 34.3%
- At revised EAC ($890K): $300,000 / $890,000 = 33.7%
- Revenue difference: ($1,033,465 x 34.3%) - ($1,033,465 x 33.7%) = ~$6,201 less equipment revenue recognized

This is a powerful demo moment -- it shows the auditable impact of a cost reforecast on revenue recognition.

---

## 10. Phase 9: Revenue Recognition Processing

### 10.1 Monthly Revenue Recognition Run

At each period-end, the revenue recognition process involves two steps:
1. **Update the project percent complete** using the Cost-to-Cost SuiteApp (this must happen first)
2. **Process revenue plans** in ARM (reads the updated percent complete and posts revenue JEs)

#### Step 1: Update Project Cost-to-Cost Percent Complete

**Navigation:** Transactions > Customers > Project Cost Percent Complete

1. Select the **Subsidiary** and filter to the AquaClear project
2. Select the **Accounting Period** being closed (e.g., April 2026)
3. Verify all cost transactions for the period have been posted (time entries, vendor bills, expense reports, JEs)
4. Click **Submit** to calculate and update the percent complete

The SuiteApp writes the calculated percent complete to the project's Percent Complete Override sublist. Verify the value on the project record before proceeding.

**If the EAC changed this period:** Update the Labor Cost Budget and Non Labor Cost Budget fields on the project's Financial subtab BEFORE running the percent complete update (see Section 6.3, Step 3).

#### Step 2: Process Revenue Plans

**Navigation:** Transactions > Financial > Revenue Recognition > Process Revenue Plans

**Steps:**
1. Set the "Posting Period" to the period being closed (e.g., April 2026)
2. Filter by Customer or Revenue Arrangement to find the AquaClear arrangement
3. Select the Revenue Plans to process
4. Click "Process"

ARM will calculate the incremental revenue to recognize for each element:

#### Equipment Build -- Percent Complete Recognition

With the updated 5-element allocation, equipment revenue allocation is $1,033,465.

| Period | Cumul. Cost | EAC | % Complete | Cumul. Rev Recognized | Incremental Rev This Period |
|--------|-----------|-----|-----------|----------------------|---------------------------|
| Apr 2026 | $65,000 | $875,000 | 7.43% | $76,786 | $76,786 |
| May 2026 | $160,000 | $875,000 | 18.29% | $189,011 | $112,225 |
| Jun 2026 | $300,000 | $890,000 | 33.71% | $348,348 | $159,337 |
| Jul 2026 | $480,000 | $890,000 | 53.93% | $557,223 | $208,875 |
| Aug 2026 | $640,000 | $880,000 | 72.73% | $751,611 | $194,388 |
| Sep 2026 | $770,000 | $880,000 | 87.50% | $904,282 | $152,671 |

**Note:** These numbers reflect the equipment-only allocation of $1,033,465 (down from the original $1,112,500 in the requirements doc, because installation is now a separate element). Installation revenue of $76,772 is recognized separately as a point-in-time event when installation is complete.

**Note:** The EAC changes again in August (from $890K to $880K) representing a favorable cost adjustment. Update the project Estimated Cost accordingly before processing August rev rec.

### 10.2 Revenue Recognition Journal Entry (Generated by ARM)

For April 2026, ARM generates a journal entry similar to:

```
Revenue Recognition JE -- April 2026
   Dr. 1360 Unbilled Receivable       $76,786
      Cr. 4100 Equipment Revenue         $76,786
```

**Combined with the billing activity:** In April, a $250,000 milestone invoice was issued:

```
Billing JE -- April 2026
   Dr. 1200 Accounts Receivable       $250,000
      Cr. 2360 Deferred Revenue           $250,000
```

**Net position at end of April:**
- Revenue recognized: $76,786 (equipment only -- installation, training, warranty, and spare parts not yet delivered)
- Amount billed: $250,000
- Overbilled by: $173,214 (Contract Liability)
- Balance sheet: $250,000 in Deferred Revenue less $76,786 reclassed to Revenue = $173,214 net liability

### 10.3 Point-in-Time Revenue Events

#### Installation Revenue
When installation is complete and accepted (assume October/November 2026):
1. Open the Revenue Arrangement
2. Navigate to the Installation Revenue Element
3. Manually trigger recognition (or mark the Installation project task as complete)
4. ARM posts:
```
   Dr. 2360 Deferred Revenue (or 1360 Unbilled Receivable)    $76,772
      Cr. 4500 Installation Revenue                               $76,772
```

#### Training Revenue
When the training is delivered (assume November 2026):
1. Open the Revenue Arrangement
2. Navigate to the Training Revenue Element
3. Manually trigger recognition (or create a fulfillment record against SO line 3)
4. ARM posts:
```
   Dr. 2360 Deferred Revenue (or 1360 Unbilled Receivable)    $24,606
      Cr. 4200 Training Revenue                                   $24,606
```

#### Spare Parts Revenue
When the spare parts kit is shipped (assume September/October 2026):
1. Same process as training
2. ARM posts $41,338 to 4400 Spare Parts Revenue

#### Warranty Revenue
After setting start/end dates on the warranty element (Phase 7.4):
- ARM automatically creates a 24-month ratable plan
- Each month from Dec 2026 through Nov 2028, approximately $3,076 is recognized ($73,819 / 24)
- Process Revenue Plans monthly to post these entries

---

## 11. Phase 10: Saved Searches and Reports

These searches power the dashboard and provide the financial visibility McNish needs.

### 11.1 WIP Schedule Report (Saved Search)

This is the most critical report for an ETO manufacturer. It shows the contract asset/liability position per project.

**Navigation:** Reports > New Search > Type: Transaction

| Field | Setting |
|-------|---------|
| **Search Title** | WIP Schedule by Project |
| **Search Type** | Transaction |

**Criteria (Filters):**
- Type: is any of Invoice, Journal Entry, Revenue Recognition Journal
- Customer:Project: is not empty
- Status: not Voided

**Results (Columns):**

| Column | Summary Type | Custom Label |
|--------|-------------|-------------|
| Name (Customer:Project) | Group | Project |
| Formula (Currency): SUM of invoice amounts | Sum | Total Billed |
| Formula (Currency): SUM of rev rec JE amounts to revenue accounts | Sum | Revenue Recognized |
| Formula (Currency): Revenue Recognized - Total Billed | Sum | Under/(Over) Billing |

**Practical approach for the demo:** Building this as a single saved search with formulas that parse transaction types is complex. A more practical approach is to create three component searches and combine them on a dashboard:

**Search 11.1a: Billings by Project**
- Type: Transaction
- Filters: Type = Invoice; Main Line = Yes
- Columns: Customer:Project (Group), Amount (Sum, label "Total Billed")

**Search 11.1b: Revenue Recognized by Project**
- Type: Transaction
- Filters: Type = Journal; Account = any of (4100, 4200, 4300, 4400, 4500)
- Columns: Customer:Project (Group), Credit Amount (Sum, label "Revenue Recognized")

**Search 11.1c: Costs to Date by Project**
- Type: Transaction
- Filters: Customer:Project is not empty; Account = any of (5100, 5200, 5300, 5400, 5500); Main Line = No
- Columns: Customer:Project (Group), Debit Amount (Sum, label "Total Cost to Date")

**Alternative -- SuiteQL approach:** For a single-query WIP schedule, SuiteQL can join across transaction types more cleanly:

```sql
SELECT
    p.companyname AS project_name,
    SUM(CASE WHEN t.type = 'CustInvc' THEN tl.netamount ELSE 0 END) AS total_billed,
    SUM(CASE WHEN t.type = 'Journal' AND a.acctnumber IN ('4100','4200','4300','4400','4500')
        THEN tl.credit ELSE 0 END) AS revenue_recognized,
    SUM(CASE WHEN a.acctnumber IN ('5100','5200','5300','5400','5500')
        THEN tl.debit ELSE 0 END) AS total_cost
FROM transaction t
JOIN transactionline tl ON t.id = tl.transaction
JOIN account a ON tl.account = a.id
JOIN entity p ON tl.entity = p.id
WHERE p.type = 'Job'
GROUP BY p.companyname
```

**Note:** SuiteQL can be executed via the SuiteQL Workbook (Analytics > SuiteQL) or N/query module. For the demo dashboard, saved searches are simpler to display as portlets.

### 11.2 Project Profitability Search

**Navigation:** Reports > New Search > Type: Job (Project)

| Field | Setting |
|-------|---------|
| **Search Title** | Project Profitability Summary |
| **Search Type** | Job |

**Columns:**

| Column | Source | Summary | Label |
|--------|--------|---------|-------|
| Project Name | Name | Group | Project |
| Actual Cost | -- | Sum | Actual Cost to Date |
| Estimated Cost | -- | (no summary, from project record) | Estimated Total Cost (EAC) |
| Formula (Percent): Actual Cost / Estimated Cost | -- | -- | % Complete |
| Formula (Currency): Contract Value - Actual Cost | -- | -- | Projected Gross Profit |
| Formula (Percent): (Contract Value - Estimated Cost) / Contract Value | -- | -- | Target Margin % |

**Simpler Alternative:** Use the built-in Project Profitability report:
**Navigation:** Reports > Project > Project Profitability

This native report shows budget vs. actual by project and task. Verify it is available after enabling the Project Profitability feature.

### 11.3 Revenue Backlog Search

Shows remaining unrecognized contract value -- critical for forecasting.

**Navigation:** Reports > New Search > Type: Revenue Element (or Revenue Arrangement)

| Field | Setting |
|-------|---------|
| **Search Title** | Revenue Backlog by Project |
| **Search Type** | Revenue Plan |

**Columns:**

| Column | Summary | Label |
|--------|---------|-------|
| Revenue Arrangement | Group | Arrangement |
| Allocated Amount | Sum | Total Contract Value |
| Recognized Amount | Sum | Revenue Recognized to Date |
| Formula: Allocated - Recognized | Sum | Remaining Backlog |

### 11.4 Budget vs. Actual by Task

**Navigation:** Reports > New Search > Type: Project Task

| Column | Summary | Label |
|--------|---------|-------|
| Project | Group | Project |
| Task Name | Group | Task |
| Estimated Cost | -- | Budget |
| Actual Cost | Sum | Actual |
| Formula: Actual - Budget | -- | Variance |
| Formula: (Actual / Budget) x 100 | -- | % of Budget Used |

### 11.5 Monthly Revenue Trend

**Navigation:** Reports > New Search > Type: Transaction

- Filters: Type = Journal; Account = any of (4100, 4200, 4300, 4400, 4500); Posting = Yes
- Columns:
  - Posting Period (Group)
  - Account (Group)
  - Credit Amount (Sum, label "Revenue")
- Sort by Posting Period ascending

This shows revenue buildup over time by category -- a powerful demo visual.

---

## 12. Phase 11: Dashboard Configuration

### 12.1 Create a Demo Dashboard

**Navigation:** Home > Set Up Dashboard (or Personalize Dashboard)

For the demo, configure two role-specific dashboards:

#### Dashboard 1: Project Manager View

| Portlet Position | Content | Type |
|-----------------|---------|------|
| Column 1, Row 1 | **Project Status Summary** -- Key Metrics: project name, % complete, days remaining, next milestone | KPI Meter or Custom Portlet |
| Column 1, Row 2 | **Budget vs. Actual by Task** (Search 11.4) | Search Results portlet |
| Column 2, Row 1 | **Project Gantt Chart** -- Native project Gantt | Gantt chart portlet (built-in) |
| Column 2, Row 2 | **Recent Time Entries** -- Last 10 time entries for the project | Search Results portlet |
| Column 3, Row 1 | **Project Milestones** -- Upcoming billing milestones and their status | Custom search or reminder portlet |

#### Dashboard 2: Controller / CFO View

| Portlet Position | Content | Type |
|-----------------|---------|------|
| Column 1, Row 1 | **WIP Schedule** (Search 11.1) | Search Results portlet |
| Column 1, Row 2 | **Revenue Backlog** (Search 11.3) | Search Results portlet |
| Column 2, Row 1 | **Monthly Revenue Trend** (Search 11.5) | Chart portlet (line chart by period) |
| Column 2, Row 2 | **Project Profitability** (Search 11.2) | Search Results portlet |
| Column 3, Row 1 | **Contract Asset/Liability Position** -- Net underbilling/overbilling | KPI portlet |
| Column 3, Row 2 | **EAC Revision Log** -- Shortcut to project revision history | Shortcut portlet |

### 12.2 Adding Portlets

For each saved search portlet:
1. On the dashboard, click "Personalize" (gear icon)
2. Click "Add Content" > "List" (for search results) or "Custom Portlet"
3. Select the saved search
4. Set display preferences (number of rows, column visibility)
5. Drag to desired position

For the Gantt chart:
1. Navigate to the Project record
2. The Gantt view is available on the Project > Tasks subtab
3. To add to the dashboard, use a "Shortcut" portlet linking to the project's task view

### 12.3 KPI Setup

**Navigation:** Setup > Company > KPI Setup (or Customization > KPI Scorecards)

Create KPIs for the demo:

| KPI | Source | Display |
|-----|--------|---------|
| Open Project Value | Sum of contract value for In Progress projects | Currency |
| Average Project Margin | Avg (contract value - EAC) / contract value for active projects | Percentage |
| Total Backlog | Sum of unrecognized revenue across all active arrangements | Currency |
| Projects Over Budget | Count of projects where actual cost > budgeted cost | Count |

---

## 13. Demo Walkthrough Script

This section defines the recommended order for walking McNish Water through the demo. Each "scene" builds on the prior, telling the story of a project from order to completion.

### Scene 1: The Starting Point (5 minutes)

**Screen:** Dashboard -- CFO View

**Narrative:** "Let's start where your controller would begin their day. This dashboard shows all active projects, their WIP positions, revenue backlog, and profitability at a glance. Today we're going to walk through your AquaClear project from order entry through revenue recognition."

**Key points to highlight:**
- All data is real-time -- no batch processing needed for dashboard updates
- Drill-down from any number to the underlying transactions
- Role-based views -- the CFO sees financials, the PM sees tasks and schedules

### Scene 2: Contract Entry -- Sales Order (10 minutes)

**Screen:** Sales Order for AquaClear

**Narrative:** "When McNish wins the AquaClear contract, the first step is entering the Sales Order. Each deliverable -- the RO system, training, warranty, spare parts -- is a separate line item. This is important because ASC 606 requires us to identify and account for each performance obligation separately."

**Show:**
1. Open the existing Sales Order (or create a new one live)
2. Walk through the five line items and their amounts — emphasize that each performance obligation is a separate line
3. Point out the Project link on the equipment and installation lines
4. Point out the billing schedule on the Billing subtab
5. Save the SO and navigate to the auto-created Revenue Arrangement

### Scene 3: Revenue Arrangement -- ASC 606 Allocation (10 minutes)

**Screen:** Revenue Arrangement record

**Narrative:** "When the Sales Order was saved, NetSuite automatically created this Revenue Arrangement. This is your ASC 606 engine. It identified five performance obligations — equipment build, installation, training, warranty, and spare parts — applied standalone selling prices using your expected cost plus margin methodology, and allocated the $1.25 million contract price across them proportionally."

**Show:**
1. Five Revenue Elements with their SSPs and allocated amounts
2. The allocation math: $1.25M allocated in proportion to SSP totals of $1.27M
3. Open the Equipment Build element -- show the Percent Complete recognition rule linked to the project
4. Open the Installation element -- show the point-in-time rule (distinct from equipment because a third party could install)
5. Open the Warranty element -- show the ratable recognition over 24 months
6. Explain that this allocation is auditable and locked -- it does not change unless there is a formal change order (contract modification)

**Demo talking point:** "Your auditors will ask how you determined standalone selling prices. NetSuite stores the fair value formulas and the resulting allocations as a permanent record. Every arrangement is a complete audit trail of your ASC 606 Step 4 analysis."

### Scene 4: Project Setup and Planning (10 minutes)

**Screen:** Project record -- AquaClear - 500 GPM RO System

**Narrative:** "On the operations side, the project record is where your project managers live. It tracks the schedule, tasks, budgets, and resources."

**Show:**
1. Project header: customer link, dates, estimated cost (EAC), status
2. Tasks subtab: seven project phases with dates and dependencies
3. Switch to Gantt view to show the visual timeline
4. Budget subtab: budget by task and cost category
5. Financial subtab: current percent complete, actual cost vs. estimated cost

### Scene 5: Cost Accumulation -- How Costs Flow to the Project (10 minutes)

**Show each transaction type briefly:**

**5a. Time Entry**
- Open a time entry for Sarah Chen
- Show: employee, project, task, hours, date
- Explain: "The system multiplies hours by Sarah's cost rate ($75/hr) to calculate $3,000 in labor cost for this week, posted directly to the project."

**5b. Purchase Order / Vendor Bill**
- Open a PO for RO membranes
- Show: vendor, item, amount, project coding
- Explain: "When the bill is received, the $20,400 material cost posts to the project cost ledger automatically."

**5c. Expense Report**
- Open the site visit expense report
- Show: employee, project coding, expense categories
- Explain: "Travel and incidental expenses are captured through expense reports and coded to the project."

**5d. Work Order with Manufacturing Routing**
- Open the work order for the assembly build
- Show: assembly item, BOM components, project link
- **Click the Operations subtab** -- show the six routing operations (Frame Fabrication → Membrane Install → Piping → Pump Install → Electrical → FAT)
- Show that each operation has a work center, estimated hours, and estimated cost
- Show a completed operation and the labor cost it posted to the project
- Explain: "The work order manages the entire fabrication process. Each operation represents a production step with its own work center and cost rate. As your shop floor completes operations, labor costs post automatically to the project. Material costs flow when components are issued from inventory. This gives you operation-level visibility into where your fabrication costs are accumulating -- not just a lump sum, but a breakdown by welding, assembly, electrical, and testing."

### Scene 6: The Magic -- Revenue Recognition (15 minutes)

This is the core of the demo. Show how costs drive revenue recognition.

**Screen:** Revenue Plan for Equipment Build element

**Narrative:** "Now let's see how all of this comes together for revenue recognition. It is the end of April. We have $65,000 in costs on the project against an estimated total of $875,000. Let's calculate the percent complete and recognize revenue."

**Show:**
1. Project record: actual cost = $65,000, cost budget = $875,000
2. **Run the Cost-to-Cost Percent Complete update** (Transactions > Customers > Project Cost Percent Complete) — select the project, set period to April 2026, click Submit. Show the calculated 7.4% written to the project's Percent Complete Override sublist.
3. Project record: verify % complete = 7.4% on the Financial subtab
4. Process Revenue Plans for April 2026
5. Show the generated journal entry: $76,786 equipment revenue recognized
6. Walk through the math: 7.4% x $1,033,465 allocated equipment revenue = $76,786
7. Note that installation ($76,772), training ($24,606), warranty ($73,819), and spare parts ($41,338) are still sitting in deferred revenue — none of those obligations have been satisfied yet

**Demo talking point:** "The Cost-to-Cost SuiteApp automates the percent complete calculation. Each month-end, you run the update to calculate actual costs divided by the budget, and the result feeds directly into ARM's revenue recognition engine. No spreadsheets, no manual calculations — the system computes the percent complete from real transaction data and recognizes the correct amount of revenue."

**Then show the overbilling position:**
- "We billed $250,000 as a deposit, but only recognized $76,786 in revenue. The difference — $173,214 — sits on the balance sheet as a contract liability. This is the overbilling position."
- Navigate to the WIP Schedule search to show this

**Then fast-forward to July:**
- "By July, we have $480,000 in costs and are 54% complete. Equipment revenue recognized is $557,223 against $625,000 billed. As we approach installation and delivery, those point-in-time obligations will also recognize, accelerating the revenue catch-up."

### Scene 7: EAC Change Impact (5 minutes)

**Narrative:** "In June, the project manager discovers that material costs will be $15,000 higher than originally estimated. They update the Estimate at Completion from $875,000 to $890,000."

**Show:**
1. Edit the project -- update the Cost-to-Cost budget fields: increase Non Labor Cost Budget by $15,000 (total budget now $890,000 to match revised EAC)
2. Run the Cost-to-Cost Percent Complete update for June — show the impact on percent complete: 33.7% instead of 34.3%
3. Process June revenue recognition -- show the lower revenue number
4. Explain: "This is the catch-up adjustment. ASC 606 requires cumulative catch-up accounting when estimates change. When the project manager updates the cost estimate, the percent complete recalculates automatically, and the revenue adjustment flows through."

**Demo talking point:** "Your auditors will want to see the history of EAC changes. NetSuite's system notes capture every edit to the estimated cost field, creating a full audit trail of who changed what, when, and the resulting revenue impact."

### Scene 8: Change Order Impact (5 minutes)

**Screen:** Sales Order edit > Revenue Arrangement modification

**Narrative:** "AquaClear requests a design change mid-project — an additional chemical dosing system. McNish approves a $50,000 change order. Let's see how this flows through the system."

**Show:**
1. Edit the Sales Order — increase the equipment line by $50,000 (new total $1,300,000)
2. ARM detects the modification and applies cumulative catch-up treatment
3. Show the updated Revenue Arrangement — all five elements are reallocated based on the new $1.3M transaction price using the same SSP ratios
4. Show the catch-up revenue adjustment journal entry
5. Explain: "The entire change order process — from contract modification through ASC 606 reallocation to revenue catch-up — is handled natively. Your auditors can trace the original arrangement, the modification event, and the revised allocations."

### Scene 9: Milestone Invoice (5 minutes)

**Screen:** Invoice generated from billing schedule

**Narrative:** "When the customer approves the design and milestone 2 is triggered, we generate a $375,000 invoice directly from the billing schedule. Note that this has nothing to do with revenue -- it is purely a contractual billing event."

**Show:**
1. Generate an invoice from the billing schedule (or show a pre-created one)
2. Walk through the GL impact: Dr. A/R, Cr. Deferred Revenue
3. Show that revenue recognition is completely independent of billing

### Scene 10: Reporting and Visibility (10 minutes)

**Screen:** Dashboard and saved searches

**Show each report:**

1. **WIP Schedule:** Project-by-project view of billings vs. revenue recognized vs. cost = margin and over/under billing position
2. **Project Profitability:** Budget vs. actual with variance analysis
3. **Revenue Backlog:** Remaining unrecognized contract value -- critical for investor communications and forecasting
4. **Monthly Revenue Trend:** Show revenue building month over month in the equipment revenue account

### Scene 11: Project Completion and Beyond (5 minutes)

**Narrative:** "When the project completes, the final milestones fire: 100% equipment revenue is recognized, training revenue recognizes when training is delivered, spare parts recognize at shipment, and the warranty begins its 24-month ratable recognition."

**Show:**
1. Final revenue recognition bringing equipment to 100%
2. Installation revenue recognized point-in-time when installation is accepted
3. Training recognition event
4. Warranty plan showing ratable monthly recognition for 24 months going forward
5. Final project profitability report showing actual margin vs. target

**Closing talking point:** "Everything we showed today -- the five-element ASC 606 allocation, the cost-to-cost percent complete method, the distinct installation obligation, the decoupled billing, the change order reallocation, the WIP schedule -- all of this is running on native NetSuite modules with configuration only. No custom code. No spreadsheets. One integrated system from order entry to financial close. Compare that to managing this in Excel today."

---

## 14. Areas Requiring Scripting

This section identifies capabilities that **cannot** be achieved through native configuration alone and would require SuiteScript in a production implementation.

### 14.1 Project Percent Complete to ARM Sync

**Risk Level:** LOW -- Resolved by the Cost-to-Cost SuiteApp

**Issue (Original):** ARM's "Project Percent Complete" source on the Revenue Recognition Rule expects the project's percent complete value to be current. The concern was that the percent complete might not automatically recalculate before ARM reads it.

**Resolution:** The **Project Cost-to-Cost Percent Complete SuiteApp** (installed in Section 2.9, configured in Section 6.3) handles this. The SuiteApp calculates `Actual Cost / Cost Budget` and writes the result to the project's Percent Complete Override field, which ARM reads when revenue plans are processed.

**Monthly workflow:** The percent complete update is a semi-manual step — the consultant runs it from Transactions > Customers > Project Cost Percent Complete before processing revenue plans each period (see Section 10.1). The SuiteApp also includes a scheduled script deployment (`customdeploy_c2c_scheduled_mr_script`) that can be configured to run automatically before period-end close, eliminating the manual step in production.

**No custom scripting is required for this integration.** The SuiteApp provides the complete calculation and sync mechanism out of the box.

### 14.2 Automated Contract Asset/Liability Reclassification

**Risk Level:** LOW -- Nice to have, not required for demo

**Issue:** ASC 606 requires presenting contract assets and contract liabilities as separate line items on the balance sheet. The net of Unbilled Receivable and Deferred Revenue tells you the position, but reclassifying between the Contract Asset (1350) and Contract Liability (2350) accounts based on the net position per project typically requires a period-end reclassification journal entry.

**Native workaround for demo:** Skip the reclassification and simply show the WIP schedule search which calculates the net position. Explain that in production, a month-end reclassification JE (which could be scripted or manual) would move the net balance into the proper balance sheet account.

### 14.3 EAC Change Log / Revision History Report

**Risk Level:** LOW -- Demo can use System Notes

**Issue:** There is no native "EAC Revision History" report. NetSuite System Notes capture field-level changes on the project record, but extracting them into a clean report requires either a System Notes saved search or a custom record to log EAC changes formally.

**Demo approach:** Show the System Notes subtab on the project record. Filter for changes to the "Estimated Cost" field. This demonstrates the audit trail without scripting.

**Production recommendation:** A User Event script on the Project record (afterSubmit) that writes EAC change events to a custom "Project EAC History" record with fields for: project, old EAC, new EAC, change reason (text), changed by, change date. This provides a clean reporting surface for auditors.

### 14.4 Automated Milestone Billing Triggers

**Risk Level:** LOW -- Manual process is acceptable for demo and likely for production

**Issue:** In the demo, milestone invoices are generated manually or semi-manually from the billing schedule. In production, McNish may want milestone billing to trigger automatically when a project task reaches a certain status (e.g., "Design Approval" task marked complete triggers the $375,000 invoice).

**Demo approach:** Use manual invoice generation. Explain that automation is possible via workflow or script in production.

---

## 15. Discovery Questions -- Resolved Decisions

The following business questions have been answered by McNish Water. These decisions are reflected throughout the configuration plan above.

| # | Question | McNish Answer | Configuration Impact |
|---|----------|--------------|---------------------|
| 1 | **Contract type?** | All fixed-price | No variable consideration modeling needed in ARM. Transaction price = contract amount. |
| 2 | **Is installation distinct?** | Yes -- distinct obligation | 5th revenue element added with own SSP ($78K), fair value formula, and point-in-time recognition rule. |
| 3 | **SSP estimation method?** | Expected cost plus margin | Fair value formulas use estimated cost + 30% target margin for equipment and installation. Training, warranty, and spare parts use observable SSPs. |
| 4 | **EAC update frequency?** | Monthly | Monthly rev rec processing aligned with financial close. Project managers update EAC every month-end. |
| 5 | **Labor rate basis?** | Standard cost rates | Predefined loaded rates per role set on employee records ($75/hr engineering, $55/hr fabrication). Includes burden. |
| 6 | **Multiple subsidiaries?** | Single entity | No OneWorld needed. No intercompany accounting. Simplest subsidiary configuration. |
| 7 | **Retainage provisions?** | No retainage | Straightforward milestone billing. No Retainage Receivable account needed. |
| 8 | **Warranty structure?** | 1-year standard assurance + optional extended | Standard 1-year warranty is assurance-type (not a separate performance obligation -- accrued as estimated cost). Extended warranty is a service-type obligation with ratable recognition. |
| 9 | **Liquidated damages?** | No penalty clauses | No variable consideration constraint analysis needed. Transaction price is fixed and known. |
| 10 | **Current system?** | Spreadsheets / manual | Clean start -- no data migration from prior ERP. Demo should emphasize elimination of manual processes and spreadsheet risk. |
| 11 | **Change order process?** | Formal CO, adds to contract value | ARM arrangement modification configured with cumulative catch-up treatment as default. |
| 12 | **Overhead methodology?** | Burden rate on labor hours | Burden baked into standard cost rates on employee records. No separate allocation calculation needed. |
| 13 | **Spare parts kits?** | Standardized kits | Kit item type with predefined BOM of standard spare components. Same kit for each machine type. |
| 14 | **Manufacturing model?** | In-house with routings | McNish manufactures in-house. Manufacturing Routing and Work Center features enabled. Routing operations define fabrication steps (welding, assembly, electrical, testing) with work center labor rates. Operation-level cost tracking on work orders feeds project costs. |

### 15.1 Remaining Open Items for Production

The following items were not blockers for the demo but should be addressed during production implementation:

| # | Item | Notes |
|---|------|-------|
| 1 | **Document SSP policy** | McNish must create a written SSP estimation policy (expected cost + margin methodology) with supporting analysis for auditor review |
| 2 | **Finalize burden rates** | Current rates are representative. McNish needs to complete a burden rate study to determine actual rates by role/department |
| 3 | **Standard warranty cost accrual** | Determine the estimated cost of the 1-year assurance warranty for accrual purposes (e.g., 2% of equipment cost). Configure a warranty expense accrual JE template |
| 4 | **Change order approval workflow** | Define the internal approval workflow for change orders before they modify the SO/arrangement in NetSuite |
| 5 | **Kit item BOM definition** | Define the exact components and quantities for each standardized spare parts kit by machine type |
| 6 | **Employee cost rate schedule** | Set up standard cost rates for all roles that will enter time against projects, not just the two demo employees |
| 7 | **Work center rate validation** | Validate work center labor, overhead, and machine rates against actual shop floor costs. Current rates are representative for demo. |
| 8 | **Manufacturing routing templates** | Define standard routing templates for each machine type/size McNish manufactures. The demo uses a single routing for the 500 GPM RO system. |

---

## Appendix A: GL Account Reference

Complete chart of accounts additions for the McNish Water demo:

| Account # | Account Name | Type | Normal Balance | Purpose |
|-----------|-------------|------|---------------|---------|
| 1350 | Contract Assets (Underbillings) | Other Current Asset | Debit | ASC 606 balance sheet -- revenue > billings |
| 1360 | Unbilled Receivable | Other Current Asset | Debit | ARM rev rec debit account |
| 1400 | Work in Process | Other Current Asset | Debit | Cost accumulation during build |
| 2350 | Contract Liabilities (Overbillings) | Other Current Liability | Credit | ASC 606 balance sheet -- billings > revenue |
| 2360 | Deferred Revenue | Other Current Liability | Credit | Milestone billings before rev rec |
| 4100 | Equipment Revenue | Income | Credit | Over-time equipment rev rec (design + fabrication) |
| 4200 | Training Revenue | Income | Credit | Point-in-time training delivery |
| 4300 | Warranty Revenue | Income | Credit | Ratable warranty recognition (service-type only) |
| 4400 | Spare Parts Revenue | Income | Credit | Point-in-time parts delivery |
| 4500 | Installation Revenue | Income | Credit | Point-in-time installation completion |
| 5100 | Project Labor Cost | COGS | Debit | Labor from time entries (includes burden) |
| 5200 | Project Material Cost | COGS | Debit | Materials from POs/WOs |
| 5300 | Project Subcontractor Cost | COGS | Debit | Subcontractor vendor bills |
| 5400 | Project Overhead / Burden | COGS | Debit | Allocated overhead (if tracked separately from labor burden) |
| 5500 | Project Travel & Expense | COGS | Debit | Employee expense reports |

---

## Appendix B: Item Reference

| Item ID | Item Name | Type | Income Account | COGS Account | ARM Element Mapping |
|---------|-----------|------|---------------|-------------|-------------------|
| EQUIP-CUSTOM-BUILD | Custom Equipment Build | Service | 4100 | -- | Percent Complete - Cost to Cost |
| SVC-INSTALLATION | Installation Services | Service | 4500 | -- | Point in Time - Installation Complete |
| SVC-TRAINING | Operator Training | Service | 4200 | -- | Point in Time - Event Based |
| SVC-WARRANTY-EXT | Extended Warranty | Service | 4300 | -- | Ratable - Service Period |
| PARTS-SPARE-KIT | Spare Parts Kit | Kit | 4400 | 5200 | Point in Time - Delivery |
| ASSY-RO-500GPM | 500 GPM RO System Assembly | Assembly | -- | 5200 | (not on SO; used for WO only) |
| MAT-RO-MEMBRANE | RO Membrane Elements | Inventory | -- | 5200 | (BOM component) |
| MAT-PV-HOUSING | Pressure Vessel Housing | Inventory | -- | 5200 | (BOM component) |
| MAT-HP-PUMP | High-Pressure Pump Assembly | Inventory | -- | 5200 | (BOM component) |
| MAT-SS-FRAME | Stainless Steel Skid Frame | Inventory | -- | 5200 | (BOM component) |
| MAT-CONTROLS | PLC Control Panel Assembly | Inventory | -- | 5200 | (BOM component) |
| MAT-VALVES-KIT | Valve and Piping Kit | Inventory | -- | 5200 | (BOM component) |

---

## Appendix C: Work Center and Routing Reference

### Work Centers

| Work Center ID | Name | Labor Rate | Overhead Rate | Machine Rate | Description |
|---------------|------|-----------|--------------|-------------|-------------|
| WC-WELD | Welding Bay | $55.00/hr | $15.00/hr | $10.00/hr | Cutting, welding, and frame fabrication |
| WC-ASSY | Mechanical Assembly | $55.00/hr | $15.00/hr | $5.00/hr | General mechanical assembly and piping |
| WC-ELEC | Electrical Integration | $65.00/hr | $15.00/hr | $5.00/hr | Electrical wiring, controls, instrumentation |
| WC-TEST | Test & QA Station | $65.00/hr | $15.00/hr | $20.00/hr | Hydrostatic testing, FAT, performance verification |

### Manufacturing Routing: RO-500GPM-ROUTING

| Op # | Operation Name | Work Center | Setup + Run Hrs | Est. Cost (Labor + OH) |
|------|---------------|-------------|-----------------|----------------------|
| 10 | Frame Fabrication | WC-WELD | 44 | $3,080 |
| 20 | Membrane & Vessel Install | WC-ASSY | 34 | $2,380 |
| 30 | Piping & Valve Assembly | WC-ASSY | 50 | $3,500 |
| 40 | Pump Installation | WC-ASSY | 17 | $1,190 |
| 50 | Electrical & Controls | WC-ELEC | 60 | $4,800 |
| 60 | Factory Acceptance Test | WC-TEST | 26 | $2,080 |
| **TOTAL** | | | **231** | **$17,030** |

---

*End of Implementation Plan*
