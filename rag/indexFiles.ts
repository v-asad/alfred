import { Settings } from "llamaindex";

import { loadCodebaseWithFSBatched } from "./reader";
import { getVectorIndex } from "./storageContext";
import { embedModel } from "./models";

const CODEBASE_PATH = "/Users/asad/chatly/chatly-web/";

Settings.embedModel = embedModel;

const main = async () => {
  const index = await getVectorIndex();

  let count = 0;

  for await (const batch of loadCodebaseWithFSBatched(CODEBASE_PATH, 20)) {
    console.log(`\n# Loading ${batch.length} documents...`);

    for (const doc of batch) {
      console.log("- Inserting document:", doc.metadata.filePath);

      await index.insert(doc);
      count++;

      console.log("- Inserted document:", doc.metadata.filePath);
    }
  }

  console.log("\n### Inserted documents: ", count);
};

main();
