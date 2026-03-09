/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 * @NModuleScope SameAccount
 *
 * McNish Water — Demo Environment Data Loader
 *
 * Creates all demo data for the AquaClear 500 GPM RO System project.
 * Run this AFTER completing manual prerequisites (see below).
 *
 * ═══════════════════════════════════════════════════════════════
 * PREREQUISITES — Must be done manually BEFORE running this script
 * ═══════════════════════════════════════════════════════════════
 * 1. Enable all features per Phase 1 of the implementation plan
 *    (Projects, Job Costing, Time Tracking, ARM, Manufacturing
 *     Routing, Work Centers, Billing Schedules, etc.)
 * 2. Set Accounting Preferences (Phase 2, Section 3.2)
 * 3. Configure ARM Preferences (Phase 4, Section 5.1)
 * 4. Create Revenue Recognition Rules (Phase 4, Section 5.2)
 * 5. Create Fair Value Formulas (Phase 4, Section 5.3)
 * 6. Configure Element Mappings (Phase 4, Section 5.4)
 * 7. Create Work Centers manually if script phase fails
 * 8. Create Manufacturing Routing manually if script phase fails
 *
 * ═══════════════════════════════════════════════════════════════
 * DEPLOYMENT INSTRUCTIONS
 * ═══════════════════════════════════════════════════════════════
 * 1. Upload this file to: SuiteScripts/McNish/mcnish_demo_loader.js
 * 2. Create Script record:
 *    - Navigate to Customization > Scripting > Scripts > New
 *    - Script Type: Scheduled Script
 *    - Name: McNish Demo Data Loader
 *    - Script File: SuiteScripts/McNish/mcnish_demo_loader.js
 *    - Save
 * 3. Create Script Deployment:
 *    - On the Script record, go to Deployments subtab
 *    - Click New Deployment
 *    - Title: McNish Demo Data Loader
 *    - Status: Not Scheduled
 *    - Log Level: DEBUG
 *    - Save
 * 4. To run: Open the deployment and click "Execute Now"
 * 5. Monitor: View execution log for progress and created record IDs
 *
 * ═══════════════════════════════════════════════════════════════
 * WHAT THIS SCRIPT CREATES
 * ═══════════════════════════════════════════════════════════════
 * Phase A:  15 GL Accounts + 5 WIP Sub-Accounts (1401-1405) + 1 Accrual (2100)
 * Phase B:  5 Vendor records
 * Phase C:  6 Inventory Items (BOM components)
 * Phase D:  4 Service Items + 1 Kit Item + 1 Assembly Item (WIP acct = 1402)
 * Phase E:  1 Customer record (AquaClear Municipal Utilities)
 * Phase F:  2 Employee records
 * Phase G:  1 Project + 7 Project Tasks
 * Phase H:  1 Sales Order (5 lines, $1,250,000)
 * Phase I:  1 Work Order (linked to project)
 * Phase J:  Time Entries (Apr–Sep 2026)
 * Phase K:  Vendor Bills → WIP sub-accounts (Apr–Sep 2026)
 * Phase L:  Expense Reports → WIP Travel (1405)
 * Phase M:  Supplemental JEs → WIP sub-accounts (to hit monthly cost targets)
 * Phase N:  Labor Applied JEs (Time → WIP Labor/Overhead, Cr. Accrued Labor)
 */

