/** To tell whether two files are the same. */
export const hash = async (file: string) => Bun.hash(await Bun.file(file).arrayBuffer());

/** What went wrong, or "no error". */
export const message = (work: Promise<unknown>) =>
  work.then(
    () => "no error",
    (error: Error) => error.message,
  );
