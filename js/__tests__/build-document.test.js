import { test, expect } from 'bun:test';
import { buildDocument } from '../build-document.js';
import { buildEntlassungsbrief } from '../doctype-entlassung.js';
import { defaultState } from '../state.js';

const UUID_RE = /[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-4[0-9A-Fa-f]{3}-[89ABab][0-9A-Fa-f]{3}-[0-9A-Fa-f]{12}/g;
const stable = (xml) => xml.replace(UUID_RE, 'UUID').replace(/value="\d{14}[+-]\d{4}"/g, 'value="T"');

const state = (type) => ({
    ...defaultState(),
    documentType: type,
    documentDate: '2024-06-15T11:00',
    patient: { ...defaultState().patient, familyName: 'Gruber' },
});

test('Überweisung gets the ueberweisung filename and a Referral note', () => {
    const { xml, xmlFilename } = buildDocument(state('ueberweisung'));
    expect(xmlFilename).toBe('ueberweisung-gruber-2024-06-15.xml');
    expect(xml).toContain('<title>Überweisung</title>');
});

test('Entlassungsbrief keeps its filename and output', () => {
    const s = state('entlassung');
    const { xml, xmlFilename } = buildDocument(s);
    expect(xmlFilename).toBe('entlassungsbrief-gruber-2024-06-15.xml');
    expect(stable(xml)).toBe(stable(buildEntlassungsbrief(s)));
});

test('unknown or missing documentType builds the Entlassungsbrief', () => {
    for (const type of ['foo', undefined, null]) {
        const { xml, xmlFilename } = buildDocument(state(type));
        expect(xmlFilename.startsWith('entlassungsbrief-')).toBe(true);
        expect(xml).toContain('Ärztlicher Entlassungsbrief');
    }
});

test('an empty family name falls back to "anonym"', () => {
    const s = state('ueberweisung');
    s.patient.familyName = '';
    expect(buildDocument(s).xmlFilename).toBe('ueberweisung-anonym-2024-06-15.xml');
});
