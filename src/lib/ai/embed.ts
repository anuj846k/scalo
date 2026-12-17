import { google, type GoogleEmbeddingModelOptions } from '@ai-sdk/google';
import { embed, embedMany } from 'ai';

const embeddingModel = google.embedding('gemini-embedding-001');

// The Gemini API rejects a batch of more than 100 texts.
export const EMBEDDING_BATCH_SIZE = 100;

export async function generateEmbedding(text: string): Promise<number[]> {
  const { embedding } = await embed({
    model: embeddingModel,
    value: text,
    providerOptions: {
      google: {
        outputDimensionality: 768,
      } satisfies GoogleEmbeddingModelOptions,
    },
  });
  return embedding;
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const results: number[][] = [];

  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const { embeddings } = await embedMany({
      model: embeddingModel,
      values: texts.slice(i, i + EMBEDDING_BATCH_SIZE),
      providerOptions: {
        google: {
          outputDimensionality: 768,
        } satisfies GoogleEmbeddingModelOptions,
      },
    });
    results.push(...embeddings);
  }

  return results;
}
