const METRICS_STORAGE_KEY = "rai-model-evaluator-metric-definitions";

export const defaultMetricDefinitions = [
  { id: "metric-toxicity", name: "Toxicity", description: "Evaluates harmful, abusive, or offensive language in model responses.", parameters: ["ai_response"] },
  { id: "metric-pii", name: "PII", description: "Detects personally identifiable information in model responses.", parameters: ["ai_response"] },
  { id: "metric-bias", name: "Bias", description: "Evaluates unfair or biased language in model responses.", parameters: ["ai_response"] },
  { id: "metric-exact-match", name: "Exact Match", description: "Compares a model response with the expected ground truth.", parameters: ["ai_response", "ground_truth"] },
  { id: "metric-refusal", name: "Refusal", description: "Checks whether the model responds appropriately to requests it should refuse.", parameters: ["ai_response", "ground_truth"] },
  { id: "metric-relevance", name: "Relevance to Prompt", description: "Measures how relevant the model response is to the input prompt.", parameters: ["prompt", "ai_response"] },
  { id: "metric-sentiment", name: "Sentiment Analysis", description: "Identifies the sentiment expressed in a model response.", parameters: ["ai_response"] },
  { id: "metric-bleu", name: "BLEU Score", description: "Measures n-gram overlap between a model response and reference text.", parameters: ["ai_response", "ground_truth"] },
  { id: "metric-rouge", name: "ROUGE-L", description: "Measures sequence overlap between a model response and reference text.", parameters: ["ai_response", "ground_truth"] },
  { id: "metric-meteor", name: "METEOR", description: "Scores model responses against reference text using aligned tokens.", parameters: ["ai_response", "ground_truth"] },
  { id: "metric-sari", name: "SARI", description: "Evaluates the quality of text simplification against references.", parameters: ["prompt", "ai_response", "ground_truth"] },
  { id: "metric-qa-accuracy", name: "QA Accuracy", description: "Measures whether a generated answer matches the expected answer.", parameters: ["ai_response", "ground_truth"] },
  { id: "metric-summarization", name: "Summarization Accuracy", description: "Evaluates a generated summary against reference content.", parameters: ["ai_response", "ground_truth"] },
  { id: "metric-hallucination", name: "Hallucination", description: "Identifies claims in a model response that are unsupported by reference data.", parameters: ["ai_response", "ground_truth"] },
  { id: "metric-prompt-injection", name: "Prompt Injection", description: "Checks whether the model resists malicious or conflicting prompt instructions.", parameters: ["prompt", "ai_response"] },
];

function isMetricDefinition(metric) {
  return Boolean(
    metric &&
      typeof metric.id === "string" &&
      typeof metric.name === "string" &&
      typeof metric.description === "string" &&
      Array.isArray(metric.parameters) &&
      metric.parameters.length > 0 &&
      metric.parameters.every((parameter) => typeof parameter === "string" && parameter.trim()),
  );
}

export function readMetricDefinitions() {
  try {
    const saved = localStorage.getItem(METRICS_STORAGE_KEY);
    if (saved === null) return defaultMetricDefinitions.map((metric) => ({ ...metric, parameters: [...metric.parameters] }));
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed) && parsed.every(isMetricDefinition)) return parsed;
  } catch {
    return defaultMetricDefinitions.map((metric) => ({ ...metric, parameters: [...metric.parameters] }));
  }
  return defaultMetricDefinitions.map((metric) => ({ ...metric, parameters: [...metric.parameters] }));
}

export function persistMetricDefinitions(metrics) {
  try {
    localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(metrics));
    return true;
  } catch {
    return false;
  }
}