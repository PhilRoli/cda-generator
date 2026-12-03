import { test, expect } from 'bun:test';
import { getState, replaceState, defaultState, getByPath, setByPath, resolveDocumentType } from '../state.js';
import { sanitizeState } from '../sanitize-state.js';

test('setByPath creates missing intermediate objects', () => {
    const obj = {};
    setByPath(obj, 'patient.address.city', 'Linz');
    expect(obj).toEqual({ patient: { address: { city: 'Linz' } } });
});

test('getByPath returns undefined for a missing path instead of throwing', () => {
    expect(getByPath({ patient: null }, 'patient.address.city')).toBeUndefined();
});

test('replaceState swaps the object every module reads via getState', () => {
    const next = defaultState();
    next.patient.familyName = 'Neu';
    replaceState(next);
    expect(getState().patient.familyName).toBe('Neu');
});

test('defaultState starts as Entlassungsbrief with an empty Überweisung block', () => {
    const state = defaultState();
    expect(state.documentType).toBe('entlassung');
    expect(state.ueberweisung).toEqual({ fachrichtung: '', zuweisungsgrund: '', verdachtsdiagnose: '' });
});

test('resolveDocumentType knows both types and falls back to entlassung', () => {
    expect(resolveDocumentType({ documentType: 'ueberweisung' })).toBe('ueberweisung');
    expect(resolveDocumentType({ documentType: 'entlassung' })).toBe('entlassung');
    expect(resolveDocumentType({ documentType: 'foo' })).toBe('entlassung');
    expect(resolveDocumentType({ documentType: null })).toBe('entlassung');
    expect(resolveDocumentType({})).toBe('entlassung');
});

test('an old scenario without documentType loads as Entlassungsbrief', () => {
    const loaded = sanitizeState({ patient: { familyName: 'Alt' } }, defaultState());
    expect(loaded.documentType).toBe('entlassung');
    expect(loaded.ueberweisung.fachrichtung).toBe('');
    expect(sanitizeState({ ueberweisung: null }, defaultState()).ueberweisung.zuweisungsgrund).toBe('');
});
