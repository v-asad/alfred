import fs from "fs/promises";
import path from "path";

import { Document } from "llamaindex";

const DEFAULT_EXCLUDES = [
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".husky",
  ".storybook",
];
const ALLOWED_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".json",
  ".md",
  ".yml",
  ".yaml",
]);

function shouldExclude(filePath: string, excludes: string[]) {
  return excludes.some((exclude) => filePath.split(path.sep).includes(exclude));
}

async function* walkFiles(
  dir: string,
  excludes: string[]
): AsyncGenerator<string> {
  const entries = await fs.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (shouldExclude(fullPath, excludes)) continue;

    if (entry.isDirectory()) {
      yield* walkFiles(fullPath, excludes);
    } else if (entry.isFile()) {
      yield fullPath;
    }
  }
}

export async function* loadCodebaseWithFSBatched(
  rootDir: string,
  batchSize = 20,
  excludes: string[] = DEFAULT_EXCLUDES
): AsyncGenerator<Document[]> {
  let batch: Document[] = [];

  for await (const filePath of walkFiles(rootDir, excludes)) {
    const ext = path.extname(filePath);
    if (!ALLOWED_EXTENSIONS.has(ext)) continue;

    const stat = await fs.stat(filePath);
    if (stat.size > 200_000) continue; // skip very large files

    let text: string;
    try {
      text = await fs.readFile(filePath, "utf-8");
    } catch {
      continue; // skip unreadable files
    }

    batch.push(
      new Document({
        text,
        id_: filePath,
        metadata: {
          filePath,
          extension: ext,
        },
      })
    );

    if (batch.length >= batchSize) {
      yield batch;
      batch = [];
    }
  }

  // Flush remaining docs
  if (batch.length > 0) {
    yield batch;
  }
}
