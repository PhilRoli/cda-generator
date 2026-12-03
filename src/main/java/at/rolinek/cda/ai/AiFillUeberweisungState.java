package at.rolinek.cda.ai;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

/**
 * Structured-output target for the AI fill of an Überweisung. Component names equal the frontend state
 * keys (js/state.js) so the serialized form feeds sanitizeState() unchanged. The Ordination, the
 * patient's address, the SVNR and the document date are generated client-side.
 */
public record AiFillUeberweisungState(
    AiFillState.Patient patient,
    @JsonPropertyDescription("Der überweisende Hausarzt") AiFillState.Author author,
    Ueberweisung ueberweisung) {

    public record Ueberweisung(
        @JsonPropertyDescription("Fachrichtung, an die überwiesen wird, z.B. Nephrologie") String fachrichtung,
        @JsonPropertyDescription("Zuweisungsgrund im Stil eines Hausarztes, 1-3 Sätze, mit konkreten Befunden oder Beschwerden")
        String zuweisungsgrund,
        @JsonPropertyDescription("Verdachtsdiagnose, kurz") String verdachtsdiagnose) {}
}
