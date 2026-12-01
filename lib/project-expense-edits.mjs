export function applyExpenseChange(project, action, body) {
  if (action === 'review-expense') {
    const item = project.pending?.find(entry => entry.id === body.id);
    if (!item || item.kind === 'payment' || item.kind === 'collection') return null;
    if (body.approve) {
      const ids = [...new Set(item.participantIds || [])];
      if (!ids.length || ![...ids,item.payerId].every(id => project.members.some(member => member.id === id))) return null;
      const shares = splitExpenseAmount(item.amount, ids);
      (project.expenses ||= []).unshift({
        id: item.id, guestRequestId: item.id, date: item.date, amount: item.amount,
        currency: project.currency || 'THB', exchangeRate: 1, baseAmount: item.amount,
        name: item.name, payerId: item.payerId, shares, originalShares: shares,
        note: item.note, images: item.images || [], createdBy: item.submitterId,
        createdAt: item.createdAt, source: 'guest'
      });
    }
    project.pending = project.pending.filter(entry => entry !== item);
    return { expense: body.approve ? project.expenses[0] : null };
  }

  if (action !== 'edit-expense-split') return null;
  const expense = project.expenses?.find(entry => entry.id === body.id);
  const ids = Array.isArray(body.members) ? [...new Set(body.members)] : [];
  const prior = new Set((expense?.shares || []).map(share => share.memberId));
  if (!expense || !ids.length || !ids.every(id => project.members.some(member => member.id === id && (member.active !== false || prior.has(id))))) return null;
  const original = Number(expense.amount);
  const base = Number(expense.baseAmount ?? original * Number(expense.exchangeRate || 1));
  if (!Number.isFinite(base) || !Number.isFinite(original) || original <= 0 || base <= 0) return null;
  let originalShares = splitExpenseAmount(original, ids);
  if (body.amounts !== undefined) {
    if (!Array.isArray(body.amounts) || body.amounts.length !== ids.length ||
        body.amounts.some(amount => !Number.isFinite(amount) || amount < 0) ||
        Math.abs(body.amounts.reduce((sum, amount) => sum + amount, 0) - original) > 0.000001) return null;
    originalShares = ids.map((memberId, index) => ({ memberId, amount: body.amounts[index] }));
  }
  let assigned = 0;
  expense.shares = originalShares.map(({ memberId, amount }, index) => {
    const value = index === ids.length - 1 ? base - assigned : amount / original * base;
    assigned += value;
    return { memberId, amount: value };
  });
  expense.originalShares = originalShares;
  return { shares: expense.shares, originalShares };
}

function splitExpenseAmount(total, ids) {
  const each = total / ids.length;
  return ids.map((memberId, index) => ({
    memberId, amount: index === ids.length - 1 ? total - each * index : each
  }));
}
