# McNish Water — NetSuite Revenue Recognition & Project Accounting

> **Client:** McNish Water (Engineer-to-Order manufacturer of large custom water treatment machines)  
> **Date:** March 2026  
> **Purpose:** Discovery meeting prep — system requirements and NetSuite implementation guidance

---

## 1. Engineer-to-Order Business Context

McNish Water manufactures large, custom-engineered water treatment machines. As an engineer-to-order (ETO) manufacturer, each customer order triggers a unique design, engineering, procurement, fabrication, and commissioning cycle. This business model creates specific accounting complexities that NetSuite must be configured to address.

### 1.1 Key ETO Business Characteristics

| Characteristic | McNish Water Implications |
|---|---|
| **Long production cycles** | Projects likely span 3–18 months from order to delivery/commissioning |
| **Custom engineering** | Each machine is designed to unique customer specifications; significant upfront engineering costs |
| **Progress billing** | Customers are typically billed at contractual milestones (deposit, design approval, fabrication completion, delivery, commissioning) |
| **Material intensity** | High raw material and subcomponent costs; materials may be procured specifically for each project |
| **Multiple deliverables** | Contracts may include equipment, installation, commissioning, training, and warranty/service |

---

## 2. Revenue Recognition Requirements

Under ASC 606, McNish Water must follow the five-step model. For ETO manufacturers, the most critical decisions involve performance obligation identification and the method of recognizing revenue over time.

### 2.1 ASC 606 Five-Step Analysis for ETO

| Step | ASC 606 Requirement | ETO Application |
|---|---|---|
| 1 | **Identify the contract** | Signed purchase order or contract with enforceable rights, defined scope, and payment terms |
| 2 | **Identify performance obligations** | Evaluate whether equipment, installation, commissioning, training, and warranty are distinct or combined obligations |
| 3 | **Determine transaction price** | Fixed price plus any variable consideration (change orders, incentive payments, liquidated damages) |
| 4 | **Allocate to obligations** | Allocate transaction price to each distinct obligation based on standalone selling prices (SSP) |
| 5 | **Recognize revenue** | Over time using cost-to-cost (percentage of completion) for custom equipment; point-in-time for distinct deliverables like training |

### 2.2 Why Over-Time Recognition Applies

For ETO manufacturers like McNish Water, the custom nature of each machine means the asset has no alternative use to the company and the contract typically includes an enforceable right to payment for performance completed to date. These two criteria under ASC 606-10-25-27(c) qualify the equipment performance obligation for over-time revenue recognition.

#### Recommended Method: Cost-to-Cost Input Method

The cost-to-cost (percentage of completion) method is the most appropriate measure of progress for ETO manufacturers because:

- Engineering and fabrication costs are reliably estimable and trackable at the project level
- Costs incurred faithfully depict the transfer of control for custom manufacturing
- Industry standard for ETO / construction-type contracts

**Formula:** `% Complete = Actual Costs to Date ÷ Total Estimated Costs at Completion`

**Revenue Recognized:** `% Complete × Total Contract Value (for that obligation)`

### 2.3 Multiple Performance Obligations

| Deliverable | Likely Distinct? | Recognition Pattern | Rationale |
|---|---|---|---|
| **Custom Machine** | Yes (combined with install if highly integrated) | Over time (cost-to-cost) | No alternative use; right to payment for work performed |
| **Installation** | Depends on complexity | Combined with machine or point-in-time | If specialized and integral to machine function, combine with equipment obligation |
| **Commissioning** | Often combined with machine | Combined with machine | Typically cannot be performed by a third party for custom equipment |
| **Training** | Yes | Point-in-time (as delivered) | Customer could engage another party; benefit is distinct |
| **Extended Warranty / Service** | Yes | Over time (ratably over service period) | Separate stand-ready obligation, distinct from equipment |

---

## 3. Project Accounting Requirements

Project accounting is the operational backbone that feeds the revenue recognition engine. For McNish Water, every customer order is effectively a project with its own budget, timeline, and profitability tracking.

### 3.1 Core Project Accounting Needs

