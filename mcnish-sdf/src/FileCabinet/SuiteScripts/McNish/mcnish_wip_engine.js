/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 *
 * McNish Water — WIP Cost Recognition Engine
 *
 * Interactive Suitelet that:
 * 1. Queries WIP sub-account balances for a project/period
 * 2. Calculates percent complete (cost-to-cost) or confirms point-in-time satisfaction
 * 3. Previews the cost recognition journal entry
 * 4. On approval: writes % complete to project, creates cost recognition JE, logs the calculation
 *
 * Supports two ASC 606 recognition patterns:
 * - Over-Time (Cost-to-Cost): Equipment Build — monthly cost release
 * - Point-in-Time: Installation, Training — full release on satisfaction
 *
 * ═══════════════════════════════════════════════════════════════
 * PREREQUISITES
 * ═══════════════════════════════════════════════════════════════
 * - WIP sub-accounts 1401–1405 created under parent 1400
 * - Accrued Project Labor account 2100 created
 * - Custom record: customrecord_mcnish_wip_recog_log deployed
 * - Custom list: customlist_mcnish_recog_pattern deployed
 * - All project cost transactions posted to WIP sub-accounts
 */

define(['N/record', 'N/search', 'N/log', 'N/ui/serverWidget', 'N/redirect', 'N/url', 'N/runtime', 'N/format'],
    (record, search, log, serverWidget, redirect, url, runtime, format) => {

    // ════════════════════════════════════════════════════════
    // CONFIGURATION
    // ════════════════════════════════════════════════════════

    const WIP_CONFIG = {
        // WIP sub-account numbers → COGS account numbers
        accountMap: {
            '1401': '5100',  // WIP-Labor → Project Labor Cost
            '1402': '5200',  // WIP-Materials → Project Material Cost
            '1403': '5300',  // WIP-Subcontractor → Project Subcontractor Cost
            '1404': '5400',  // WIP-Overhead → Project Overhead / Burden
            '1405': '5500',  // WIP-Travel → Project Travel & Expense
        },

        // WIP account labels
        accountLabels: {
            '1401': 'Direct Labor',
            '1402': 'Materials',
            '1403': 'Subcontractor',
            '1404': 'Overhead / Burden',
            '1405': 'Travel & Expense',
        },

        // Performance obligations with allocated transaction prices and default EACs
        obligations: {
            'Equipment Build': {
                allocatedPrice: 1033465,
                defaultEAC: 875000,
                pattern: 'Over-Time (Cost-to-Cost)',
                patternListValue: '1',
            },
            'Installation': {
                allocatedPrice: 76772,
                defaultEAC: 55000,
                pattern: 'Point-in-Time',
                patternListValue: '2',
            },
            'Training': {
                allocatedPrice: 24606,
                defaultEAC: 18000,
                pattern: 'Point-in-Time',
                patternListValue: '2',
            },
            'Extended Warranty': {
                allocatedPrice: 73819,
                defaultEAC: 0,
                pattern: 'Ratable',
                patternListValue: '3',
            },
            'Spare Parts': {
                allocatedPrice: 41338,
                defaultEAC: 0,
                pattern: 'Point-in-Time',
                patternListValue: '2',
            },
        },

        // Cost recognition JE memo prefix (used to exclude our own JEs from WIP queries)
        jeMemoPrefix: 'WIP Cost Recognition',

        // Custom record type
        logRecordType: 'customrecord_mcnish_wip_recog_log',

        // Labor/overhead split for display purposes
        laborSplit: 0.85,
        overheadSplit: 0.15,
    };

    // ════════════════════════════════════════════════════════
    // HELPER FUNCTIONS
    // ════════════════════════════════════════════════════════

    /**
     * Find an account internal ID by account number.
     */
    const findAccountId = (acctNumber) => {
        try {
            const results = search.create({
                type: 'account',
                filters: [['number', 'is', acctNumber]],
                columns: ['internalid'],
            }).run().getRange({ start: 0, end: 1 });
            return results.length > 0 ? results[0].id : null;
        } catch (e) {
            log.error('findAccountId', `Account ${acctNumber}: ${e.message}`);
            return null;
        }
    };

    /**
     * Build a map of account numbers to internal IDs for all WIP and COGS accounts.
     */
    const buildAccountMap = () => {
        const allAcctNumbers = ['1300', '1400']; // Include WIP accounts for WO transactions
        for (const wipNum of Object.keys(WIP_CONFIG.accountMap)) {
            allAcctNumbers.push(wipNum);
            allAcctNumbers.push(WIP_CONFIG.accountMap[wipNum]);
        }

        const map = {};
        try {
            search.create({
                type: 'account',
                filters: [['number', 'anyof', allAcctNumbers]],
                columns: ['number', 'internalid'],
            }).run().each((result) => {
                map[result.getValue('number')] = result.id;
                return true;
            });
        } catch (e) {
            // Fallback: look up one by one
            log.debug('buildAccountMap', `Batch search failed: ${e.message}. Falling back to individual lookups.`);
            for (const num of allAcctNumbers) {
                const id = findAccountId(num);
                if (id) map[num] = id;
            }
        }
        return map;
    };

    /**
     * Query cumulative WIP debits for a project, grouped by WIP sub-account.
     * Uses two search paths:
     *   1. Project-coded transactions (vendor bills, JEs, expense reports)
     *      where the Name/Entity field = the project
     *   2. Work order transactions (WO Issue, WO Completion, WO Close)
     *      where the WO's entity/customer field links to the project
     *      (these GL lines may not carry the project on the Name field)
     *
     * Excludes our own cost recognition JEs (identified by memo prefix).
     *
     * @param {string} projectId - Internal ID of the project (job)
     * @param {string} periodEndDate - End date of the period (MM/DD/YYYY)
     * @param {Object} accountMap - Map of account numbers to internal IDs
     * @returns {Object} { byAccount: { '1401': amount, ... }, total: number }
     */
    const queryWIPBalances = (projectId, periodEndDate, accountMap) => {
        const wipAccountIds = [];
        const idToNumber = {};
        for (const acctNum of Object.keys(WIP_CONFIG.accountMap)) {
            const id = accountMap[acctNum];
            if (id) {
                wipAccountIds.push(id);
                idToNumber[id] = acctNum;
            }
        }

        // Also include WIP accounts (1300, 1400) for WO transactions
        // that may post to these rather than the sub-accounts
        const extraWipAccounts = ['1300', '1400'];
        for (const extraNum of extraWipAccounts) {
            const extraId = accountMap[extraNum] || findAccountId(extraNum);
            if (extraId && wipAccountIds.indexOf(extraId) === -1) {
                wipAccountIds.push(extraId);
                idToNumber[extraId] = '1402'; // Map WIP debits to Materials by default
            }
        }

        if (wipAccountIds.length === 0) {
            log.error('queryWIPBalances', 'No WIP accounts found');
            return { byAccount: {}, total: 0 };
        }

        const byAccount = {};
        for (const acctNum of Object.keys(WIP_CONFIG.accountMap)) {
            byAccount[acctNum] = 0;
        }

        // ── Search Path 1: Project-coded transactions ──
        // Finds vendor bills, JEs, expense reports where Name/Entity = project
        try {
            const projectSearch = search.create({
                type: 'transaction',
                filters: [
                    ['account', 'anyof', wipAccountIds],
                    'AND', ['name', 'anyof', projectId],
                    'AND', ['trandate', 'onorbefore', periodEndDate],
                    'AND', ['debitamount', 'greaterthan', '0'],
                    'AND', ['memo', 'doesnotcontain', WIP_CONFIG.jeMemoPrefix],
                    'AND', ['mainline', 'is', 'F'],
                ],
                columns: [
                    search.createColumn({
                        name: 'debitamount',
                        summary: search.Summary.SUM,
                    }),
                    search.createColumn({
                        name: 'account',
                        summary: search.Summary.GROUP,
                    }),
                ],
            });

            projectSearch.run().each((result) => {
                const acctId = result.getValue({
                    name: 'account',
                    summary: search.Summary.GROUP,
                });
                const amount = parseFloat(result.getValue({
                    name: 'debitamount',
                    summary: search.Summary.SUM,
                })) || 0;
                const acctNum = idToNumber[acctId];
                if (acctNum) {
                    byAccount[acctNum] += amount;
                }
                return true;
            });

            log.debug('queryWIPBalances', 'Path 1 (project-coded) complete: ' + JSON.stringify(byAccount));
        } catch (e) {
            log.error('queryWIPBalances', `Path 1 search failed: ${e.message}`);
        }

        // ── Search Path 2: Work order transactions linked to the project ──
        // Step 2a: Find work orders where entity = project
        const woIds = findWorkOrdersForProject(projectId);

        if (woIds.length > 0) {
            log.debug('queryWIPBalances', `Found ${woIds.length} work order(s) for project: ${woIds.join(', ')}`);

            // Step 2b: Find WO Issue, WO Completion, and WO Close transactions
            // from those work orders, with WIP account debits
            try {
                const woSearch = search.create({
                    type: 'transaction',
                    filters: [
                        ['type', 'anyof', 'WorkOrd', 'WOIssue', 'WOCompl', 'WOClose'],
                        'AND', ['account', 'anyof', wipAccountIds],
                        'AND', ['trandate', 'onorbefore', periodEndDate],
                        'AND', ['debitamount', 'greaterthan', '0'],
                        'AND', ['mainline', 'is', 'F'],
                        'AND', [
                            // Match the WO itself or transactions created from the WO
                            ['internalid', 'anyof', woIds],
                            'OR', ['createdfrom', 'anyof', woIds],
                        ],
                    ],
                    columns: [
                        search.createColumn({
                            name: 'debitamount',
                            summary: search.Summary.SUM,
                        }),
                        search.createColumn({
                            name: 'account',
                            summary: search.Summary.GROUP,
                        }),
                    ],
                });

                woSearch.run().each((result) => {
                    const acctId = result.getValue({
                        name: 'account',
                        summary: search.Summary.GROUP,
                    });
                    const amount = parseFloat(result.getValue({
                        name: 'debitamount',
                        summary: search.Summary.SUM,
                    })) || 0;
                    const acctNum = idToNumber[acctId];
                    if (acctNum) {
                        byAccount[acctNum] += amount;
                    }
                    return true;
                });

                log.debug('queryWIPBalances', 'Path 2 (WO transactions) complete: ' + JSON.stringify(byAccount));
            } catch (e) {
                log.error('queryWIPBalances', `Path 2 search failed: ${e.message}`);
            }
        } else {
            log.debug('queryWIPBalances', 'No work orders found for project — skipping Path 2');
        }

        let total = 0;
        for (const amt of Object.values(byAccount)) {
            total += amt;
        }

        log.audit('queryWIPBalances', `Total WIP costs for project ${projectId}: $${total.toLocaleString()} (Path 1 + Path 2)`);
        return { byAccount, total };
    };

    /**
     * Find all work orders linked to a project via the entity/customer field.
     *
     * @param {string} projectId - Internal ID of the project (job)
     * @returns {string[]} Array of work order internal IDs
     */
    const findWorkOrdersForProject = (projectId) => {
        const woIds = [];
        try {
            const woSearch = search.create({
                type: 'workorder',
                filters: [
                    ['entity', 'anyof', projectId],
                ],
                columns: ['internalid'],
            });

            woSearch.run().each((result) => {
                woIds.push(result.id);
                return true;
            });
        } catch (e) {
            log.debug('findWorkOrdersForProject', `Search failed: ${e.message}`);
            // Try alternate field: job/customer
            try {
                const woSearch2 = search.create({
                    type: 'workorder',
                    filters: [
                        ['job', 'anyof', projectId],
                    ],
                    columns: ['internalid'],
                });

                woSearch2.run().each((result) => {
                    woIds.push(result.id);
                    return true;
                });
            } catch (e2) {
                log.debug('findWorkOrdersForProject', `Alternate search also failed: ${e2.message}`);
            }
        }
        return woIds;
    };

    /**
     * Get the most recent WIP Recognition Log for a project/obligation.
     * Returns the prior period's data for incremental calculations.
     */
    const getPriorLog = (projectId, obligation, currentPeriodId) => {
        try {
            const logSearch = search.create({
                type: WIP_CONFIG.logRecordType,
                filters: [
                    ['custrecord_wrl_project', 'anyof', projectId],
                    'AND', ['custrecord_wrl_perf_obligation', 'is', obligation],
                ],
                columns: [
                    search.createColumn({ name: 'custrecord_wrl_pct_complete', sort: search.Sort.DESC }),
                    'custrecord_wrl_cum_cost_incurred',
                    'custrecord_wrl_cum_revenue',
                    'custrecord_wrl_eac',
                    'custrecord_wrl_period',
                ],
            });

            const results = logSearch.run().getRange({ start: 0, end: 1 });
            if (results.length > 0) {
                return {
                    pctComplete: parseFloat(results[0].getValue('custrecord_wrl_pct_complete')) || 0,
                    cumulativeCost: parseFloat(results[0].getValue('custrecord_wrl_cum_cost_incurred')) || 0,
                    cumulativeRevenue: parseFloat(results[0].getValue('custrecord_wrl_cum_revenue')) || 0,
                    eac: parseFloat(results[0].getValue('custrecord_wrl_eac')) || 0,
                    periodId: results[0].getValue('custrecord_wrl_period'),
                };
            }
        } catch (e) {
            log.debug('getPriorLog', `No prior log found: ${e.message}`);
        }

        return {
            pctComplete: 0,
            cumulativeCost: 0,
            cumulativeRevenue: 0,
            eac: 0,
            periodId: null,
        };
    };

    /**
     * Format a number as currency string.
     */
    const fmtCurrency = (amount) => {
        if (amount === null || amount === undefined) return '$0';
        return '$' + Number(amount).toLocaleString('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        });
    };

    /**
     * Format a number as percentage string.
     */
    const fmtPct = (value) => {
        if (value === null || value === undefined) return '0.00%';
        return (Number(value) * 100).toFixed(2) + '%';
    };

    // ════════════════════════════════════════════════════════
    // GET HANDLER — Build the review/preview form
    // ════════════════════════════════════════════════════════

    const onGet = (context) => {
        const request = context.request;
        const params = request.parameters;

        // Check if this is step 2 (confirmation page)
        if (params.step === 'confirm') {
            return showConfirmation(context, params);
        }

        const form = serverWidget.createForm({
            title: 'WIP Cost Recognition Engine',
        });

        form.addFieldGroup({
            id: 'grp_selection',
            label: 'Selection',
        });

        // Project field
        const projectField = form.addField({
            id: 'custpage_project',
            type: serverWidget.FieldType.SELECT,
            label: 'Project',
            source: 'job',
            container: 'grp_selection',
        });
        projectField.isMandatory = true;

        // Obligation field
        const obligationField = form.addField({
            id: 'custpage_obligation',
            type: serverWidget.FieldType.SELECT,
            label: 'Performance Obligation',
            container: 'grp_selection',
        });
        obligationField.addSelectOption({ value: '', text: '' });
        for (const name of Object.keys(WIP_CONFIG.obligations)) {
            obligationField.addSelectOption({ value: name, text: name });
        }
        obligationField.isMandatory = true;

        // Period end date
        const periodDateField = form.addField({
            id: 'custpage_period_end',
            type: serverWidget.FieldType.DATE,
            label: 'Period End Date',
            container: 'grp_selection',
        });
        periodDateField.isMandatory = true;

        // If project and obligation are selected, calculate and show preview
        const projectId = params.custpage_project;
        const obligation = params.custpage_obligation;
        const periodEnd = params.custpage_period_end;

        if (projectId && obligation && periodEnd) {
            return showPreview(context, form, projectId, obligation, periodEnd);
        }

        // Calculate button
        form.addSubmitButton({ label: 'Calculate Preview' });

        // Hidden field to track the form action
        const actionField = form.addField({
            id: 'custpage_action',
            type: serverWidget.FieldType.TEXT,
            label: 'Action',
        });
        actionField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
        actionField.defaultValue = 'preview';

        context.response.writePage(form);
    };

    /**
     * Show the full preview with WIP balances, % complete, and JE preview.
     */
    const showPreview = (context, form, projectId, obligation, periodEnd) => {
        const obligationConfig = WIP_CONFIG.obligations[obligation];
        if (!obligationConfig) {
            throw new Error(`Unknown obligation: ${obligation}`);
        }

        // Re-set field values so they persist
        form.getField({ id: 'custpage_project' }).defaultValue = projectId;
        form.getField({ id: 'custpage_obligation' }).defaultValue = obligation;
        form.getField({ id: 'custpage_period_end' }).defaultValue = periodEnd;

        // Build account map
        const accountMap = buildAccountMap();

        // Query WIP balances
        const wipData = queryWIPBalances(projectId, periodEnd, accountMap);

        // Get prior period data
        const prior = getPriorLog(projectId, obligation, null);

        // ── EAC Field (editable) ──
        form.addFieldGroup({
            id: 'grp_eac',
            label: 'Estimate at Completion',
        });

        const eacField = form.addField({
            id: 'custpage_eac',
            type: serverWidget.FieldType.CURRENCY,
            label: 'EAC',
            container: 'grp_eac',
        });
        // Use prior EAC if available, otherwise default
        const currentEAC = prior.eac > 0 ? prior.eac : obligationConfig.defaultEAC;
        eacField.defaultValue = currentEAC;
        eacField.isMandatory = true;

        // ── Calculations ──
        const cumulativeCost = wipData.total;
        const periodCost = cumulativeCost - prior.cumulativeCost;
        const pctComplete = currentEAC > 0 ? cumulativeCost / currentEAC : 0;
        const allocatedPrice = obligationConfig.allocatedPrice;
        const cumulativeRevenue = pctComplete * allocatedPrice;
        const priorCumulativeRevenue = prior.pctComplete * allocatedPrice;
        const incrementalRevenue = cumulativeRevenue - priorCumulativeRevenue;
        const periodMargin = incrementalRevenue - periodCost;
        const periodMarginPct = incrementalRevenue > 0 ? periodMargin / incrementalRevenue : 0;

        // ── Progress Section ──
        form.addFieldGroup({
            id: 'grp_progress',
            label: 'Progress Calculation',
        });

        const addDisplayField = (id, label, value, container) => {
            const fld = form.addField({
                id: id,
                type: serverWidget.FieldType.TEXT,
                label: label,
                container: container,
            });
            fld.defaultValue = value;
            fld.updateDisplayType({ displayType: serverWidget.FieldDisplayType.INLINE });
            return fld;
        };

        addDisplayField('custpage_cum_cost', 'Cumulative Costs Incurred (WIP)', fmtCurrency(cumulativeCost), 'grp_progress');
        addDisplayField('custpage_pct_complete', 'Percent Complete', fmtPct(pctComplete), 'grp_progress');
        addDisplayField('custpage_prior_pct', 'Prior Period % Complete', fmtPct(prior.pctComplete), 'grp_progress');
        addDisplayField('custpage_incr_progress', 'Incremental Progress', fmtPct(pctComplete - prior.pctComplete), 'grp_progress');
        addDisplayField('custpage_period_cost', 'Period Cost Incurred', fmtCurrency(periodCost), 'grp_progress');
        addDisplayField('custpage_recog_pattern', 'Recognition Pattern', obligationConfig.pattern, 'grp_progress');

        // ── WIP Breakdown Table ──
        form.addFieldGroup({
            id: 'grp_wip',
            label: 'WIP Balance by Cost Type',
        });

        const wipSublist = form.addSublist({
            id: 'custpage_wip_detail',
            type: serverWidget.SublistType.LIST,
            label: 'WIP Cost Breakdown',
        });

        wipSublist.addField({ id: 'custpage_wip_acct', type: serverWidget.FieldType.TEXT, label: 'WIP Account' });
        wipSublist.addField({ id: 'custpage_wip_label', type: serverWidget.FieldType.TEXT, label: 'Cost Type' });
        wipSublist.addField({ id: 'custpage_wip_prior', type: serverWidget.FieldType.CURRENCY, label: 'Prior Cumulative' });
        wipSublist.addField({ id: 'custpage_wip_period', type: serverWidget.FieldType.CURRENCY, label: 'This Period' });
        wipSublist.addField({ id: 'custpage_wip_cumulative', type: serverWidget.FieldType.CURRENCY, label: 'New Cumulative' });

        // We don't have per-account prior data on this first pass, so estimate from prior total
        // In practice, the prior log has per-account breakdowns
        let lineIdx = 0;
        for (const acctNum of Object.keys(WIP_CONFIG.accountMap)) {
            const cumAmount = wipData.byAccount[acctNum] || 0;
            // Get prior per-account amount from prior log if available
            const priorAmount = getPriorAccountAmount(projectId, obligation, acctNum);
            const periodAmount = cumAmount - priorAmount;

            wipSublist.setSublistValue({ id: 'custpage_wip_acct', line: lineIdx, value: acctNum });
            wipSublist.setSublistValue({ id: 'custpage_wip_label', line: lineIdx, value: WIP_CONFIG.accountLabels[acctNum] || acctNum });
            wipSublist.setSublistValue({ id: 'custpage_wip_prior', line: lineIdx, value: priorAmount.toFixed(2) });
            wipSublist.setSublistValue({ id: 'custpage_wip_period', line: lineIdx, value: periodAmount.toFixed(2) });
            wipSublist.setSublistValue({ id: 'custpage_wip_cumulative', line: lineIdx, value: cumAmount.toFixed(2) });
            lineIdx++;
        }

        // ── Revenue Impact Section ──
        form.addFieldGroup({
            id: 'grp_revenue',
            label: 'Revenue Impact',
        });

        addDisplayField('custpage_alloc_price', 'Allocated Transaction Price', fmtCurrency(allocatedPrice), 'grp_revenue');
        addDisplayField('custpage_cum_rev', 'Cumulative Revenue (' + fmtPct(pctComplete) + ')', fmtCurrency(cumulativeRevenue), 'grp_revenue');
        addDisplayField('custpage_prior_rev', 'Prior Cumulative Revenue', fmtCurrency(priorCumulativeRevenue), 'grp_revenue');
        addDisplayField('custpage_incr_rev', 'Incremental Revenue This Period', fmtCurrency(incrementalRevenue), 'grp_revenue');
        addDisplayField('custpage_period_margin', 'Period Gross Margin', fmtCurrency(periodMargin) + ' (' + fmtPct(periodMarginPct) + ')', 'grp_revenue');

        // ── Cost Recognition JE Preview ──
        const jeSublist = form.addSublist({
            id: 'custpage_je_preview',
            type: serverWidget.SublistType.LIST,
            label: 'Cost Recognition JE Preview',
        });

        jeSublist.addField({ id: 'custpage_je_acct', type: serverWidget.FieldType.TEXT, label: 'Account' });
        jeSublist.addField({ id: 'custpage_je_desc', type: serverWidget.FieldType.TEXT, label: 'Description' });
        jeSublist.addField({ id: 'custpage_je_debit', type: serverWidget.FieldType.CURRENCY, label: 'Debit' });
        jeSublist.addField({ id: 'custpage_je_credit', type: serverWidget.FieldType.CURRENCY, label: 'Credit' });

        let jeLine = 0;
        let jeTotal = 0;
        for (const wipAcctNum of Object.keys(WIP_CONFIG.accountMap)) {
            const cumAmount = wipData.byAccount[wipAcctNum] || 0;
            const priorAmount = getPriorAccountAmount(projectId, obligation, wipAcctNum);
            const periodAmount = cumAmount - priorAmount;

            if (periodAmount <= 0) continue;

            const cogsAcctNum = WIP_CONFIG.accountMap[wipAcctNum];
            const label = WIP_CONFIG.accountLabels[wipAcctNum];

            // Debit line (COGS)
            jeSublist.setSublistValue({ id: 'custpage_je_acct', line: jeLine, value: cogsAcctNum });
            jeSublist.setSublistValue({ id: 'custpage_je_desc', line: jeLine, value: label + ' — cost recognition' });
            jeSublist.setSublistValue({ id: 'custpage_je_debit', line: jeLine, value: periodAmount.toFixed(2) });
            jeSublist.setSublistValue({ id: 'custpage_je_credit', line: jeLine, value: '0.00' });
            jeLine++;

            // Credit line (WIP)
            jeSublist.setSublistValue({ id: 'custpage_je_acct', line: jeLine, value: wipAcctNum });
            jeSublist.setSublistValue({ id: 'custpage_je_desc', line: jeLine, value: label + ' — WIP release' });
            jeSublist.setSublistValue({ id: 'custpage_je_debit', line: jeLine, value: '0.00' });
            jeSublist.setSublistValue({ id: 'custpage_je_credit', line: jeLine, value: periodAmount.toFixed(2) });
            jeLine++;

            jeTotal += periodAmount;
        }

        // Total row
        if (jeLine > 0) {
            jeSublist.setSublistValue({ id: 'custpage_je_acct', line: jeLine, value: 'TOTAL' });
            jeSublist.setSublistValue({ id: 'custpage_je_desc', line: jeLine, value: ' ' });
            jeSublist.setSublistValue({ id: 'custpage_je_debit', line: jeLine, value: jeTotal.toFixed(2) });
            jeSublist.setSublistValue({ id: 'custpage_je_credit', line: jeLine, value: jeTotal.toFixed(2) });
        }

        // ── Point-in-Time Confirmation ──
        if (obligationConfig.pattern === 'Point-in-Time') {
            form.addFieldGroup({
                id: 'grp_pit',
                label: 'Point-in-Time Confirmation',
            });

            const confirmField = form.addField({
                id: 'custpage_pit_confirmed',
                type: serverWidget.FieldType.CHECKBOX,
                label: 'Confirm: Obligation Has Been Satisfied',
                container: 'grp_pit',
            });

            const satDateField = form.addField({
                id: 'custpage_pit_date',
                type: serverWidget.FieldType.DATE,
                label: 'Satisfaction Date',
                container: 'grp_pit',
            });

            const satEventField = form.addField({
                id: 'custpage_pit_event',
                type: serverWidget.FieldType.TEXT,
                label: 'Satisfaction Event',
                container: 'grp_pit',
            });
            satEventField.defaultValue = obligation === 'Installation'
                ? 'Installation accepted by customer'
                : obligation === 'Training'
                    ? 'Training delivery complete'
                    : '';
        }

        // ── Notes ──
        const notesField = form.addField({
            id: 'custpage_notes',
            type: serverWidget.FieldType.TEXTAREA,
            label: 'Notes',
        });

        // ── Hidden fields for POST ──
        const setHidden = (id, value) => {
            const fld = form.addField({ id, type: serverWidget.FieldType.TEXT, label: id });
            fld.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
            fld.defaultValue = String(value);
        };

        setHidden('custpage_action', 'process');
        setHidden('custpage_h_cum_cost', cumulativeCost);
        setHidden('custpage_h_period_cost', periodCost);
        setHidden('custpage_h_pct_complete', pctComplete);
        setHidden('custpage_h_prior_pct', prior.pctComplete);
        setHidden('custpage_h_cum_revenue', cumulativeRevenue);
        setHidden('custpage_h_incr_revenue', incrementalRevenue);
        setHidden('custpage_h_alloc_price', allocatedPrice);
        setHidden('custpage_h_pattern_value', obligationConfig.patternListValue);

        // Per-account period amounts (for JE creation)
        for (const acctNum of Object.keys(WIP_CONFIG.accountMap)) {
            const cumAmount = wipData.byAccount[acctNum] || 0;
            const priorAmount = getPriorAccountAmount(projectId, obligation, acctNum);
            setHidden('custpage_h_amt_' + acctNum, cumAmount - priorAmount);
            setHidden('custpage_h_cum_' + acctNum, cumAmount);
        }

        // Buttons
        form.addSubmitButton({ label: 'Process Recognition' });
        form.addButton({
            id: 'custpage_btn_recalc',
            label: 'Recalculate',
            functionName: 'recalculate',
        });

        context.response.writePage(form);
    };

    /**
     * Get a prior period's per-account WIP amount from the most recent log record.
     */
    const getPriorAccountAmount = (projectId, obligation, acctNum) => {
        const fieldMap = {
            '1401': 'custrecord_wrl_labor_amt',
            '1402': 'custrecord_wrl_material_amt',
            '1403': 'custrecord_wrl_subcon_amt',
            '1404': 'custrecord_wrl_overhead_amt',
            '1405': 'custrecord_wrl_travel_amt',
        };

        const fieldId = fieldMap[acctNum];
        if (!fieldId) return 0;

        try {
            const logSearch = search.create({
                type: WIP_CONFIG.logRecordType,
                filters: [
                    ['custrecord_wrl_project', 'anyof', projectId],
                    'AND', ['custrecord_wrl_perf_obligation', 'is', obligation],
                ],
                columns: [
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    fieldId,
                ],
            });

            const results = logSearch.run().getRange({ start: 0, end: 1 });
            if (results.length > 0) {
                return parseFloat(results[0].getValue(fieldId)) || 0;
            }
        } catch (e) {
            log.debug('getPriorAccountAmount', `No prior data for ${acctNum}: ${e.message}`);
        }

        return 0;
    };

    /**
     * Show the confirmation page after successful processing.
     */
    const showConfirmation = (context, params) => {
        const form = serverWidget.createForm({
            title: 'WIP Cost Recognition — Processed Successfully',
        });

        form.addFieldGroup({
            id: 'grp_results',
            label: 'Results',
        });

        const addResultField = (id, label, value) => {
            const fld = form.addField({
                id, label,
                type: serverWidget.FieldType.TEXT,
                container: 'grp_results',
            });
            fld.defaultValue = value;
            fld.updateDisplayType({ displayType: serverWidget.FieldDisplayType.INLINE });
        };

        addResultField('custpage_r_obligation', 'Performance Obligation', params.obligation || '');
        addResultField('custpage_r_pct', '% Complete Updated To', params.pctComplete || '');
        addResultField('custpage_r_cost', 'Cost Recognized', params.costRecognized || '');
        addResultField('custpage_r_revenue', 'Expected Revenue (run ARM)', params.expectedRevenue || '');

        // Links
        if (params.jeId) {
            const jeField = form.addField({
                id: 'custpage_r_je_link',
                type: serverWidget.FieldType.TEXT,
                label: 'Cost Recognition JE',
                container: 'grp_results',
            });
            jeField.defaultValue = 'Journal Entry ID: ' + params.jeId;
            jeField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.INLINE });
        }

        if (params.logId) {
            const logField = form.addField({
                id: 'custpage_r_log_link',
                type: serverWidget.FieldType.TEXT,
                label: 'WIP Recognition Log',
                container: 'grp_results',
            });
            logField.defaultValue = 'Log Record ID: ' + params.logId;
            logField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.INLINE });
        }

        // Next steps
        form.addFieldGroup({
            id: 'grp_next',
            label: 'Next Steps',
        });

        const nextField = form.addField({
            id: 'custpage_r_next',
            type: serverWidget.FieldType.TEXTAREA,
            label: 'Instructions',
            container: 'grp_next',
        });
        nextField.defaultValue = 'NEXT: Run ARM Process Revenue Plans for this period.\n\n'
            + 'Navigate to: Transactions > Financial > Revenue Recognition > Process Revenue Plans\n'
            + 'Select the period and process the AquaClear revenue arrangement.\n\n'
            + 'ARM will read the updated percent complete and post the revenue journal entry.';
        nextField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.INLINE });

        // Button to process another period
        form.addButton({
            id: 'custpage_btn_another',
            label: 'Process Another Period',
            functionName: 'window.location.href=window.location.pathname + "?" + "script=" + window.location.search.match(/script=([^&]*)/)[1] + "&deploy=" + window.location.search.match(/deploy=([^&]*)/)[1]; void(0);',
        });

        context.response.writePage(form);
    };

    // ════════════════════════════════════════════════════════
    // POST HANDLER — Process the recognition
    // ════════════════════════════════════════════════════════

    const onPost = (context) => {
        const request = context.request;
        const params = request.parameters;

        // If action is 'preview', redirect back to GET with parameters for calculation
        if (params.custpage_action === 'preview') {
            redirect.toSuitelet({
                scriptId: runtime.getCurrentScript().id,
                deploymentId: runtime.getCurrentScript().deploymentId,
                parameters: {
                    custpage_project: params.custpage_project,
                    custpage_obligation: params.custpage_obligation,
                    custpage_period_end: params.custpage_period_end,
                },
            });
            return;
        }

        // ── Process Recognition ──
        const projectId = params.custpage_project;
        const obligation = params.custpage_obligation;
        const periodEnd = params.custpage_period_end;
        const eac = parseFloat(params.custpage_eac) || 0;
        const notes = params.custpage_notes || '';
        const obligationConfig = WIP_CONFIG.obligations[obligation];

        // Point-in-time validation
        if (obligationConfig.pattern === 'Point-in-Time') {
            if (params.custpage_pit_confirmed !== 'T') {
                throw new Error('Point-in-time obligations require confirmation that the obligation has been satisfied.');
            }
        }

        // Read hidden values
        const cumulativeCost = parseFloat(params.custpage_h_cum_cost) || 0;
        const periodCost = parseFloat(params.custpage_h_period_cost) || 0;
        const priorPct = parseFloat(params.custpage_h_prior_pct) || 0;
        const allocatedPrice = parseFloat(params.custpage_h_alloc_price) || 0;
        const patternValue = params.custpage_h_pattern_value;

        // Recalculate with the (potentially edited) EAC
        const pctComplete = obligationConfig.pattern === 'Point-in-Time' ? 1.0 : (eac > 0 ? cumulativeCost / eac : 0);
        const cumulativeRevenue = pctComplete * allocatedPrice;
        const priorCumulativeRevenue = priorPct * allocatedPrice;
        const incrementalRevenue = cumulativeRevenue - priorCumulativeRevenue;

        // Build per-account period amounts
        const periodAmounts = {};
        for (const acctNum of Object.keys(WIP_CONFIG.accountMap)) {
            periodAmounts[acctNum] = parseFloat(params['custpage_h_amt_' + acctNum]) || 0;
        }

        // Cumulative per-account amounts (for log record)
        const cumAmounts = {};
        for (const acctNum of Object.keys(WIP_CONFIG.accountMap)) {
            cumAmounts[acctNum] = parseFloat(params['custpage_h_cum_' + acctNum]) || 0;
        }

        const accountMap = buildAccountMap();

        // ── Step 1: Update percent complete on the project record ──
        try {
            const projectRec = record.load({ type: 'job', id: projectId, isDynamic: true });

            // Try the standard percent complete field
            try {
                projectRec.setValue({ fieldId: 'percentcomplete', value: Math.round(pctComplete * 100) });
            } catch (e) {
                log.debug('Process', `Could not set percentcomplete: ${e.message}`);
            }

            // Also try the percent time complete field (used by some SuiteApp configurations)
            try {
                projectRec.setValue({ fieldId: 'percenttimecomplete', value: Math.round(pctComplete * 100) });
            } catch (e) {
                log.debug('Process', `Could not set percenttimecomplete: ${e.message}`);
            }

            // Update EAC if changed
            try {
                projectRec.setValue({ fieldId: 'estimatedcost', value: eac });
            } catch (e) {
                log.debug('Process', `Could not set estimatedcost: ${e.message}`);
            }

            projectRec.save({ enableSourcing: false, ignoreMandatoryFields: true });
            log.audit('Process', `Updated project ${projectId}: % complete = ${fmtPct(pctComplete)}, EAC = ${fmtCurrency(eac)}`);
        } catch (e) {
            log.error('Process', `Failed to update project: ${e.message}`);
            throw new Error('Failed to update project percent complete: ' + e.message);
        }

        // ── Step 2: Create the Cost Recognition JE ──
        let jeId = null;
        const jeMemo = WIP_CONFIG.jeMemoPrefix + ' - ' + obligation + ' - ' + periodEnd;

        // Only create JE if there are costs to recognize
        let totalPeriodCost = 0;
        for (const amt of Object.values(periodAmounts)) {
            totalPeriodCost += amt;
        }

        if (totalPeriodCost > 0) {
            try {
                const je = record.create({ type: 'journalentry', isDynamic: true });

                // Set subsidiary for OneWorld
                try {
                    const isOneWorld = runtime.isFeatureInEffect({ feature: 'SUBSIDIARIES' });
                    if (isOneWorld) {
                        je.setValue({ fieldId: 'subsidiary', value: 2 }); // McNish demo subsidiary
                    }
                } catch (e) { /* non-OW */ }

                // Parse period end date
                const dateParts = periodEnd.split('/');
                const jeDate = new Date(parseInt(dateParts[2]), parseInt(dateParts[0]) - 1, parseInt(dateParts[1]));
                je.setValue({ fieldId: 'trandate', value: jeDate });
                je.setValue({ fieldId: 'memo', value: jeMemo });

                // Set approval status to Approved
                try { je.setValue({ fieldId: 'approvalstatus', value: 2 }); } catch (e) { /* skip */ }

                for (const wipAcctNum of Object.keys(WIP_CONFIG.accountMap)) {
                    const amount = periodAmounts[wipAcctNum];
                    if (!amount || amount <= 0) continue;

                    const cogsAcctNum = WIP_CONFIG.accountMap[wipAcctNum];
                    const cogsAcctId = accountMap[cogsAcctNum];
                    const wipAcctId = accountMap[wipAcctNum];
                    const label = WIP_CONFIG.accountLabels[wipAcctNum];

                    if (!cogsAcctId || !wipAcctId) {
                        log.error('Process', `Account not found: COGS=${cogsAcctNum} (${cogsAcctId}), WIP=${wipAcctNum} (${wipAcctId})`);
                        continue;
                    }

                    // Debit line: COGS account
                    je.selectNewLine({ sublistId: 'line' });
                    je.setCurrentSublistValue({ sublistId: 'line', fieldId: 'account', value: cogsAcctId });
                    je.setCurrentSublistValue({ sublistId: 'line', fieldId: 'debit', value: amount });
                    je.setCurrentSublistValue({ sublistId: 'line', fieldId: 'memo', value: label + ' — cost recognition from WIP' });
                    try {
                        je.setCurrentSublistValue({ sublistId: 'line', fieldId: 'entity', value: projectId });
                    } catch (e) {
                        log.debug('Process', `Could not set entity on JE debit line: ${e.message}`);
                    }
                    je.commitLine({ sublistId: 'line' });

                    // Credit line: WIP sub-account
                    je.selectNewLine({ sublistId: 'line' });
                    je.setCurrentSublistValue({ sublistId: 'line', fieldId: 'account', value: wipAcctId });
                    je.setCurrentSublistValue({ sublistId: 'line', fieldId: 'credit', value: amount });
                    je.setCurrentSublistValue({ sublistId: 'line', fieldId: 'memo', value: label + ' — WIP release' });
                    try {
                        je.setCurrentSublistValue({ sublistId: 'line', fieldId: 'entity', value: projectId });
                    } catch (e) {
                        log.debug('Process', `Could not set entity on JE credit line: ${e.message}`);
                    }
                    je.commitLine({ sublistId: 'line' });
                }

                jeId = je.save({ enableSourcing: false, ignoreMandatoryFields: true });
                log.audit('Process', `Created Cost Recognition JE (ID: ${jeId}) — Total: ${fmtCurrency(totalPeriodCost)}`);
            } catch (e) {
                log.error('Process', `Failed to create JE: ${e.message}`);
                throw new Error('Failed to create cost recognition journal entry: ' + e.message);
            }
        } else {
            log.audit('Process', 'No period costs to recognize — skipping JE creation');
        }

        // ── Step 3: Create the WIP Cost Recognition Log record ──
        let logId = null;
        try {
            const logRec = record.create({ type: WIP_CONFIG.logRecordType, isDynamic: true });
            logRec.setValue({ fieldId: 'custrecord_wrl_project', value: projectId });

            // Find the accounting period for the period end date
            const periodId = findAccountingPeriod(periodEnd);
            if (periodId) {
                logRec.setValue({ fieldId: 'custrecord_wrl_period', value: periodId });
            }

            logRec.setValue({ fieldId: 'custrecord_wrl_perf_obligation', value: obligation });

            try {
                logRec.setValue({ fieldId: 'custrecord_wrl_recog_pattern', value: patternValue });
            } catch (e) {
                log.debug('Process', `Could not set recognition pattern: ${e.message}`);
            }

            logRec.setValue({ fieldId: 'custrecord_wrl_eac', value: eac });
            logRec.setValue({ fieldId: 'custrecord_wrl_cum_cost_incurred', value: cumulativeCost });
            logRec.setValue({ fieldId: 'custrecord_wrl_pct_complete', value: pctComplete * 100 });
            logRec.setValue({ fieldId: 'custrecord_wrl_prior_pct', value: priorPct * 100 });
            logRec.setValue({ fieldId: 'custrecord_wrl_cum_revenue', value: cumulativeRevenue });
            logRec.setValue({ fieldId: 'custrecord_wrl_incr_revenue', value: incrementalRevenue });
            logRec.setValue({ fieldId: 'custrecord_wrl_period_cost', value: totalPeriodCost });
            logRec.setValue({ fieldId: 'custrecord_wrl_labor_amt', value: cumAmounts['1401'] || 0 });
            logRec.setValue({ fieldId: 'custrecord_wrl_material_amt', value: cumAmounts['1402'] || 0 });
            logRec.setValue({ fieldId: 'custrecord_wrl_subcon_amt', value: cumAmounts['1403'] || 0 });
            logRec.setValue({ fieldId: 'custrecord_wrl_overhead_amt', value: cumAmounts['1404'] || 0 });
            logRec.setValue({ fieldId: 'custrecord_wrl_travel_amt', value: cumAmounts['1405'] || 0 });

            if (jeId) {
                logRec.setValue({ fieldId: 'custrecord_wrl_cost_recog_je', value: jeId });
            }

            // Build notes
            let fullNotes = notes;
            // Check if EAC changed from prior
            const priorLog = getPriorLog(projectId, obligation, null);
            if (priorLog.eac > 0 && priorLog.eac !== eac) {
                const eacNote = 'EAC revised from ' + fmtCurrency(priorLog.eac) + ' to ' + fmtCurrency(eac);
                fullNotes = fullNotes ? eacNote + '\n' + fullNotes : eacNote;
            }
            if (obligationConfig.pattern === 'Point-in-Time') {
                const pitDate = params.custpage_pit_date || periodEnd;
                const pitEvent = params.custpage_pit_event || 'Obligation satisfied';
                const pitNote = 'Point-in-time satisfaction: ' + pitEvent + ' on ' + pitDate;
                fullNotes = fullNotes ? pitNote + '\n' + fullNotes : pitNote;
            }
            if (fullNotes) {
                logRec.setValue({ fieldId: 'custrecord_wrl_notes', value: fullNotes });
            }

            logId = logRec.save({ enableSourcing: false, ignoreMandatoryFields: true });
            log.audit('Process', `Created WIP Recognition Log (ID: ${logId})`);
        } catch (e) {
            log.error('Process', `Failed to create log record: ${e.message}`);
            // Don't throw — the JE was already created successfully
        }

        // ── Step 4: Redirect to confirmation page ──
        redirect.toSuitelet({
            scriptId: runtime.getCurrentScript().id,
            deploymentId: runtime.getCurrentScript().deploymentId,
            parameters: {
                step: 'confirm',
                obligation: obligation,
                pctComplete: fmtPct(pctComplete),
                costRecognized: fmtCurrency(totalPeriodCost),
                expectedRevenue: fmtCurrency(incrementalRevenue),
                jeId: jeId || '',
                logId: logId || '',
            },
        });
    };

    /**
     * Find the accounting period for a given date.
     */
    const findAccountingPeriod = (dateStr) => {
        try {
            const dateParts = dateStr.split('/');
            const targetDate = new Date(parseInt(dateParts[2]), parseInt(dateParts[0]) - 1, parseInt(dateParts[1]));

            const periodSearch = search.create({
                type: 'accountingperiod',
                filters: [
                    ['startdate', 'onorbefore', dateStr],
                    'AND', ['enddate', 'onorafter', dateStr],
                    'AND', ['isquarter', 'is', 'F'],
                    'AND', ['isyear', 'is', 'F'],
                ],
                columns: ['internalid', 'periodname'],
            });

            const results = periodSearch.run().getRange({ start: 0, end: 1 });
            if (results.length > 0) {
                return results[0].id;
            }
        } catch (e) {
            log.debug('findAccountingPeriod', `Could not find period for ${dateStr}: ${e.message}`);
        }
        return null;
    };

    // ════════════════════════════════════════════════════════
    // ENTRY POINTS
    // ════════════════════════════════════════════════════════

    const onRequest = (context) => {
        if (context.request.method === 'GET') {
            onGet(context);
        } else {
            onPost(context);
        }
    };

    return { onRequest };
});
