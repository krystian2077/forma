export const phoneTimers = {
  after(milliseconds: number, work: () => void): () => void {
    const timer = setTimeout(work, milliseconds);
    return () => clearTimeout(timer);
  },
  breathe: (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0)),
};