- **Project-Level Cost Accumulation:** All labor (engineering, shop floor, field), materials, subcontractor costs, and overhead allocated to specific customer projects
- **Budget vs. Actual Tracking:** Original estimate, revised estimate at completion (EAC), actual costs, and earned value for each project
- **Estimate at Completion (EAC) Management:** Regular reforecasting of total project costs as the project progresses; drives the percentage of completion calculation
- **Change Order Management:** Track approved, pending, and unapproved change orders and their impact on contract value and estimated costs
- **Milestone Billing:** Invoice customers based on contractual milestones independent of revenue recognition timing
- **WIP Reporting:** Work-in-progress schedule showing underbillings (contract asset) and overbillings (contract liability) per project
- **Project Profitability:** Real-time gross margin tracking at the project level with variance analysis

### 3.2 Cost Categories to Track

| Cost Category | Examples | Tracking Method |
|---|---|---|
| **Direct Labor** | Engineering hours, fabrication labor, field installation labor | Time entry against project/task |
| **Direct Materials** | Raw steel, pumps, valves, electrical components, specialty chemicals | Purchase orders and inventory issued to project |
| **Subcontractors** | Specialized fabrication, electrical subcontractors, freight | Vendor bills coded to project |
| **Overhead / Burden** | Shop burden rate, engineering overhead | Allocated via burden rates on labor or material |
| **Travel & Expenses** | Site visits, commissioning travel | Expense reports coded to project |

---

## 4. NetSuite Implementation Approach

NetSuite provides the modules and configuration needed to meet McNish Water's ETO requirements. The recommended solution architecture uses a combination of Project Management, Advanced Revenue Management (ARM), and standard financial modules.

### 4.1 Recommended Module Architecture

| NetSuite Module | Purpose for McNish Water |
|---|---|
| **Project Management (SRP)** | Central hub for each customer order; tracks tasks, budgets, costs, resources, and percent complete per project |
| **Advanced Revenue Management (ARM)** | Automates ASC 606 compliance: element arrangements, SSP allocation, revenue recognition schedules, and contract asset/liability accounting |
| **Project Revenue Recognition Rules** | Connects project percent complete to ARM revenue schedules; enables cost-to-cost method calculation |
| **Billing Schedules** | Milestone-based billing independent of revenue recognition; manages progress invoicing against the contract |
| **Job Costing** | Routes labor, material, and expense transactions to specific projects for cost accumulation |
| **Time & Expense** | Captures engineering, shop, and field labor hours and expenses against project tasks |
| **Work Orders / Assemblies** | Manages the fabrication/build process; issue materials to the project and track completion |

### 4.2 Key Configuration Elements

#### Project Setup

- Create a Project record for each customer machine order, linked to the Sales Order
- Define project tasks aligned with ETO phases: Engineering, Procurement, Fabrication, Testing/QA, Shipping, Installation, Commissioning
- Set project budgets by cost category (labor, materials, subcontractors, overhead) per task
- Configure Project Percent Complete calculation using the cost-to-cost method: `Actual Project Cost ÷ Estimated Total Project Cost`
- Enable EAC (Estimate at Completion) tracking to allow project managers to reforecast total costs at each period-end review

#### Advanced Revenue Management (ARM) Configuration

- Create Revenue Element types for each performance obligation: Equipment Build, Installation, Training, Extended Warranty
- Define Fair Value rules to establish standalone selling prices (SSP) for allocation purposes
- Configure Revenue Recognition Rules linked to project percent complete for the equipment element
- Set up a time-based rule (ratable) for warranty/service elements
- Configure point-in-time recognition for training elements
- Create Revenue Arrangements automatically from Sales Orders, splitting the transaction price across elements

#### Billing Configuration

- Configure milestone-based Billing Schedules on the Sales Order reflecting contractual payment terms
- Typical milestones: 20% deposit at order, 30% at design approval, 30% at ship-ready, 15% at delivery, 5% at commissioning acceptance
- Billing is decoupled from revenue: invoices generate accounts receivable and deferred revenue (contract liability) or reduce contract assets

