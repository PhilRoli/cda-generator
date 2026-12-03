// Dispatches the form state to the builder of its document type.

import { resolveDocumentType } from './state.js';
import { buildEntlassungsbrief } from './doctype-entlassung.js';
import { buildUeberweisung } from './doctype-ueberweisung.js';

const BUILDERS = {
    entlassung: { build: buildEntlassungsbrief, filePrefix: 'entlassungsbrief' },
    ueberweisung: { build: buildUeberweisung, filePrefix: 'ueberweisung' },
};

/** @returns {{ xml: string, xmlFilename: string }} */
export function buildDocument(state) {
    const { build, filePrefix } = BUILDERS[resolveDocumentType(state)];
    const family = (state.patient?.familyName || 'anonym').toLowerCase();
    return { xml: build(state), xmlFilename: `${filePrefix}-${family}-${(state.documentDate || '').slice(0, 10)}.xml` };
}
