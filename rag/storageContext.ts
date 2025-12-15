import {
  Document,
  ModalityType,
  storageContextFromDefaults,
  VectorStoreIndex,
} from "llamaindex";
import { ChromaVectorStore } from "./chroma";
import { embedModel } from "./models";

const COLLECTION_NAME = "chatly-0_1_0";

export const getVectorIndex = async (documents: Document[] = []) => {
  const storageContext = await getStorageContext();

  return VectorStoreIndex.fromDocuments(documents, {
    storageContext,
  });
};

export const loadIndexFromStorage = async () => {
  const storageContext = await getStorageContext();

  return await VectorStoreIndex.fromVectorStores(storageContext.vectorStores);
};

export const getStorageContext = async () => {
  const chromaStore = new ChromaVectorStore({
    collectionName: COLLECTION_NAME,
    embedModel,
  });

  return await storageContextFromDefaults({
    vectorStores: {
      [ModalityType.TEXT]: chromaStore,
    },
  });
};
