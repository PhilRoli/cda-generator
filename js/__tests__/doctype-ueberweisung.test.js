import { test, expect, describe } from 'bun:test';
import { buildUeberweisung } from '../doctype-ueberweisung.js';
import { defaultState } from '../state.js';

const state = () => ({
    ...defaultState(),
    documentType: 'ueberweisung',
    documentDate: '2024-06-15T11:00',
    organization: {
        name: 'Ordination Dr. Huber',
        phone: '0662123456',
        address: { street: 'Hauptstraße', houseNumber: '5', postalCode: '5020', city: 'Salzburg', country: 'A' },
    },
    author: { title: 'Dr.', givenName: 'Karl', familyName: 'Huber' },
    brieftext: { text: '' },
    ueberweisung: {
        fachrichtung: 'Nephrologie',
        zuweisungsgrund: 'Pathologische Nierenwerte, Kreatinin 4,2 mg/dl',
        verdachtsdiagnose: 'Chronische Niereninsuffizienz',
    },
});

describe('buildUeberweisung', () => {
    test('contains title, the three texts and the Hausarzt as author', () => {
        const xml = buildUeberweisung(state());
        expect(xml).toContain('<title>Überweisung</title>');
        expect(xml).toContain('Nephrologie');
        expect(xml).toContain('Kreatinin 4,2 mg/dl');
        expect(xml).toContain('Chronische Niereninsuffizienz');
        expect(xml).toContain('<family>Huber</family>');
        expect(xml).toContain('Ordination Dr. Huber');
    });

    test('is a Referral note without Entlassungsbrief templates or encounter', () => {
        const xml = buildUeberweisung(state());
        expect(xml).toContain('code="57133-1"');
        expect(xml).toContain('root="1.2.40.0.34.11.1"');
        expect(xml).not.toContain('1.2.40.0.34.11.2');
        expect(xml).not.toContain('encompassingEncounter');
        expect(xml).not.toContain('documentationOf');
        expect(xml).toContain('code="42349-1"');
    });

    test('default Brieftext refers a patient instead of reporting a stay', () => {
        const xml = buildUeberweisung(state());
        expect(xml).toContain('überweisen');
        expect(xml).not.toContain('berichten Ihnen');
    });

    test('own Brieftext replaces the default', () => {
        const s = state();
        s.brieftext.text = 'Eigener Brieftext';
        const xml = buildUeberweisung(s);
        expect(xml).toContain('Eigener Brieftext');
        expect(xml).not.toContain('überweisen');
    });

    test('empty Überweisung fields give well-formed XML without "undefined"', () => {
        const s = state();
        s.ueberweisung = { fachrichtung: '', zuweisungsgrund: '', verdachtsdiagnose: '' };
        const xml = buildUeberweisung(s);
        expect(xml).not.toContain('undefined');
        expect(xml).toContain('</ClinicalDocument>');
    });

    test('special characters in the free text are escaped', () => {
        const s = state();
        s.ueberweisung.zuweisungsgrund = 'Müller & Söhne <x> "y"';
        const xml = buildUeberweisung(s);
        expect(xml).toContain('Müller &amp; Söhne &lt;x&gt; &quot;y&quot;');
        expect(xml).not.toContain('<x>');
    });
});
