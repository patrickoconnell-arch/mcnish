"""
Generate McNish Water Demo Setup Instructions (.docx)
"""
from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
import os

doc = Document()

# -- Style setup --
style = doc.styles['Normal']
style.font.name = 'Calibri'
style.font.size = Pt(11)
style.paragraph_format.space_after = Pt(6)

for level in range(1, 4):
    hs = doc.styles[f'Heading {level}']
    hs.font.name = 'Calibri'
    hs.font.color.rgb = RGBColor(0x1F, 0x49, 0x7D)

def add_table(headers, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = 'Light Grid Accent 1'
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = h
        for p in cell.paragraphs:
            for run in p.runs:
                run.bold = True
                run.font.size = Pt(10)
    for r_idx, row in enumerate(rows):
        for c_idx, val in enumerate(row):
            cell = table.rows[r_idx + 1].cells[c_idx]
            cell.text = str(val)
            for p in cell.paragraphs:
                for run in p.runs:
                    run.font.size = Pt(10)
    return table

def add_note(text):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.italic = True
    run.font.size = Pt(10)
    run.font.color.rgb = RGBColor(0x55, 0x55, 0x55)

# ============================================================
# TITLE PAGE
# ============================================================
doc.add_paragraph()
doc.add_paragraph()
title = doc.add_heading('McNish Water', level=1)
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
subtitle = doc.add_heading('NetSuite Demo Setup Instructions', level=1)
subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER

meta = doc.add_paragraph()
meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
meta.add_run('\n\nDemo Scenario: ').bold = True
meta.add_run('AquaClear Municipal Utilities — 500 GPM RO System ($1.25M)\n')
meta.add_run('Date: ').bold = True
meta.add_run('March 2026\n')
meta.add_run('Audience: ').bold = True
meta.add_run('NetSuite consultant configuring the demo environment\n\n')
meta.add_run('This document provides a streamlined, step-by-step guide to building the McNish Water demo environment. '
             'Each step includes the reasoning for why it is needed.')

doc.add_page_break()

# ============================================================
# SECTION 1: HIGH-LEVEL PROCESS FLOW
# ============================================================
doc.add_heading('1. High-Level Process Flow', level=1)

doc.add_paragraph(
    'The demo setup follows a strict dependency order — each step relies on the prior steps being complete. '
    'The process is divided into three stages: Platform Setup, Transaction & Data Setup, and Monthly Processing.'
)

doc.add_heading('Stage 1: Platform Setup (Configuration)', level=2)

flow_items_1 = [
    ('Step 1', 'Enable Features', 'Turn on all required NetSuite features (Projects, ARM, Manufacturing, Time Tracking, etc.)'),
    ('Step 2', 'Install Cost-to-Cost SuiteApp', 'Install the Project Cost-to-Cost Percent Complete SuiteApp from the SuiteApp marketplace'),
    ('Step 3', 'Accounting Foundation', 'Create accounting periods, set accounting preferences, create 15 GL accounts'),
    ('Step 4', 'Create Items', 'Create 6 inventory items (BOM components), 4 service items, 1 kit item, 1 assembly item'),
    ('Step 5', 'Create Work Centers & Routing', 'Create 4 work centers and 1 manufacturing routing with 6 operations'),
    ('Step 6', 'Configure ARM', 'Set ARM preferences, create 5 revenue recognition rules, 5 fair value formulas, 5 element mappings'),
]

add_table(['Step', 'Action', 'Summary'], flow_items_1)

doc.add_heading('Stage 2: Transaction & Data Setup', level=2)

flow_items_2 = [
    ('Step 7', 'Create Customer & Project', 'Create AquaClear customer, project record, 7 project tasks, 2 employees'),
    ('Step 8', 'Configure Cost-to-Cost on Project', 'Create a Cost Percent Complete Rule and enable it on the project with budget values'),
    ('Step 9', 'Deploy & Run Demo Data Loader', 'Deploy SDF project to create GL accounts, vendors, items, customer, project, SO, WO, time entries, vendor bills, expense reports, and supplemental JEs'),
    ('Step 10', 'Create Sales Order', 'Enter the 5-line $1.25M sales order (triggers ARM Revenue Arrangement auto-creation)'),
    ('Step 11', 'Set Warranty Dates', 'Set start/end dates on the warranty revenue element (Dec 2026 – Nov 2028)'),
    ('Step 12', 'Configure Billing Schedule', 'Set up 5 milestone billing schedule on the sales order'),
]

add_table(['Step', 'Action', 'Summary'], flow_items_2)

doc.add_heading('Stage 3: Monthly Processing (Repeatable)', level=2)

flow_items_3 = [
    ('Step 13', 'Update Percent Complete', 'Run the Cost-to-Cost SuiteApp to calculate and write percent complete for the period'),
    ('Step 14', 'Process Revenue Plans', 'Run ARM revenue recognition to post revenue JEs based on updated percent complete'),
]

add_table(['Step', 'Action', 'Summary'], flow_items_3)

doc.add_paragraph()
add_note(
    'Note: Steps 9 and 10 overlap — the demo data loader script (Step 9) creates many of the records needed, '
    'including the sales order. If using the script, Steps 3, 4, 7, and 10 are partially or fully automated. '
    'The manual steps in this guide cover what the script does NOT create (ARM configuration, work centers, '
    'routing, billing schedules, Cost-to-Cost rule, warranty dates, and monthly processing).'
)

doc.add_page_break()

# ============================================================
# SECTION 2: DETAILED SETUP INSTRUCTIONS
# ============================================================
doc.add_heading('2. Detailed Setup Instructions', level=1)

# ---------- STEP 1: FEATURES ----------
doc.add_heading('Step 1: Enable Features', level=2)

doc.add_paragraph(
    'Why: Features are prerequisites for everything else. Many features depend on others being enabled first '
    '(e.g., ARM requires Revenue Recognition; Manufacturing Routing requires Assemblies). '
    'Enabling them upfront prevents configuration blockers later.'
)

doc.add_paragraph('Navigate to Setup > Company > Enable Features and enable the following across each tab:')

features = [
    ('Company tab', 'Multiple Currencies', 'Required for ARM in some configurations; supports international vendors'),
    ('Company tab', 'Projects', 'Creates the Project record type — prerequisite for project accounting'),
    ('Company tab', 'Project Management', 'Enables project tasks, Gantt charts, resource allocation'),
    ('Company tab', 'Project Budgets', 'Enables budget entry per task for budget vs. actual tracking'),
    ('Company tab', 'Project Profitability', 'Enables built-in project profitability reporting; required by Cost-to-Cost SuiteApp'),
    ('Accounting tab', 'Advanced Financials', 'Unlocks advanced GL features and financial report builder'),
    ('Accounting tab', 'Job Costing', 'Routes transaction costs (time, expenses, bills) to projects'),
    ('Accounting tab', 'Revenue Recognition', 'Base rev rec engine — prerequisite for ARM'),
    ('Accounting tab', 'Advanced Revenue Management (ARM)', 'Enables revenue arrangements, fair value allocation, revenue elements per ASC 606'),
    ('Accounting tab', 'Billing Schedules', 'Enables milestone billing schedules on sales orders'),
    ('Company tab', 'Time Tracking', 'Enables time entry records against projects/tasks for labor costing'),
    ('Employees tab', 'Expense Reports', 'Enables employee expense reports coded to projects'),
    ('Items & Inventory tab', 'Inventory', 'Basic inventory management for BOM materials'),
    ('Items & Inventory tab', 'Assembly Items + Work Orders', 'Enables assembly item type and work order transactions'),
    ('Items & Inventory tab', 'Manufacturing Routing', 'Enables routing records with operation sequences and work centers'),
    ('Items & Inventory tab', 'Work Centers', 'Defines production areas with labor/overhead rates for routing operations'),
    ('SuiteCloud tab', 'Custom Records', 'Required by Cost-to-Cost SuiteApp for storing rules and execution logs'),
    ('SuiteCloud tab', 'Client SuiteScript', 'Required by Cost-to-Cost SuiteApp UI components'),
    ('SuiteCloud tab', 'Server SuiteScript', 'Required by Cost-to-Cost SuiteApp scheduled processing and demo data loader'),
    ('Analytics tab', 'SuiteAnalytics Workbook', 'Required by Cost-to-Cost SuiteApp for custom criteria datasets'),
]

add_table(['Tab', 'Feature', 'Why Needed'], features)

doc.add_paragraph()
add_note(
    'Important: After enabling ARM, NetSuite will prompt for initial configuration. '
    'Do NOT configure ARM preferences yet — that is covered in Step 6. Just enable the feature and proceed.'
)

# ---------- STEP 2: SUITEAPP ----------
doc.add_heading('Step 2: Install the Project Cost-to-Cost Percent Complete SuiteApp', level=2)

doc.add_paragraph(
    'Why: This SuiteApp provides the calculation engine that computes project percent complete '
    '(Actual Cost / Cost Budget) and writes the result to the project\'s Percent Complete Override field. '
    'ARM reads this value for over-time revenue recognition. Without it, there is no automated link '
    'between project costs and revenue recognition.'
)

doc.add_heading('Prerequisites', level=3)
prereqs = [
    'Account is NetSuite OneWorld (required — single-entity accounts are not supported by this SuiteApp)',
    'Project Management SKU is active',
    'Project Accounting and Management Module is active',
    'Advanced Revenue Management (Essentials) Module is active',
    'All features from Step 1 are enabled',
]
for p in prereqs:
    doc.add_paragraph(p, style='List Bullet')

doc.add_heading('Installation', level=3)
steps = [
    'Navigate to SuiteApps (top navigation or Customization > SuiteApps)',
    'Search for "Project Cost-to-Cost Percent Complete"',
    'Click the SuiteApp tile, then click Install',
    'The SuiteApp is automatically managed — updates apply automatically',
]
for i, s in enumerate(steps, 1):
    doc.add_paragraph(f'{i}. {s}')

doc.add_heading('What Gets Installed', level=3)
doc.add_paragraph(
    'A Cost Percent Complete Rules record type (Setup > Accounting > Project Cost Percent Complete), '
    'a processing page (Transactions > Customers > Project Cost Percent Complete), '
    'default datasets for actual/budget labor and non-labor costs, '
    'a scheduled script for automated processing, and execution log records for audit trail.'
)

# ---------- STEP 3: ACCOUNTING FOUNDATION ----------
doc.add_heading('Step 3: Accounting Foundation', level=2)

doc.add_paragraph(
    'Why: The GL accounts, accounting periods, and preferences form the financial infrastructure. '
    'Revenue recognition, billing, and cost accumulation all post to specific GL accounts. '
    'These must exist before creating items or transactions.'
)

doc.add_heading('3a. Accounting Periods', level=3)
doc.add_paragraph(
    'Navigation: Setup > Accounting > Manage Accounting Periods\n\n'
    'Create or verify monthly periods from April 2026 through at least February 2027 (all Open status). '
    'The project runs April–December 2026. Extended warranty recognition needs periods through November 2028 '
    'for a full lifecycle demo, but the core demo only needs through February 2027.'
)

doc.add_heading('3b. Accounting Preferences', level=3)
doc.add_paragraph('Navigation: Setup > Accounting > Accounting Preferences')

prefs = [
    ('General', 'Use Account Numbers', 'Checked', 'Enables structured COA numbering'),
    ('Revenue Recognition', 'Revenue Recognition JE Approval', 'Unchecked', 'Simplifies demo flow (enable for SOX in production)'),
    ('Revenue Recognition', 'Create Rev Rec JEs', '"As Revenue Plans Are Updated"', 'Enables automatic JE creation when rev rec runs'),
    ('Project Accounting', 'Labor Cost from Time', 'Checked', 'Uses employee cost rate from time entries for project labor cost'),
    ('Project Accounting', 'Expense Cost from Expense Reports', 'Checked', 'Routes expense report amounts to project costs'),
    ('Items/Transactions', 'Default Deferred Revenue Account', '2360 Deferred Revenue', 'Used by ARM when creating rev rec JEs'),
    ('Items/Transactions', 'Default Unbilled Receivable Account', '1360 Unbilled Receivable', 'Used by ARM for revenue recognized before billing'),
]
add_table(['Subtab', 'Preference', 'Setting', 'Why'], prefs)

doc.add_heading('3c. GL Accounts', level=3)
doc.add_paragraph(
    'Navigation: Setup > Accounting > Chart of Accounts > New\n\n'
    'Create the following 15 accounts. These support the ASC 606 revenue flows and project cost tracking.'
)

accounts = [
    ('1350', 'Contract Assets (Underbillings)', 'Other Current Asset', 'ASC 606 balance sheet — revenue recognized exceeds billings'),
    ('1360', 'Unbilled Receivable', 'Other Current Asset', 'ARM rev rec debit account when revenue is recognized before billing'),
    ('1400', 'Work in Process', 'Other Current Asset', 'Cost accumulation during fabrication (balance sheet asset until revenue recognition)'),
    ('2350', 'Contract Liabilities (Overbillings)', 'Other Current Liability', 'ASC 606 balance sheet — billings exceed revenue recognized'),
    ('2360', 'Deferred Revenue', 'Deferred Revenue', 'Milestone billings posted here until revenue is earned'),
    ('4100', 'Equipment Revenue', 'Income', 'Over-time revenue for custom equipment builds (cost-to-cost method)'),
    ('4200', 'Training Revenue', 'Income', 'Point-in-time revenue for operator training'),
    ('4300', 'Warranty Revenue', 'Income', 'Ratable revenue for extended warranty (24-month service period)'),
    ('4400', 'Spare Parts Revenue', 'Income', 'Point-in-time revenue for spare parts kit delivery'),
    ('4500', 'Installation Revenue', 'Income', 'Point-in-time revenue for on-site installation'),
    ('5100', 'Project Labor Cost', 'COGS', 'Labor costs from time entries (includes burden)'),
    ('5200', 'Project Material Cost', 'COGS', 'Materials from POs, work orders, and vendor bills'),
    ('5300', 'Project Subcontractor Cost', 'COGS', 'Subcontractor vendor bills coded to projects'),
    ('5400', 'Project Overhead / Burden', 'COGS', 'Overhead from work center rates on routing operations'),
    ('5500', 'Project Travel & Expense', 'COGS', 'Employee expense reports coded to projects'),
]
add_table(['Acct #', 'Name', 'Type', 'Why Needed'], accounts)

add_note(
    'Why separate revenue accounts: ASC 606 requires revenue disclosure by performance obligation category. '
    'Separate GL accounts make this trivial in financial reports. '
    'Why separate cost accounts: Project profitability reporting requires cost breakdowns by category.'
)

# ---------- STEP 4: ITEMS ----------
doc.add_heading('Step 4: Create Items', level=2)

doc.add_paragraph(
    'Why: Each performance obligation maps to an item on the Sales Order. The item type determines '
    'how NetSuite handles revenue recognition, cost flow, and billing. ARM uses item-to-element mappings '
    'to automatically create the correct revenue elements when a sales order is saved.'
)

doc.add_heading('4a. Service Items (for Sales Order lines)', level=3)
doc.add_paragraph('Navigation: Lists > Accounting > Items > New > Service')

svc_items = [
    ('EQUIP-CUSTOM-BUILD', 'Custom Equipment Build', '4100 Equipment Revenue',
     'Represents the equipment performance obligation on the SO. Service type because ETO equipment is a custom outcome, not stock inventory. Revenue flows through ARM; costs flow through the project.'),
    ('SVC-INSTALLATION', 'Installation Services', '4500 Installation Revenue',
     'Distinct performance obligation — a third party could perform installation. Separate item enables separate SSP allocation and point-in-time recognition.'),
    ('SVC-TRAINING', 'Operator Training', '4200 Training Revenue',
     'Pure service delivery. Point-in-time recognition when training is delivered.'),
    ('SVC-WARRANTY-EXT', 'Extended Warranty', '4300 Warranty Revenue',
     'Stand-ready service obligation. Ratable recognition over the 24-month warranty service period.'),
]
add_table(['Item ID', 'Display Name', 'Income Account', 'Why This Item Type'], svc_items)

doc.add_heading('4b. Kit Item (Spare Parts)', level=3)

doc.add_paragraph(
    'Create a Kit/Package item: PARTS-SPARE-KIT (Spare Parts Kit)\n'
    'Income Account: 4400 Spare Parts Revenue\n'
    'Add member items: MAT-RO-MEMBRANE (qty 2), MAT-VALVES-KIT (qty 1)\n\n'
    'Why Kit: McNish uses standardized spare parts kits. A Kit item has a predefined BOM and displays '
    'as a single SO line while tracking individual components for inventory.'
)

doc.add_heading('4c. Inventory Items (BOM Components)', level=3)
doc.add_paragraph('Navigation: Lists > Accounting > Items > New > Inventory')

inv_items = [
    ('MAT-RO-MEMBRANE', 'RO Membrane Elements (8" x 40")', '$850', '24'),
    ('MAT-PV-HOUSING', 'Pressure Vessel Housing', '$3,200', '4'),
    ('MAT-HP-PUMP', 'High-Pressure Pump Assembly', '$12,500', '2'),
    ('MAT-SS-FRAME', 'Stainless Steel Skid Frame', '$8,500', '1'),
    ('MAT-CONTROLS', 'PLC Control Panel Assembly', '$15,000', '1'),
    ('MAT-VALVES-KIT', 'Valve and Piping Kit', '$6,800', '1'),
]
add_table(['Item ID', 'Description', 'Std Cost', 'BOM Qty'], inv_items)

doc.add_paragraph(
    'Set on each: Asset Account = 1400 WIP, COGS Account = 5200 Project Material Cost, Costing Method = Standard Cost.\n\n'
    'Why: These components form the assembly BOM. Standard costing enables consistent cost-to-cost calculations.'
)

doc.add_heading('4d. Assembly Item (for Work Order)', level=3)
doc.add_paragraph(
    'Create: ASSY-RO-500GPM (500 GPM RO System Assembly)\n'
    'COGS Account: 5200, Asset Account: 1400 WIP\n'
    'Add all 6 inventory items above as BOM components with the quantities shown.\n\n'
    'Why: The assembly item drives the work order and manufacturing process. It is NOT placed on the '
    'sales order — the service item (EQUIP-CUSTOM-BUILD) represents the revenue side. The project '
    'record bridges revenue (SO) to costs (WO). This separation is the key ETO architectural pattern.'
)

# ---------- STEP 5: WORK CENTERS & ROUTING ----------
doc.add_heading('Step 5: Create Work Centers & Manufacturing Routing', level=2)

doc.add_paragraph(
    'Why: McNish manufactures in-house. Work centers define production areas with labor/overhead rates. '
    'The manufacturing routing defines the sequence of fabrication operations. When a work order is created, '
    'the routing auto-populates operations, enabling operation-level cost tracking that feeds the project '
    'cost ledger and percent complete calculation.'
)

doc.add_heading('5a. Work Centers', level=3)
doc.add_paragraph('Navigation: Manufacturing > Setup > Work Centers > New')

wcs = [
    ('WC-WELD', 'Welding Bay', '$55.00', '$15.00', '$10.00'),
    ('WC-ASSY', 'Mechanical Assembly', '$55.00', '$15.00', '$5.00'),
    ('WC-ELEC', 'Electrical Integration', '$65.00', '$15.00', '$5.00'),
    ('WC-TEST', 'Test & QA Station', '$65.00', '$15.00', '$20.00'),
]
add_table(['ID', 'Name', 'Labor $/hr', 'Overhead $/hr', 'Machine $/hr'], wcs)

doc.add_heading('5b. Manufacturing Routing', level=3)
doc.add_paragraph('Navigation: Manufacturing > Setup > Manufacturing Routings > New\nRouting Name: RO-500GPM-ROUTING\nAssembly Item: ASSY-RO-500GPM')

ops = [
    ('10', 'Frame Fabrication', 'WC-WELD', '4', '40'),
    ('20', 'Membrane & Vessel Install', 'WC-ASSY', '2', '32'),
    ('30', 'Piping & Valve Assembly', 'WC-ASSY', '2', '48'),
    ('40', 'Pump Installation', 'WC-ASSY', '1', '16'),
    ('50', 'Electrical & Controls', 'WC-ELEC', '4', '56'),
    ('60', 'Factory Acceptance Test', 'WC-TEST', '2', '24'),
]
add_table(['Op #', 'Operation', 'Work Center', 'Setup Hrs', 'Run Hrs'], ops)

doc.add_paragraph(
    'After creating the routing, link it to the assembly item: open ASSY-RO-500GPM > Manufacturing subtab > '
    'set Manufacturing Routing = RO-500GPM-ROUTING.'
)

# ---------- STEP 6: ARM CONFIGURATION ----------
doc.add_heading('Step 6: Configure Advanced Revenue Management (ARM)', level=2)

doc.add_paragraph(
    'Why: ARM is the ASC 606 engine. It automatically creates revenue arrangements from sales orders, '
    'allocates the transaction price across performance obligations based on relative standalone selling '
    'prices (SSPs), and generates revenue recognition schedules. Without ARM configuration, no revenue '
    'recognition can occur.'
)

doc.add_heading('6a. ARM Preferences', level=3)
doc.add_paragraph('Navigation: Setup > Accounting > Revenue Management > Revenue Management Preferences')

arm_prefs = [
    ('Enable Fair Value Formula', 'Checked', 'Required for SSP-based allocation per ASC 606'),
    ('Revenue Arrangement Creation', 'From Sales Order', 'Auto-creates arrangements when SO is saved'),
    ('Default Fair Value Source', 'Fair Value Formula', 'Uses formula-driven SSP determination'),
    ('Revenue Plan Creation', 'From Revenue Arrangement', 'Auto-creates plans from arrangements'),
    ('Enable Manual Fair Value Override', 'Checked', 'Allows demo of SSP override scenarios'),
    ('Allocation Method', 'Relative Fair Value', 'ASC 606 requires relative SSP allocation'),
    ('Allow Revenue Arrangement Modifications', 'Checked', 'Enables change order workflow'),
    ('Default Modification Treatment', 'Cumulative Catch-Up', 'Most McNish change orders modify existing scope (ASC 606-10-25-13)'),
]
add_table(['Preference', 'Setting', 'Why'], arm_prefs)

doc.add_heading('6b. Revenue Recognition Rules (5 rules)', level=3)
doc.add_paragraph('Navigation: Setup > Accounting > Revenue Management > Revenue Recognition Rules > New')
doc.add_paragraph(
    'Each rule defines HOW revenue is recognized for a type of performance obligation.'
)

rules = [
    ('Percent Complete - Cost to Cost', 'Percent Complete', 'Project Percent Complete', '4100 Equipment Revenue',
     'Links ARM to the project module. As project costs accrue vs. EAC, percent complete updates, and ARM recognizes equipment revenue proportionally. This is the ASC 606 cost-to-cost input method for ETO.'),
    ('Point in Time - Installation Complete', 'Point in Time', 'Manual', '4500 Installation Revenue',
     'Installation is a distinct obligation (a third party could perform it). Revenue recognizes at the point installation is complete and accepted.'),
    ('Point in Time - Event Based', 'Point in Time', 'Manual', '4200 Training Revenue',
     'Training revenue recognizes when the service is delivered. Manual trigger for demo control.'),
    ('Ratable - Service Period', 'Over Time - Even Periods', 'Revenue Element dates', '4300 Warranty Revenue',
     'Extended warranty is a stand-ready obligation recognized evenly over the 24-month service period.'),
    ('Point in Time - Delivery', 'Point in Time', 'Manual', '4400 Spare Parts Revenue',
     'Spare parts revenue recognizes when the kit is shipped/delivered.'),
]
add_table(['Rule Name', 'Method', 'Source/Event', 'Revenue Account', 'Why This Method'], rules)

add_note('All rules use Deferred Revenue Account = 2360 Deferred Revenue.')

doc.add_heading('6c. Fair Value Formulas (5 formulas)', level=3)
doc.add_paragraph(
    'Navigation: Setup > Accounting > Revenue Management > Fair Value Formulas > New\n\n'
    'Fair value formulas establish the Standalone Selling Price (SSP) for each performance obligation. '
    'ASC 606 requires allocating the transaction price based on relative SSPs. '
    'McNish uses the Expected Cost Plus Margin method for equipment and installation (no observable standalone price for custom machines). '
    'Training, warranty, and spare parts have directly observable standalone prices.'
)

fvs = [
    ('Equipment - Expected Cost Plus Margin', 'Amount', '$1,050,000', 'Est. equipment cost ~$808K + 30% margin'),
    ('Installation - Expected Cost Plus Margin', 'Amount', '$78,000', 'Est. installation cost ~$60K + 30% margin'),
    ('Training - Observable SSP', 'Amount', '$25,000', 'McNish charges $25K for standalone training'),
    ('Warranty - Observable SSP', 'Amount', '$75,000', 'Standalone warranty price when sold separately'),
    ('Spare Parts - Observable SSP', 'Amount', '$42,000', 'Published price list for standardized kits'),
]
add_table(['Formula Name', 'Type', 'Default Fair Value', 'Derivation'], fvs)

doc.add_heading('6d. Revenue Element Mappings (5 mappings)', level=3)
doc.add_paragraph(
    'Navigation: Setup > Accounting > Revenue Management > Element Mappings > New\n\n'
    'Element mappings link items to their fair value formulas and recognition rules. When ARM creates '
    'a revenue arrangement from a sales order, it uses these mappings to generate the correct revenue elements.'
)

mappings = [
    ('EQUIP-CUSTOM-BUILD', 'Percent Complete - Cost to Cost', 'Equipment - Expected Cost Plus Margin'),
    ('SVC-INSTALLATION', 'Point in Time - Installation Complete', 'Installation - Expected Cost Plus Margin'),
    ('SVC-TRAINING', 'Point in Time - Event Based', 'Training - Observable SSP'),
    ('SVC-WARRANTY-EXT', 'Ratable - Service Period', 'Warranty - Observable SSP'),
    ('PARTS-SPARE-KIT', 'Point in Time - Delivery', 'Spare Parts - Observable SSP'),
]
add_table(['Source Item', 'Revenue Recognition Rule', 'Fair Value Formula'], mappings)

doc.add_heading('Allocation Verification', level=3)
doc.add_paragraph('After all mappings are created, verify the expected SSP allocation:')

alloc = [
    ('Equipment Build', '$1,050,000', '82.68%', '$1,033,465'),
    ('Installation', '$78,000', '6.14%', '$76,772'),
    ('Training', '$25,000', '1.97%', '$24,606'),
    ('Extended Warranty', '$75,000', '5.91%', '$73,819'),
    ('Spare Parts Kit', '$42,000', '3.31%', '$41,338'),
    ('TOTAL', '$1,270,000', '100%', '$1,250,000'),
]
add_table(['Element', 'SSP', 'SSP %', 'Allocated Amount'], alloc)

# ---------- STEP 7: CUSTOMER & PROJECT ----------
doc.add_heading('Step 7: Create Customer, Project, Employees', level=2)

doc.add_paragraph(
    'Why: The customer record is the parent entity. The project is a sub-entity of the customer and serves '
    'as the bridge between the revenue side (sales order → ARM) and the cost side (work order, time entries, '
    'vendor bills). All cost transactions are coded to the project, and ARM reads the project\'s percent '
    'complete for equipment revenue recognition.'
)

doc.add_heading('7a. Customer', level=3)
doc.add_paragraph(
    'Navigation: Lists > Relationships > Customers > New\n'
    'Company Name: AquaClear Municipal Utilities | Terms: Net 30 | Type: Company'
)

doc.add_heading('7b. Project', level=3)
doc.add_paragraph('Navigation: Lists > Relationships > Projects > New')

proj_fields = [
    ('Parent Customer', 'AquaClear Municipal Utilities', 'Links project to customer'),
    ('Project Name', 'AquaClear - 500 GPM RO System', 'Descriptive name for all reports'),
    ('Start Date', '04/01/2026', 'Contract start'),
    ('Projected End Date', '12/31/2026', '9-month project'),
    ('Estimated Cost', '$875,000', 'Initial EAC — total estimated cost at project inception'),
]
add_table(['Field', 'Value', 'Notes'], proj_fields)

doc.add_heading('7c. Project Tasks (7 tasks)', level=3)
doc.add_paragraph('On the Project record > Tasks subtab > New Task')

tasks = [
    ('Engineering Design', '04/01/2026', '05/31/2026', '400 hrs', '$120,000'),
    ('Procurement', '04/15/2026', '06/30/2026', '80 hrs', '$320,000'),
    ('Fabrication & Assembly', '06/01/2026', '08/31/2026', '600 hrs', '$280,000'),
    ('Testing / FAT', '08/15/2026', '09/15/2026', '120 hrs', '$45,000'),
    ('Shipping & Delivery', '09/15/2026', '09/30/2026', '20 hrs', '$25,000'),
    ('Installation', '10/01/2026', '10/31/2026', '200 hrs', '$60,000'),
    ('Commissioning', '11/01/2026', '11/30/2026', '120 hrs', '$25,000'),
]
add_table(['Task', 'Start', 'End', 'Est. Hours', 'Est. Cost'], tasks)
doc.add_paragraph('Total estimated cost across tasks: $875,000 (matches the project EAC)')

doc.add_heading('7d. Employees', level=3)
doc.add_paragraph('Navigation: Lists > Employees > New')

emps = [
    ('Sarah Chen', 'Lead Design Engineer', '$75.00/hr', 'Direct $55 + Burden $20. Engineering labor for design phases.'),
    ('Mike Torres', 'Fabrication Supervisor', '$55.00/hr', 'Direct $40 + Burden $15. Shop floor supervision.'),
]
add_table(['Name', 'Title', 'Loaded Cost Rate', 'Rate Breakdown'], emps)

doc.add_paragraph(
    'Set the "Labor Cost" field on each employee record to the fully loaded rate (direct + burden). '
    'This rate is used by the project costing engine to calculate labor costs from time entries. '
    'Baking burden into the rate requires zero additional configuration and keeps percent complete '
    'calculations consistent with the EAC.'
)

# ---------- STEP 8: COST-TO-COST ON PROJECT ----------
doc.add_heading('Step 8: Configure Cost-to-Cost Percent Complete on Project', level=2)

doc.add_paragraph(
    'Why: This step connects the SuiteApp (installed in Step 2) to the specific project. '
    'It defines HOW percent complete is calculated (which cost sources, which budget basis) '
    'and sets the budget values that serve as the denominator in the percent complete formula: '
    '% Complete = Actual Cost to Date / Cost Budget.'
)

doc.add_heading('8a. Create a Cost Percent Complete Rule', level=3)
doc.add_paragraph('Navigation: Setup > Accounting > Project Cost Percent Complete > New')

rule_fields = [
    ('Name', 'Cost-to-Cost Standard', 'Descriptive name for the rule'),
    ('Default', 'Checked', 'Makes this the default rule for all projects'),
    ('Budget Basis', 'Pre-defined Value from Project', 'Uses Labor + Non Labor Cost Budget fields from the project Financial subtab. Simplest option; maps to EAC.'),
    ('Actual Cost Basis', 'Project Profitability', 'Pulls actual costs from project P&L — captures all costs (time, bills, expenses, JEs, WO costs).'),
]
add_table(['Field', 'Value', 'Why'], rule_fields)

doc.add_heading('8b. Enable on the Project Record', level=3)
doc.add_paragraph(
    'Navigation: Open AquaClear project > Financial subtab > Project Cost-to-Cost Percent Complete subtab'
)

c2c_fields = [
    ('Labor Cost Budget', '$385,000', 'Labor component of the $875,000 EAC'),
    ('Non Labor Cost Budget', '$490,000', 'Non-labor component (materials, subs, expenses)'),
    ('Enable Project Cost-to-Cost Percent Complete', 'Checked', 'Activates the SuiteApp on this project'),
    ('Project Cost Percent Complete Rule', 'Cost-to-Cost Standard', 'Auto-selected if set as default'),
]
add_table(['Field', 'Value', 'Why'], c2c_fields)

doc.add_paragraph(
    'Labor ($385K) + Non Labor ($490K) = $875,000, matching the project EAC. '
    'When the EAC is revised (e.g., to $890K in June), update these budget fields to match.'
)

# ---------- STEP 9: DEMO DATA LOADER ----------
doc.add_heading('Step 9: Deploy & Run the Demo Data Loader Script', level=2)

doc.add_paragraph(
    'Why: The demo data loader script automates creation of ~65 records that would be tedious to enter '
    'manually: GL accounts, vendors, inventory items, service items, customer, employees, project, '
    'project tasks, sales order, work order, time entries (Apr–Sep 2026), vendor bills, expense reports, '
    'and supplemental journal entries to hit monthly cost targets.'
)

doc.add_heading('Deployment (SDF)', level=3)
steps = [
    'cd mcnish-sdf && npm install',
    'npx suitecloud account:setup (authenticate to your NetSuite account)',
    'npx suitecloud project:deploy',
]
for s in steps:
    doc.add_paragraph(s, style='List Bullet')

doc.add_heading('Execution', level=3)
steps = [
    'In NetSuite, navigate to Customization > Scripting > Scripts',
    'Find "McNish Demo Data Loader" and click on its deployment',
    'Click "Execute Now"',
    'Monitor the execution log for progress and any errors',
]
for s in steps:
    doc.add_paragraph(s, style='List Bullet')

add_note(
    'The script is idempotent — it checks for existing records before creating new ones. '
    'If it fails partway through due to governance limits, re-run it to continue from where it left off.'
)

doc.add_heading('What the Script Creates vs. What Must Be Done Manually', level=3)

manual = [
    ('Feature enablement (Step 1)', 'Script cannot enable features'),
    ('Cost-to-Cost SuiteApp installation (Step 2)', 'SuiteApp must be installed from marketplace'),
    ('ARM configuration (Step 6)', 'Rules, formulas, and mappings are UI-only configuration'),
    ('Work centers & routing (Step 5)', 'Manufacturing setup requires manual configuration'),
    ('Billing schedule on SO (Step 12)', 'Billing schedules require manual setup on the SO'),
    ('Warranty dates on revenue element (Step 11)', 'Must be set on the ARM revenue element'),
    ('Cost-to-Cost rule & project budget (Step 8)', 'SuiteApp rule and budget fields are manual'),
    ('Monthly percent complete & rev rec processing (Steps 13–14)', 'Recurring monthly steps'),
]
add_table(['Manual Step', 'Why It Cannot Be Scripted'], manual)

# ---------- STEP 10: SALES ORDER ----------
doc.add_heading('Step 10: Create the Sales Order', level=2)

doc.add_paragraph(
    'Why: The sales order is the source transaction for ARM. When saved, ARM automatically creates '
    'a revenue arrangement with five revenue elements, applies SSP allocation, and generates revenue plans. '
    'The project link on the equipment line is what enables ARM to read percent complete for over-time recognition.'
)

add_note(
    'If the demo data loader script (Step 9) was run successfully, the sales order already exists. '
    'Verify it and skip to Step 11.'
)

doc.add_paragraph('Navigation: Transactions > Sales > Enter Sales Orders > New')

so_lines = [
    ('EQUIP-CUSTOM-BUILD', '1', '$1,033,465', 'AquaClear - 500 GPM RO System', 'CRITICAL — must link to project for percent complete'),
    ('SVC-INSTALLATION', '1', '$76,772', 'AquaClear - 500 GPM RO System', 'Link to project for cost tracking'),
    ('SVC-TRAINING', '1', '$24,606', '(optional)', 'Point-in-time recognition'),
    ('SVC-WARRANTY-EXT', '1', '$73,819', '(leave blank)', 'Ratable — dates set in Step 11'),
    ('PARTS-SPARE-KIT', '1', '$41,338', '(leave blank)', 'Point-in-time at delivery'),
]
add_table(['Item', 'Qty', 'Rate', 'Project (Job)', 'Notes'], so_lines)

doc.add_paragraph(
    'Header: Customer = AquaClear Municipal Utilities, Date = 04/01/2026, PO# = AQ-2026-0042\n'
    'Total: $1,250,000\n\n'
    'After saving, verify ARM auto-created a Revenue Arrangement with 5 elements at '
    'Transactions > Financial > Revenue Arrangements.'
)

# ---------- STEP 11: WARRANTY DATES ----------
doc.add_heading('Step 11: Set Warranty Dates on Revenue Element', level=2)

doc.add_paragraph(
    'Why: The extended warranty uses ratable (even periods) recognition over its service period. '
    'ARM needs the start and end dates to know WHEN to recognize the warranty revenue. Without these dates, '
    'the warranty revenue plan cannot generate a recognition schedule.'
)

doc.add_paragraph(
    'Navigation:\n'
    '1. Open the Revenue Arrangement (Transactions > Financial > Revenue Arrangements)\n'
    '2. Click into the Extended Warranty revenue element\n'
    '3. Set Start Date = 12/01/2026 (commissioning completion — when warranty begins)\n'
    '4. Set End Date = 11/30/2028 (24 months later)\n'
    '5. Save\n\n'
    'Result: ARM creates a 24-month ratable plan recognizing ~$3,076/month ($73,819 / 24).'
)

# ---------- STEP 12: BILLING SCHEDULE ----------
doc.add_heading('Step 12: Configure Billing Schedule', level=2)

doc.add_paragraph(
    'Why: Billing is decoupled from revenue recognition under ASC 606. Milestone invoices are based on '
    'contractual terms, not on when revenue is earned. This creates the contract asset/liability positions '
    '(overbilling vs. underbilling) that are a key demo talking point.'
)

doc.add_paragraph(
    'Navigation: Open the Sales Order > Billing subtab\n'
    'Billing Schedule Type: Fixed Bid Milestone'
)

milestones = [
    ('1', 'Contract Signing - Deposit', '04/01/2026', '$250,000', '20%'),
    ('2', 'Design Approval', '06/01/2026', '$375,000', '30%'),
    ('3', 'Ship-Ready (FAT Complete)', '09/15/2026', '$375,000', '30%'),
    ('4', 'Delivery to Site', '10/01/2026', '$187,500', '15%'),
    ('5', 'Final Acceptance', '12/01/2026', '$62,500', '5%'),
]
add_table(['#', 'Milestone', 'Bill Date', 'Amount', '%'], milestones)

doc.add_paragraph(
    'GL impact when a milestone invoice is generated:\n'
    '  Dr. 1200 Accounts Receivable\n'
    '  Cr. 2360 Deferred Revenue\n\n'
    'The deferred revenue is released to income accounts only when ARM recognizes revenue — '
    'demonstrating the billing/revenue separation required by ASC 606.'
)

add_note(
    'Alternative: If billing schedule configuration is complex for the demo, '
    'create customer invoices manually at each milestone point. Simpler but less elegant.'
)

# ---------- STEP 13: MONTHLY PERCENT COMPLETE ----------
doc.add_heading('Step 13: Update Project Percent Complete (Monthly)', level=2)

doc.add_paragraph(
    'Why: The Cost-to-Cost SuiteApp must be run each period-end to calculate the current percent complete '
    'from actual costs. This is the input that ARM uses for equipment revenue recognition. '
    'If you skip this step, ARM will use the previous period\'s percent complete, and revenue will be wrong.'
)

doc.add_paragraph(
    'Navigation: Transactions > Customers > Project Cost Percent Complete\n\n'
    '1. Select the Subsidiary\n'
    '2. Filter to the AquaClear project (optional)\n'
    '3. Select the Accounting Period being closed (e.g., April 2026)\n'
    '4. Click Submit\n\n'
    'The SuiteApp calculates Actual Cost / Cost Budget and writes the result to the project\'s '
    'Percent Complete Override sublist. Verify on the project record > Financial subtab.'
)

doc.add_heading('Expected Percent Complete by Month', level=3)

pct = [
    ('Apr 2026', '$65,000', '$875,000', '7.4%'),
    ('May 2026', '$160,000', '$875,000', '18.3%'),
    ('Jun 2026', '$300,000', '$890,000', '33.7%', ),
    ('Jul 2026', '$480,000', '$890,000', '53.9%'),
    ('Aug 2026', '$640,000', '$880,000', '72.7%'),
    ('Sep 2026', '$770,000', '$880,000', '87.5%'),
]
# Need consistent column count
pct_rows = []
for row in pct:
    if len(row) == 4:
        pct_rows.append(list(row))
    else:
        pct_rows.append(list(row[:4]))

add_table(['Period', 'Cumulative Cost', 'EAC (Budget)', '% Complete'], pct_rows)

add_note(
    'EAC changes: In June, increase Non Labor Cost Budget by $15K (total $890K). '
    'In August, decrease by $10K (total $880K — favorable adjustment). '
    'Always update the budget fields BEFORE running the percent complete update for that period.'
)

# ---------- STEP 14: REVENUE RECOGNITION ----------
doc.add_heading('Step 14: Process Revenue Plans (Monthly)', level=2)

doc.add_paragraph(
    'Why: This is where ARM calculates and posts the revenue recognition journal entries. '
    'For the equipment element, ARM reads the percent complete (set in Step 13) and calculates '
    'how much cumulative revenue should be recognized, then posts the incremental amount for the period. '
    'This is the core of ASC 606 compliance — revenue recognized based on progress toward completion.'
)

doc.add_paragraph(
    'Navigation: Transactions > Financial > Revenue Recognition > Process Revenue Plans\n\n'
    '1. Set Posting Period to the period being closed (e.g., April 2026)\n'
    '2. Filter by Customer or Revenue Arrangement to find AquaClear\n'
    '3. Select the Revenue Plans to process\n'
    '4. Click Process'
)

doc.add_heading('Expected Equipment Revenue Recognition', level=3)

rev = [
    ('Apr 2026', '7.4%', '$76,786', '$76,786'),
    ('May 2026', '18.3%', '$189,011', '$112,225'),
    ('Jun 2026', '33.7%', '$348,348', '$159,337'),
    ('Jul 2026', '53.9%', '$557,223', '$208,875'),
    ('Aug 2026', '72.7%', '$751,611', '$194,388'),
    ('Sep 2026', '87.5%', '$904,282', '$152,671'),
]
add_table(['Period', '% Complete', 'Cumulative Revenue', 'Incremental This Period'], rev)

doc.add_paragraph(
    'ARM generates journal entries like:\n'
    '  Dr. 1360 Unbilled Receivable (or Dr. 2360 Deferred Revenue)\n'
    '  Cr. 4100 Equipment Revenue\n\n'
    'The net of Deferred Revenue and Unbilled Receivable determines the overbilling/underbilling position.'
)

doc.add_heading('Point-in-Time Revenue Events', level=3)
doc.add_paragraph(
    'These are triggered manually when the obligation is satisfied:\n\n'
    '• Installation ($76,772 to 4500): Trigger when installation is complete (Oct/Nov 2026)\n'
    '• Training ($24,606 to 4200): Trigger when training is delivered (Nov 2026)\n'
    '• Spare Parts ($41,338 to 4400): Trigger when parts kit is shipped (Sep/Oct 2026)\n'
    '• Warranty ($73,819 to 4300): Automatic — ratably ~$3,076/month from Dec 2026 through Nov 2028\n\n'
    'To trigger: Open the Revenue Arrangement > navigate to the revenue element > manually trigger recognition '
    '(or create a fulfillment record against the corresponding SO line).'
)

# ============================================================
# SAVE
# ============================================================
output_path = os.path.join(
    r'c:\Users\Patrick\Documents\claude_projects\mcnish',
    'McNish_Water_Demo_Setup_Instructions.docx'
)
doc.save(output_path)
print(f'Document saved to: {output_path}')
