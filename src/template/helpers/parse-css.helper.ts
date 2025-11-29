const styleCache = new Map<string, Record<string, string>>();

export const parseCssString = (stringData: string): Record<string, string> => {
  if (!stringData) return {};
  if (styleCache.has(stringData)) return styleCache.get(stringData)!;

  const styleObj: Record<string, string> = {};
  const regex = /([\w-]+)\s*:\s*([^;]+);?/g;
  let match;

  while ((match = regex.exec(stringData)) !== null) {
    const prop = match[1];
    const value = match[2];
    const camelProp = prop.replace(/-([a-z])/g, (_, letter) =>
      letter.toUpperCase()
    );
    styleObj[camelProp] = value;
  }

  styleCache.set(stringData, styleObj);
  return styleObj;
};
