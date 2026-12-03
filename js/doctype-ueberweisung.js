// Überweisung (Hausarzt -> Fachrichtung) als CDA-Dokument.
// Es gibt keinen ELGA-Leitfaden für Überweisungen. Verwendet wird daher nur der allgemeine
// ELGA-Header (templateId 1.2.40.0.34.11.1, Allgemeiner Implementierungsleitfaden V2.06.5),
// der LOINC-Dokumenttyp 57133-1 "Referral note" und der im Leitfaden genannte
// LOINC-Abschnittscode 42349-1 "Grund für die Überweisung/Einweisung".
// Die Fachrichtung steht als erster Absatz im Zuweisungsgrund.

import { escapeXml, renderSection, renderBrieftextSection, composeDocument } from './cda-builder.js';
import { paragraphsFromText } from './doctype-entlassung.js';

function ueberweisungBrieftext(state) {
    const female = state.patient?.gender === 'F';
    const patient = female ? 'die oben genannte Patientin' : 'den oben genannten Patienten';
    const fachrichtung = state.ueberweisung?.fachrichtung?.trim();
    const target = fachrichtung ? ` an Ihre Fachrichtung (${fachrichtung})` : '';
    return `Sehr geehrte Frau Kollegin, sehr geehrter Herr Kollege,\n\nwir überweisen ${patient} zur weiteren Abklärung${target}.`;
}

function sectionZuweisungsgrund(ueberweisung) {
    const fachrichtung = ueberweisung.fachrichtung
        ? `<paragraph>${escapeXml(`Überweisung an: ${ueberweisung.fachrichtung}`)}</paragraph>\n`
        : '';
    return renderSection({
        code: '42349-1',
        displayName: 'Grund für die Überweisung/Einweisung',
        title: 'Zuweisungsgrund / Fragestellung',
        narrative: fachrichtung + paragraphsFromText(ueberweisung.zuweisungsgrund || ''),
    });
}

function sectionVerdachtsdiagnose(ueberweisung) {
    return renderSection({
        code: '29308-4',
        displayName: 'Diagnosis',
        title: 'Verdachtsdiagnose',
        narrative: paragraphsFromText(ueberweisung.verdachtsdiagnose || ''),
    });
}

export function buildUeberweisung(state) {
    const ueberweisung = state.ueberweisung || {};
    const sections = [
        renderBrieftextSection(state, ueberweisungBrieftext(state)),
        sectionZuweisungsgrund(ueberweisung),
        sectionVerdachtsdiagnose(ueberweisung),
    ];

    return composeDocument({
        documentMeta: {
            title: 'Überweisung',
            code: '57133-1',
            codeDisplayName: 'Referral note',
            templateIds: ['1.2.40.0.34.11.1'],
            omitEncounter: true,
            effectiveTime: state.documentDate || new Date().toISOString(),
        },
        patient: state.patient,
        author: state.author,
        organization: state.organization,
        encounter: null,
        legalAuthTime: state.documentDate || new Date().toISOString(),
        sections,
    });
}
