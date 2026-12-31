/** Libraries that most visits never need are separate files, fetched on first use from beside this one, with the same ?v= so a new deploy brings new files. */
export const beside = (name: string) => new URL(name, import.meta.url).pathname + new URL(import.meta.url).search;

export const loadScript = <M>(name: string): Promise<M> => import(beside(name)) as Promise<M>;

export function loadStyles(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = beside(name);
    link.onload = () => resolve();
    link.onerror = () => reject(new Error(name));
    document.head.append(link);
  });
}
