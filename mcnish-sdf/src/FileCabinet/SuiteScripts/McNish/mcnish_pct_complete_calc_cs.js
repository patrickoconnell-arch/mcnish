/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 *
 * Client script for Project % Complete Calculator Suitelet.
 * Provides recalculate() and goBack() button handlers.
 */
define(['N/currentRecord', 'N/url'], (currentRecord, url) => {

    const pageInit = (context) => {
        // No-op — required entry point
    };

    /**
     * Recalculate button handler.
     * Reloads the Suitelet with current field values (including any EAC override).
     */
    const recalculate = () => {
        const rec = currentRecord.get();
        const projectId = rec.getValue({ fieldId: 'custpage_project' });
        const periodId = rec.getValue({ fieldId: 'custpage_period' });
        const eac = rec.getValue({ fieldId: 'custpage_eac' });

        if (!projectId || !periodId) {
            alert('Please select a Project and Accounting Period.');
            return;
        }

        const params = {
            custpage_project: projectId,
            custpage_period: periodId,
        };

        // Pass EAC as manual override if the user changed it
        if (eac) {
            params.custpage_eac_manual = eac;
        }

        const suiteletUrl = url.resolveScript({
            scriptId: 'customscript_mcnish_pct_calc',
            deploymentId: 'customdeploy_mcnish_pct_calc',
            params: params,
        });

        window.location.href = suiteletUrl;
    };

    /**
     * Back button handler — returns to the calculator form.
     */
    const goBack = () => {
        const suiteletUrl = url.resolveScript({
            scriptId: 'customscript_mcnish_pct_calc',
            deploymentId: 'customdeploy_mcnish_pct_calc',
        });
        window.location.href = suiteletUrl;
    };

    return {
        pageInit,
        recalculate,
        goBack,
    };
});