#### WIP and Financial Reporting

- Configure Underbilling (Contract Asset) and Overbilling (Contract Liability) accounts
- **Underbilling:** Revenue recognized exceeds billings to date → asset on balance sheet
- **Overbilling:** Billings to date exceed revenue recognized → liability on balance sheet
- Create saved searches and financial reports for the WIP schedule, project profitability, and backlog reporting

---

## 5. Example Scenario: Custom Water Treatment System

The following walkthrough illustrates a realistic McNish Water project and how it flows through NetSuite from order entry through final revenue recognition.

### 5.1 Contract Details

| Contract Element | Detail |
|---|---|
| **Customer** | AquaClear Municipal Utilities |
| **Project** | Custom 500 GPM Reverse Osmosis Water Treatment System |
| **Total Contract Value** | $1,250,000 |
| **Estimated Total Cost** | $875,000 (target margin: 30%) |
| **Duration** | 9 months (April 2026 – December 2026) |
| **Payment Terms** | Milestone-based (see 5.3 below) |

### 5.2 Performance Obligation Breakdown

| Obligation | SSP | Allocated $ | Recognition | ARM Element |
|---|---|---|---|---|
| **RO System (design, fabrication, install, commission)** | $1,150,000 | $1,112,500 | Over time (cost-to-cost) | Equipment Build |
| **Operator Training (3 days)** | $25,000 | $24,194 | Point-in-time | Training |
| **2-Year Extended Warranty** | $75,000 | $72,581 | Ratable over 24 months | Warranty/Service |
| **Spare Parts Kit** | $42,000 | $40,725 | Point-in-time (at delivery) | Spare Parts |
| **TOTAL** | **$1,292,000** | **$1,250,000** | | |

> **Note:** Transaction price of $1,250,000 is allocated to obligations in proportion to their relative SSPs.

### 5.3 Milestone Billing Schedule

| # | Milestone | Trigger | Amount | Cumulative Billed |
|---|---|---|---|---|
| 1 | **Deposit** | Contract signing | $250,000 | $250,000 (20%) |
| 2 | **Design Approval** | Customer sign-off on P&IDs | $375,000 | $625,000 (50%) |
| 3 | **Ship-Ready** | FAT completion | $375,000 | $1,000,000 (80%) |
| 4 | **Delivery** | Equipment arrives on site | $187,500 | $1,187,500 (95%) |
| 5 | **Final Acceptance** | Commissioning complete | $62,500 | $1,250,000 (100%) |

### 5.4 Month-by-Month Progression

This demonstrates the decoupling of billing from revenue recognition and the resulting contract asset/liability positions.

| Period | Costs This Period | Cumul. Cost | EAC | % Complete | Cumul. Rev (Equip.) | Cumul. Billed |
|---|---|---|---|---|---|---|
| Apr 2026 | $65,000 | $65,000 | $875,000 | 7.4% | $82,325 | $250,000 |
| May 2026 | $95,000 | $160,000 | $875,000 | 18.3% | $203,588 | $250,000 |
| Jun 2026 | $140,000 | $300,000 | $890,000 | 33.7% | $374,913 | $625,000 |
| Jul 2026 | $180,000 | $480,000 | $890,000 | 53.9% | $599,438 | $625,000 |
| Aug 2026 | $160,000 | $640,000 | $880,000 | 72.7% | $808,988 | $1,000,000 |
| Sep 2026 | $130,000 | $770,000 | $880,000 | 87.5% | $973,438 | $1,000,000 |

**Key Observations:** In April and May, the project is overbilled (billed $250K but only recognized ~$82K–$204K in equipment revenue), creating a contract liability. By July, revenue recognition begins to outpace billing ($599K recognized vs $625K billed), and by August the position flips to a contract asset ($809K recognized vs $1M billed approaches parity). Note the EAC adjustment in June (from $875K to $890K) demonstrating how a cost overrun resets the percent complete and flows through to revenue.

### 5.5 NetSuite Setup Steps for This Scenario

#### Step 1: Create the Project

