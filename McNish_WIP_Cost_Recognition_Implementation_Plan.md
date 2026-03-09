# McNish Water — WIP-Based Cost Recognition & Revenue Engine

> **Purpose:** Detailed implementation plan for routing all project costs through Work-in-Process (WIP), calculating percent complete from WIP balances, and recognizing costs in lockstep with ASC 606 revenue recognition.
>
> **Approach:** Approach C — Full WIP with custom Suitelet replacing the Cost-to-Cost SuiteApp's percent complete function.
>
> **Date:** March 2026
>
> **Prerequisite:** The base McNish demo environment must be configured per the main Implementation Plan (Phases 1–7). This document replaces Phase 8 (Cost Accumulation) and Phase 9 (Revenue Recognition Processing) with a WIP-based flow.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Key Assumptions & Design Decisions](#2-key-assumptions--design-decisions)
3. [GL Account Changes](#3-gl-account-changes)
4. [Item & Transaction Configuration Changes](#4-item--transaction-configuration-changes)
5. [Custom Record: WIP Cost Recognition Log](#5-custom-record-wip-cost-recognition-log)
6. [Custom Suitelet: WIP Recognition Engine](#6-custom-suitelet-wip-recognition-engine)
7. [Transaction Flow by Cost Type](#7-transaction-flow-by-cost-type)
8. [Revised Month-End Close Process](#8-revised-month-end-close-process)
9. [Month-by-Month Demo Progression](#9-month-by-month-demo-progression)
10. [Demo Walkthrough Script](#10-demo-walkthrough-script)
11. [Script Deployment & SDF Objects](#11-script-deployment--sdf-objects)
12. [Open Items & Future Considerations](#12-open-items--future-considerations)

---

## 1. Architecture Overview

### 1.1 Core Principle

Under ASC 606, an entity using the cost-to-cost input method measures progress toward complete satisfaction of an over-time performance obligation by comparing costs incurred to date against total estimated costs (EAC). The key insight for ETO manufacturers: **manufacturing costs are contract fulfillment costs that should be capitalized as an asset (WIP) and recognized as expense in the same pattern as the related revenue.**

### 1.2 System Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        DURING THE MONTH                                │
│                                                                        │
│  WO Issue ──────────┐                                                  │
│  (materials)        │                                                  │
│                     ▼                                                  │
│  Labor Applied ───► 1400 WIP ◄─── Vendor Bills (materials/subcon)     │
│  JEs (from time)    (Balance Sheet)     Expense Reports (travel)       │
│                     │                                                  │
│                     │  Costs accumulate on the balance sheet.          │
│                     │  Nothing hits the P&L.                           │
│                     │  Financial statements show WIP asset growing.    │
└─────────────────────┼──────────────────────────────────────────────────┘
                      │
┌─────────────────────┼──────────────────────────────────────────────────┐
│                     │  MONTH-END CLOSE                                 │
│                     ▼                                                  │
│  ┌──────────────────────────────────┐                                  │
│  │  WIP Recognition Engine          │                                  │
│  │  (Custom Suitelet)               │                                  │
│  │                                  │                                  │
│  │  1. Query WIP debits by project  │                                  │
│  │  2. Cumulative costs ÷ EAC      │                                  │
│  │     = % Complete                 │                                  │
│  │  3. Preview cost recognition JE  │                                  │
│  │  4. User approves → Process      │                                  │
│  └──────────┬───────────────────────┘                                  │
│             │                                                          │
│             ├──► Writes % Complete to Project Record                   │
│             │                                                          │
│             ├──► Creates Cost Recognition JE:                          │
│             │    Dr. 5100 Project Labor Cost         ─┐                │
│             │    Dr. 5200 Project Material Cost       │ P&L            │
│             │    Dr. 5300 Project Subcontractor Cost  │ (COGS)         │
│             │    Dr. 5400 Project Overhead            │                │
│             │    Dr. 5500 Project Travel & Expense   ─┘                │
│             │       Cr. 1401-1405 WIP sub-accounts  ── Balance Sheet   │
│             │                                                          │
│             └──► Creates WIP Cost Recognition Log (audit trail)        │
│                                                                        │
│  THEN: Run ARM "Process Revenue Plans"                                 │
│         ARM reads % complete from project → posts revenue JE:          │
│         Dr. 1360 Unbilled Receivable (or Dr. 2360 Deferred Revenue)    │
│            Cr. 4100 Equipment Revenue                                  │
│                                                                        │
│  RESULT: Revenue and cost recognized in the same period.               │
│          WIP balance reset to $0. Matching principle satisfied.         │
└────────────────────────────────────────────────────────────────────────┘
```

### 1.3 Recognition Pattern by Performance Obligation

| Performance Obligation | Recognition | WIP Treatment | Cost Release Trigger |
|---|---|---|---|
| Equipment Build ($1,033,465) | Over-time (cost-to-cost) | Costs accumulate in WIP monthly; released to COGS proportionally each period based on % complete | WIP Recognition Engine (monthly) |
| Installation ($76,772) | Point-in-time | Costs accumulate in WIP during Oct 2026; released to COGS when installation is accepted | WIP Recognition Engine (upon completion event) |
| Training ($24,606) | Point-in-time | Costs accumulate in WIP during Nov 2026; released when training is delivered | WIP Recognition Engine (upon completion event) |
| Extended Warranty ($73,819) | Ratable over 24 months | Costs (if any) recognized as incurred; minimal WIP involvement | Standard ARM ratable recognition |
| Spare Parts Kit ($41,338) | Point-in-time | Kit inventory cost stays in asset until shipped; COGS on fulfillment | Standard item fulfillment (no WIP) |

**Note on over-time cost release:** For the Equipment Build, ALL costs incurred during the period are released from WIP to COGS each month. This is because the costs incurred ARE the measure of progress — there is no reason to defer them beyond the period in which they are incurred. The WIP balance for the Equipment Build resets to $0 each period-end after the cost recognition JE posts.

### 1.4 Why WIP Matters Even Though It Resets to Zero

The WIP flow is not just theoretical. It provides:

1. **Intra-month financial statement accuracy** — During the month, costs sit on the balance sheet. Interim financials (weekly flash reports, board decks pulled mid-month) don't show inflated COGS without matching revenue.
2. **Controlled close process** — Costs are only released to the P&L through the formal month-end process, ensuring the cost recognition JE and the ARM revenue JE post in the same period.
3. **Audit trail** — The WIP Recognition Log provides a complete, period-by-period record of the percent complete calculation, EAC, and the link between cost recognition and revenue recognition.
4. **Point-in-time obligations** — For Installation and Training, WIP truly accumulates across periods. Costs sit on the balance sheet until the obligation is satisfied, then release all at once.
5. **Client confidence** — ETO manufacturers think in terms of WIP. Showing costs flow through WIP validates that NetSuite "speaks their language."

---

## 2. Key Assumptions & Design Decisions

| # | Decision | Rationale |
|---|----------|-----------|
| 1 | Standard Cost-to-Cost SuiteApp remains installed but is NOT used for percent complete calculation | Serves as a fallback and shows the client that NetSuite has a native option. The custom Suitelet replaces its function for the WIP flow. |
| 2 | All project costs flow through WIP sub-accounts before reaching the P&L | Ensures clean separation between costs incurred (balance sheet) and costs recognized (P&L). Applies to all performance obligations. |
| 3 | WIP sub-accounts are used to track cost type (labor, materials, subcontractor, overhead, travel) | Enables the cost recognition JE to post to the correct COGS account without manual classification. Self-documenting GL. |
| 4 | The assembly item's WIP Account is set to 1402 WIP-Materials | WO Issue transactions (material consumption) automatically debit the correct WIP sub-account. |
| 5 | Time entries do NOT create GL entries in standard NetSuite | A separate "Labor Applied" journal entry is required to capitalize labor costs into WIP. The Suitelet can generate these, or they can be created manually/via scheduled script. |
| 6 | Burden/overhead is baked into employee labor rates (Decision #12 from the base plan) | A single labor rate per employee captures both direct labor and overhead. Simplifies the WIP flow — no separate overhead applied entries needed. However, for GL visibility, the script splits the loaded rate into labor (5100) and overhead (5400) in the cost recognition JE. |
| 7 | The WIP Recognition Engine is a Suitelet (interactive) | The demo operator sees the full calculation, previews the JE, and approves before posting. More impactful for the client than a background process. |
| 8 | For over-time obligations (Equipment Build), ALL period costs are released from WIP to COGS each period | Under ASC 606 cost-to-cost input method, costs incurred = costs recognized. The measure of progress IS the cost incurrence. No cost deferral beyond the period of incurrence. |
| 9 | For point-in-time obligations (Installation, Training), costs accumulate in WIP until the obligation is satisfied | At the point of satisfaction, all accumulated WIP is released to COGS in a single entry. Revenue is recognized in the same period. |
| 10 | The Work Order is NOT "Built" (completed) during the demo period | The WO stays "In Process" throughout the build months (Jun–Sep). WO Issues consume materials into WIP. WO Operations track manufacturing progress. This avoids the WO Completion transaction moving costs from WIP to Finished Goods, which would conflict with the monthly cost recognition JEs. |
| 11 | Labor split: 85% direct labor (5100) / 15% overhead (5400) | Applied proportionally in the cost recognition JE. Based on typical ETO manufacturer burden allocation. Configurable in the script. |
| 12 | Vendor bills use the Expense sublist with WIP accounts | Instead of posting to COGS accounts directly, vendor bill expense lines debit the appropriate WIP sub-account. The cost recognition JE handles the WIP-to-COGS transfer. |

---

## 3. GL Account Changes

### 3.1 New WIP Sub-Accounts

The existing account 1400 Work in Process becomes the **parent** account. Five new sub-accounts are created underneath it:

| Account # | Account Name | Type | Sub-account Of | Purpose |
|---|---|---|---|---|
| 1400 | Work in Process | Other Current Asset | — | Parent account (summary/reporting only) |
| 1401 | WIP - Direct Labor | Other Current Asset | 1400 | Capitalized labor costs from time entries |
| 1402 | WIP - Materials | Other Current Asset | 1400 | Materials consumed via WO Issue or purchased directly for the project |
| 1403 | WIP - Subcontractor | Other Current Asset | 1400 | Subcontractor costs capitalized pending recognition |
| 1404 | WIP - Overhead / Burden | Other Current Asset | 1400 | Overhead portion of burdened labor rates |
| 1405 | WIP - Travel & Expense | Other Current Asset | 1400 | Travel and miscellaneous project expenses capitalized pending recognition |

### 3.2 New Accrual Account

| Account # | Account Name | Type | Purpose |
|---|---|---|---|
| 2100 | Accrued Project Labor | Other Current Liability | Credit side of labor applied JEs. Represents labor costs incurred but not yet paid through payroll. |

### 3.3 Existing Accounts (No Changes)

These accounts remain as-is and serve as the COGS destinations in the cost recognition JE:

| Account # | Account Name | Role in WIP Flow |
|---|---|---|
| 5100 | Project Labor Cost | Receives labor costs from 1401 via cost recognition JE |
| 5200 | Project Material Cost | Receives material costs from 1402 via cost recognition JE |
| 5300 | Project Subcontractor Cost | Receives subcontractor costs from 1403 via cost recognition JE |
| 5400 | Project Overhead / Burden | Receives overhead costs from 1404 via cost recognition JE |
| 5500 | Project Travel & Expense | Receives travel costs from 1405 via cost recognition JE |

### 3.4 Account Creation in the Demo Loader Script

The demo loader script (Phase A) must be updated to create the five WIP sub-accounts and the accrual account. The sub-accounts require the parent account (1400) to exist first.

---

## 4. Item & Transaction Configuration Changes

### 4.1 Assembly Item: ASSY-RO-500GPM

| Field | Current Value | New Value | Why |
|---|---|---|---|
| WIP Account | (default or blank) | **1402 WIP - Materials** | WO Issue transactions automatically debit this account when components are consumed |
| Asset Account | (default) | No change | Only relevant if WO Completion (build) is performed — not used during demo |

**Navigation:** Lists > Accounting > Items > ASSY-RO-500GPM > Accounting subtab > WIP Account

### 4.2 Vendor Bills — Account Change

All vendor bills coded to the project must use WIP sub-accounts instead of COGS accounts:

| Vendor Bill Purpose | Current Account | New Account |
|---|---|---|
| Material purchases | 5200 Project Material Cost | **1402 WIP - Materials** |
| Subcontractor costs | 5300 Project Subcontractor Cost | **1403 WIP - Subcontractor** |
| Freight / shipping | 5500 Project Travel & Expense | **1405 WIP - Travel & Expense** |

The vendor bill still uses the **Expense** sublist. Only the account changes.

### 4.3 Expense Reports — Account Change

| Expense Category | Current Account | New Account |
|---|---|---|
| Travel & miscellaneous | 5500 Project Travel & Expense | **1405 WIP - Travel & Expense** |

### 4.4 Time Entries — No Change to the Time Entry Itself

Time entries remain unchanged. They track hours against the project/task. The GL impact of labor is handled by a separate **Labor Applied JE** (see Section 7.2).

### 4.5 Work Order — Configuration

| Field | Value | Notes |
|---|---|---|
| Assembly Item | ASSY-RO-500GPM | WIP Account = 1402 (set on the item, inherited by the WO) |
| Customer:Project | AquaClear - 500 GPM RO System | Links WO to the project for cost tracking |
| Status | In Process | Remains In Process throughout the demo. Do NOT build/complete. |

### 4.6 Supplemental Journal Entries — Account Change

Current supplemental JEs debit COGS accounts directly. Change these to debit WIP sub-accounts:

| Current Entry | New Entry |
|---|---|
| Dr. 5100 Project Labor Cost | Dr. **1401 WIP - Direct Labor** |
| Dr. 5200 Project Material Cost | Dr. **1402 WIP - Materials** |
| Dr. 5300 Project Subcontractor Cost | Dr. **1403 WIP - Subcontractor** |
| Dr. 5400 Project Overhead / Burden | Dr. **1404 WIP - Overhead / Burden** |
| Dr. 5500 Project Travel & Expense | Dr. **1405 WIP - Travel & Expense** |
| Cr. Various payable/accrual accounts | Cr. No change (AP, accruals, etc.) |

All JE lines must still be coded to the project (Name/Job field).

---

## 5. Custom Record: WIP Cost Recognition Log

### 5.1 Purpose

Provides a period-by-period audit trail of the percent complete calculation and cost recognition. Each time the WIP Recognition Engine runs, it creates one log record. This is essential for ASC 606 compliance — auditors need to see how percent complete was derived and what drove each revenue/cost recognition entry.

### 5.2 Record Definition

**Record ID:** `customrecord_mcnish_wip_recog_log`
**Record Name:** WIP Cost Recognition Log
**Access:** View = All Roles with project access; Edit = Administrator, Controller

| Field ID | Field Label | Type | Required | Description |
|---|---|---|---|---|
| `custrecord_wrl_project` | Project | List/Record (Job) | Yes | The project this calculation applies to |
| `custrecord_wrl_period` | Accounting Period | List/Record (Accounting Period) | Yes | The period being closed |
| `custrecord_wrl_perf_obligation` | Performance Obligation | Free-Form Text | Yes | E.g., "Equipment Build", "Installation" |
| `custrecord_wrl_recog_pattern` | Recognition Pattern | List (custom) | Yes | "Over-Time (Cost-to-Cost)" or "Point-in-Time" |
| `custrecord_wrl_eac` | Estimate at Completion (EAC) | Currency | Yes | The EAC used for this calculation |
| `custrecord_wrl_cum_cost_incurred` | Cumulative Costs Incurred | Currency | Yes | Total WIP debits to date for this project/obligation |
| `custrecord_wrl_pct_complete` | Percent Complete | Percent | Yes | Calculated: cumulative costs ÷ EAC |
| `custrecord_wrl_prior_pct` | Prior Period % Complete | Percent | Yes | % complete as of the prior period (for incremental calculation) |
| `custrecord_wrl_cum_revenue` | Cumulative Revenue Recognized | Currency | No | Calculated: % complete × allocated transaction price |
| `custrecord_wrl_incr_revenue` | Incremental Revenue This Period | Currency | No | Difference from prior cumulative |
| `custrecord_wrl_period_cost` | Period Cost Incurred | Currency | Yes | Costs added to WIP this period (incremental) |
| `custrecord_wrl_labor_amt` | Labor Cost (1401) | Currency | No | Breakdown: labor portion of WIP debits |
| `custrecord_wrl_material_amt` | Material Cost (1402) | Currency | No | Breakdown: material portion |
| `custrecord_wrl_subcon_amt` | Subcontractor Cost (1403) | Currency | No | Breakdown: subcontractor portion |
| `custrecord_wrl_overhead_amt` | Overhead Cost (1404) | Currency | No | Breakdown: overhead portion |
| `custrecord_wrl_travel_amt` | Travel & Expense Cost (1405) | Currency | No | Breakdown: travel portion |
| `custrecord_wrl_cost_recog_je` | Cost Recognition JE | List/Record (Journal Entry) | No | Link to the generated cost recognition journal entry |
| `custrecord_wrl_notes` | Notes | Text Area | No | Any manual notes (e.g., "EAC revised from $875K to $890K") |

### 5.3 Custom List: Recognition Pattern

**List ID:** `customlist_mcnish_recog_pattern`

| Value | Text |
|---|---|
| 1 | Over-Time (Cost-to-Cost) |
| 2 | Point-in-Time |
| 3 | Ratable |

---

## 6. Custom Suitelet: WIP Recognition Engine

### 6.1 Overview

The Suitelet provides an interactive, two-step process:

1. **Step 1 — Review & Preview:** The user selects a project and period. The Suitelet queries WIP balances, calculates percent complete, and previews the cost recognition journal entry. The user reviews all figures before committing.

2. **Step 2 — Process & Confirm:** On approval, the Suitelet writes the percent complete to the project record, creates the cost recognition JE, and logs the calculation. A confirmation page displays links to all created records.

### 6.2 Script Metadata

| Property | Value |
|---|---|
| **Script Type** | Suitelet |
| **Script ID** | `customscript_mcnish_wip_engine` |
| **Deployment ID** | `customdeploy_mcnish_wip_engine` |
| **Script File** | `SuiteScripts/McNish/mcnish_wip_engine.js` |
| **API Version** | SuiteScript 2.1 |
| **Modules** | N/record, N/search, N/log, N/ui/serverWidget, N/redirect, N/url, N/runtime |
| **Status** | Released |
| **Available Without Login** | No |
| **Audience** | Administrator, Controller, Project Manager |

### 6.3 Configuration Constants

These constants are defined at the top of the script for easy adjustment:

```javascript
const WIP_CONFIG = {
    // WIP sub-account numbers → COGS account numbers mapping
    accountMap: {
        '1401': '5100',  // WIP-Labor → Project Labor Cost
        '1402': '5200',  // WIP-Materials → Project Material Cost
        '1403': '5300',  // WIP-Subcontractor → Project Subcontractor Cost
        '1404': '5400',  // WIP-Overhead → Project Overhead / Burden
        '1405': '5500',  // WIP-Travel → Project Travel & Expense
    },

    // Labor/overhead split for burdened rates
    laborSplit: 0.85,    // 85% of burdened labor → 5100
    overheadSplit: 0.15, // 15% of burdened labor → 5400

    // Performance obligation allocated prices (from ARM)
    allocatedPrices: {
        'Equipment Build': 1033465,
        'Installation': 76772,
        'Training': 24606,
        'Extended Warranty': 73819,
        'Spare Parts': 41338
    },

    // Default EAC values (can be overridden in UI)
    defaultEAC: {
        'Equipment Build': 875000,
        'Installation': 55000,
        'Training': 18000,
    },

    // Cost recognition JE memo template
    jeMemoTemplate: 'WIP Cost Recognition - {obligation} - {period}',

    // Custom record type for log
    logRecordType: 'customrecord_mcnish_wip_recog_log'
};
```

### 6.4 Step 1: Review & Preview (GET Handler)

#### UI Layout

```
┌────────────────────────────────────────────────────────────────────┐
│  WIP COST RECOGNITION ENGINE                                      │
│  McNish Water — ASC 606 Revenue & Cost Recognition                │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  Project: [ AquaClear - 500 GPM RO System  ▼ ]                   │
│  Period:  [ July 2026                       ▼ ]                   │
│  Performance Obligation: [ Equipment Build  ▼ ]                   │
│  Recognition Pattern: Over-Time (Cost-to-Cost)     [auto]         │
│                                                                    │
│  ┌── EAC & PROGRESS ──────────────────────────────────────────┐   │
│  │ Estimate at Completion (EAC):          $890,000            │   │
│  │                                         [Edit EAC]         │   │
│  │                                                            │   │
│  │ Cumulative Costs Incurred (WIP):       $480,000            │   │
│  │ Percent Complete:                       53.93%             │   │
│  │ Prior Period % Complete:                33.71%             │   │
│  │ Incremental Progress:                   20.22%             │   │
│  └────────────────────────────────────────────────────────────┘   │
│                                                                    │
│  ┌── WIP BALANCE BY COST TYPE ────────────────────────────────┐   │
│  │ Account          │ Prior Cum. │ This Period │ New Cum.     │   │
│  │──────────────────┼────────────┼─────────────┼─────────────│   │
│  │ 1401 WIP-Labor   │   $91,200  │   $17,600   │  $108,800   │   │
│  │ 1402 WIP-Material│  $136,700  │   $35,000   │  $171,700   │   │
│  │ 1403 WIP-Subcon  │   $45,000  │   $55,000   │  $100,000   │   │
│  │ 1404 WIP-Overhead│   $16,100  │    $3,100   │   $19,200   │   │
│  │ 1405 WIP-Travel  │   $11,000  │    $0       │   $11,000   │   │
│  │──────────────────┼────────────┼─────────────┼─────────────│   │
│  │ TOTAL            │  $300,000  │  $110,700*  │  $410,700** │   │
│  └────────────────────────────────────────────────────────────┘   │
│  * This period's costs to be recognized                           │
│  ** Includes $69,300 supplemental JE needed to hit $480K target   │
│                                                                    │
│  ┌── REVENUE IMPACT ─────────────────────────────────────────┐   │
│  │ Allocated Transaction Price:        $1,033,465             │   │
│  │ Cumulative Revenue (53.93%):          $557,240             │   │
│  │ Prior Cumulative Revenue (33.71%):    $348,379             │   │
│  │ Incremental Revenue This Period:      $208,861             │   │
│  │                                                            │   │
│  │ This Period Gross Margin:                                  │   │
│  │   Revenue: $208,861 - Cost: $180,000 = $28,861 (13.8%)    │   │
│  └────────────────────────────────────────────────────────────┘   │
│                                                                    │
│  ┌── COST RECOGNITION JE PREVIEW ────────────────────────────┐   │
│  │ Date: 07/31/2026    Memo: WIP Cost Recognition -          │   │
│  │                           Equipment Build - Jul 2026      │   │
│  │                                                            │   │
│  │ Line │ Account                    │ Debit    │ Credit     │   │
│  │──────┼────────────────────────────┼──────────┼────────────│   │
│  │  1   │ 5100 Project Labor Cost    │ $17,600  │            │   │
│  │  2   │ 5200 Project Material Cost │ $35,000  │            │   │
│  │  3   │ 5300 Project Subcon Cost   │ $55,000  │            │   │
│  │  4   │ 5400 Project Overhead      │  $3,100  │            │   │
│  │  5   │ 5500 Project Travel        │     $0   │            │   │
│  │  6   │ 1401 WIP - Direct Labor    │          │ $17,600    │   │
│  │  7   │ 1402 WIP - Materials       │          │ $35,000    │   │
│  │  8   │ 1403 WIP - Subcontractor   │          │ $55,000    │   │
│  │  9   │ 1404 WIP - Overhead        │          │  $3,100    │   │
│  │ 10   │ 1405 WIP - Travel          │          │     $0     │   │
│  │──────┼────────────────────────────┼──────────┼────────────│   │
│  │      │ TOTAL                      │$110,700  │ $110,700   │   │
│  │                                                            │   │
│  │ All lines coded to: AquaClear - 500 GPM RO System         │   │
│  └────────────────────────────────────────────────────────────┘   │
│                                                                    │
│  Notes: [                                                    ]    │
│                                                                    │
│              [ Process Recognition ]    [ Cancel ]                 │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

#### Query Logic (Pseudocode)

```
FUNCTION calculateWIPCosts(projectId, periodEndDate, obligationType):

    // 1. Find all WIP sub-account internal IDs
    wipAccounts = searchAccounts WHERE number IN ('1401','1402','1403','1404','1405')

    // 2. Query cumulative WIP debits for this project
    //    IMPORTANT: Only count DEBIT amounts (costs going INTO WIP)
    //    Exclude cost recognition JEs (identified by memo pattern or custom field)
    search = createSearch(
        type: 'transaction',
        filters: [
            ['account', 'anyof', wipAccounts],
            AND ['name', 'anyof', projectId],     // project = job
            AND ['trandate', 'onorbefore', periodEndDate],
            AND ['debitamount', 'greaterthan', 0],
            AND ['memo', 'doesnotcontain', 'WIP Cost Recognition'],  // exclude our own JEs
            AND ['mainline', 'is', false]          // line-level detail
        ],
        columns: [
            sum('debitamount') grouped by 'account'
        ]
    )

    // 3. Build cost breakdown
    costsByAccount = {}
    FOR each result IN search.results:
        accountNum = result.account.number  // e.g., '1401'
        costsByAccount[accountNum] = result.debitAmount

    cumulativeCost = SUM(costsByAccount.values())

    // 4. Get prior period data from most recent log record
    priorLog = searchRecord(
        type: 'customrecord_mcnish_wip_recog_log',
        filters: [
            ['custrecord_wrl_project', 'is', projectId],
            AND ['custrecord_wrl_perf_obligation', 'is', obligationType],
            AND ['custrecord_wrl_period', 'before', currentPeriod]
        ],
        sort: 'custrecord_wrl_period' DESC,
        limit: 1
    )

    priorCumulativeCost = priorLog ? priorLog.custrecord_wrl_cum_cost_incurred : 0
    priorPctComplete = priorLog ? priorLog.custrecord_wrl_pct_complete : 0
    periodCost = cumulativeCost - priorCumulativeCost

    // 5. Calculate percent complete
    eac = getProjectEAC(projectId)  // from project record or user input
    pctComplete = cumulativeCost / eac

    // 6. Calculate revenue impact
    allocatedPrice = WIP_CONFIG.allocatedPrices[obligationType]
    cumulativeRevenue = pctComplete * allocatedPrice
    priorCumulativeRevenue = priorPctComplete * allocatedPrice
    incrementalRevenue = cumulativeRevenue - priorCumulativeRevenue

    // 7. Build cost recognition JE preview
    jeLines = []
    FOR each (wipAcctNum, amount) IN periodCostsByAccount:
        IF amount > 0:
            cogsAcctNum = WIP_CONFIG.accountMap[wipAcctNum]
            jeLines.push({ debitAcct: cogsAcctNum, creditAcct: wipAcctNum, amount: amount })

    RETURN { costsByAccount, cumulativeCost, periodCost, pctComplete,
             priorPctComplete, cumulativeRevenue, incrementalRevenue, jeLines }
```

### 6.5 Step 2: Process & Confirm (POST Handler)

When the user clicks "Process Recognition":

```
FUNCTION processRecognition(params):

    // 1. Write percent complete to the project record
    projectRecord = record.load({ type: 'job', id: params.projectId })

    // Write to the percent complete override field used by ARM
    // Field: custentity_pct_complete_override (or the field used by Cost-to-Cost SuiteApp)
    projectRecord.setValue({
        fieldId: 'percentcomplete',    // or the SuiteApp's override field
        value: params.pctComplete
    })
    projectRecord.save()

    // 2. Create the Cost Recognition JE
    je = record.create({ type: 'journalentry', isDynamic: true })
    je.setValue({ fieldId: 'trandate', value: params.periodEndDate })
    je.setValue({ fieldId: 'memo', value: formatMemo(params.obligation, params.period) })
    je.setValue({ fieldId: 'approvalstatus', value: 2 })  // Approved

    FOR each line IN params.jeLines:
        IF line.amount <= 0: CONTINUE

        // Debit line (COGS)
        je.selectNewLine({ sublistId: 'line' })
        je.setCurrentSublistValue('line', 'account', findAccount(line.debitAcct))
        je.setCurrentSublistValue('line', 'debit', line.amount)
        je.setCurrentSublistValue('line', 'entity', params.projectId)  // project coding
        je.setCurrentSublistValue('line', 'memo', 'Cost recognition from WIP - ' + line.label)
        je.commitLine('line')

        // Credit line (WIP)
        je.selectNewLine({ sublistId: 'line' })
        je.setCurrentSublistValue('line', 'account', findAccount(line.creditAcct))
        je.setCurrentSublistValue('line', 'credit', line.amount)
        je.setCurrentSublistValue('line', 'entity', params.projectId)  // project coding
        je.setCurrentSublistValue('line', 'memo', 'Cost recognition from WIP - ' + line.label)
        je.commitLine('line')

    jeId = je.save()

    // 3. Create the WIP Cost Recognition Log record
    logRec = record.create({ type: 'customrecord_mcnish_wip_recog_log' })
    logRec.setValue('custrecord_wrl_project', params.projectId)
    logRec.setValue('custrecord_wrl_period', params.periodId)
    logRec.setValue('custrecord_wrl_perf_obligation', params.obligation)
    logRec.setValue('custrecord_wrl_recog_pattern', params.pattern)
    logRec.setValue('custrecord_wrl_eac', params.eac)
    logRec.setValue('custrecord_wrl_cum_cost_incurred', params.cumulativeCost)
    logRec.setValue('custrecord_wrl_pct_complete', params.pctComplete)
    logRec.setValue('custrecord_wrl_prior_pct', params.priorPctComplete)
    logRec.setValue('custrecord_wrl_cum_revenue', params.cumulativeRevenue)
    logRec.setValue('custrecord_wrl_incr_revenue', params.incrementalRevenue)
    logRec.setValue('custrecord_wrl_period_cost', params.periodCost)
    logRec.setValue('custrecord_wrl_labor_amt', params.costsByAccount['1401'] || 0)
    logRec.setValue('custrecord_wrl_material_amt', params.costsByAccount['1402'] || 0)
    logRec.setValue('custrecord_wrl_subcon_amt', params.costsByAccount['1403'] || 0)
    logRec.setValue('custrecord_wrl_overhead_amt', params.costsByAccount['1404'] || 0)
    logRec.setValue('custrecord_wrl_travel_amt', params.costsByAccount['1405'] || 0)
    logRec.setValue('custrecord_wrl_cost_recog_je', jeId)
    logRec.setValue('custrecord_wrl_notes', params.notes)
    logId = logRec.save()

    // 4. Display confirmation page
    DISPLAY:
        "Recognition processed successfully."
        "% Complete updated to: {pctComplete}"
        "Cost Recognition JE: {link to jeId}"
        "WIP Recognition Log: {link to logId}"
        "NEXT STEP: Run ARM Process Revenue Plans for {period}"
        [Button: "Open Process Revenue Plans"]
        [Button: "Process Another Period"]
```

### 6.6 Point-in-Time Obligation Handling

When the user selects a point-in-time obligation (Installation or Training), the Suitelet behaves differently:

1. **No percent complete calculation** — Instead, the user confirms that the obligation has been satisfied (e.g., "Installation accepted by customer on 10/28/2026")
2. **All accumulated WIP is released** — The cost recognition JE moves the entire WIP balance for that obligation to COGS in a single entry
3. **Revenue is recognized in full** — ARM posts the full allocated price as revenue in the same period
4. **The Suitelet shows a checkbox:** "Confirm obligation satisfied" with a date field for the satisfaction event

```
IF obligation.pattern == 'Point-in-Time':
    DISPLAY:
        "This is a point-in-time obligation."
        "All accumulated WIP costs will be released when the obligation is satisfied."
        "☐ Confirm: Obligation has been satisfied"
        "Satisfaction date: [          ]"
        "Satisfaction event: [ Installation accepted by customer ]"

    IF confirmed:
        pctComplete = 100%
        // Release ALL WIP to COGS
        // ARM will recognize 100% of allocated revenue
```

### 6.7 Handling the EAC Revision

The Suitelet includes an "Edit EAC" button that allows the user to update the EAC before processing. When the EAC changes:

1. The new EAC is saved to the project record
2. The percent complete is recalculated using the new EAC
3. The log record captures the new EAC
4. The Notes field auto-populates: "EAC revised from $XXX to $YYY"

**Demo moment (June 2026):** The user opens the Suitelet, sees the EAC at $875,000, clicks "Edit EAC," changes it to $890,000, and immediately sees the percent complete drop. This shows the cascading impact of a cost overrun on revenue recognition.

---

## 7. Transaction Flow by Cost Type

### 7.1 Materials — Via Work Order Issue

**During the month:**

```
Step 1: Components already in inventory (from item receipts against POs)
        Inventory asset accounts hold the component costs

Step 2: Work Order Issue — issue components to the WO
        Dr. 1402 WIP - Materials              $XX,XXX
           Cr. 1XXX Component Inventory Asset     $XX,XXX
        (Coded to project: AquaClear - 500 GPM RO System)

        NetSuite generates this automatically when a WO Issue transaction is saved.
        The debit account (1402) comes from the assembly item's WIP Account field.
```

**Month-end (via WIP Recognition Engine):**

```
Cost Recognition JE:
        Dr. 5200 Project Material Cost         $XX,XXX
           Cr. 1402 WIP - Materials               $XX,XXX
        (Coded to project)
```

### 7.2 Direct Labor — Via Labor Applied JE

**During the month:**

Time entries are created against the project/task as normal. They track hours and feed project reports. However, time entries do not create GL entries in standard NetSuite.

A **Labor Applied JE** must be created to capitalize the labor cost into WIP. This can be done:
- **Option A:** Manually, based on approved time entries for the period
- **Option B:** Via a helper function in the WIP Recognition Engine Suitelet (a "Generate Labor Applied JE" button)
- **Option C:** Via a separate scheduled script that runs before month-end close

**Recommended for demo: Option B** — The Suitelet detects unapplied time entries and offers to generate the Labor Applied JE as part of the process.

```
Labor Applied JE:
        Dr. 1401 WIP - Direct Labor            $XX,XXX  (hours × rate × 85%)
        Dr. 1404 WIP - Overhead / Burden        $X,XXX  (hours × rate × 15%)
           Cr. 2100 Accrued Project Labor          $XX,XXX
        (Coded to project)

Example: Sarah Chen, 160 hours @ $75/hr burdened rate = $12,000
        Dr. 1401 WIP - Direct Labor            $10,200  (85%)
        Dr. 1404 WIP - Overhead / Burden        $1,800  (15%)
           Cr. 2100 Accrued Project Labor         $12,000
```

**Month-end (via WIP Recognition Engine):**

```
Cost Recognition JE:
        Dr. 5100 Project Labor Cost            $10,200
        Dr. 5400 Project Overhead / Burden      $1,800
           Cr. 1401 WIP - Direct Labor            $10,200
           Cr. 1404 WIP - Overhead / Burden        $1,800
        (Coded to project)
```

### 7.3 Subcontractor Costs — Via Vendor Bill

**During the month:**

```
Vendor Bill (expense sublist):
        Dr. 1403 WIP - Subcontractor           $XX,XXX
           Cr. 2000 Accounts Payable              $XX,XXX
        (Coded to project on the expense line)
```

**Month-end (via WIP Recognition Engine):**

```
Cost Recognition JE:
        Dr. 5300 Project Subcontractor Cost    $XX,XXX
           Cr. 1403 WIP - Subcontractor           $XX,XXX
        (Coded to project)
```

### 7.4 Travel & Expenses — Via Expense Report

**During the month:**

```
Expense Report:
        Dr. 1405 WIP - Travel & Expense        $X,XXX
           Cr. 2XXX Employee Payable / Credit Card    $X,XXX
        (Coded to project on the expense line)
```

**Note:** The expense report's expense category must be mapped to account 1405 instead of 5500. This is configured in Setup > Accounting > Expense Categories.

**Month-end (via WIP Recognition Engine):**

```
Cost Recognition JE:
        Dr. 5500 Project Travel & Expense      $X,XXX
           Cr. 1405 WIP - Travel & Expense        $X,XXX
        (Coded to project)
```

### 7.5 Materials — Direct Purchase (No WO)

For materials purchased directly for the project that don't flow through the WO/BOM (e.g., custom gaskets, specialty chemicals for FAT):

**During the month:**

```
Vendor Bill (expense sublist):
        Dr. 1402 WIP - Materials               $XX,XXX
           Cr. 2000 Accounts Payable              $XX,XXX
        (Coded to project)
```

**Month-end:** Same as 7.1 cost recognition.

### 7.6 Supplemental Cost JEs (Demo Gap-Fill)

To reach the monthly cost targets in the demo scenario, supplemental JEs are created. These now debit WIP sub-accounts:

```
Supplemental JE for April (to reach $65,000 target):
        Dr. 1401 WIP - Direct Labor            $XX,XXX
        Dr. 1402 WIP - Materials               $XX,XXX
        Dr. 1404 WIP - Overhead                 $X,XXX
        Dr. 1405 WIP - Travel                   $X,XXX
           Cr. 2100 Accrued Project Labor          $XX,XXX
           Cr. 2000 Accounts Payable               $XX,XXX
        (All lines coded to project)
```

---

## 8. Revised Month-End Close Process

### 8.1 Pre-Close Checklist

Before running the WIP Recognition Engine, ensure:

| # | Step | Verification |
|---|------|-------------|
| 1 | All time entries for the period are entered and approved | Run Time Entry report filtered by project and period |
| 2 | All vendor bills for the period are posted | Check AP aging for pending bills |
| 3 | All expense reports for the period are approved and posted | Check expense report status |
| 4 | All WO Issues for the period are completed | Check WO component issue history |
| 5 | All supplemental JEs are posted | Verify WIP sub-account balances |
| 6 | If EAC has changed, have the new EAC ready | Project manager provides updated estimate |

### 8.2 Close Process Steps

```
Step 1: Generate Labor Applied JE (if not already done)
        ─────────────────────────────────────────────────
        Navigate to: WIP Recognition Engine Suitelet
        Or: Create manually based on approved time entries

        This capitalizes labor into WIP. Must be done BEFORE
        running the recognition engine.

Step 2: Run WIP Recognition Engine — Equipment Build
        ─────────────────────────────────────────────────
        Navigate to: Custom Suitelet URL
        Select: Project = AquaClear - 500 GPM RO System
                Period = [current period]
                Obligation = Equipment Build
        Review: WIP balances, % complete, JE preview
        Update EAC if applicable (June: $875K → $890K)
        Click: "Process Recognition"
        Result: % complete written, cost recognition JE created, log created

Step 3: Run ARM Process Revenue Plans
        ─────────────────────────────────────────────────
        Navigate to: Transactions > Financial > Revenue Recognition
                     > Process Revenue Plans
        Select: Period = [current period]
        Filter: AquaClear revenue arrangement
        Process: ARM reads the updated % complete and posts revenue JE

        Revenue JE (auto-generated by ARM):
        Dr. 1360 Unbilled Receivable       $XX,XXX
           Cr. 4100 Equipment Revenue         $XX,XXX

        Or, if billings exceed revenue recognized:
        Dr. 2360 Deferred Revenue           $XX,XXX
           Cr. 4100 Equipment Revenue         $XX,XXX

Step 4: Verify Period Results
        ─────────────────────────────────────────────────
        Check: WIP sub-account balances = $0 (for Equipment Build)
        Check: Project P&L shows matching cost and revenue
        Check: WIP Recognition Log record is complete
        Check: Contract asset/liability position (underbilled/overbilled)

Step 5: Close the Period
        ─────────────────────────────────────────────────
        Lock the accounting period to prevent further postings
```

### 8.3 Point-in-Time Close Process (Installation — October 2026)

```
Step 1: Confirm all installation costs are posted to WIP
        (time entries for installation labor, vendor bills for
         installation materials, expense reports for travel)

Step 2: Generate Labor Applied JE for installation labor

Step 3: Run WIP Recognition Engine — Installation
        Select: Obligation = Installation
        Confirm: "Obligation satisfied" checkbox
        Enter: Satisfaction date = 10/28/2026
        Review: Full WIP balance to be released
        Click: "Process Recognition"
        Result: 100% complete, full cost recognition JE, log created

Step 4: Run ARM Process Revenue Plans
        ARM recognizes 100% of Installation revenue ($76,772) in October

Step 5: Verify
        Check: Installation WIP balance = $0
        Check: $76,772 revenue recognized
        Check: Installation costs match expectations
```

---

## 9. Month-by-Month Demo Progression

### 9.1 Equipment Build — Over-Time Recognition

| Period | Costs into WIP | Cumulative WIP Debits | EAC | % Complete | Cumulative Revenue | Incremental Revenue | Incremental Cost |
|---|---|---|---|---|---|---|---|
| Apr 2026 | $65,000 | $65,000 | $875,000 | 7.43% | $76,786 | $76,786 | $65,000 |
| May 2026 | $95,000 | $160,000 | $875,000 | 18.29% | $188,999 | $112,213 | $95,000 |
| Jun 2026 | $140,000 | $300,000 | **$890,000** | 33.71% | $348,379 | $159,380 | $140,000 |
| Jul 2026 | $180,000 | $480,000 | $890,000 | 53.93% | $557,240 | $208,861 | $180,000 |
| Aug 2026 | $160,000 | $640,000 | **$880,000** | 72.73% | $751,612 | $194,372 | $160,000 |
| Sep 2026 | $130,000 | $770,000 | $880,000 | 87.50% | $904,282 | $152,670 | $130,000 |

**Key demo moments:**
- **June:** EAC increases from $875K to $890K. Show the user editing EAC in the Suitelet and watching % complete drop. Cumulative catch-up adjustment flows through automatically.
- **August:** EAC decreases from $890K to $880K (favorable variance). Show the opposite effect — % complete increases, more revenue is recognized.
- **September:** Project is 87.5% complete. Remaining revenue will be recognized as final costs are incurred (Oct–Nov).

### 9.2 Point-in-Time Obligations

| Obligation | WIP Accumulation Period | Satisfaction Event | Recognition Period | Revenue | Cost |
|---|---|---|---|---|---|
| Installation | Oct 2026 | Customer acceptance | Oct 2026 | $76,772 | ~$55,000 |
| Training | Nov 2026 | Training delivery complete | Nov 2026 | $24,606 | ~$18,000 |
| Extended Warranty | Dec 2026 – Nov 2028 | Ratable (time-based) | Monthly | $3,076/mo | Minimal |
| Spare Parts | Dec 2026 | Kit shipped/delivered | Dec 2026 | $41,338 | Kit COGS |

### 9.3 WIP Balance Progression

This shows the WIP balance at various points during each month:

```
Apr 2026:
  Mid-month:  WIP = $65,000 (costs accumulating)
  Month-end:  WIP = $0 (after cost recognition JE)

May 2026:
  Mid-month:  WIP = $95,000
  Month-end:  WIP = $0

Jun 2026:
  Mid-month:  WIP = $140,000
  Month-end:  WIP = $0

...pattern continues...

Oct 2026 (Installation):
  Early Oct:  Equipment WIP = $XX,XXX (final build costs)
              Installation WIP = $0
  Mid-Oct:    Equipment WIP = $XX,XXX
              Installation WIP = $35,000 (labor, travel accumulating)
  Month-end:  Equipment WIP = $0 (after cost recognition)
              Installation WIP = $0 (after point-in-time recognition)
```

---

## 10. Demo Walkthrough Script

### 10.1 Opening — The Business Problem

> "McNish Water builds custom water treatment machines. A typical project takes 6–9 months and involves engineering, procurement, fabrication, testing, installation, and training. The challenge: how do you recognize revenue and costs accurately over the life of a project under ASC 606?
>
> Today we'll show you how NetSuite handles this end-to-end — from manufacturing costs flowing through Work-in-Process, to automated percent complete calculation, to ASC 606 revenue recognition. Every step is auditable, and the system enforces the matching principle: costs and revenue are always recognized in the same period."

### 10.2 Scene 1 — Manufacturing Costs Enter WIP

> "Let's look at July 2026. The fabrication team has been busy — piping and valve assembly is underway. Let's trace the costs.
>
> First, materials. We issued components to the work order — here's the Work Order Issue transaction. You can see it debits WIP-Materials and credits the component inventory. The materials have been consumed, but the cost is sitting on the balance sheet, not the P&L.
>
> Next, labor. Our fabrication supervisor logged 160 hours this month. The time entry is here. We generate a Labor Applied journal entry that capitalizes this into WIP-Labor. Again, balance sheet — no P&L impact yet.
>
> And here's a subcontractor bill for the electrical panel build — $55,000, also posted to WIP-Subcontractor.
>
> If I pull up the balance sheet right now, mid-month, you'll see $180,000 sitting in WIP for this project. The income statement shows zero project costs. This is exactly right — we haven't gone through the formal close process yet."

### 10.3 Scene 2 — The WIP Recognition Engine

> "Now it's month-end. Let me open the WIP Recognition Engine.
>
> I select the project, the period — July 2026 — and the Equipment Build obligation. The system queries all WIP transactions and shows me the breakdown: $17,600 in labor, $35,000 in materials, $55,000 in subcontractor, $3,100 in overhead.
>
> The EAC is $890,000 — we revised it up in June when we discovered the welding overrun. Cumulative costs incurred: $480,000. That gives us 53.93% complete.
>
> Look at the revenue impact section. ARM will recognize $208,861 in equipment revenue this period, and we're releasing $180,000 in costs. That's a 13.8% gross margin — right in line with our project economics.
>
> And here's the cost recognition JE preview. Each WIP sub-account maps to its corresponding COGS account. Labor WIP goes to Project Labor Cost. Materials WIP goes to Project Material Cost. Clean, auditable, one-to-one.
>
> I click Process... done. The percent complete is updated on the project, the cost recognition JE is posted, and the audit log is saved. Now I run ARM revenue recognition, and the revenue JE posts in the same period.
>
> Let me show you the project P&L. Revenue: $208,861. Cost: $180,000. Margin: $28,861. Costs and revenue matched in the same period. This is the matching principle in action."

### 10.4 Scene 3 — The EAC Change Impact

> "Let me take you back to June — this is where things get interesting. Our fabrication team discovered that the specialty welding was going to cost $15,000 more than estimated. The project manager updates the EAC from $875,000 to $890,000.
>
> Watch what happens in the Suitelet. I change the EAC field... and the percent complete drops from 34.3% to 33.7%. That 0.6% difference means $6,200 less revenue recognized this period. The system handles the cumulative catch-up automatically — ASC 606 requires this.
>
> The audit log captures the old EAC, the new EAC, and the impact. If an auditor asks 'why did revenue drop in June?' — the answer is right here."

### 10.5 Scene 4 — Point-in-Time Recognition (Installation)

> "Now let's jump to October. The machine has been shipped and our installation crew is on-site. They've logged time, incurred travel expenses, and we have some vendor bills for installation materials.
>
> I open the WIP Recognition Engine for the Installation obligation. You can see $55,000 has accumulated in WIP — labor, materials, travel — all sitting on the balance sheet.
>
> Installation is a point-in-time obligation. The customer signs the acceptance form on October 28th. I check 'Obligation Satisfied,' enter the date, and click Process.
>
> The entire $55,000 moves from WIP to COGS. ARM recognizes the full $76,772 of installation revenue. Both hit the P&L in October — the period the obligation was satisfied. Nothing before, nothing after."

### 10.6 Scene 5 — Audit & Compliance

> "Let me show you the audit trail. Here's the WIP Cost Recognition Log — one record per period per obligation. It shows the EAC, cumulative costs, percent complete, revenue impact, and links to every journal entry.
>
> I can run a report showing the WIP balance at any point in time. I can show the period-by-period progression of percent complete. I can trace any revenue dollar back to the costs that triggered it.
>
> This is what your auditors want to see. Complete traceability from cost incurrence to cost recognition to revenue recognition — all within NetSuite."

---

## 11. Script Deployment & SDF Objects

### 11.1 Files to Create

| File | Type | Description |
|---|---|---|
| `SuiteScripts/McNish/mcnish_wip_engine.js` | Suitelet Script | The WIP Recognition Engine |
| `SuiteScripts/McNish/mcnish_wip_engine_cs.js` | Client Script | Client-side validation and UI behavior for the Suitelet form |
| `Objects/customscript_mcnish_wip_engine.xml` | SDF Object | Script + deployment definition |
| `Objects/customrecord_mcnish_wip_recog_log.xml` | SDF Object | Custom record definition |
| `Objects/customlist_mcnish_recog_pattern.xml` | SDF Object | Custom list definition |

### 11.2 Script Dependencies

```
mcnish_wip_engine.js
├── N/record          — Create/load project, JE, log records
├── N/search          — Query WIP transactions, find accounts, find prior logs
├── N/log             — Execution logging
├── N/ui/serverWidget — Build Suitelet form UI
├── N/redirect        — Redirect after processing
├── N/url             — Generate record URLs for confirmation page
├── N/runtime         — Get current user, check features
└── N/format          — Date/number formatting
```

### 11.3 Updates to Demo Loader Script

The demo loader script (`mcnish_demo_loader.js`) requires these changes:

| Phase | Change | Description |
|---|---|---|
| Phase A | Add WIP sub-accounts | Create accounts 1401–1405 as sub-accounts of 1400, plus 2100 Accrued Project Labor |
| Phase D | Set assembly WIP account | Set ASSY-RO-500GPM's WIP Account to 1402 |
| Phase K | Change vendor bill accounts | Vendor bills debit WIP sub-accounts instead of COGS accounts |
| Phase L | Change expense report accounts | Expense reports debit 1405 instead of 5500 |
| Phase M | Change supplemental JE accounts | Supplemental JEs debit WIP sub-accounts instead of COGS accounts |
| NEW Phase | Labor Applied JEs | Create monthly labor applied JEs based on time entries (Dr. 1401/1404 / Cr. 2100) |

### 11.4 Deployment Checklist

| # | Step | Details |
|---|---|---|
| 1 | Deploy SDF objects | Custom record, custom list, script + deployment |
| 2 | Update GL accounts | Create 1401–1405 sub-accounts and 2100 accrual account (via script or manually) |
| 3 | Set assembly item WIP account | ASSY-RO-500GPM → WIP Account = 1402 |
| 4 | Update expense categories | Map travel category to 1405 instead of 5500 |
| 5 | Run updated demo loader | Creates transactions with WIP account coding |
| 6 | Verify WIP balances | Check that all demo transactions post to WIP sub-accounts |
| 7 | Test Suitelet | Run the WIP Recognition Engine for April, verify calculation and JE |
| 8 | Test ARM integration | Run Process Revenue Plans for April, verify revenue JE uses updated % complete |

---

## 12. Open Items & Future Considerations

### 12.1 Items Requiring Testing in the Demo Environment

| # | Item | Risk | Mitigation |
|---|------|------|-----------|
| 1 | **WO Issue account override** — Verify that setting the assembly's WIP Account to 1402 causes WO Issue to debit 1402 (not the default WIP account) | Medium | Test with a single component issue before running full demo |
| 2 | **Percent complete field** — Identify the exact field ID that ARM reads for percent complete. May be `percentcomplete`, `percenttimecomplete`, or a SuiteApp-specific custom field. | High | Test: write a value to the field, then run ARM revenue plans and verify it uses the value |
| 3 | **JE project coding on both debit and credit lines** — Verify that coding both sides of the cost recognition JE to the project doesn't double-count in project reports | Medium | Test with one JE; check project P&L for correct net impact |
| 4 | **Expense report category → account mapping** — Verify that changing the expense category account to 1405 doesn't break other functionality | Low | Test one expense report before bulk changes |
| 5 | **ARM revenue plan behavior** — Verify that ARM reads the percent complete from the project record and applies it to the Equipment Build element's revenue plan | High | Must test before the demo. If ARM uses a different mechanism, the Suitelet's % complete write may need to target a different field. |

### 12.2 Production Considerations (Beyond Demo)

These items are not needed for the demo but would be relevant in a production implementation:

1. **Automated labor applied JEs** — A scheduled script that runs weekly, queries approved time entries not yet capitalized, and creates the Labor Applied JE automatically. Would use a custom checkbox on the time entry (`custcol_labor_applied`) to track which entries have been processed.

2. **Multi-project support** — The Suitelet currently handles one project. Production version would support a batch process across all active projects.

3. **Variance analysis** — Track WO standard cost vs. actual cost variances and report them separately from the percent complete calculation.

4. **WIP aging report** — A saved search showing WIP balances by project, broken down by cost type and age. Important for financial reporting and auditor inquiries.

5. **Period lock integration** — Prevent the WIP Recognition Engine from running for a locked period. Validate that all prerequisite transactions are posted before allowing processing.

6. **Approval workflow** — Route the cost recognition JE through an approval workflow requiring Controller sign-off before posting.

7. **Rollback capability** — If the cost recognition JE is posted incorrectly, the ability to reverse it and re-run the engine for the period. The log record would be updated with a "Reversed" status.

### 12.3 Comparison: WIP Engine vs. Standard Cost-to-Cost SuiteApp

| Capability | Standard Cost-to-Cost SuiteApp | Custom WIP Recognition Engine |
|---|---|---|
| Reads costs from | Project-coded P&L transactions | WIP sub-account balances |
| Costs hit P&L | Immediately when posted | Only at month-end via controlled JE |
| Intra-month financial accuracy | Costs on P&L without matching revenue | Costs on balance sheet until matched with revenue |
| Audit trail | Limited (% complete history on project) | Comprehensive (custom log record per period with full breakdown) |
| EAC change handling | Manual update, no history | Captured in log with before/after |
| Point-in-time obligations | Not designed for this | Full support with satisfaction confirmation |
| JE preview before posting | No | Yes — user reviews before committing |
| Cost type breakdown | Not provided | Full breakdown by labor, material, subcon, overhead, travel |
| Demo impact | Low — runs in background | High — interactive, visual, auditable |

---

## Appendix A: Complete GL Entry Reference

### A.1 Material Purchase → WIP → COGS (Full Lifecycle)

```
Transaction 1: Purchase Order (no GL impact)
Transaction 2: Item Receipt
        Dr. 1XXX Component Inventory           $20,400
           Cr. 2000 Accounts Payable              $20,400

Transaction 3: Vendor Bill (if 3-way match)
        Dr. 2000 Accounts Payable              $20,400
           Cr. 2000 AP (reclassification)         $20,400
        (Or simply: bill matched to receipt, no additional GL)

Transaction 4: Work Order Issue
        Dr. 1402 WIP - Materials               $20,400
           Cr. 1XXX Component Inventory           $20,400

Transaction 5: Cost Recognition JE (month-end)
        Dr. 5200 Project Material Cost         $20,400
           Cr. 1402 WIP - Materials               $20,400
```

### A.2 Labor → WIP → COGS (Full Lifecycle)

```
Transaction 1: Time Entry (no GL impact — hours tracking only)
        160 hours × $75/hr burdened rate = $12,000

Transaction 2: Labor Applied JE
        Dr. 1401 WIP - Direct Labor            $10,200   (85% × $12,000)
        Dr. 1404 WIP - Overhead / Burden        $1,800   (15% × $12,000)
           Cr. 2100 Accrued Project Labor         $12,000

Transaction 3: Cost Recognition JE (month-end)
        Dr. 5100 Project Labor Cost            $10,200
        Dr. 5400 Project Overhead / Burden      $1,800
           Cr. 1401 WIP - Direct Labor            $10,200
           Cr. 1404 WIP - Overhead / Burden        $1,800
```

### A.3 Subcontractor → WIP → COGS

```
Transaction 1: Vendor Bill
        Dr. 1403 WIP - Subcontractor           $45,000
           Cr. 2000 Accounts Payable              $45,000

Transaction 2: Cost Recognition JE (month-end)
        Dr. 5300 Project Subcontractor Cost    $45,000
           Cr. 1403 WIP - Subcontractor           $45,000
```

### A.4 Travel → WIP → COGS

```
Transaction 1: Expense Report
        Dr. 1405 WIP - Travel & Expense         $1,200
           Cr. 2XXX Employee Payable               $1,200

Transaction 2: Cost Recognition JE (month-end)
        Dr. 5500 Project Travel & Expense       $1,200
           Cr. 1405 WIP - Travel & Expense         $1,200
```

### A.5 Revenue Recognition (ARM — runs after cost recognition)

```
Revenue JE (auto-generated by ARM):

If revenue > billings (underbilled):
        Dr. 1360 Unbilled Receivable           $XX,XXX
           Cr. 4100 Equipment Revenue             $XX,XXX

If billings > revenue (overbilled):
        Dr. 2360 Deferred Revenue              $XX,XXX
           Cr. 4100 Equipment Revenue             $XX,XXX
```

### A.6 Milestone Billing (Decoupled from Revenue)

```
Invoice (from billing schedule):
        Dr. 1200 Accounts Receivable          $250,000
           Cr. 2360 Deferred Revenue             $250,000

Note: Billing posts to Deferred Revenue (liability), NOT to revenue.
Revenue is only recognized via ARM based on percent complete.
The net of Deferred Revenue and Unbilled Receivable determines
the contract asset/liability position.
```

---

## Appendix B: Suitelet URL and Navigation

Once deployed, the Suitelet is accessible via:

**Direct URL:** `/app/site/hosting/scriptlet.nl?script=customscript_mcnish_wip_engine&deploy=customdeploy_mcnish_wip_engine`

**Recommended:** Create a custom menu link or dashboard portlet for easy access:
- Navigation: Customization > Scripting > Scripts > McNish WIP Recognition Engine > Deployments > click the deployment link
- Or: Add to a custom center/tab under the Accounting or Project menus

For the demo, bookmark the URL or add it to the project dashboard as a portlet link.
