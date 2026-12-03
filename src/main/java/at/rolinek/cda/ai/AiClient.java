package at.rolinek.cda.ai;

public interface AiClient {

    record Result(AiFillState state, long inputTokens, long outputTokens) {}

    record UeberweisungResult(AiFillUeberweisungState state, long inputTokens, long outputTokens) {}

    Result fill(String prompt) throws AiClientException;

    UeberweisungResult fillUeberweisung(String prompt) throws AiClientException;
}
