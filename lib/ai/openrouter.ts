export interface OpenRouterMessage { role: "system" | "user" | "assistant"; content: string }
interface ChatCompletionResponse {
  id?: string;
  model?: string;
  error?: { message?: string };
  choices?: Array<{
    finish_reason?: string | null;
    message?: { content?: unknown; refusal?: string | null };
  }>;
}

export async function createChatCompletion(
  messages: OpenRouterMessage[],
  options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
    jsonObject?: boolean;
    reasoningEffort?: "low" | "minimal" | "none";
  } = {},
) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is missing.");
  const model = options.model ?? process.env.OPENROUTER_CHAT_MODEL ?? "openrouter/auto";
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "X-OpenRouter-Title": "AI Studio" },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature ?? 0.2,
      max_completion_tokens: options.maxTokens ?? 1000,
      ...(options.jsonObject ? { response_format: { type: "json_object" } } : {}),
      ...(options.reasoningEffort ? { reasoning: { effort: options.reasoningEffort, exclude: true } } : {}),
    }),
    signal: AbortSignal.timeout(options.timeoutMs ?? 90_000),
  });
  const data = await response.json().catch(() => null) as ChatCompletionResponse | null;
  if (!response.ok) throw new Error(data?.error?.message ?? `OpenRouter request failed (HTTP ${response.status}).`);

  const choice = data?.choices?.[0];
  const rawContent = choice?.message?.content;
  const content = typeof rawContent === "string"
    ? rawContent
    : Array.isArray(rawContent)
      ? rawContent.flatMap((part) => part && typeof part === "object" && "text" in part && typeof part.text === "string" ? [part.text] : []).join("\n")
      : "";
  if (!content.trim()) {
    const reason = choice?.finish_reason ? ` (finish reason: ${choice.finish_reason})` : "";
    const refusal = choice?.message?.refusal;
    throw new Error(typeof refusal === "string" && refusal.trim() ? refusal : `The selected AI model returned no text${reason}. Try again or choose a different chat model in settings.`);
  }
  return { content: content.trim(), model: data?.model ?? model, requestId: data?.id };
}
