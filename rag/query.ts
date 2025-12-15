import { loadIndexFromStorage } from "./storageContext";
import { Settings } from "llamaindex";
import { embedModel, primaryModel } from "./models";

Settings.llm = primaryModel;
Settings.embedModel = embedModel;

async function queryCodebase() {
  const index = await loadIndexFromStorage();

  const chatEngine = index.asChatEngine({
    similarityTopK: 3,
    systemPrompt: `
    You are working in an existing production codebase.

    RULES:
    - Follow existing folder structure
    - Reuse existing state management patterns
    - Do not introduce new libraries
    - If a pattern exists, you MUST use it
    - Retrieved code context is authoritative
    `,
  });

  const response = await chatEngine.chat({
    message: "How is global state handled?",
  });

  console.log(response.message);
}

queryCodebase();
