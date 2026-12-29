/** Tags an Veranstaltungen, Assemblies, Projekten und Räumen (rein, Tests in contacts.test.ts) */

/** Feld „tags“ der API: nur echte Texte, jeder einmal */
export const tagsOf = (raw: unknown): string[] => (Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === "string" && !!x.trim()))] : []);

/** Der Hub unterscheidet bei Tags keine Groß- und Kleinschreibung */
export const hasTag = (raw: unknown, tag: string): boolean => {
  const want = tag.toLowerCase();
  return tagsOf(raw).some((x) => x.toLowerCase() === want);
};
