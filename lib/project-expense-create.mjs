import { expenseProofImages } from './project-share-overview.mjs';

export function createProjectExpense(project, draft, name) {
  if (!draft || typeof draft.id !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(draft.id)) return null;
  const prior = project.expenses?.find(item => item.id === draft.id);
  if (prior) return prior.createdBy === name ? { expense: prior, replay: true } : null;
  const { id, amount, currency, payerId, fundSource, date, categoryPath, originalShares, images, tags, note } = draft;
  const active = new Set(project.members.filter(member => member.active !== false).map(member => member.id));
  const exchangeRate = currency === project.currency ? 1 : draft.exchangeRate;
  const baseAmount = amount * exchangeRate;
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(baseAmount) || baseAmount <= 0 ||
      !/^[A-Z]{3}$/.test(currency) || !['personal', 'central'].includes(fundSource) ||
      !(typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date)) ||
      typeof draft.name !== 'string' || !draft.name.trim() ||
      !active.has(payerId) ||
      !Array.isArray(categoryPath) || categoryPath.length < 1 || categoryPath.length > 3 ||
      !categoryPath.every(label => typeof label === 'string' && label.trim()) ||
      !Array.isArray(originalShares) || !originalShares.length ||
      !originalShares.every(share => share && active.has(share.memberId) && Number.isFinite(share.amount) && share.amount >= 0) ||
      new Set(originalShares.map(share => share.memberId)).size !== originalShares.length ||
      Math.abs(originalShares.reduce((sum, share) => sum + share.amount, 0) - amount) > 0.01000001 ||
      !Array.isArray(images) || !images.length || expenseProofImages({ images }).length !== images.length) return null;
  if (fundSource === 'central') {
    const plan = project.travelPlan;
    if (!plan && project.type !== 'international_trip') return null;
    const holder = project.members.find(member => member.id === plan?.fundHolderId) ||
      project.members.find(member => member.id === project.owner || member.name === project.owner) ||
      project.members.find(member => member.active !== false);
    if (payerId !== holder?.id) return null;
  }
  const cleanShares = originalShares.map(({ memberId, amount }) => ({ memberId, amount }));
  const expense = {
    id, date, amount, currency, exchangeRate, baseAmount, name: draft.name.trim(), payerId, fundSource,
    category: categoryPath[0], subcategory: categoryPath[1] || '', detailCategory: categoryPath[2] || '', categoryPath,
    tags: Array.isArray(tags) ? tags.filter(tag => typeof tag === 'string').slice(0, 12) : [],
    note: typeof note === 'string' ? note : '', images, originalShares: cleanShares,
    shares: cleanShares.map(share => ({ memberId: share.memberId, amount: share.amount * exchangeRate })),
    createdBy: name, createdAt: new Date().toISOString(), source: 'owner'
  };
  const quote = draft.exchangeQuote;
  if (quote?.source === 'kbank-tt-selling' && quote.from === currency && quote.to === project.currency &&
      quote.rate === exchangeRate && typeof quote.fetchedAt === 'string' && Number.isFinite(Date.parse(quote.fetchedAt))) {
    expense.exchangeQuote = { source: quote.source, from: currency, to: project.currency, rate: exchangeRate,
      fetchedAt: quote.fetchedAt, publishedLabel: typeof quote.publishedLabel === 'string' ? quote.publishedLabel.slice(0, 100) : undefined };
  }
  (project.expenses ||= []).unshift(expense);
  return { expense, replay: false };
}

export function rememberProjectExpense(state, expense) {
  const key = expense.name.toLocaleLowerCase('th-TH').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const merchant = key ? { key, value: { label: expense.name, path: expense.categoryPath, tags: expense.tags, updatedAt: expense.createdAt } } : null;
  const tagLibrary = state.tagLibrary ||= [];
  const known = new Set(tagLibrary.map(tag => tag.toLocaleLowerCase('th-TH')));
  const addedTags = expense.tags.filter(tag => {
    const normalized = tag.toLocaleLowerCase('th-TH');
    if (known.has(normalized)) return false;
    known.add(normalized);
    return true;
  });
  if (addedTags.length) {
    tagLibrary.push(...addedTags);
    tagLibrary.sort((a, b) => a.localeCompare(b, 'th'));
  }
  if (merchant) (state.merchantCategoryMemory ||= {})[key] = merchant.value;
  return { merchant, addedTags };
}
