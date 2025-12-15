import { Ollama, OllamaEmbedding } from "@llamaindex/ollama";

export const primaryModel = new Ollama({
  model: "gpt-oss:20b",
  options: {
    temperature: 0.2,
  },
});

export const embedModel = new OllamaEmbedding({
  model: "nomic-embed-text",
  options: {
    num_ctx: 512,
  },
});
