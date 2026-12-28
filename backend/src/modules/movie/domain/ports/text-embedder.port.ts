/** Turns text into a vector of EMBEDDING_SIZE numbers. Throws when the model does not answer. */
export interface TextEmbedderPort {
  embedText(text: string): Promise<number[]>;
}

export const TEXT_EMBEDDER = Symbol('TEXT_EMBEDDER');
