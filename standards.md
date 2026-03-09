# NetSuite SuiteCloud Development Standards

> Reusable patterns, key learnings, and common issues/solutions for building NetSuite SDF Account Customization Projects with Claude Code.

---

## Table of Contents

1. [SuiteScript 2.x Module Patterns](#1-suitescript-2x-module-patterns)
2. [Suitelet Architecture](#2-suitelet-architecture)
3. [User Event Script Patterns](#3-user-event-script-patterns)
4. [Client Script Patterns](#4-client-script-patterns)
5. [Library / Shared Utility Patterns](#5-library--shared-utility-patterns)
6. [Record Operations](#6-record-operations)
7. [Search Patterns](#7-search-patterns)
8. [Inventory Adjustment & Lot Management](#8-inventory-adjustment--lot-management)
9. [SDF XML Object Definitions](#9-sdf-xml-object-definitions)
10. [Custom Lists](#10-custom-lists)
11. [Manifest & Feature Dependencies](#11-manifest--feature-dependencies)
12. [Unit Testing with Jest](#12-unit-testing-with-jest)
13. [Naming Conventions](#13-naming-conventions)
14. [Common Pitfalls & Solutions](#14-common-pitfalls--solutions)
15. [Deployment Checklist](#15-deployment-checklist)

---

## 1. SuiteScript 2.x Module Patterns

### Required JSDoc Header

Every SuiteScript file must begin with a JSDoc annotation declaring its API version, script type, and module scope:

```javascript
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 * @description Brief description of what this script does
 */
```

| Script Type | @NScriptType | @NModuleScope |
|---|---|---|
| Suitelet | `Suitelet` | `SameAccount` |
| User Event | `UserEventScript` | `SameAccount` |
| Client Script | `ClientScript` | `SameAccount` |
| Library | *(omit)* | `Public` |

### AMD Module Definition

All files use the AMD `define()` pattern. Import only the modules you need:

```javascript
define(['N/record', 'N/search', 'N/log', 'N/ui/serverWidget'],
    (record, search, log, serverWidget) => {
        // Implementation
        return { onRequest };
    });
```

### Return Pattern by Script Type

**Suitelet:**
```javascript
return { onRequest };
```

**User Event** (export only the entry points you use):
```javascript
return { afterSubmit };
// or: return { beforeLoad, beforeSubmit, afterSubmit };
```

**Client Script:**
```javascript
return { pageInit, fieldChanged, saveRecord };
```

**Library:**
```javascript
return {
    CONSTANTS,
    helperFunction1,
    helperFunction2
};
```

---

## 2. Suitelet Architecture

### GET/POST Dispatch

```javascript
const onRequest = (context) => {
    try {
        if (context.request.method === 'GET') {
            displayForm(context);
        } else {
            processSubmission(context);
        }
    } catch (e) {
        log.error('onRequest', { error: e.message, stack: e.stack });
        context.response.write(`<html><body><h1>Error</h1><p>${e.message}</p></body></html>`);
    }
};
```

### Form Construction Order

1. Create form: `serverWidget.createForm({ title })`
2. Attach client script: `form.clientScriptModulePath = './NT_CS_Script.js'`
3. Add hidden fields (record IDs, temp data)
4. Add field groups
5. Add visible fields into groups
6. Add sublists
7. Add buttons
8. Load existing data (if editing)
9. Write page: `context.response.writePage(form)`

### Field Groups

```javascript
const headerGroup = form.addFieldGroup({
    id: 'custpage_header_group',
    label: 'Header Information'
});

const field = form.addField({
    id: 'custpage_field_name',
    type: serverWidget.FieldType.TEXT,
    label: 'Field Label',
    container: 'custpage_header_group'
});
field.isMandatory = true;
field.defaultValue = someValue;
field.updateDisplayType({ displayType: serverWidget.FieldDisplayType.DISABLED });
```

### Sublists

```javascript
const sublist = form.addSublist({
    id: 'custpage_lines',
    type: serverWidget.SublistType.INLINEEDITOR,
    label: 'Line Items'
});

const itemField = sublist.addField({
    id: 'custpage_item',
    type: serverWidget.FieldType.SELECT,
    label: 'Item',
    source: 'item'
});
itemField.isMandatory = true;
```

### Processing Sublist Data on POST

```javascript
const lineCount = context.request.getLineCount({ group: 'custpage_lines' });

for (let i = 0; i < lineCount; i++) {
    const itemId = context.request.getSublistValue({
        group: 'custpage_lines',
        name: 'custpage_item',
        line: i
    });
    if (!itemId) continue;

    const childRec = record.create({ type: 'customrecord_child_type' });
    childRec.setValue({ fieldId: 'custrecord_parent', value: parentId });
    childRec.setValue({ fieldId: 'custrecord_item', value: parseInt(itemId) });
    childRec.save();
}
```

### Two-Step Save for Status Triggers

When saving a new record AND you want a status change to fire a User Event, save in two steps:

```javascript
// Step 1: Save as Draft
rec.setValue({ fieldId: 'custrecord_status', value: DRAFT });
const recordId = rec.save();

// Step 2: Update status to trigger afterSubmit logic
record.submitFields({
    type: 'customrecord_type',
    id: recordId,
    values: { custrecord_status: SUBMITTED }
});
```

This ensures the User Event's `context.oldRecord` has the Draft status and `context.newRecord` has the Submitted status.

---

## 3. User Event Script Patterns

### Guard Clause Architecture

Always use layered guards to prevent duplicate processing:

```javascript
const afterSubmit = (context) => {
    // Guard 1: Event type
    if (context.type !== context.UserEventType.CREATE &&
        context.type !== context.UserEventType.EDIT) {
        return;
    }

    try {
        const newRecord = context.newRecord;
        const oldRecord = context.oldRecord;

        // Guard 2: Status change
        const newStatus = newRecord.getValue({ fieldId: 'custrecord_status' });
        const oldStatus = oldRecord
            ? oldRecord.getValue({ fieldId: 'custrecord_status' })
            : null;

        if (newStatus !== TARGET_STATUS) return;
        if (oldStatus === TARGET_STATUS) return; // Already processed

        // Guard 3: Not already linked
        const existingLink = newRecord.getValue({ fieldId: 'custrecord_linked_record' });
        if (existingLink) return;

        // --- Main logic ---
        const resultId = doWork(newRecord.id);

        if (resultId) {
            record.submitFields({
                type: newRecord.type,
                id: newRecord.id,
                values: {
                    custrecord_linked_record: resultId,
                    custrecord_status: COMPLETED
                }
            });
        }
    } catch (e) {
        log.error('afterSubmit', { error: e.message, stack: e.stack });
        // Do NOT re-throw: the triggering record is already saved.
    }
};
```

### Loading Full Records for Subrecord Access

`context.newRecord` in afterSubmit is a *lite* record that cannot access inventory detail subrecords. Always load the full record when you need subrecords:

```javascript
const fullRecord = record.load({
    type: record.Type.ITEM_RECEIPT,
    id: context.newRecord.id,
    isDynamic: false
});
```

### Quick Field Updates Without Full Load

```javascript
record.submitFields({
    type: 'customrecord_type',
    id: recordId,
    values: {
        custrecord_field1: value1,
        custrecord_field2: value2
    }
});
```

---

## 4. Client Script Patterns

### Entry Points

```javascript
return {
    pageInit,       // Form loads
    fieldChanged,   // Field value changes
    validateLine,   // Before sublist line commits
    saveRecord      // Form submit validation
};
```

### fieldChanged with Sublist Awareness

```javascript
const fieldChanged = (context) => {
    const rec = context.currentRecord;
    const fieldId = context.fieldId;
    const sublistId = context.sublistId;

    // Sublist field change
    if (sublistId === 'custpage_lines' && fieldId === 'custpage_lot') {
        const lotId = rec.getCurrentSublistValue({
            sublistId: 'custpage_lines',
            fieldId: 'custpage_lot'
        });
        if (lotId) {
            loadLotData(rec, lotId);
        }
    }

    // Header field change
    if (!sublistId && fieldId === 'custpage_output_qty') {
        recalculate(rec);
    }
};
```

### saveRecord Validation

```javascript
const saveRecord = (context) => {
    const rec = context.currentRecord;
    const requiredFields = [
        { id: 'custpage_date', label: 'Date' },
        { id: 'custpage_operator', label: 'Operator' }
    ];

    for (const field of requiredFields) {
        if (!rec.getValue({ fieldId: field.id })) {
            dialog.alert({ title: 'Required', message: `Enter ${field.label}` });
            return false;
        }
    }
    return true;
};
```

### Client-Side Lookups

```javascript
const lookupResult = search.lookupFields({
    type: 'inventorynumber',
    id: lotId,
    columns: ['custitemnumber_chem_tin', 'custitemnumber_chem_lead']
});

const tinValue = parseFloat(lookupResult['custitemnumber_chem_tin']) || 0;
```

---

## 5. Library / Shared Utility Patterns

### Constants

```javascript
const CHEM_ELEMENTS = ['tin', 'lead', 'zinc', 'aluminum', ...];

const STATUS = {
    DRAFT: '1',
    SUBMITTED: '2',
    COMPLETED: '4'
};
```

### Field ID Helpers

```javascript
const getChemFieldId = (element) => `custitemnumber_chem_${element}`;
const getSpecMinFieldId = (element) => `custitem_spec_${element}_min`;
```

### Separate Element Lists Per Record Type

Not all record types have the same fields. Maintain explicit lists:

```javascript
// 17 elements tracked on lot records
const CHEM_ELEMENTS = ['tin', 'lead', 'zinc', ...17 total];

// Only 7 elements on input line records
const INPUT_LINE_CHEM_ELEMENTS = ['tin', 'lead', 'zinc', 'aluminum', 'copper', 'bismuth', 'silver'];

// 8 elements with item spec min/max fields
const ITEM_SPEC_ELEMENTS = {
    tin:   { hasMin: true, hasMax: true },
    antimony: { hasMin: false, hasMax: true }
};
```

**Key Learning:** Always verify field existence before including in search columns. Search operations fail with "Invalid search column" errors if you reference a field that doesn't exist on the target record type.

### Auto-Number Generation

```javascript
const generateNumber = (prefix) => {
    const today = new Date();
    const yy = String(today.getFullYear()).slice(-2);
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const datePrefix = `${prefix}-${yy}${mm}${dd}`;

    // Search for existing records with this prefix to find next sequence
    const existing = search.create({
        type: 'customrecord_type',
        filters: [['custrecord_number', 'startswith', datePrefix]],
        columns: ['custrecord_number']
    });

    let maxSeq = 0;
    existing.run().each(result => {
        const parts = result.getValue('custrecord_number').split('-');
        const seq = parseInt(parts[parts.length - 1], 10) || 0;
        maxSeq = Math.max(maxSeq, seq);
        return true;
    });

    return `${datePrefix}-${String(maxSeq + 1).padStart(3, '0')}`;
};
```

---

## 6. Record Operations

### Create vs Load

```javascript
// New record
const rec = record.create({ type: 'customrecord_type' });

// Existing record (full load for subrecord access)
const rec = record.load({
    type: 'customrecord_type',
    id: recordId,
    isDynamic: false
});
```

### Standard Mode vs Dynamic Mode

| Mode | Use When | isDynamic |
|---|---|---|
| **Standard** | Inventory adjustments, bulk sublist operations, lot-tracked items | `false` |
| **Dynamic** | Interactive record editing, simple records | `true` |

**Rule of thumb:** Use standard mode (`isDynamic: false`) for any programmatic record creation involving sublists or subrecords.

### Setting Field Values

```javascript
// Standard values
rec.setValue({ fieldId: 'custrecord_field', value: 'text' });
rec.setValue({ fieldId: 'custrecord_qty', value: parseFloat(qty) || 0 });

// Reference fields (items, vendors, etc.) must be integers
rec.setValue({ fieldId: 'custrecord_item', value: parseInt(itemId) });

// Custom list fields: use setText when you know the display value
rec.setText({ fieldId: 'custrecord_status', text: 'Draft' });

// Date fields: MUST be Date objects, NEVER strings
if (dateString) {
    rec.setValue({ fieldId: 'custrecord_date', value: new Date(dateString) });
}
// If no date, skip setValue entirely. Do NOT set null or ''.
```

### Sublist Operations (Standard Mode)

```javascript
// Set values by line number (0-indexed)
rec.setSublistValue({
    sublistId: 'inventory',
    fieldId: 'item',
    line: 0,
    value: parseInt(itemId)
});

// Get line count
const count = rec.getLineCount({ sublistId: 'inventory' });

// Get value from specific line
const val = rec.getSublistValue({
    sublistId: 'inventory',
    fieldId: 'item',
    line: 0
});
```

### Error Handling by Script Type

| Script Type | Pattern | Rationale |
|---|---|---|
| Library | `throw e` | Let the caller decide |
| Suitelet GET | Catch, write error page | User needs feedback |
| Suitelet POST | Catch, log, possibly re-throw | Record may need saving |
| User Event afterSubmit | Catch, log only | Triggering record already saved |
| Client Script | Catch, `dialog.alert()` | User needs visible feedback |

---

## 7. Search Patterns

### Basic Search

```javascript
const mySearch = search.create({
    type: 'customrecord_type',
    filters: [
        ['custrecord_status', 'anyof', '2'],
        'AND',
        ['isinactive', 'is', 'F']
    ],
    columns: [
        search.createColumn({ name: 'custrecord_number', sort: search.Sort.ASC }),
        'custrecord_date'
    ]
});
```

### Running a Search

```javascript
// Method 1: .each() - processes results one at a time
mySearch.run().each(result => {
    const id = result.id;
    const value = result.getValue('custrecord_field');
    // Return true to continue, false to stop
    return true;
});

// Method 2: .getRange() - get a batch
const results = mySearch.run().getRange({ start: 0, end: 100 });
```

### Pagination for Large Result Sets

```javascript
let start = 0;
const pageSize = 100;
const searchResults = mySearch.run();

while (true) {
    const results = searchResults.getRange({ start, end: start + pageSize });
    if (results.length === 0) break;
    results.forEach(result => { /* process */ });
    start += pageSize;
}
```

### lookupFields (Quick Single-Record Lookup)

```javascript
const lookup = search.lookupFields({
    type: 'inventorynumber',
    id: lotId,
    columns: ['inventorynumber', 'custitemnumber_chem_tin']
});

const lotNumber = lookup.inventorynumber;
const tinPct = parseFloat(lookup['custitemnumber_chem_tin']) || 0;

// Reference fields return arrays:
const itemId = lookup.item?.[0]?.value || null;
```

### Common Filter Operators

```javascript
['field', 'is', 'value']               // Exact match
['field', 'anyof', value]              // In list (for SELECT fields)
['field', 'contains', 'text']          // Contains
['field', 'startswith', 'prefix']      // Starts with
['field', 'onorafter', dateObj]        // Date range
['field', 'between', [min, max]]       // Between
```

---

## 8. Inventory Adjustment & Lot Management

### Creating Inventory Adjustments with Lot-Tracked Items

This is one of the most complex patterns in SuiteScript. Follow exactly:

```javascript
// 1. Create in STANDARD mode (not dynamic)
const invAdj = record.create({
    type: record.Type.INVENTORY_ADJUSTMENT,
    isDynamic: false
});

// 2. Set header fields IN ORDER
invAdj.setValue({ fieldId: 'trandate', value: new Date() });
invAdj.setValue({ fieldId: 'subsidiary', value: parseInt(subsidiaryId) });
invAdj.setValue({ fieldId: 'adjlocation', value: parseInt(locationId) });
invAdj.setValue({ fieldId: 'memo', value: 'Description' });
invAdj.setValue({ fieldId: 'account', value: parseInt(accountId) });
```

### Line 0: Creating a New Lot (Positive Adjustment)

```javascript
invAdj.setSublistValue({ sublistId: 'inventory', fieldId: 'item', line: 0, value: parseInt(itemId) });
invAdj.setSublistValue({ sublistId: 'inventory', fieldId: 'adjustqtyby', line: 0, value: qty }); // Positive
invAdj.setSublistValue({ sublistId: 'inventory', fieldId: 'location', line: 0, value: parseInt(locationId) });

const invDetail = invAdj.getSublistSubrecord({
    sublistId: 'inventory',
    fieldId: 'inventorydetail',
    line: 0
});

invDetail.setSublistValue({
    sublistId: 'inventoryassignment',
    fieldId: 'receiptinventorynumber',  // STRING value for new lots
    line: 0,
    value: 'LOT-NUMBER-STRING'
});
invDetail.setSublistValue({
    sublistId: 'inventoryassignment',
    fieldId: 'quantity',
    line: 0,
    value: qty  // Positive
});
```

### Lines 1+: Consuming Existing Lots (Negative Adjustment)

```javascript
invAdj.setSublistValue({ sublistId: 'inventory', fieldId: 'item', line: lineNum, value: parseInt(itemId) });
invAdj.setSublistValue({ sublistId: 'inventory', fieldId: 'adjustqtyby', line: lineNum, value: -qty }); // Negative
invAdj.setSublistValue({ sublistId: 'inventory', fieldId: 'location', line: lineNum, value: parseInt(locationId) });

const invDetail = invAdj.getSublistSubrecord({
    sublistId: 'inventory',
    fieldId: 'inventorydetail',
    line: lineNum
});

invDetail.setSublistValue({
    sublistId: 'inventoryassignment',
    fieldId: 'issueinventorynumber',  // INTEGER ID for existing lots
    line: 0,
    value: parseInt(lotInternalId)
});
invDetail.setSublistValue({
    sublistId: 'inventoryassignment',
    fieldId: 'quantity',
    line: 0,
    value: -Math.abs(qty)  // MUST be negative
});
```

### Key Rules

| Rule | Detail |
|---|---|
| Output line first | Line 0 must be the positive (receipt) adjustment |
| `receiptinventorynumber` | For **new** lots. Value is a **string** (the lot number). |
| `issueinventorynumber` | For **existing** lots. Value is an **integer** (internal ID). |
| Quantity sign | Positive for receipts, **negative** for consumption |
| All IDs are integers | `parseInt()` all item, location, and lot references |

### Updating Lot Chemistry After Creation

NetSuite auto-creates the lot record when the Inventory Adjustment is saved. Search for it, then update:

```javascript
const lotSearch = search.create({
    type: 'inventorynumber',
    filters: [['inventorynumber', 'is', lotNumberString]],
    columns: ['internalid']
});

let lotInternalId;
lotSearch.run().each(result => {
    lotInternalId = result.id;
    return false;
});

if (lotInternalId) {
    const lotRec = record.load({ type: 'inventorynumber', id: lotInternalId });
    lotRec.setValue({ fieldId: 'custitemnumber_chem_tin', value: tinPct });
    lotRec.setValue({ fieldId: 'custitemnumber_chemistry_locked', value: true });
    lotRec.save();
}
```

### Extracting Lots from Item Receipts

Check both new and existing lot assignments:

```javascript
// New lots
let lotNumber = lineInventoryDetail.getSublistValue({
    sublistId: 'inventoryassignment',
    fieldId: 'receiptinventorynumber',
    line: j
});

// Existing lots (if new lot is empty)
if (!lotNumber) {
    const inventoryNumberId = lineInventoryDetail.getSublistValue({
        sublistId: 'inventoryassignment',
        fieldId: 'inventorynumber',
        line: j
    });
    if (inventoryNumberId) {
        const lotLookup = search.lookupFields({
            type: 'inventorynumber',
            id: inventoryNumberId,
            columns: ['inventorynumber']
        });
        lotNumber = lotLookup.inventorynumber;
    }
}
```

---

## 9. SDF XML Object Definitions

### Custom Record Types

```xml
<?xml version="1.0" encoding="UTF-8"?>
<customrecordtype scriptid="customrecord_name">
  <recordname>Display Name</recordname>
  <includename>F</includename>          <!-- Disable required Name field -->
  <enablenumbering>T</enablenumbering>  <!-- Auto-generate IDs -->
  <enablesystemnotes>T</enablesystemnotes>
  <allowattachments>T</allowattachments>
  <allowquicksearch>T</allowquicksearch>
  <allowquickadd>F</allowquickadd>
  <allowuiaccess>T</allowuiaccess>

  <customrecordcustomfields>
    <customrecordcustomfield scriptid="custrecord_field_name">
      <accesslevel>2</accesslevel>
      <fieldtype>SELECT</fieldtype>
      <selectrecordtype>[scriptid=customlist_name]</selectrecordtype>
      <ismandatory>T</ismandatory>
      <label>Field Label</label>
      <searchlevel>2</searchlevel>
      <storevalue>T</storevalue>
    </customrecordcustomfield>
  </customrecordcustomfields>
</customrecordtype>
```

### Key Decisions

| Setting | When to Use |
|---|---|
| `<includename>F</includename>` | Auto-numbered records, records where Name isn't user-facing |
| `<enablenumbering>T</enablenumbering>` | Master records that need unique IDs (melt sheets, processing jobs) |
| `<enablesystemnotes>T</enablesystemnotes>` | All master records (audit trail); F for child/line records |
| `<isparent>T</isparent>` | On a child record's parent reference field to establish parent-child link |

### Parent-Child Relationships

```xml
<!-- On the CHILD record's parent field -->
<customrecordcustomfield scriptid="custrecord_child_parent">
  <fieldtype>SELECT</fieldtype>
  <selectrecordtype>[scriptid=customrecord_parent_type]</selectrecordtype>
  <ismandatory>T</ismandatory>
  <isparent>T</isparent>
  <label>Parent Record</label>
</customrecordcustomfield>
```

### Inventory Number Fields (Lot Fields)

```xml
<itemnumbercustomfield scriptid="custitemnumber_field_name">
  <appliestoallitems>T</appliestoallitems>  <!-- MANDATORY -->
  <appliestolots>T</appliestolots>          <!-- MANDATORY -->
  <appliestogiftcerts>F</appliestogiftcerts>
  <appliestoserialized>F</appliestoserialized>
  <fieldtype>FLOAT</fieldtype>
  <minvalue>.00000001</minvalue>             <!-- 8 decimal precision -->
  <label>Field Label</label>
  <storevalue>T</storevalue>
</itemnumbercustomfield>
```

Both `appliestoallitems` and `appliestolots` MUST be `T` or the field won't appear on lot records.

### Item Fields

```xml
<itemcustomfield scriptid="custitem_field_name">
  <appliestoinventory>T</appliestoinventory>
  <!-- All other appliesto* = F -->
  <fieldtype>FLOAT</fieldtype>
  <minvalue>.00000001</minvalue>
  <itemsubtype>BOTH</itemsubtype>
  <label>Field Label</label>
</itemcustomfield>
```

### Field Type Reference

| Type | XML Element | Precision/Validation |
|---|---|---|
| FLOAT | `<fieldtype>FLOAT</fieldtype>` | Use `<minvalue>.00000001</minvalue>` for 8 decimals |
| TEXT | `<fieldtype>TEXT</fieldtype>` | |
| INTEGER | `<fieldtype>INTEGER</fieldtype>` | |
| DATE | `<fieldtype>DATE</fieldtype>` | Not DATETIME |
| SELECT | `<fieldtype>SELECT</fieldtype>` | Requires `<selectrecordtype>` |
| CHECKBOX | `<fieldtype>CHECKBOX</fieldtype>` | |
| PERCENT | `<fieldtype>PERCENT</fieldtype>` | Values 0-100, not 0-1 |
| CURRENCY | `<fieldtype>CURRENCY</fieldtype>` | |
| TEXTAREA | `<fieldtype>TEXTAREA</fieldtype>` | Multi-line |

**Do NOT use `<decimalplaces>`** - it is not supported in SDF XML. Use `<minvalue>` instead.

### selectrecordtype Reference Table

| Internal ID | Record Type | Common Mistakes |
|---|---|---|
| `-3` | Vendor | |
| `-4` | Employee | |
| `-10` | Item | |
| `-30` | Transaction (Inv Adj, etc.) | |
| `-103` | **Location** | Do NOT use `-20` (Vendor) |
| `-266` | **Inventory Number (Lot)** | Do NOT use `-242` (Bin) |
| `[scriptid=customlist_name]` | Custom List | |
| `[scriptid=customrecord_name]` | Custom Record | |

### Script Deployment XML

**Suitelet:**
```xml
<suitelet scriptid="customscript_nt_sl_name">
  <name>Display Name</name>
  <scriptfile>[/SuiteScripts/Path/NT_SL_Name.js]</scriptfile>
  <isinactive>F</isinactive>
  <notifyowner>T</notifyowner>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_nt_sl_name">
      <status>RELEASED</status>
      <title>Deployment Title</title>
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <allroles>T</allroles>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

**User Event:**
```xml
<usereventscript scriptid="customscript_nt_ue_name">
  <name>Display Name</name>
  <scriptfile>[/SuiteScripts/Path/NT_UE_Name.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_nt_ue_name">
      <allroles>T</allroles>
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <recordtype>RECORD_TYPE</recordtype>
      <status>RELEASED</status>
    </scriptdeployment>
  </scriptdeployments>
</usereventscript>
```

### Invalid XML Elements to Avoid

These elements will cause validation warnings or deployment failures:

| Element | Issue | Alternative |
|---|---|---|
| `<decimalplaces>` | Not supported in SDF | Use `<minvalue>.00000001</minvalue>` |
| `<enabletextenhance>` | Not supported | Remove |
| `<fldcurselrectype>` | Only valid on transaction fields, not custom record fields | Use `<selectrecordtype>` |
| `<iconbuiltin>CUSTOM117</iconbuiltin>` | Custom icon codes may be invalid | Use `T` or remove |

---

## 10. Custom Lists

### Structure

```xml
<customlist scriptid="customlist_name">
  <name>Display Name</name>
  <isinactive>F</isinactive>
  <isordered>F</isordered>
  <customvalues>
    <customvalue scriptid="val_draft">
      <value>Draft</value>
    </customvalue>
    <customvalue scriptid="val_submitted">
      <value>Submitted</value>
    </customvalue>
  </customvalues>
</customlist>
```

### Best Practices

1. **Use descriptive scriptids:** `val_draft`, `val_submitted`, `val_completed` - NOT auto-generated IDs like `val_1549254_td3016655_297`.

2. **Keep values in sync with code constants:**
   ```javascript
   // In SuiteScript library
   const STATUS = { DRAFT: '1', SUBMITTED: '2', COMPLETED: '4' };
   ```
   Must match the list values exactly.

3. **Watch for duplicates** created by the NetSuite UI (e.g., `Manufactured` vs `manufactured` with different scriptids). Clean up by removing auto-generated entries.

4. **Setting custom list values in SuiteScript:**
   ```javascript
   // Use setText() when you know the display value
   rec.setText({ fieldId: 'custrecord_status', text: 'Draft' });

   // Do NOT try to look up list value IDs via search
   ```

---

## 11. Manifest & Feature Dependencies

```xml
<manifest projecttype="ACCOUNTCUSTOMIZATION">
  <projectname>ProjectName</projectname>
  <frameworkversion>1.0</frameworkversion>
  <dependencies>
    <features>
      <feature required="true">SERVERSIDESCRIPTING</feature>
      <feature required="true">CUSTOMRECORDS</feature>
      <feature required="true">BINMANAGEMENT</feature>
      <feature required="true">NUMBEREDINVENTORY</feature>
      <feature required="true">LOCATIONS</feature>
      <feature required="false">INVENTORY</feature>
    </features>
  </dependencies>
</manifest>
```

**Critical:** `BINMANAGEMENT` must be `required="true"` for any project using lot/inventory number fields. NetSuite treats lot tracking as a special form of bin management.

---

## 12. Unit Testing with Jest

### Project Setup

```json
// package.json
{
  "devDependencies": {
    "jest": "^29.7.0"
  },
  "jest": {
    "testEnvironment": "node",
    "roots": ["<rootDir>/tests"],
    "moduleNameMapper": {
      "^N/(.*)$": "<rootDir>/tests/mocks/N/$1",
      "^./NT_Lib_CustomLibrary$": "<rootDir>/tests/mocks/NT_Lib_CustomLibrary.mock.js"
    },
    "testMatch": ["**/*.test.js"],
    "collectCoverageFrom": ["src/FileCabinet/SuiteScripts/**/*.js"],
    "verbose": true
  }
}
```

The `moduleNameMapper` is the key: it redirects `require('N/record')` to `tests/mocks/N/record.js`, making production code testable without modification.

### Mock Architecture

Every mock file follows this pattern:

```javascript
// tests/mocks/N/record.js

// 1. Private state (closure scope)
const mockRecordData = {};
let recordIdCounter = 1;

// 2. Mock record factory
const createMockRecord = (type) => ({
    type,
    id: null,
    _values: {},

    getValue: jest.fn(function(arg) {
        const fieldId = typeof arg === 'string' ? arg : arg.fieldId;
        return this._values[fieldId];
    }),
    setValue: jest.fn(function({ fieldId, value }) {
        this._values[fieldId] = value;
    }),
    setText: jest.fn(function({ fieldId, text }) {
        this._values[fieldId] = text;
    }),
    save: jest.fn(function() {
        this.id = recordIdCounter++;
        mockRecordData[`${this.type}_${this.id}`] = this;
        return this.id;
    }),
    // ... sublist methods, subrecord methods
});

// 3. Module exports
module.exports = {
    create: jest.fn(({ type }) => createMockRecord(type)),
    load: jest.fn(({ type, id }) => mockRecordData[`${type}_${id}`] || createMockRecord(type)),
    delete: jest.fn(),
    submitFields: jest.fn(({ type, id, values }) => {
        const key = `${type}_${id}`;
        if (mockRecordData[key]) {
            Object.assign(mockRecordData[key]._values, values);
        }
    }),

    Type: {
        INVENTORY_ADJUSTMENT: 'inventoryadjustment',
        ITEM_RECEIPT: 'itemreceipt'
    },

    // 4. Test helpers (underscore prefix)
    _reset: () => {
        Object.keys(mockRecordData).forEach(k => delete mockRecordData[k]);
        recordIdCounter = 1;
        jest.clearAllMocks();
    },
    _setMockRecord: (type, id, values) => { /* seed fixture */ },
    _getMockRecord: (type, id) => { /* retrieve fixture */ }
};
```

### Search Mock

```javascript
// tests/mocks/N/search.js
const searchResults = {};
const lookupCache = {};

module.exports = {
    create: jest.fn(({ type }) => ({
        type,
        run: () => ({
            each: (callback) => {
                (searchResults[type] || []).forEach(r => callback(r));
            },
            getRange: ({ start, end }) => {
                return (searchResults[type] || []).slice(start, end);
            }
        })
    })),

    lookupFields: jest.fn(({ type, id, columns }) => {
        const key = `${type}_${id}`;
        return lookupCache[key] || {};
    }),

    createColumn: jest.fn((options) => options),
    Sort: { ASC: 'ASC', DESC: 'DESC' },

    _reset: () => { /* clear all */ },
    _setSearchResults: (type, results) => { searchResults[type] = results; },
    _setLookupResult: (type, id, data) => { lookupCache[`${type}_${id}`] = data; }
};
```

### Test Structure

```javascript
const record = require('./mocks/N/record');
const search = require('./mocks/N/search');
const log = require('./mocks/N/log');

describe('Feature Name', () => {
    beforeEach(() => {
        record._reset();
        search._reset();
        log._reset();
        jest.clearAllMocks();
    });

    describe('Sub-feature', () => {
        test('does the expected thing', () => {
            // Arrange
            const rec = record.create({ type: 'customrecord_type' });
            rec.setValue({ fieldId: 'custrecord_field', value: 'test' });

            // Act
            const id = rec.save();

            // Assert
            expect(id).toBeDefined();
            expect(rec.setValue).toHaveBeenCalledWith(
                expect.objectContaining({ fieldId: 'custrecord_field' })
            );
        });
    });
});
```

### Assertion Patterns

```javascript
// Mock was called
expect(record.create).toHaveBeenCalled();
expect(record.create).toHaveBeenCalledTimes(2);

// Called with specific args
expect(rec.setValue).toHaveBeenCalledWith({
    fieldId: 'custrecord_status',
    value: '2'
});

// Partial matching
expect(rec.setValue).toHaveBeenCalledWith(
    expect.objectContaining({ fieldId: 'custrecord_status' })
);

// Floating point precision
expect(result.chemistry.tin).toBeCloseTo(48.0, 6);

// Errors
expect(() => calculate([])).toThrow('Total input weight must be greater than zero');

// Arrays
expect(result.errors).toHaveLength(0);
expect(result.elements).toContain('tin');
```

### Running Tests

```bash
npm test                              # All tests
npm test -- chemistry.test.js         # Single file
npm test -- --testNamePattern="calc"  # By name pattern
npm test -- --coverage                # With coverage report
npm test -- --watch                   # Watch mode
```

---

## 13. Naming Conventions

### File Names

| Script Type | Pattern | Example |
|---|---|---|
| Suitelet | `NT_SL_[Feature].js` | `NT_SL_MeltSheetEntry.js` |
| Client Script | `NT_CS_[Feature].js` | `NT_CS_MeltSheetEntry.js` |
| User Event | `NT_UE_[Feature].js` | `NT_UE_MeltSheet_CreateWO.js` |
| Library | `NT_Lib_[Domain].js` | `NT_Lib_MeltChemistry.js` |

### Script IDs

| Type | Pattern | Example |
|---|---|---|
| Script | `customscript_nt_[type]_[name]` | `customscript_nt_sl_meltsheetentry` |
| Deployment | `customdeploy_nt_[type]_[name]` | `customdeploy_nt_sl_meltsheetentry` |

### Field IDs

| Object Type | Prefix | Example |
|---|---|---|
| Suitelet form field | `custpage_` | `custpage_melt_number` |
| Inventory number field | `custitemnumber_` | `custitemnumber_chem_tin` |
| Item field | `custitem_` | `custitem_spec_tin_min` |
| Transaction body field | `custbody_` | `custbody_melt_sheet` |
| Transaction column field | `custcol_` | `custcol_received_lot` |
| Custom record field | `custrecord_` | `custrecord_melt_date` |
| Custom list | `customlist_` | `customlist_melt_status` |

### Code Naming

| Type | Convention | Example |
|---|---|---|
| Functions | camelCase, verb-first | `displayForm`, `calculateChemistry` |
| Variables | camelCase, descriptive | `meltSheetId`, `totalInputWeight` |
| Constants | UPPER_SNAKE_CASE | `CHEM_ELEMENTS`, `MELT_STATUS` |
| Test helpers | underscore prefix | `_reset()`, `_setMockData()` |

---

## 14. Common Pitfalls & Solutions

### Date Fields

| Problem | Cause | Solution |
|---|---|---|
| "Invalid date value" on save | Passing string or empty string to DATE field | Convert with `new Date(dateString)`. Skip `setValue` entirely if empty. |
| setValue succeeds but save fails | NetSuite defers validation to save time | Wrap non-critical date fields in try-catch, or skip if empty |

### Record References

| Problem | Cause | Solution |
|---|---|---|
| Wrong records in lookup dropdown | `selectrecordtype` set to wrong internal ID | Verify ID: Location = `-103`, Inventory Number = `-266` |
| "Please enter value(s) for: Name" | Custom record requires Name field | Add `<includename>F</includename>` to XML |
| "Invalid Field Value" for location | Using `-20` (Vendor) instead of `-103` (Location) | Correct the `selectrecordtype` |
| "Invalid Field Value" for lot | Using `-242` (Bin) instead of `-266` (Inventory Number) | Correct the `selectrecordtype` |

### Search Operations

| Problem | Cause | Solution |
|---|---|---|
| "Invalid search column" | Field doesn't exist on target record type | Maintain separate field lists per record type |
| "SSS_INVALID_SRCH_COL" | Wrong field name in search | Verify field scriptid matches XML definition exactly |

### Inventory Adjustments

| Problem | Cause | Solution |
|---|---|---|
| Lot not created | Using dynamic mode | Use `isDynamic: false` |
| "Invalid quantity" | Quantity sign mismatch | Consumption lines must have negative quantity in both `adjustqtyby` and inventory detail |
| Existing lot not consumed | Using `receiptinventorynumber` | Use `issueinventorynumber` with integer ID |

### Custom Lists

| Problem | Cause | Solution |
|---|---|---|
| Duplicate list values | Auto-generated entries from UI + manual XML entries | Remove auto-generated duplicates, keep clean scriptids |
| Can't find list value ID | Trying to search customlist records | Use `setText()` instead of looking up IDs |

### User Events

| Problem | Cause | Solution |
|---|---|---|
| Subrecord data not accessible | Using `context.newRecord` (lite) | Load full record with `record.load()` |
| Duplicate processing | No guard against re-entry | Check old vs new status, check for existing linked records |
| Error cascading | Throwing in afterSubmit | Catch and log only - triggering record is already saved |

### PERCENT Fields

| Problem | Cause | Solution |
|---|---|---|
| "Invalid percentage" error on client | Client-side validation on PERCENT fields | Move calculations to server-side (Suitelet POST handler) |
| Values showing 100x too large | Setting 0.48 instead of 48 | PERCENT fields expect 0-100, not 0-1 |

---

## 15. Deployment Checklist

### Custom Record Types
- [ ] `<includename>F</includename>` for auto-numbered records
- [ ] Parent-child fields have `<isparent>T</isparent>`
- [ ] `<enablesystemnotes>T</enablesystemnotes>` on master records
- [ ] No invalid root-level elements (`<name>`, `<scriptid>` at root, `<showinmenu>`)

### Inventory Number Fields
- [ ] `<appliestoallitems>T</appliestoallitems>` on ALL fields
- [ ] `<appliestolots>T</appliestolots>` on ALL fields
- [ ] `<minvalue>.00000001</minvalue>` on FLOAT fields (NOT `<decimalplaces>`)

### SELECT Fields
- [ ] `<selectrecordtype>` uses correct value
- [ ] Location = `-103`, Inventory Number = `-266`, Vendor = `-3`
- [ ] Custom lists use `[scriptid=customlist_name]` format

### Custom Lists
- [ ] No duplicate values
- [ ] Values match SuiteScript constants
- [ ] Scriptids use `val_descriptive_name` pattern

### Manifest
- [ ] `BINMANAGEMENT` marked as `required="true"` (if using lots)
- [ ] `SERVERSIDESCRIPTING` marked as `required="true"`
- [ ] `CUSTOMRECORDS` marked as `required="true"`

### Scripts
- [ ] Deployments have `<isdeployed>T</isdeployed>` and `<status>RELEASED</status>`
- [ ] User Events specify correct `<recordtype>`
- [ ] `<loglevel>DEBUG</loglevel>` for development

### SuiteScript
- [ ] All record reference values use `parseInt()`
- [ ] Date fields use `new Date()`, never strings
- [ ] Custom list fields use `setText()` when setting by display value
- [ ] User Event afterSubmit does NOT re-throw errors
- [ ] Guard clauses prevent duplicate processing
- [ ] Inventory Adjustments use `isDynamic: false`

---

## Quick Reference Card

```
DATE FIELDS:        new Date(string), skip if empty, NEVER null or ''
LOCATION:           -103 (not -20)
INVENTORY NUMBER:   -266 (not -242)
FLOAT PRECISION:    <minvalue>.00000001</minvalue>
PERCENT VALUES:     0-100 (not 0-1)
NEW LOTS:           receiptinventorynumber (string)
EXISTING LOTS:      issueinventorynumber (integer)
INV ADJ MODE:       isDynamic: false
LIST VALUES:        setText(), not ID lookup
FULL RECORD:        record.load() in afterSubmit for subrecords
TWO-STEP SAVE:      Save as Draft, then submitFields to trigger status change
GUARD CLAUSES:      Check event type, status change, existing links
```


## Code Style & Patterns
-   For every project create a script record, keep script id under 40 characters
-   For every project create a deployment record
-   Use suitescript 2.1 best practices
-   Use SDF or SuiteCloud Development Framewark best practices
-   All SuiteScript or JavaScript should follw the Pretty Print rules and format
-   Generate API clients using OpenAPI Generator
-   Use TypeScript axios template
-   Place generated code in /src/generated
-   Prefer composition over inheritance
-   Use repository pattern for data access
-   Follow error handling pattern in /src/utils/errors.ts