/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 *
 * Client script for WIP Cost Recognition Engine Suitelet.
 * Provides the recalculate() function for the Recalculate button.
 */
define(['N/currentRecord', 'N/url'], (currentRecord, url) => {

    const pageInit = (context) => {
        // No-op — required entry point
    };

    /**
     * Recalculate button handler.
     * Rebuilds the Suitelet URL with current field values (including any EAC edits)
     * and reloads the page so the server recalculates % complete and JE preview.
     */
    const recalculate = () => {
        const rec = currentRecord.get();
        const projectId = rec.getValue({ fieldId: 'custpage_project' });
        const obligation = rec.getValue({ fieldId: 'custpage_obligation' });
        const periodEnd = rec.getText({ fieldId: 'custpage_period_end' });
        const eac = rec.getValue({ fieldId: 'custpage_eac' });

        if (!projectId || !periodEnd) {
            alert('Please select a Project and Period End Date.');
            return;
        }

        const suiteletUrl = url.resolveScript({
            scriptId: 'customscript_mcnish_wip_engine',
            deploymentId: 'customdeploy_mcnish_wip_engine',
            params: {
                custpage_project: projectId,
                custpage_obligation: obligation,
                custpage_period_end: periodEnd,
                custpage_eac: eac,
            },
        });

        window.location.href = suiteletUrl;
    };

    return {
        pageInit,
        recalculate,
    };
});
