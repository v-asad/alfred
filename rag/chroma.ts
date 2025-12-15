import { ChromaClient, Collection } from "chromadb";
import {
  BaseVectorStore,
  BaseNode,
  VectorStoreQuery,
  VectorStoreQueryResult,
  BaseEmbedding,
  MetadataMode,
  TextNode,
} from "llamaindex";

import type { EmbeddingFunction } from "chromadb";
import { embedModel } from "./models";

interface ChromaVectorStoreParams {
  collectionName: string;
  embedModel: BaseEmbedding;
  persistPath?: string;
}

export const ollamaEmbeddingFunction: EmbeddingFunction = {
  generate: async (texts: string[]) => {
    // OllamaEmbedding.getTextEmbeddings returns number[][]
    const embeddings = await embedModel.getTextEmbeddings(texts);

    // Safety check (fail fast)
    const dim = embeddings[0]?.length;
    if (dim !== 768) {
      throw new Error(`Embedding dim mismatch: expected 768, got ${dim}`);
    }

    return embeddings;
  },
};

export class ChromaVectorStore extends BaseVectorStore<ChromaClient> {
  storesText = true;

  private chroma: ChromaClient;
  private collectionName: string;
  private _collection?: Collection;

  constructor(params: ChromaVectorStoreParams) {
    super({ embedModel: params.embedModel });

    this.collectionName = params.collectionName;

    this.chroma = new ChromaClient({
      ssl: false,
      host: "localhost",
      port: 9876,
    });
  }

  client(): ChromaClient {
    return this.chroma;
  }

  private async collection(): Promise<Collection> {
    if (!this._collection) {
      this._collection = await this.chroma.getOrCreateCollection({
        name: this.collectionName,
        embeddingFunction: ollamaEmbeddingFunction,
      });
    }

    return this._collection;
  }

  async add(nodes: BaseNode[]): Promise<string[]> {
    const collection = await this.collection();

    await collection.add({
      ids: nodes.map((n) => n.id_),
      documents: nodes.map((n) => n.getContent(MetadataMode.EMBED)),
      metadatas: nodes.map((n) => n.metadata),
    });

    return nodes.map((n) => n.id_);
  }

  async delete(refDocId: string): Promise<void> {
    const collection = await this.collection();
    await collection.delete({ ids: [refDocId] });
  }

  async query(query: VectorStoreQuery): Promise<VectorStoreQueryResult> {
    const collection = await this.collection();

    let nodes: TextNode[] = [];
    let similarities: number[] = [];
    let ids: string[] = [];

    if (!query.queryEmbedding) return { nodes, similarities, ids };

    const res = await collection.query({
      queryEmbeddings: [query.queryEmbedding],
      nResults: query.similarityTopK ?? 5,
      where: query.filters as any,
    });

    ids = res.ids?.[0] ?? [];
    const documents = res.documents?.[0] ?? [];
    const metadatas = res.metadatas?.[0] ?? [];
    const distances = res.distances?.[0] ?? [];

    nodes = documents.map(
      (doc, i) =>
        new TextNode({
          id_: ids[i],
          text: doc ?? undefined,
          metadata: metadatas[i] ?? {},
        })
    );

    // Convert distance → similarity
    // Chroma uses L2 or cosine distance depending on config
    // We normalize to "higher is better"
    similarities = distances.map((d) =>
      typeof d === "number" ? 1 / (1 + d) : 0
    );

    return {
      nodes,
      similarities,
      ids,
    };
  }
}
