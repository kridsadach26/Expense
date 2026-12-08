export const kbankRatePage = 'https://www.kasikornbank.com/en/rate/pages/foreign-exchange.aspx';

const plain = text => text.replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|#160);/gi, ' ')
  .replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();

export function kbankSellingRates(html) {
  const table = html.match(/<table\b[^>]*\bid=["']table-exchangerate["'][^>]*>[\s\S]*?<\/table>/i);
  if (!table) throw new Error('KBank rate table missing');
  const rateRows = [...table[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
    .map(row => [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell => plain(cell[1])));
  const columns = rateRows.find(cells => cells.some(cell => /TT\s*&\s*DRAFT/i.test(cell)));
  const selling = columns?.findIndex(cell => /TT\s*&\s*DRAFT/i.test(cell)) ?? -1;
  if (selling < 1) throw new Error('KBank transfer selling column missing');
  const rates = new Map([['THB', 1]]);
  for (const cells of rateRows) {
    const currency = cells[0]?.match(/^([A-Z]{3})\b/)?.[1];
    const value = cells[selling]?.replace(/,/g, '');
    if (!currency || currency === 'THB' || !/^\d+(?:\.\d+)?$/.test(value || '')) continue;
    const rate = Number(value);
    if (Number.isFinite(rate) && rate > 0 && !rates.has(currency)) rates.set(currency, rate);
  }
  if (rates.size === 1) throw new Error('KBank rate rows missing');
  const publishedLabel = plain(html.slice(Math.max(0, table.index - 14000), table.index))
    .match(/Date\s+\d{1,2}\s+[A-Za-z]+\s+\d{4}\s+Time\s+\d{1,2}:\d{2}:\d{2}\s+Round\s+\d+/i)?.[0];
  return { rates, publishedLabel };
}
