const categories = new Set(['buy', 'ingredient', 'bring']);
const states = new Set(['proposed', 'accepted', 'ready', 'declined']);

export function readSupplySuggestion(body, members) {
  const clean = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
  const name = clean(body.name, 120);
  if (typeof body.id !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(body.id) ||
      !name || !categories.has(body.category) || !members.some(member => member.id === body.memberId)) return null;
  return {
    id: body.id, name, category: body.category, memberId: body.memberId,
    quantity: clean(body.quantity, 60), note: clean(body.note, 500),
    status: 'proposed', createdAt: new Date().toISOString()
  };
}

export function shareSupplySuggestions(project) {
  const names = new Map((project.members || []).map(member => [member.id, member.name]));
  return (project.supplySuggestions || []).filter(item => categories.has(item.category)).map(item => ({
    id: item.id, name: item.name, category: item.category, quantity: item.quantity, note: item.note,
    proposedBy: names.get(item.memberId) || 'สมาชิกเดิม',
    status: states.has(item.status) ? item.status : 'proposed'
  }));
}
