export function servicesUrl(categoryId?: string, query?: string) {
  const params = new URLSearchParams();
  if (categoryId) params.set('categoryId', categoryId);
  if (query) params.set('q', query);
  const search = params.toString();
  return search ? '/services?' + search : '/services';
}

export function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();
}
