/** Normaliza texto para búsqueda: minúsculas y sin acentos. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ/\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Plural simple en español: "playeras" → "playera", "pantalones" → "pantalon". */
function stem(token: string): string {
  if (token.length > 4 && token.endsWith('es')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s')) return token.slice(0, -1);
  return token;
}

/** Todas las palabras de la consulta deben aparecer en el texto indexado. */
export function matchesQuery(searchText: string, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  return q.split(' ').every((t) => searchText.includes(t) || searchText.includes(stem(t)));
}