- Navigate to Projects > New Project
- Name: "AquaClear – 500 GPM RO System"
- Link to Customer record: AquaClear Municipal Utilities
- Create project tasks: Engineering Design, Procurement, Fabrication, Testing/FAT, Shipping & Delivery, Installation, Commissioning
- Enter budget estimates per task and cost category totaling $875,000

#### Step 2: Create the Sales Order with Revenue Arrangement

- Create Sales Order for $1,250,000 with line items for each deliverable
  - **Line 1:** RO System Equipment – $1,112,500 (linked to project)
  - **Line 2:** Operator Training – $24,194
  - **Line 3:** Extended Warranty – $72,581
  - **Line 4:** Spare Parts Kit – $40,725
- ARM automatically creates a Revenue Arrangement and allocates transaction price per SSP ratios

#### Step 3: Configure Billing Schedule

- On the Sales Order, set up the milestone-based billing schedule per Section 5.3
- Each milestone generates an invoice when the project manager confirms the milestone is achieved
- Invoice posts to Accounts Receivable and Deferred Revenue (contract liability)

#### Step 4: Ongoing — Cost Accumulation

- Engineers and fabricators enter time against project tasks weekly
- Purchase orders for materials are issued against the project; receipts and vendor bills accumulate project cost
- Expense reports for site travel are coded to the project
- Work orders for the build consume inventory and post costs to the project

#### Step 5: Monthly Revenue Recognition

- At each period-end, the project manager updates the EAC if cost projections have changed
- Run the Revenue Recognition process in ARM:
  - The system calculates: `% Complete = Actual Costs ÷ EAC`
  - Equipment revenue recognized = `% Complete × $1,112,500`
  - System posts journal entries: Debit Unbilled Receivable (contract asset), Credit Revenue
- The net of billings vs. recognized revenue determines the WIP balance sheet position (underbilling asset or overbilling liability)

#### Step 6: Project Completion and Closeout

- Upon final acceptance, remaining equipment revenue is recognized to reach 100%
- Training revenue is recognized point-in-time when delivered
- Spare parts revenue recognized at delivery
- Extended warranty revenue begins ratable recognition over 24 months
- Project status is set to complete; final profitability report is generated

---

## 6. Key Reports and Dashboards

| Report | Key Data Points | Audience |
|---|---|---|
| **WIP Schedule** | Revenue recognized, billings, underbilling/overbilling by project | Controller, CFO, Auditors |
| **Project Profitability** | Budget vs. actual cost, gross margin %, variance analysis | Project Managers, VP Operations |
| **Backlog Report** | Remaining contract value, expected completion dates, resource load | Sales, Executive Team |
| **Revenue Forecast** | Projected monthly revenue by project based on current % complete and schedule | CFO, FP&A |
| **Change Order Log** | Pending, approved, and rejected COs with contract value and cost impact | Project Managers, Controller |
| **EAC Revision History** | Tracking of estimate changes over time with variance explanations | Controller, Auditors |

---

## 7. Discovery Discussion Points

The following topics should be explored in the meeting with McNish Water to refine the solution design:

- **Contract Structure:** Are all contracts fixed-price, or do some include time-and-materials or cost-plus elements?
- **Installation Complexity:** Is installation performed by McNish Water or subcontracted? Does installation involve significant customization beyond standard setup?
- **Change Order Frequency:** How often do scope changes occur? What is the approval process and how are they priced?
- **EAC Review Process:** How frequently do project managers update cost estimates? Is there a formal review cadence?
- **Labor Costing:** Are labor rates based on actual or standard costing? How is overhead/burden applied?
- **Multi-Entity:** Does McNish Water have multiple legal entities or operate in multiple countries that would require intercompany considerations?
- **Current Systems:** What systems are currently used for project cost tracking, quoting, and revenue recognition? What data needs to be migrated?
- **Retainage:** Do contracts include retainage/holdback provisions?
- **Warranty Obligations:** What is the standard warranty period? Are extended warranties common? How are warranty costs tracked today?
- **Liquidated Damages:** Are there penalty clauses for late delivery that would affect transaction price estimation (variable consideration)?