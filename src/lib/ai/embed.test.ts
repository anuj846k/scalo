import { embedMany } from 'ai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateEmbeddings } from './embed';

vi.mock('ai', () => ({ embed: vi.fn(), embedMany: vi.fn() }));

describe('generateEmbeddings', () => {
  const embedManyMock = vi.mocked(embedMany);

  beforeEach(() => {
    embedManyMock.mockReset();
    embedManyMock.mockImplementation((async ({
      values,
    }: {
      values: string[];
    }) => ({
      embeddings: values.map((value) => [Number(value)]),
    })) as unknown as typeof embedMany);
  });

  it('splits 150 texts into batches of at most 100 and keeps the order', async () => {
    const texts = Array.from({ length: 150 }, (_, i) => String(i));

    const embeddings = await generateEmbeddings(texts);

    expect(
      embedManyMock.mock.calls.map(([options]) => options.values.length),
    ).toEqual([100, 50]);
    expect(embeddings).toEqual(texts.map((text) => [Number(text)]));
  });

  it('makes no request for an empty list', async () => {
    await expect(generateEmbeddings([])).resolves.toEqual([]);
    expect(embedManyMock).not.toHaveBeenCalled();
  });
});