define(['N/record', 'N/log', 'N/search', 'N/runtime'],
    (record, log, search, runtime) => {

    // ════════════════════════════════════════════════════════
    // CONFIGURATION — Edit these values to customize the demo
    // ════════════════════════════════════════════════════════

    const CONFIG = {
        projectName: 'AquaClear - 500 GPM RO System',
        customerName: 'AquaClear Municipal Utilities',
        contractValue: 1250000,
        estimatedCost: 875000,
        projectStart: '04/01/2026',
        projectEnd: '12/31/2026',
        poNumber: 'AQ-2026-0042'
    };

    const ACCOUNTS = [
        { number: '1350', name: 'Contract Assets (Underbillings)', type: 'OthCurrAsset' },
        { number: '1360', name: 'Unbilled Receivable', type: 'OthCurrAsset' },
        { number: '1400', name: 'Work in Process', type: 'OthCurrAsset' },
        { number: '2100', name: 'Accrued Project Labor', type: 'OthCurrLiab' },
        { number: '2350', name: 'Contract Liabilities (Overbillings)', type: 'OthCurrLiab' },
        { number: '2360', name: 'Deferred Revenue', type: 'DeferRevenue' },
        { number: '4100', name: 'Equipment Revenue', type: 'Income' },
        { number: '4200', name: 'Training Revenue', type: 'Income' },
        { number: '4300', name: 'Warranty Revenue', type: 'Income' },
        { number: '4400', name: 'Spare Parts Revenue', type: 'Income' },
        { number: '4500', name: 'Installation Revenue', type: 'Income' },
        { number: '5100', name: 'Project Labor Cost', type: 'COGS' },
        { number: '5200', name: 'Project Material Cost', type: 'COGS' },
        { number: '5300', name: 'Project Subcontractor Cost', type: 'COGS' },
        { number: '5400', name: 'Project Overhead / Burden', type: 'COGS' },
        { number: '5500', name: 'Project Travel & Expense', type: 'COGS' }
    ];

    // WIP sub-accounts — created AFTER parent 1400 exists (Phase A2)
    const WIP_SUB_ACCOUNTS = [
        { number: '1401', name: 'WIP - Direct Labor', type: 'OthCurrAsset', parent: '1400' },
        { number: '1402', name: 'WIP - Materials', type: 'OthCurrAsset', parent: '1400' },
        { number: '1403', name: 'WIP - Subcontractor', type: 'OthCurrAsset', parent: '1400' },
        { number: '1404', name: 'WIP - Overhead / Burden', type: 'OthCurrAsset', parent: '1400' },
        { number: '1405', name: 'WIP - Travel & Expense', type: 'OthCurrAsset', parent: '1400' },
    ];

    const VENDORS = [
        { name: 'Membrane Supply Co' },
        { name: 'Industrial Vessel Corp' },
        { name: 'Pump Systems Inc' },
        { name: 'Steel Fabricators LLC' },
        { name: 'Controls Direct' }
    ];

    const INVENTORY_ITEMS = [
        { itemid: 'MAT-RO-MEMBRANE', name: 'RO Membrane Elements (8" x 40")', cost: 850 },
        { itemid: 'MAT-PV-HOUSING', name: 'Pressure Vessel Housing', cost: 3200 },
        { itemid: 'MAT-HP-PUMP', name: 'High-Pressure Pump Assembly', cost: 12500 },
        { itemid: 'MAT-SS-FRAME', name: 'Stainless Steel Skid Frame', cost: 8500 },
        { itemid: 'MAT-CONTROLS', name: 'PLC Control Panel Assembly', cost: 15000 },
        { itemid: 'MAT-VALVES-KIT', name: 'Valve and Piping Kit', cost: 6800 }
    ];

    const BOM_COMPONENTS = [
        { itemid: 'MAT-RO-MEMBRANE', qty: 24 },
        { itemid: 'MAT-PV-HOUSING', qty: 4 },
        { itemid: 'MAT-HP-PUMP', qty: 2 },
        { itemid: 'MAT-SS-FRAME', qty: 1 },
        { itemid: 'MAT-CONTROLS', qty: 1 },
        { itemid: 'MAT-VALVES-KIT', qty: 1 }
    ];

    const SERVICE_ITEMS = [
        { itemid: 'EQUIP-CUSTOM-BUILD', name: 'Custom Equipment Build',
          desc: 'Custom-engineered water treatment system', acctNum: '4100' },
        { itemid: 'SVC-INSTALLATION', name: 'Installation Services',
          desc: 'On-site mechanical, electrical, plumbing installation', acctNum: '4500' },
        { itemid: 'SVC-TRAINING', name: 'Operator Training',
          desc: 'On-site operator training for system operation', acctNum: '4200' },
        { itemid: 'SVC-WARRANTY-EXT', name: 'Extended Warranty',
          desc: 'Extended warranty coverage - service-type obligation', acctNum: '4300' }
    ];

    const SO_LINES = [
        { itemid: 'EQUIP-CUSTOM-BUILD', rate: 1033465, linkProject: true },
        { itemid: 'SVC-INSTALLATION',   rate: 76772,   linkProject: true },
        { itemid: 'SVC-TRAINING',       rate: 24606,   linkProject: false },
        { itemid: 'SVC-WARRANTY-EXT',   rate: 73819,   linkProject: false },
        { itemid: 'PARTS-SPARE-KIT',    rate: 41338,   linkProject: false }
    ];

    const PROJECT_TASKS = [
        { name: 'Engineering Design',      start: '04/01/2026', end: '05/31/2026', hours: 400, cost: 120000 },
        { name: 'Procurement',             start: '04/15/2026', end: '06/30/2026', hours: 80,  cost: 320000 },
        { name: 'Fabrication & Assembly',   start: '06/01/2026', end: '08/31/2026', hours: 600, cost: 280000 },
        { name: 'Testing / FAT',           start: '08/15/2026', end: '09/15/2026', hours: 120, cost: 45000 },
        { name: 'Shipping & Delivery',     start: '09/15/2026', end: '09/30/2026', hours: 20,  cost: 25000 },
        { name: 'Installation',            start: '10/01/2026', end: '10/31/2026', hours: 200, cost: 60000 },
        { name: 'Commissioning',           start: '11/01/2026', end: '11/30/2026', hours: 120, cost: 25000 }
    ];

    const EMPLOYEES = [
        { first: 'Sarah', last: 'Chen', title: 'Lead Design Engineer', rate: 75.00 },
        { first: 'Mike', last: 'Torres', title: 'Fabrication Supervisor', rate: 55.00 }
    ];

    // Monthly cost targets: { month, cumulativeTarget, timeEntries, vendorBills, expenses }
    const MONTHLY_COSTS = [
        {
            period: '04/2026', date: '04/30/2026',
            cumulativeTarget: 65000,
            timeEntries: [
                { empIdx: 0, taskIdx: 0, hours: 160, date: '04/15/2026', memo: 'Engineering design - P&ID development' }
            ],
            vendorBills: [
                { vendorIdx: 0, amount: 20400, acctNum: '1402', date: '04/20/2026', memo: 'RO Membrane Elements (24 ea)' },
                { vendorIdx: 3, amount: 8500, acctNum: '1402', date: '04/25/2026', memo: 'SS Skid Frame' }
            ],
            expenses: [
                { empIdx: 0, amount: 1200, date: '04/20/2026', memo: 'Site visit - preliminary survey' }
            ]
        },
        {
            period: '05/2026', date: '05/31/2026',
            cumulativeTarget: 160000,
            timeEntries: [
                { empIdx: 0, taskIdx: 0, hours: 160, date: '05/15/2026', memo: 'Detailed design - membrane system & controls' }
            ],
            vendorBills: [
                { vendorIdx: 1, amount: 12800, acctNum: '1402', date: '05/05/2026', memo: 'Pressure Vessel Housings (4 ea)' },
                { vendorIdx: 2, amount: 25000, acctNum: '1402', date: '05/15/2026', memo: 'HP Pump Assemblies (2 ea)' },
                { vendorIdx: 4, amount: 15000, acctNum: '1402', date: '05/20/2026', memo: 'PLC Control Panel Assembly' }
            ],
            expenses: []
        },
        {
            period: '06/2026', date: '06/30/2026',
            cumulativeTarget: 300000,
            timeEntries: [
                { empIdx: 0, taskIdx: 0, hours: 80, date: '06/10/2026', memo: 'Final design review and documentation' },
                { empIdx: 1, taskIdx: 2, hours: 160, date: '06/20/2026', memo: 'Fabrication - frame welding and assembly' }
            ],
            vendorBills: [
                { vendorIdx: 0, amount: 15000, acctNum: '1402', date: '06/10/2026', memo: 'Additional filtration components' },
                { vendorIdx: 3, amount: 45000, acctNum: '1403', date: '06/15/2026', memo: 'Subcontractor - specialty welding' }
            ],
            expenses: [
                { empIdx: 1, amount: 800, date: '06/15/2026', memo: 'Vendor inspection trip' }
            ]
        },
        {
            period: '07/2026', date: '07/31/2026',
            cumulativeTarget: 480000,
            timeEntries: [
                { empIdx: 1, taskIdx: 2, hours: 160, date: '07/15/2026', memo: 'Fabrication - piping and valve assembly' }
            ],
            vendorBills: [
                { vendorIdx: 1, amount: 35000, acctNum: '1402', date: '07/10/2026', memo: 'Instrumentation and fittings' },
                { vendorIdx: 3, amount: 55000, acctNum: '1403', date: '07/20/2026', memo: 'Subcontractor - electrical panel build' }
            ],
            expenses: []
        },
        {
            period: '08/2026', date: '08/31/2026',
            cumulativeTarget: 640000,
            timeEntries: [
                { empIdx: 1, taskIdx: 2, hours: 160, date: '08/15/2026', memo: 'Fabrication completion and pre-test' }
            ],
            vendorBills: [
                { vendorIdx: 4, amount: 25000, acctNum: '1402', date: '08/10/2026', memo: 'Controls integration materials' },
                { vendorIdx: 2, amount: 30000, acctNum: '1403', date: '08/20/2026', memo: 'Third-party inspection and testing' }
            ],
            expenses: []
        },
        {
            period: '09/2026', date: '09/30/2026',
            cumulativeTarget: 770000,
            timeEntries: [
                { empIdx: 1, taskIdx: 3, hours: 120, date: '09/10/2026', memo: 'Factory acceptance testing' }
            ],
            vendorBills: [
                { vendorIdx: 3, amount: 25000, acctNum: '1405', date: '09/20/2026', memo: 'Freight and rigging - ship to site' }
            ],
            expenses: [
                { empIdx: 0, amount: 1500, date: '09/25/2026', memo: 'Travel for FAT witness' }
            ]
        }
    ];

    // ════════════════════════════════════════════════════════
    // HELPER FUNCTIONS
    // ════════════════════════════════════════════════════════

    /**
     * Search for a record by a specific field value.
     * @returns {string|null} Internal ID or null
     */
    const findRecord = (type, fieldId, value) => {
        try {
            const results = search.create({
                type: type,
                filters: [[fieldId, 'is', value]],
                columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 });
            return results.length > 0 ? results[0].id : null;
        } catch (e) {
            return null;
        }
    };

    /**
     * Search for an account by account number, then by name as fallback.
     */
    const findAccountByNumber = (acctNumber, acctName) => {
        let id = findRecord('account', 'number', acctNumber);
        if (!id && acctName) {
            id = findRecord('account', 'name', acctName);
        }
        return id;
    };

    /**
     * Search for an item by itemid (name/number).
     */
    const findItemByName = (itemId) => {
        return findRecord('item', 'itemid', itemId);
    };

    /**
     * Get the subsidiary ID (for OneWorld accounts).
     * Returns null if OneWorld is not enabled.
     */
    const SUBSIDIARY_ID = 2; // McNish demo subsidiary
    const getSubsidiary = () => {
        try {
            const isOneWorld = runtime.isFeatureInEffect({ feature: 'SUBSIDIARIES' });
            if (!isOneWorld) return null;
            return SUBSIDIARY_ID;
        } catch (e) {
            return null;
        }
    };

    /**
     * Parse a date string (MM/DD/YYYY) to a Date object.
     */
    const parseDate = (dateStr) => {
        const parts = dateStr.split('/');
        return new Date(parseInt(parts[2]), parseInt(parts[0]) - 1, parseInt(parts[1]));
    };

    /**
     * Ensure an existing item has subsidiary 2 in its subsidiary list.
     * Loads the record, checks subsidiaries, adds if missing.
     */
    const ensureItemSubsidiary = (itemType, itemId, itemName) => {
        try {
            const rec = record.load({ type: itemType, id: itemId, isDynamic: true });
            const currentSubs = rec.getValue({ fieldId: 'subsidiary' });
            const subsArray = Array.isArray(currentSubs) ? currentSubs : [currentSubs];
            const subId = String(SUBSIDIARY_ID);
            if (subsArray.map(String).indexOf(subId) === -1) {
                subsArray.push(SUBSIDIARY_ID);
                rec.setValue({ fieldId: 'subsidiary', value: subsArray });
                rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                log.audit('Subsidiary Fix', `Added subsidiary ${SUBSIDIARY_ID} to item "${itemName}" (ID: ${itemId})`);
            }
        } catch (e) {
            log.debug('Subsidiary Fix', `Could not update subsidiary on "${itemName}": ${e.message}`);
        }
    };

    /**
     * Check remaining governance and log it.
     */
    const checkGovernance = (phase) => {
        const remaining = runtime.getCurrentScript().getRemainingUsage();
        log.debug(phase, `Governance remaining: ${remaining}`);
        if (remaining < 500) {
            throw new Error(`Low governance (${remaining}) — stopping at ${phase}. Re-run script to continue.`);
        }
    };

    // ════════════════════════════════════════════════════════
    // PHASE A: GL ACCOUNTS
    // ════════════════════════════════════════════════════════

    const createGLAccounts = (ids, subsidiaryId) => {
        log.audit('Phase A', '═══ Creating GL Accounts ═══');
        ids.accounts = {};

        for (const acct of ACCOUNTS) {
            try {
                // Check if account already exists (by number, then by name)
                let acctId = findAccountByNumber(acct.number, acct.name);
                if (acctId) {
                    log.audit('Phase A', `Account ${acct.number} ${acct.name} already exists (ID: ${acctId})`);
                    ids.accounts[acct.number] = acctId;
                    continue;
                }

                const rec = record.create({ type: 'account', isDynamic: true });
                rec.setValue({ fieldId: 'acctnumber', value: acct.number });
                rec.setValue({ fieldId: 'acctname', value: acct.name });
                rec.setValue({ fieldId: 'accttype', value: acct.type });

                if (subsidiaryId) {
                    try {
                        rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId });
                    } catch (e) {
                        // Subsidiary might be auto-set or use a sublist
                        log.debug('Phase A', `Could not set subsidiary on account: ${e.message}`);
                    }
                }

                acctId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ids.accounts[acct.number] = acctId;
                log.audit('Phase A', `Created account ${acct.number} ${acct.name} (ID: ${acctId})`);
            } catch (e) {
                log.error('Phase A', `Failed to create account ${acct.number} ${acct.name}: ${e.message}`);
            }
        }

        // Also look up standard accounts that should already exist
        const arAcct = findRecord('account', 'acctnumber', '1200');
        if (arAcct) ids.accounts['1200'] = arAcct;

        // A2: Create WIP sub-accounts (requires parent 1400 to exist)
        log.audit('Phase A2', '═══ Creating WIP Sub-Accounts ═══');
        const parentWipId = ids.accounts['1400'];
        if (parentWipId) {
            for (const subAcct of WIP_SUB_ACCOUNTS) {
                try {
                    let subAcctId = findAccountByNumber(subAcct.number, subAcct.name);
                    if (subAcctId) {
                        log.audit('Phase A2', `WIP sub-account ${subAcct.number} ${subAcct.name} already exists (ID: ${subAcctId})`);
                        ids.accounts[subAcct.number] = subAcctId;
                        continue;
                    }

                    const rec = record.create({ type: 'account', isDynamic: true });
                    rec.setValue({ fieldId: 'acctnumber', value: subAcct.number });
                    rec.setValue({ fieldId: 'acctname', value: subAcct.name });
                    rec.setValue({ fieldId: 'accttype', value: subAcct.type });
                    rec.setValue({ fieldId: 'parent', value: parentWipId });

                    if (subsidiaryId) {
                        try { rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId }); } catch (e) { /* skip */ }
                    }

                    subAcctId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                    ids.accounts[subAcct.number] = subAcctId;
                    log.audit('Phase A2', `Created WIP sub-account ${subAcct.number} ${subAcct.name} (ID: ${subAcctId})`);
                } catch (e) {
                    log.error('Phase A2', `Failed to create WIP sub-account ${subAcct.number}: ${e.message}`);
                }
            }
        } else {
            log.error('Phase A2', 'Parent WIP account 1400 not found — cannot create sub-accounts');
        }

        log.audit('Phase A', `Accounts created/found: ${Object.keys(ids.accounts).length}`);
    };

    // ════════════════════════════════════════════════════════
    // PHASE B: VENDORS
    // ════════════════════════════════════════════════════════

    const createVendors = (ids, subsidiaryId) => {
        log.audit('Phase B', '═══ Creating Vendors ═══');
        ids.vendors = [];

        for (const v of VENDORS) {
            try {
                let vendorId = findRecord('vendor', 'entityid', v.name);
                if (!vendorId) {
                    vendorId = findRecord('vendor', 'companyname', v.name);
                }
                if (vendorId) {
                    log.audit('Phase B', `Vendor "${v.name}" already exists (ID: ${vendorId})`);
                    ids.vendors.push(vendorId);
                    continue;
                }

                const rec = record.create({ type: 'vendor', isDynamic: true });
                rec.setValue({ fieldId: 'companyname', value: v.name });
                rec.setValue({ fieldId: 'isperson', value: 'F' });
                if (subsidiaryId) {
                    try { rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId }); } catch (e) { /* skip */ }
                }

                vendorId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ids.vendors.push(vendorId);
                log.audit('Phase B', `Created vendor "${v.name}" (ID: ${vendorId})`);
            } catch (e) {
                log.error('Phase B', `Failed to create vendor "${v.name}": ${e.message}`);
                ids.vendors.push(null);
            }
        }
    };

    // ════════════════════════════════════════════════════════
    // PHASE C: INVENTORY ITEMS (BOM Components)
    // ════════════════════════════════════════════════════════

    const createInventoryItems = (ids, subsidiaryId) => {
        log.audit('Phase C', '═══ Creating Inventory Items ═══');
        ids.items = {};

        const cogsAcct = ids.accounts['5200'];
        const wipAcct = ids.accounts['1400'];

        for (const item of INVENTORY_ITEMS) {
            try {
                let itemId = findItemByName(item.itemid);
                if (itemId) {
                    log.audit('Phase C', `Item "${item.itemid}" already exists (ID: ${itemId})`);
                    if (subsidiaryId) ensureItemSubsidiary('inventoryitem', itemId, item.itemid);
                    ids.items[item.itemid] = itemId;
                    continue;
                }

                const rec = record.create({ type: 'inventoryitem', isDynamic: true });
                rec.setValue({ fieldId: 'itemid', value: item.itemid });
                rec.setValue({ fieldId: 'displayname', value: item.name });
                rec.setValue({ fieldId: 'description', value: item.name });

                if (cogsAcct) rec.setValue({ fieldId: 'cogsaccount', value: cogsAcct });
                if (wipAcct) rec.setValue({ fieldId: 'assetaccount', value: wipAcct });

                try { rec.setValue({ fieldId: 'costingmethod', value: 'STANDARD' }); } catch (e) { /* skip */ }
                try { rec.setValue({ fieldId: 'cost', value: item.cost }); } catch (e) { /* skip */ }

                if (subsidiaryId) {
                    try { rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId }); } catch (e) { /* skip */ }
                }

                itemId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ids.items[item.itemid] = itemId;
                log.audit('Phase C', `Created inventory item "${item.itemid}" (ID: ${itemId})`);
            } catch (e) {
                log.error('Phase C', `Failed to create item "${item.itemid}": ${e.message}`);
            }
        }
    };

    // ════════════════════════════════════════════════════════
    // PHASE D: SERVICE ITEMS, KIT ITEM, ASSEMBLY ITEM
    // ════════════════════════════════════════════════════════

    const createSaleItems = (ids, subsidiaryId) => {
        log.audit('Phase D', '═══ Creating Service, Kit, and Assembly Items ═══');

        // D1: Service Items
        for (const item of SERVICE_ITEMS) {
            try {
                let itemId = findItemByName(item.itemid);
                if (itemId) {
                    log.audit('Phase D', `Service item "${item.itemid}" already exists (ID: ${itemId})`);
                    if (subsidiaryId) ensureItemSubsidiary('serviceitem', itemId, item.itemid);
                    ids.items[item.itemid] = itemId;
                    continue;
                }

                const rec = record.create({ type: 'serviceitem', isDynamic: true });
                rec.setValue({ fieldId: 'itemid', value: item.itemid });
                rec.setValue({ fieldId: 'displayname', value: item.name });
                rec.setValue({ fieldId: 'description', value: item.desc });

                const incomeAcct = ids.accounts[item.acctNum];
                if (incomeAcct) rec.setValue({ fieldId: 'incomeaccount', value: incomeAcct });

                if (subsidiaryId) {
                    try { rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId }); } catch (e) { /* skip */ }
                }

                itemId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ids.items[item.itemid] = itemId;
                log.audit('Phase D', `Created service item "${item.itemid}" (ID: ${itemId})`);
            } catch (e) {
                log.error('Phase D', `Failed to create service item "${item.itemid}": ${e.message}`);
            }
        }

        // D2: Kit Item (Spare Parts)
        try {
            let kitId = findItemByName('PARTS-SPARE-KIT');
            if (kitId) {
                log.audit('Phase D', `Kit item "PARTS-SPARE-KIT" already exists (ID: ${kitId})`);
                ids.items['PARTS-SPARE-KIT'] = kitId;
            } else {
                const rec = record.create({ type: 'kititem', isDynamic: true });
                rec.setValue({ fieldId: 'itemid', value: 'PARTS-SPARE-KIT' });
                rec.setValue({ fieldId: 'displayname', value: 'Spare Parts Kit' });
                rec.setValue({ fieldId: 'description', value: 'Standard spare parts kit for system maintenance' });

                const incomeAcct = ids.accounts['4400'];
                if (incomeAcct) rec.setValue({ fieldId: 'incomeaccount', value: incomeAcct });

                if (subsidiaryId) {
                    try { rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId }); } catch (e) { /* skip */ }
                }

                // Add kit member items (required before save)
                const kitMembers = [
                    { itemid: 'MAT-RO-MEMBRANE', qty: 2 },
                    { itemid: 'MAT-VALVES-KIT', qty: 1 }
                ];
                for (const km of kitMembers) {
                    const memberId = ids.items[km.itemid];
                    if (!memberId) continue;
                    rec.selectNewLine({ sublistId: 'member' });
                    rec.setCurrentSublistValue({ sublistId: 'member', fieldId: 'item', value: memberId });
                    rec.setCurrentSublistValue({ sublistId: 'member', fieldId: 'quantity', value: km.qty });
                    rec.commitLine({ sublistId: 'member' });
                }

                kitId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ids.items['PARTS-SPARE-KIT'] = kitId;
                log.audit('Phase D', `Created kit item "PARTS-SPARE-KIT" (ID: ${kitId})`);
            }
        } catch (e) {
            log.error('Phase D', `Failed to create kit item: ${e.message}`);
        }

        // D3: Assembly Item (for Work Order — not on SO)
        try {
            let assyId = findItemByName('ASSY-RO-500GPM');
            if (assyId) {
                log.audit('Phase D', `Assembly item "ASSY-RO-500GPM" already exists (ID: ${assyId})`);
                ids.items['ASSY-RO-500GPM'] = assyId;
            } else {
                // Assembly item BOM member sublist requires standard mode
                const rec = record.create({ type: 'assemblyitem', isDynamic: false });
                rec.setValue({ fieldId: 'itemid', value: 'ASSY-RO-500GPM' });
                rec.setValue({ fieldId: 'displayname', value: '500 GPM RO System Assembly' });
                rec.setValue({ fieldId: 'description', value: 'Assembly item for fabrication work order' });

                const cogsAcct = ids.accounts['5200'];
                const wipMatAcct = ids.accounts['1402'] || ids.accounts['1400'];
                if (cogsAcct) rec.setValue({ fieldId: 'cogsaccount', value: cogsAcct });
                if (wipMatAcct) rec.setValue({ fieldId: 'assetaccount', value: wipMatAcct });
                // Set WIP account for work order transactions
                if (wipMatAcct) {
                    try { rec.setValue({ fieldId: 'wipacct', value: wipMatAcct }); } catch (e) {
                        log.debug('Phase D', `Could not set wipacct on assembly: ${e.message}`);
                    }
                }

                if (subsidiaryId) {
                    try { rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId }); } catch (e) { /* skip */ }
                }

                // Add BOM components (standard mode: insert lines by index)
                let lineIdx = 0;
                for (const comp of BOM_COMPONENTS) {
                    const compId = ids.items[comp.itemid];
                    if (!compId) {
                        log.debug('Phase D', `Skipping BOM component ${comp.itemid} — not found`);
                        continue;
                    }
                    rec.insertLine({ sublistId: 'member', line: lineIdx });
                    rec.setSublistValue({ sublistId: 'member', fieldId: 'item', line: lineIdx, value: compId });
                    rec.setSublistValue({ sublistId: 'member', fieldId: 'quantity', line: lineIdx, value: comp.qty });
                    lineIdx++;
                }

                assyId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ids.items['ASSY-RO-500GPM'] = assyId;
                log.audit('Phase D', `Created assembly item "ASSY-RO-500GPM" with ${BOM_COMPONENTS.length} BOM components (ID: ${assyId})`);
            }
        } catch (e) {
            log.error('Phase D', `Failed to create assembly item: ${e.message}`);
        }
    };

    // ════════════════════════════════════════════════════════
    // PHASE E: CUSTOMER
    // ════════════════════════════════════════════════════════

    const createCustomer = (ids, subsidiaryId) => {
        log.audit('Phase E', '═══ Creating Customer ═══');

        try {
            let custId = findRecord('customer', 'companyname', CONFIG.customerName);
            if (!custId) {
                custId = findRecord('customer', 'entityid', CONFIG.customerName);
            }
            if (custId) {
                log.audit('Phase E', `Customer "${CONFIG.customerName}" already exists (ID: ${custId})`);
                ids.customer = custId;
                return;
            }

            const rec = record.create({ type: 'customer', isDynamic: true });
            rec.setValue({ fieldId: 'companyname', value: CONFIG.customerName });
            rec.setValue({ fieldId: 'isperson', value: 'F' });

            if (subsidiaryId) {
                try { rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId }); } catch (e) { /* skip */ }
            }

            try { rec.setValue({ fieldId: 'terms', value: 2 }); } catch (e) { /* Net 30 may have different ID */ }

            custId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
            ids.customer = custId;
            log.audit('Phase E', `Created customer "${CONFIG.customerName}" (ID: ${custId})`);
        } catch (e) {
            log.error('Phase E', `Failed to create customer: ${e.message}`);
        }
    };

    // ════════════════════════════════════════════════════════
    // PHASE F: EMPLOYEES
    // ════════════════════════════════════════════════════════

    const createEmployees = (ids, subsidiaryId) => {
        log.audit('Phase F', '═══ Creating Employees ═══');
        ids.employees = [];

        for (const emp of EMPLOYEES) {
            try {
                // Search by name
                let empId = null;
                const empSearch = search.create({
                    type: 'employee',
                    filters: [
                        ['firstname', 'is', emp.first],
                        'AND',
                        ['lastname', 'is', emp.last]
                    ],
                    columns: ['internalid']
                });
                const results = empSearch.run().getRange({ start: 0, end: 1 });
                if (results.length > 0) empId = results[0].id;

                if (empId) {
                    log.audit('Phase F', `Employee "${emp.first} ${emp.last}" already exists (ID: ${empId})`);
                    ids.employees.push(empId);
                    continue;
                }

                const rec = record.create({ type: 'employee', isDynamic: true });
                rec.setValue({ fieldId: 'firstname', value: emp.first });
                rec.setValue({ fieldId: 'lastname', value: emp.last });
                rec.setValue({ fieldId: 'title', value: emp.title });

                if (subsidiaryId) {
                    try { rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId }); } catch (e) { /* skip */ }
                }

                // Set labor cost rate (loaded rate including burden)
                try { rec.setValue({ fieldId: 'laborcost', value: emp.rate }); } catch (e) {
                    log.debug('Phase F', `Could not set laborcost for ${emp.first}: ${e.message}`);
                }

                empId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ids.employees.push(empId);
                log.audit('Phase F', `Created employee "${emp.first} ${emp.last}" (ID: ${empId})`);
            } catch (e) {
                log.error('Phase F', `Failed to create employee "${emp.first} ${emp.last}": ${e.message}`);
                ids.employees.push(null);
            }
        }
    };

    // ════════════════════════════════════════════════════════
    // PHASE G: PROJECT + TASKS
    // ════════════════════════════════════════════════════════

    const createProject = (ids, subsidiaryId) => {
        log.audit('Phase G', '═══ Creating Project and Tasks ═══');

        if (!ids.customer) {
            log.error('Phase G', 'Cannot create project — customer not found. Skipping.');
            return;
        }

        // G1: Create Project (Job)
        try {
            let projectId = findRecord('job', 'companyname', CONFIG.projectName);
            if (!projectId) {
                projectId = findRecord('job', 'entityid', CONFIG.projectName);
            }

            if (projectId) {
                log.audit('Phase G', `Project "${CONFIG.projectName}" already exists (ID: ${projectId})`);
                ids.project = projectId;
            } else {
                const rec = record.create({ type: 'job', isDynamic: true });
                rec.setValue({ fieldId: 'companyname', value: CONFIG.projectName });
                rec.setValue({ fieldId: 'parent', value: ids.customer });
                rec.setValue({ fieldId: 'startdate', value: parseDate(CONFIG.projectStart) });
                rec.setValue({ fieldId: 'projectedenddate', value: parseDate(CONFIG.projectEnd) });

                if (subsidiaryId) {
                    try { rec.setValue({ fieldId: 'subsidiary', value: subsidiaryId }); } catch (e) { /* skip */ }
                }

                // Set estimated cost (EAC) — field name may vary
                try { rec.setValue({ fieldId: 'estimatedcost', value: CONFIG.estimatedCost }); } catch (e) {
                    log.debug('Phase G', `Could not set estimatedcost: ${e.message}. Set EAC manually on the project record.`);
                }

                // Set project comments
                try {
                    rec.setValue({
                        fieldId: 'comments',
                        value: `Custom 500 GPM RO Water Treatment System. Contract value $${CONFIG.contractValue.toLocaleString()}. Target margin 30%. EAC: $${CONFIG.estimatedCost.toLocaleString()}.`
                    });
                } catch (e) { /* skip */ }

                projectId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ids.project = projectId;
                log.audit('Phase G', `Created project "${CONFIG.projectName}" (ID: ${projectId})`);
            }
        } catch (e) {
            log.error('Phase G', `Failed to create project: ${e.message}`);
            return;
        }

        // G2: Create Project Tasks
        ids.tasks = [];

        for (const task of PROJECT_TASKS) {
            try {
                // Check if task already exists
                let taskId = null;
                try {
                    const taskSearch = search.create({
                        type: 'projecttask',
                        filters: [
                            ['title', 'is', task.name],
                            'AND',
                            ['company', 'anyof', ids.project]
                        ],
                        columns: ['internalid']
                    });
                    const results = taskSearch.run().getRange({ start: 0, end: 1 });
                    if (results.length > 0) taskId = results[0].id;
                } catch (e) { /* search may fail, proceed to create */ }

                if (taskId) {
                    log.audit('Phase G', `Task "${task.name}" already exists (ID: ${taskId})`);
                    ids.tasks.push(taskId);
                    continue;
                }

                const rec = record.create({ type: 'projecttask', isDynamic: true });
                rec.setValue({ fieldId: 'title', value: task.name });
                rec.setValue({ fieldId: 'company', value: ids.project });
                rec.setValue({ fieldId: 'startdate', value: parseDate(task.start) });
                rec.setValue({ fieldId: 'enddate', value: parseDate(task.end) });

                try { rec.setValue({ fieldId: 'estimatedwork', value: task.hours }); } catch (e) { /* skip */ }

                taskId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                ids.tasks.push(taskId);
                log.audit('Phase G', `Created task "${task.name}" (ID: ${taskId})`);
            } catch (e) {
                log.error('Phase G', `Failed to create task "${task.name}": ${e.message}`);
                ids.tasks.push(null);
            }
        }

        log.audit('Phase G', `Project tasks created: ${ids.tasks.filter(t => t).length} of ${PROJECT_TASKS.length}`);
    };

    // ════════════════════════════════════════════════════════
    // PHASE H: SALES ORDER
    // ════════════════════════════════════════════════════════

    const createSalesOrder = (ids) => {
        log.audit('Phase H', '═══ Creating Sales Order ═══');

        if (!ids.customer) {
            log.error('Phase H', 'Cannot create SO — customer not found. Skipping.');
            return;
        }

        try {
            const rec = record.create({ type: 'salesorder', isDynamic: true });
            rec.setValue({ fieldId: 'entity', value: ids.customer });
            rec.setValue({ fieldId: 'trandate', value: parseDate(CONFIG.projectStart) });
            rec.setValue({ fieldId: 'otherrefnum', value: CONFIG.poNumber });
            rec.setValue({ fieldId: 'memo', value: 'Custom 500 GPM RO Water Treatment System - 9 month project' });

            for (const line of SO_LINES) {
                const itemId = ids.items[line.itemid];
                if (!itemId) {
                    log.error('Phase H', `Item "${line.itemid}" not found — skipping SO line`);
                    continue;
                }

                rec.selectNewLine({ sublistId: 'item' });
                rec.setCurrentSublistValue({ sublistId: 'item', fieldId: 'item', value: itemId });
                rec.setCurrentSublistValue({ sublistId: 'item', fieldId: 'quantity', value: 1 });
                rec.setCurrentSublistValue({ sublistId: 'item', fieldId: 'rate', value: line.rate });
                rec.setCurrentSublistValue({ sublistId: 'item', fieldId: 'amount', value: line.rate });

                // Link equipment and installation lines to the project
                if (line.linkProject && ids.project) {
                    try {
                        rec.setCurrentSublistValue({ sublistId: 'item', fieldId: 'job', value: ids.project });
                    } catch (e) {
                        log.debug('Phase H', `Could not set job on SO line for ${line.itemid}: ${e.message}`);
                    }
                }

                rec.commitLine({ sublistId: 'item' });
            }

            ids.salesOrder = rec.save({ enableSourcing: true, ignoreMandatoryFields: true });
            log.audit('Phase H', `Created Sales Order (ID: ${ids.salesOrder}) — Total: $${CONFIG.contractValue.toLocaleString()}`);
            log.audit('Phase H', 'NOTE: Verify that ARM auto-created a Revenue Arrangement. Navigate to Transactions > Financial > Revenue Arrangements.');
        } catch (e) {
            log.error('Phase H', `Failed to create Sales Order: ${e.message}`);
        }
    };

    // ════════════════════════════════════════════════════════
    // PHASE I: WORK ORDER
    // ════════════════════════════════════════════════════════

    const createWorkOrder = (ids) => {
        log.audit('Phase I', '═══ Creating Work Order ═══');

        const assyId = ids.items['ASSY-RO-500GPM'];
        if (!assyId) {
            log.error('Phase I', 'Assembly item not found — cannot create work order. Skipping.');
            return;
        }

        try {
            const rec = record.create({ type: 'workorder', isDynamic: true });
            rec.setValue({ fieldId: 'assemblyitem', value: assyId });
            rec.setValue({ fieldId: 'quantity', value: 1 });
            rec.setValue({ fieldId: 'trandate', value: parseDate('06/01/2026') });

            try { rec.setValue({ fieldId: 'enddate', value: parseDate('08/31/2026') }); } catch (e) { /* skip */ }

            // Link to project
            if (ids.project) {
                try {
                    rec.setValue({ fieldId: 'entity', value: ids.project });
                } catch (e) {
                    log.debug('Phase I', `Could not set entity (project) on WO: ${e.message}`);
                    // Try 'job' field
                    try { rec.setValue({ fieldId: 'job', value: ids.project }); } catch (e2) { /* skip */ }
                }
            }

            ids.workOrder = rec.save({ enableSourcing: true, ignoreMandatoryFields: true });
            log.audit('Phase I', `Created Work Order (ID: ${ids.workOrder})`);
            log.audit('Phase I', 'NOTE: If Manufacturing Routing is configured, verify operations appear on the Operations subtab.');
        } catch (e) {
            log.error('Phase I', `Failed to create Work Order: ${e.message}`);
        }
    };

    // ════════════════════════════════════════════════════════
    // PHASE J: TIME ENTRIES
    // ════════════════════════════════════════════════════════

    const createTimeEntries = (ids) => {
        log.audit('Phase J', '═══ Creating Time Entries ═══');
        let count = 0;

        for (const month of MONTHLY_COSTS) {
            for (const te of month.timeEntries) {
                try {
                    const empId = ids.employees[te.empIdx];
                    const taskId = ids.tasks[te.taskIdx];

                    if (!empId) {
                        log.error('Phase J', `Employee index ${te.empIdx} not found — skipping time entry`);
                        continue;
                    }

                    const rec = record.create({ type: 'timebill', isDynamic: true });
                    rec.setValue({ fieldId: 'employee', value: empId });
                    rec.setValue({ fieldId: 'hours', value: te.hours });
                    rec.setValue({ fieldId: 'trandate', value: parseDate(te.date) });
                    rec.setValue({ fieldId: 'memo', value: te.memo });

                    // Link to project
                    if (ids.project) {
                        try { rec.setValue({ fieldId: 'customer', value: ids.project }); } catch (e) { /* skip */ }
                    }

                    // Link to project task
                    if (taskId) {
                        try { rec.setValue({ fieldId: 'casetaskevent', value: taskId }); } catch (e) {
                            // Try alternate field name
                            try { rec.setValue({ fieldId: 'projecttask', value: taskId }); } catch (e2) { /* skip */ }
                        }
                    }

                    const teId = rec.save({ enableSourcing: true, ignoreMandatoryFields: true });
                    count++;
                    log.audit('Phase J', `Created time entry: ${te.hours}hrs on ${te.date} (ID: ${teId})`);
                } catch (e) {
                    log.error('Phase J', `Failed to create time entry on ${te.date}: ${e.message}`);
                }
            }
            checkGovernance('Phase J');
        }

        log.audit('Phase J', `Time entries created: ${count}`);
    };

    // ════════════════════════════════════════════════════════
    // PHASE K: VENDOR BILLS
    // ════════════════════════════════════════════════════════

    const createVendorBills = (ids) => {
        log.audit('Phase K', '═══ Creating Vendor Bills ═══');
        let count = 0;

        for (const month of MONTHLY_COSTS) {
            for (const vb of month.vendorBills) {
                try {
                    const vendorId = ids.vendors[vb.vendorIdx];
                    if (!vendorId) {
                        log.error('Phase K', `Vendor index ${vb.vendorIdx} not found — skipping`);
                        continue;
                    }

                    const acctId = ids.accounts[vb.acctNum];
                    if (!acctId) {
                        log.error('Phase K', `Account ${vb.acctNum} not found — skipping`);
                        continue;
                    }

                    const rec = record.create({ type: 'vendorbill', isDynamic: true });
                    rec.setValue({ fieldId: 'entity', value: vendorId });
                    rec.setValue({ fieldId: 'trandate', value: parseDate(vb.date) });
                    rec.setValue({ fieldId: 'memo', value: vb.memo });

                    // Use expense sublist for simplicity
                    rec.selectNewLine({ sublistId: 'expense' });
                    rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'account', value: acctId });
                    rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'amount', value: vb.amount });
                    rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'memo', value: vb.memo });

                    // Link to project
                    if (ids.project) {
                        try {
                            rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'customer', value: ids.project });
                        } catch (e) { /* skip */ }
                    }

                    rec.commitLine({ sublistId: 'expense' });

                    const billId = rec.save({ enableSourcing: true, ignoreMandatoryFields: true });
                    count++;
                    log.audit('Phase K', `Created vendor bill: $${vb.amount.toLocaleString()} on ${vb.date} — ${vb.memo} (ID: ${billId})`);
                } catch (e) {
                    log.error('Phase K', `Failed to create vendor bill on ${vb.date}: ${e.message}`);
                }
            }
            checkGovernance('Phase K');
        }

        log.audit('Phase K', `Vendor bills created: ${count}`);
    };

    // ════════════════════════════════════════════════════════
    // PHASE L: EXPENSE REPORTS
    // ════════════════════════════════════════════════════════

    const createExpenseReports = (ids) => {
        log.audit('Phase L', '═══ Creating Expense Reports ═══');
        let count = 0;

        for (const month of MONTHLY_COSTS) {
            for (const exp of month.expenses) {
                try {
                    const empId = ids.employees[exp.empIdx];
                    if (!empId) {
                        log.error('Phase L', `Employee index ${exp.empIdx} not found — skipping`);
                        continue;
                    }

                    const travelAcct = ids.accounts['1405'] || ids.accounts['5500'];
                    if (!travelAcct) {
                        log.error('Phase L', 'WIP Travel account 1405 not found — skipping expense report');
                        continue;
                    }

                    const rec = record.create({ type: 'expensereport', isDynamic: true });
                    rec.setValue({ fieldId: 'entity', value: empId });
                    // Set currency for OneWorld (1 = USD) — try multiple field names
                    try {
                        rec.setValue({ fieldId: 'expensereportcurrency', value: 1 });
                    } catch (e1) {
                        try { rec.setValue({ fieldId: 'currency', value: 1 }); } catch (e2) {
                            log.debug('Phase L', `Could not set currency: ${e1.message} / ${e2.message}`);
                        }
                    }
                    rec.setValue({ fieldId: 'trandate', value: parseDate(exp.date) });
                    rec.setValue({ fieldId: 'memo', value: exp.memo });

                    rec.selectNewLine({ sublistId: 'expense' });
                    rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'expensedate', value: parseDate(exp.date) });
                    rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'amount', value: exp.amount });
                    rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'memo', value: exp.memo });

                    // Try to set expense category or account
                    try {
                        rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'expenseaccount', value: travelAcct });
                    } catch (e) {
                        try {
                            rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'category', value: 1 }); // default category
                        } catch (e2) { /* skip */ }
                    }

                    // Link to project
                    if (ids.project) {
                        try {
                            rec.setCurrentSublistValue({ sublistId: 'expense', fieldId: 'customer', value: ids.project });
                        } catch (e) { /* skip */ }
                    }

                    rec.commitLine({ sublistId: 'expense' });

                    const expId = rec.save({ enableSourcing: true, ignoreMandatoryFields: true });
                    count++;
                    log.audit('Phase L', `Created expense report: $${exp.amount} on ${exp.date} — ${exp.memo} (ID: ${expId})`);
                } catch (e) {
                    log.error('Phase L', `Failed to create expense report on ${exp.date}: ${e.message}`);
                }
            }
        }

        log.audit('Phase L', `Expense reports created: ${count}`);
    };

    // ════════════════════════════════════════════════════════
    // PHASE M: SUPPLEMENTAL JOURNAL ENTRIES
    // Bring each month's cumulative cost to the target
    // ════════════════════════════════════════════════════════

    const createSupplementalJEs = (ids) => {
        log.audit('Phase M', '═══ Creating Supplemental Journal Entries ═══');

        if (!ids.project) {
            log.error('Phase M', 'Project not found — skipping supplemental JEs.');
            return;
        }

        // Calculate costs already created by other phases per month
        let cumulativeCost = 0;

        for (const month of MONTHLY_COSTS) {
            // Sum costs from time entries
            let monthCost = 0;
            for (const te of month.timeEntries) {
                const rate = EMPLOYEES[te.empIdx] ? EMPLOYEES[te.empIdx].rate : 0;
                monthCost += te.hours * rate;
            }
            // Sum vendor bills
            for (const vb of month.vendorBills) {
                monthCost += vb.amount;
            }
            // Sum expense reports
            for (const exp of month.expenses) {
                monthCost += exp.amount;
            }

            cumulativeCost += monthCost;
            const gap = month.cumulativeTarget - cumulativeCost;

            if (gap <= 0) {
                log.audit('Phase M', `${month.period}: No supplement needed (target ${month.cumulativeTarget}, actual ${cumulativeCost})`);
                continue;
            }

            // Create a JE to fill the gap — debits go to WIP sub-accounts
            try {
                const wipLaborAcct = ids.accounts['1401'];
                const wipMaterialAcct = ids.accounts['1402'];
                const wipOverheadAcct = ids.accounts['1404'];
                const accrualAcct = ids.accounts['2100'] || findRecord('account', 'acctnumber', '2000');

                if (!wipMaterialAcct) {
                    log.error('Phase M', 'WIP Material account 1402 not found — skipping JE');
                    continue;
                }

                const rec = record.create({ type: 'journalentry', isDynamic: true });
                // Set subsidiary for OneWorld
                try { rec.setValue({ fieldId: 'subsidiary', value: SUBSIDIARY_ID }); } catch (e) { /* non-OW */ }
                rec.setValue({ fieldId: 'trandate', value: parseDate(month.date) });
                rec.setValue({ fieldId: 'memo', value: `Demo cost supplement — ${month.period} (gap: $${gap.toLocaleString()})` });

                // Split the gap: 50% materials, 35% labor, 15% overhead
                const materialAmount = Math.round(gap * 0.50);
                const laborAmount = Math.round(gap * 0.35);
                const overheadAmount = gap - materialAmount - laborAmount;

                // Debit line 1: WIP - Materials
                rec.selectNewLine({ sublistId: 'line' });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'account', value: wipMaterialAcct });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'debit', value: materialAmount });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'memo', value: `Demo supplement — WIP materials ${month.period}` });
                try { rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'entity', value: ids.project }); } catch (e) { /* skip */ }
                rec.commitLine({ sublistId: 'line' });

                // Debit line 2: WIP - Direct Labor
                if (wipLaborAcct && laborAmount > 0) {
                    rec.selectNewLine({ sublistId: 'line' });
                    rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'account', value: wipLaborAcct });
                    rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'debit', value: laborAmount });
                    rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'memo', value: `Demo supplement — WIP labor ${month.period}` });
                    try { rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'entity', value: ids.project }); } catch (e) { /* skip */ }
                    rec.commitLine({ sublistId: 'line' });
                }

                // Debit line 3: WIP - Overhead
                if (wipOverheadAcct && overheadAmount > 0) {
                    rec.selectNewLine({ sublistId: 'line' });
                    rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'account', value: wipOverheadAcct });
                    rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'debit', value: overheadAmount });
                    rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'memo', value: `Demo supplement — WIP overhead ${month.period}` });
                    try { rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'entity', value: ids.project }); } catch (e) { /* skip */ }
                    rec.commitLine({ sublistId: 'line' });
                }

                // Credit line: Accrued Project Labor / AP
                const creditAcct = accrualAcct || wipMaterialAcct; // fallback
                rec.selectNewLine({ sublistId: 'line' });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'account', value: creditAcct });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'credit', value: gap });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'memo', value: `Demo supplement — accrual ${month.period}` });
                rec.commitLine({ sublistId: 'line' });

                const jeId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                cumulativeCost += gap; // update running total
                log.audit('Phase M', `Created supplement JE for ${month.period}: $${gap.toLocaleString()} (ID: ${jeId}) — cumulative now $${cumulativeCost.toLocaleString()}`);
            } catch (e) {
                log.error('Phase M', `Failed to create supplement JE for ${month.period}: ${e.message}`);
            }
        }
    };

    // ════════════════════════════════════════════════════════
    // PHASE N: LABOR APPLIED JOURNAL ENTRIES
    // Capitalize time entry labor costs into WIP
    // ════════════════════════════════════════════════════════

    const createLaborAppliedJEs = (ids) => {
        log.audit('Phase N', '═══ Creating Labor Applied JEs (Time → WIP) ═══');

        if (!ids.project) {
            log.error('Phase N', 'Project not found — skipping labor applied JEs.');
            return;
        }

        const wipLaborAcct = ids.accounts['1401'];
        const wipOverheadAcct = ids.accounts['1404'];
        const accrualAcct = ids.accounts['2100'];

        if (!wipLaborAcct) {
            log.error('Phase N', 'WIP Labor account 1401 not found — skipping.');
            return;
        }

        let count = 0;

        for (const month of MONTHLY_COSTS) {
            // Calculate total labor cost for this month's time entries
            let totalLaborCost = 0;
            for (const te of month.timeEntries) {
                const rate = EMPLOYEES[te.empIdx] ? EMPLOYEES[te.empIdx].rate : 0;
                totalLaborCost += te.hours * rate;
            }

            if (totalLaborCost <= 0) continue;

            // Split into direct labor (85%) and overhead (15%)
            const directLabor = Math.round(totalLaborCost * 0.85);
            const overhead = totalLaborCost - directLabor;

            try {
                const rec = record.create({ type: 'journalentry', isDynamic: true });
                try { rec.setValue({ fieldId: 'subsidiary', value: SUBSIDIARY_ID }); } catch (e) { /* non-OW */ }
                rec.setValue({ fieldId: 'trandate', value: parseDate(month.date) });
                rec.setValue({ fieldId: 'memo', value: `Labor applied to WIP — ${month.period}` });

                // Debit: WIP - Direct Labor
                rec.selectNewLine({ sublistId: 'line' });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'account', value: wipLaborAcct });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'debit', value: directLabor });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'memo', value: `Direct labor — ${month.period}` });
                try { rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'entity', value: ids.project }); } catch (e) { /* skip */ }
                rec.commitLine({ sublistId: 'line' });

                // Debit: WIP - Overhead (burden portion of loaded rate)
                if (wipOverheadAcct && overhead > 0) {
                    rec.selectNewLine({ sublistId: 'line' });
                    rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'account', value: wipOverheadAcct });
                    rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'debit', value: overhead });
                    rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'memo', value: `Overhead burden — ${month.period}` });
                    try { rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'entity', value: ids.project }); } catch (e) { /* skip */ }
                    rec.commitLine({ sublistId: 'line' });
                }

                // Credit: Accrued Project Labor
                const creditAcct = accrualAcct || wipLaborAcct; // fallback
                rec.selectNewLine({ sublistId: 'line' });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'account', value: creditAcct });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'credit', value: totalLaborCost });
                rec.setCurrentSublistValue({ sublistId: 'line', fieldId: 'memo', value: `Labor accrual — ${month.period}` });
                rec.commitLine({ sublistId: 'line' });

                const jeId = rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
                count++;
                log.audit('Phase N', `Created labor applied JE for ${month.period}: $${totalLaborCost.toLocaleString()} (labor: $${directLabor}, overhead: $${overhead}) (ID: ${jeId})`);
            } catch (e) {
                log.error('Phase N', `Failed to create labor applied JE for ${month.period}: ${e.message}`);
            }
        }

        log.audit('Phase N', `Labor applied JEs created: ${count}`);
    };

    // ════════════════════════════════════════════════════════
    // MAIN EXECUTION
    // ════════════════════════════════════════════════════════

    const execute = (context) => {
        log.audit('START', '══════════════════════════════════════════════');
        log.audit('START', '  McNish Water — Demo Data Loader');
        log.audit('START', '══════════════════════════════════════════════');

        const ids = {
            accounts: {},
            items: {},
            vendors: [],
            employees: [],
            customer: null,
            project: null,
            tasks: [],
            salesOrder: null,
            workOrder: null
        };

        const subsidiaryId = getSubsidiary();
        if (subsidiaryId) {
            log.audit('START', `OneWorld detected — using subsidiary ID: ${subsidiaryId}`);
        } else {
            log.audit('START', 'Single-entity account (no subsidiary needed)');
        }

        // Run all phases in dependency order
        createGLAccounts(ids, subsidiaryId);
        checkGovernance('After Phase A');

        createVendors(ids, subsidiaryId);
        checkGovernance('After Phase B');

        createInventoryItems(ids, subsidiaryId);
        checkGovernance('After Phase C');

        createSaleItems(ids, subsidiaryId);
        checkGovernance('After Phase D');

        createCustomer(ids, subsidiaryId);
        checkGovernance('After Phase E');

        createEmployees(ids, subsidiaryId);
        checkGovernance('After Phase F');

        createProject(ids, subsidiaryId);
        checkGovernance('After Phase G');

        createSalesOrder(ids);
        checkGovernance('After Phase H');

        createWorkOrder(ids);
        checkGovernance('After Phase I');

        createTimeEntries(ids);
        checkGovernance('After Phase J');

        createVendorBills(ids);
        checkGovernance('After Phase K');

        createExpenseReports(ids);
        checkGovernance('After Phase L');

        createSupplementalJEs(ids);
        checkGovernance('After Phase M');

        createLaborAppliedJEs(ids);

        // ── Summary ──
        log.audit('COMPLETE', '══════════════════════════════════════════════');
        log.audit('COMPLETE', '  Demo Data Loader Finished');
        log.audit('COMPLETE', '══════════════════════════════════════════════');
        log.audit('SUMMARY', JSON.stringify({
            accounts: Object.keys(ids.accounts).length,
            vendors: ids.vendors.filter(v => v).length,
            items: Object.keys(ids.items).length,
            customer: ids.customer,
            employees: ids.employees.filter(e => e).length,
            project: ids.project,
            tasks: ids.tasks.filter(t => t).length,
            salesOrder: ids.salesOrder,
            workOrder: ids.workOrder
        }));

        log.audit('NEXT STEPS', [
            '1. Verify ARM Revenue Arrangement was auto-created from the Sales Order',
            '2. Set warranty element dates (start: 12/01/2026, end: 11/30/2028)',
            '3. Configure Billing Schedule on the Sales Order (5 milestones)',
            '4. Set project Estimated Cost (EAC) to $875,000 if not set by script',
            '5. Verify assembly item ASSY-RO-500GPM WIP Account = 1402 WIP-Materials',
            '6. Create Work Centers and Manufacturing Routing if not already done',
            '7. Verify all vendor bills/JEs post to WIP sub-accounts (1401-1405), not COGS',
            '8. Run WIP Recognition Engine Suitelet for each month (Apr-Sep 2026)',
            '   - Update EAC to $890,000 in the Suitelet for June',
            '   - Update EAC to $880,000 in the Suitelet for August',
            '9. After each WIP Recognition run, process ARM Revenue Plans for that month'
        ].join('\n'));
    };

    return { execute };
});
