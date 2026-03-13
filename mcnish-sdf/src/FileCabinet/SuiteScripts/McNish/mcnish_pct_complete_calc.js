/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 *
 * McNish Water — Project % Complete Calculator
 *
 * Suitelet that:
 * 1. Lets user select a project and accounting period
 * 2. Runs a transaction search (Bill, Bill Credit, Assembly Build, Expense Report, Journal)
 *    filtered by that project to return cumulative cost-to-date
 * 3. Pulls EAC from project budget fields
 * 4. Calculates % complete (cost-to-date / EAC)
 * 5. Writes the % complete to the project's percentcompleteoverride sublist for the selected period
 */

define(['N/record', 'N/search', 'N/log', 'N/ui/serverWidget', 'N/url', 'N/runtime', 'N/format'],
    (record, search, log, serverWidget, url, runtime, format) => {

    // ════════════════════════════════════════════════════════
    // HELPER FUNCTIONS
    // ════════════════════════════════════════════════════════

    /**
     * Run the Project Cost Search: posting transactions (Bill, Bill Credit,
     * Assembly Build, Expense Report, Journal) where Project:Customer is not empty,
     * filtered by a specific project. Returns sum of Amount (Debit).
     *
     * @param {string} projectId - Internal ID of the project (job)
     * @returns {number} Cost-to-date (sum of debit amounts)
     */
    const getCostToDate = (projectId) => {
        let totalCost = 0;

        try {
            // Matches saved search "Project Cost Search" (customsearch2480):
            // Criteria: Posting=true, Type=Bill/Bill Credit/Assembly Build/Expense Report/Journal,
            //           Project:Customer is not none
            // Results:  Sum of Amount (Debit) (Foreign Currency), grouped by Customer/Project
            const costSearch = search.create({
                type: 'transaction',
                filters: [
                    ['posting', 'is', 'T'],
                    'AND', ['type', 'anyof', 'VendBill', 'VendCred', 'Build', 'ExpRept', 'Journal'],
                    'AND', ['customer.internalid', 'isnotempty', ''],
                    'AND', ['customer.internalid', 'anyof', projectId],
                ],
                columns: [
                    search.createColumn({
                        name: 'debitfxamount',
                        summary: search.Summary.SUM,
                    }),
                ],
            });

            costSearch.run().each((result) => {
                totalCost = parseFloat(result.getValue({
                    name: 'debitfxamount',
                    summary: search.Summary.SUM,
                })) || 0;
                return true;
            });

            log.debug('getCostToDate', `Primary search (debitfxamount): $${totalCost.toFixed(2)}`);
        } catch (e) {
            log.error('getCostToDate', `Primary search failed: ${e.message}`);

            // Fallback: use 'name' filter and 'debitamount' column
            try {
                const fallbackSearch = search.create({
                    type: 'transaction',
                    filters: [
                        ['posting', 'is', 'T'],
                        'AND', ['type', 'anyof', 'VendBill', 'VendCred', 'Build', 'ExpRept', 'Journal'],
                        'AND', ['name', 'anyof', projectId],
                    ],
                    columns: [
                        search.createColumn({
                            name: 'debitamount',
                            summary: search.Summary.SUM,
                        }),
                    ],
                });

                fallbackSearch.run().each((result) => {
                    totalCost = parseFloat(result.getValue({
                        name: 'debitamount',
                        summary: search.Summary.SUM,
                    })) || 0;
                    return true;
                });

                log.debug('getCostToDate', `Fallback search (debitamount via name): $${totalCost.toFixed(2)}`);
            } catch (e2) {
                log.error('getCostToDate', `Fallback search also failed: ${e2.message}`);
            }
        }

        log.audit('getCostToDate', `Project ${projectId}: cost-to-date = $${totalCost.toFixed(2)}`);
        return totalCost;
    };

    /**
     * Get the EAC (Estimate at Completion) from the project budget fields.
     *
     * @param {string} projectId - Internal ID of the project (job)
     * @returns {Object} { amount: number, labor: number, nonLabor: number, source: string }
     */
    const getProjectEAC = (projectId) => {
        try {
            const fields = search.lookupFields({
                type: 'job',
                id: projectId,
                columns: ['custentity_c2c_cost_budget_labor', 'custentity_c2c_cost_budget_nonlabor'],
            });
            const labor = parseFloat(fields.custentity_c2c_cost_budget_labor) || 0;
            const nonLabor = parseFloat(fields.custentity_c2c_cost_budget_nonlabor) || 0;
            const total = labor + nonLabor;
            log.debug('getProjectEAC', `Project ${projectId}: labor=$${labor}, nonLabor=$${nonLabor}, EAC=$${total}`);
            if (total > 0) {
                return { amount: total, labor, nonLabor, source: 'Project Budget (Labor + Non-Labor)' };
            }
        } catch (e) {
            log.debug('getProjectEAC', `Budget field lookup failed: ${e.message}`);
        }

        return { amount: 0, labor: 0, nonLabor: 0, source: 'Not Found — Enter EAC Manually' };
    };

    /**
     * Get open accounting periods for the period dropdown.
     *
     * @returns {Array} [{ id, name }]
     */
    const getOpenPeriods = () => {
        const periods = [];
        try {
            search.create({
                type: 'accountingperiod',
                filters: [
                    ['isquarter', 'is', 'F'],
                    'AND', ['isyear', 'is', 'F'],
                    'AND', ['closed', 'is', 'F'],
                    'AND', ['isadjust', 'is', 'F'],
                ],
                columns: [
                    search.createColumn({ name: 'periodname' }),
                    search.createColumn({ name: 'startdate', sort: search.Sort.ASC }),
                    'internalid',
                ],
            }).run().each((result) => {
                periods.push({
                    id: result.id,
                    name: result.getValue('periodname'),
                });
                return true;
            });
        } catch (e) {
            log.error('getOpenPeriods', `Failed to load periods: ${e.message}`);
        }
        return periods;
    };

    /**
     * Format a number as currency string.
     */
    const fmtCurrency = (amount) => {
        if (amount === null || amount === undefined) return '$0';
        return '$' + Number(amount).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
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
    // GET HANDLER
    // ════════════════════════════════════════════════════════

    const onGet = (context) => {
        const params = context.request.parameters;

        const form = serverWidget.createForm({
            title: 'Project % Complete Calculator',
        });
        form.clientScriptModulePath = './mcnish_pct_complete_calc_cs.js';

        // ── Selection fields ──
        form.addFieldGroup({ id: 'grp_selection', label: 'Project Selection' });

        const projectField = form.addField({
            id: 'custpage_project',
            type: serverWidget.FieldType.SELECT,
            label: 'Project',
            source: 'job',
            container: 'grp_selection',
        });
        projectField.isMandatory = true;

        const periodField = form.addField({
            id: 'custpage_period',
            type: serverWidget.FieldType.SELECT,
            label: 'Accounting Period',
            container: 'grp_selection',
        });
        periodField.isMandatory = true;
        periodField.addSelectOption({ value: '', text: '' });
        const openPeriods = getOpenPeriods();
        for (const p of openPeriods) {
            periodField.addSelectOption({ value: p.id, text: p.name });
        }

        // ── If project selected, show results ──
        const projectId = params.custpage_project;
        const periodId = params.custpage_period;
        const manualEac = params.custpage_eac_manual;

        if (projectId) {
            projectField.defaultValue = projectId;
        }
        if (periodId) {
            periodField.defaultValue = periodId;
        }

        if (projectId && periodId) {
            // Get project name for display
            let projectName = '';
            try {
                const jobFields = search.lookupFields({
                    type: 'job',
                    id: projectId,
                    columns: ['entityid', 'companyname'],
                });
                projectName = jobFields.companyname || jobFields.entityid || '';
            } catch (e) { /* ignore */ }

            // Run the cost search
            const costToDate = getCostToDate(projectId);

            // Get EAC
            const eacData = getProjectEAC(projectId);
            const eac = manualEac ? parseFloat(manualEac) : eacData.amount;

            // Calculate % complete
            const pctComplete = eac > 0 ? costToDate / eac : 0;

            // ── Results display ──
            form.addFieldGroup({ id: 'grp_results', label: 'Cost-to-Date Results' });

            const costField = form.addField({
                id: 'custpage_cost_to_date',
                type: serverWidget.FieldType.CURRENCY,
                label: 'Cost-to-Date',
                container: 'grp_results',
            });
            costField.defaultValue = costToDate.toFixed(2);
            costField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.INLINE });

            const eacField = form.addField({
                id: 'custpage_eac',
                type: serverWidget.FieldType.CURRENCY,
                label: 'EAC (Estimate at Completion)',
                container: 'grp_results',
            });
            eacField.defaultValue = eac.toFixed(2);
            // Editable so user can override

            const eacSourceField = form.addField({
                id: 'custpage_eac_source',
                type: serverWidget.FieldType.TEXT,
                label: 'EAC Source',
                container: 'grp_results',
            });
            eacSourceField.defaultValue = manualEac ? 'Manual Override' : eacData.source;
            eacSourceField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.INLINE });

            const pctField = form.addField({
                id: 'custpage_pct_complete',
                type: serverWidget.FieldType.PERCENT,
                label: '% Complete (Cost-to-Date / EAC)',
                container: 'grp_results',
            });
            pctField.defaultValue = (pctComplete * 100).toFixed(2);
            pctField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.INLINE });

            // ── Summary HTML ──
            form.addFieldGroup({ id: 'grp_summary', label: 'Calculation Summary' });

            const summaryField = form.addField({
                id: 'custpage_summary',
                type: serverWidget.FieldType.INLINEHTML,
                label: ' ',
                container: 'grp_summary',
            });

            const periodName = openPeriods.find(p => p.id === periodId);
            const periodLabel = periodName ? periodName.name : periodId;

            summaryField.defaultValue = `
                <style>
                    .mcnish-summary { font-family: Arial, sans-serif; padding: 10px; }
                    .mcnish-summary table { border-collapse: collapse; min-width: 500px; }
                    .mcnish-summary th { background: #607799; color: white; padding: 8px 16px; text-align: left; }
                    .mcnish-summary td { padding: 8px 16px; border-bottom: 1px solid #ddd; }
                    .mcnish-summary .amt { text-align: right; font-family: monospace; font-size: 14px; }
                    .mcnish-summary .pct { text-align: right; font-family: monospace; font-size: 18px; font-weight: bold; color: #2e7d32; }
                    .mcnish-summary .warn { color: #c62828; }
                </style>
                <div class="mcnish-summary">
                    <table>
                        <tr><th colspan="2">Project: ${projectName}</th></tr>
                        <tr><td>Cost-to-Date</td><td class="amt">${fmtCurrency(costToDate)}</td></tr>
                        <tr><td>EAC</td><td class="amt">${fmtCurrency(eac)}${eac === 0 ? ' <span class="warn">(not set)</span>' : ''}</td></tr>
                        <tr><td>% Complete</td><td class="pct">${fmtPct(pctComplete)}</td></tr>
                        <tr><td>Period</td><td>${periodLabel}</td></tr>
                    </table>
                    ${eac === 0 ? '<p class="warn"><strong>Warning:</strong> EAC is zero. Enter an EAC above and click Recalculate.</p>' : ''}
                    ${pctComplete > 1 ? '<p class="warn"><strong>Warning:</strong> Cost-to-date exceeds EAC — % complete is over 100%.</p>' : ''}
                </div>
            `;

            // Recalculate button (recalcs with any EAC override)
            form.addButton({
                id: 'custpage_recalc',
                label: 'Recalculate',
                functionName: 'recalculate',
            });

            // Submit button to write % complete to project
            form.addSubmitButton({ label: 'Update % Complete on Project' });

            // Hidden action field
            const actionField = form.addField({
                id: 'custpage_action',
                type: serverWidget.FieldType.TEXT,
                label: 'Action',
            });
            actionField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
            actionField.defaultValue = 'update';

            // Hidden field to pass computed % complete to POST
            const pctHiddenField = form.addField({
                id: 'custpage_pct_value',
                type: serverWidget.FieldType.TEXT,
                label: 'Pct Value',
            });
            pctHiddenField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
            pctHiddenField.defaultValue = (pctComplete * 100).toFixed(2);

        } else {
            // No project selected yet — show Calculate button
            form.addSubmitButton({ label: 'Calculate' });

            const actionField = form.addField({
                id: 'custpage_action',
                type: serverWidget.FieldType.TEXT,
                label: 'Action',
            });
            actionField.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
            actionField.defaultValue = 'preview';
        }

        context.response.writePage(form);
    };

    // ════════════════════════════════════════════════════════
    // POST HANDLER
    // ════════════════════════════════════════════════════════

    const onPost = (context) => {
        const params = context.request.parameters;
        const action = params.custpage_action;
        const projectId = params.custpage_project;
        const periodId = params.custpage_period;

        if (action === 'preview' || !action) {
            // Redirect to GET with selected values to show results
            context.response.sendRedirect({
                type: 'SUITELET',
                identifier: 'customscript_mcnish_pct_calc',
                id: 'customdeploy_mcnish_pct_calc',
                parameters: {
                    custpage_project: projectId,
                    custpage_period: periodId,
                },
            });
            return;
        }

        if (action === 'update') {
            const pctValue = parseFloat(params.custpage_pct_value) || 0;
            const eacOverride = params.custpage_eac;

            let success = false;
            let errorMsg = '';

            try {
                // Load the project record
                const jobRec = record.load({
                    type: 'job',
                    id: projectId,
                    isDynamic: true,
                });

                // Find the line on percentcompleteoverride matching the period
                const lineCount = jobRec.getLineCount({ sublistId: 'percentcompleteoverride' });
                let lineFound = false;

                for (let i = 0; i < lineCount; i++) {
                    const linePeriod = jobRec.getSublistValue({
                        sublistId: 'percentcompleteoverride',
                        fieldId: 'period',
                        line: i,
                    });

                    if (String(linePeriod) === String(periodId)) {
                        jobRec.selectLine({ sublistId: 'percentcompleteoverride', line: i });
                        jobRec.setCurrentSublistValue({
                            sublistId: 'percentcompleteoverride',
                            fieldId: 'percent',
                            value: pctValue,
                        });
                        jobRec.setCurrentSublistValue({
                            sublistId: 'percentcompleteoverride',
                            fieldId: 'comments',
                            value: 'Updated by % Complete Calculator — CTD/EAC',
                        });
                        jobRec.commitLine({ sublistId: 'percentcompleteoverride' });
                        lineFound = true;
                        break;
                    }
                }

                // If no line exists for this period, add one
                if (!lineFound) {
                    jobRec.selectNewLine({ sublistId: 'percentcompleteoverride' });
                    jobRec.setCurrentSublistValue({
                        sublistId: 'percentcompleteoverride',
                        fieldId: 'period',
                        value: periodId,
                    });
                    jobRec.setCurrentSublistValue({
                        sublistId: 'percentcompleteoverride',
                        fieldId: 'percent',
                        value: pctValue,
                    });
                    jobRec.setCurrentSublistValue({
                        sublistId: 'percentcompleteoverride',
                        fieldId: 'comments',
                        value: 'Updated by % Complete Calculator — CTD/EAC',
                    });
                    jobRec.commitLine({ sublistId: 'percentcompleteoverride' });
                }

                jobRec.save();
                success = true;
                log.audit('onPost', `Updated project ${projectId} period ${periodId} to ${pctValue}%`);
            } catch (e) {
                errorMsg = e.message;
                log.error('onPost', `Failed to update project: ${e.message}`);
            }

            // Show confirmation page
            const form = serverWidget.createForm({
                title: 'Project % Complete Calculator — Result',
            });

            const resultField = form.addField({
                id: 'custpage_result',
                type: serverWidget.FieldType.INLINEHTML,
                label: ' ',
            });

            if (success) {
                resultField.defaultValue = `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <div style="background: #e8f5e9; border: 1px solid #4caf50; border-radius: 4px; padding: 20px; max-width: 600px;">
                            <h2 style="color: #2e7d32; margin-top: 0;">% Complete Updated Successfully</h2>
                            <p><strong>% Complete:</strong> ${pctValue}%</p>
                            <p style="color: #666; font-size: 12px;">The percent complete override has been written to the project's accounting period.</p>
                        </div>
                    </div>
                `;
            } else {
                resultField.defaultValue = `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <div style="background: #ffebee; border: 1px solid #ef5350; border-radius: 4px; padding: 20px; max-width: 600px;">
                            <h2 style="color: #c62828; margin-top: 0;">Update Failed</h2>
                            <p>${errorMsg}</p>
                        </div>
                    </div>
                `;
            }

            // Back button
            form.addButton({
                id: 'custpage_back',
                label: 'Back to Calculator',
                functionName: 'goBack',
            });
            form.clientScriptModulePath = './mcnish_pct_complete_calc_cs.js';

            context.response.writePage(form);
        }
    };

    return {
        onRequest: (context) => {
            if (context.request.method === 'GET') {
                onGet(context);
            } else {
                onPost(context);
            }
        },
    };
});
