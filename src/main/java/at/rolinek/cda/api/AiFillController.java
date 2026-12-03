package at.rolinek.cda.api;

import at.rolinek.cda.ai.AiBudgetService;
import at.rolinek.cda.ai.AiClient;
import at.rolinek.cda.ai.AiClientException;
import at.rolinek.cda.ai.AiFillState;
import at.rolinek.cda.usage.IpPrefix;
import at.rolinek.cda.usage.UsageRecorder;
import at.rolinek.cda.usage.UsageRecordingFilter;
import at.rolinek.cda.usage.UsageType;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/** AI fill (BETA): turns a short free-text case description into a complete form state. */
@RestController
@RequestMapping("/api/ai")
public class AiFillController {

    private static final Logger LOG = LoggerFactory.getLogger(AiFillController.class);

    public record FillRequest(String prompt, String documentType) {}

    public record FillResponse<T>(T state) {}

    private final AiClient client;
    private final AiBudgetService budget;
    private final UsageRecorder usageRecorder;

    public AiFillController(AiClient client, AiBudgetService budget, UsageRecorder usageRecorder) {
        this.client = client;
        this.budget = budget;
        this.usageRecorder = usageRecorder;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return Map.of("enabled", budget.enabled(), "maxPromptChars", budget.maxPromptChars());
    }

    @PostMapping("/fill")
    public FillResponse<?> fill(@RequestBody(required = false) FillRequest body,
                             @RequestHeader(name = UsageRecordingFilter.USER_HEADER, required = false) String userHeader,
                             HttpServletRequest request) {
        String prompt = body == null || body.prompt() == null ? "" : body.prompt().strip();
        int max = budget.maxPromptChars();
        if (prompt.isEmpty() || prompt.length() > max) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Bitte eine kurze Beschreibung eingeben (höchstens " + max + " Zeichen).");
        }
        boolean ueberweisung = isUeberweisung(body == null ? null : body.documentType());
        String user = UsageRecorder.normalizeUsername(UsageRecordingFilter.decodeUser(userHeader));
        try {
            budget.checkAllowed(user, IpPrefix.of(ClientIp.from(request)));
        } catch (ResponseStatusException ex) {
            usageRecorder.record(UsageType.AI_FILL, ex.getStatusCode().value(), user, request, "", 0L, 0L);
            throw ex;
        }
        try {
            if (ueberweisung) {
                AiClient.UeberweisungResult result = client.fillUeberweisung(prompt);
                usageRecorder.record(UsageType.AI_FILL, 200, user, request, "", result.inputTokens(), result.outputTokens());
                return new FillResponse<>(result.state());
            }
            AiClient.Result result = client.fill(prompt);
            usageRecorder.record(UsageType.AI_FILL, 200, user, request, "", result.inputTokens(), result.outputTokens());
            return new FillResponse<>(result.state());
        } catch (AiClientException ex) {
            LOG.warn("event=ai_fill_failed reason={}", ex.getMessage());
            usageRecorder.record(UsageType.AI_FILL, 502, user, request, "", ex.inputTokens(), ex.outputTokens());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, ex.getMessage());
        }
    }

    /** Missing, empty or "entlassung" mean the Entlassungsbrief; anything but "ueberweisung" besides that is a 400. */
    private static boolean isUeberweisung(String documentType) {
        if (documentType == null || documentType.isBlank() || documentType.equals("entlassung")) return false;
        if (documentType.equals("ueberweisung")) return true;
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unbekannter Dokumenttyp.");
    }
}
