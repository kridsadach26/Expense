export const expenseReimbursements = expense => Array.isArray(expense?.reimbursements) ? expense.reimbursements : [];
export const reimbursementTotal = expense => expenseReimbursements(expense).reduce((sum, record) => sum + record.cents, 0) / 100;
const expenseValue = expense => Number(expense.baseAmount ?? Number(expense.amount) * Number(expense.exchangeRate || 1));
const contributionValue = entry => Number(entry.amount) * Number(entry.exchangeRate || 1);

export function reimbursementLimit(project, expense) {
  const members = project.members || [];
  const plan = project.travelPlan || {};
  const holder = members.find(member => member.id === plan.fundHolderId) ||
    members.find(member => member.id === project.owner || member.name === project.owner) ||
    members.find(member => member.active !== false);
  if (!holder || !members.some(member => member.id === expense.payerId) || expense.fundSource === 'central') return null;

  let balance = 0;
  let custody = 0;
  for (const entry of plan.fundContributions || []) {
    const value = contributionValue(entry);
    balance += value;
    if ((entry.receivedById || holder.id) === holder.id) custody += value;
  }
  for (const item of project.expenses || []) {
    if (item.fundSource === 'central') {
      const value = expenseValue(item);
      balance -= value;
      if ((item.payerId || holder.id) === holder.id) custody -= value;
    }
    for (const record of expenseReimbursements(item)) {
      balance -= record.cents / 100;
      if (record.holderId === holder.id) custody -= record.cents / 100;
    }
  }
  const outstanding = Math.max(0, Math.round(expenseValue(expense) * 100) - Math.round(reimbursementTotal(expense) * 100));
  // Round down available cash so conversion fractions cannot fund an extra cent.
  const available = Math.max(0, Math.floor(Math.min(balance, custody) * 100 + 0.000001));
  const maxCents = Math.min(outstanding, available);
  return Number.isSafeInteger(maxCents) ? { holderId: holder.id, outstanding, available, maxCents } : null;
}
