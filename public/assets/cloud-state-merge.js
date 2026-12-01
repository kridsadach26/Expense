(function () {
  const absent = Symbol('absent');
  const equal = (a, b) => a === b || (a !== absent && b !== absent && JSON.stringify(a) === JSON.stringify(b));
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const index = items => new Map(items.map(item => [item?.id, item]));

  function merge(base, local, remote, path) {
    if (equal(local, base)) return remote;
    if (equal(remote, base) || equal(local, remote)) return local;
    // Older trips have no checklist until the first suggestion arrives.
    if (path.length === 3 && path[0] === 'projects' && path[2] === 'supplySuggestions' && base === absent) base = [];
    if (Array.isArray(base) && Array.isArray(local) && Array.isArray(remote)) {
      const indexes = [base, local, remote].map(index);
      if (indexes.some((map, i) => map.size !== [base, local, remote][i].length ||
          [...map.keys()].some(id => typeof id !== 'string' || !id))) throw new Error('รายการชนกัน');
      const [saved, here, cloud] = indexes;
      const keys = new Set([...local.filter(item => !saved.has(item.id)).map(item => item.id), ...cloud.keys(), ...here.keys()]);
      return [...keys].map(id => merge(saved.get(id) ?? absent, here.get(id) ?? absent,
        cloud.get(id) ?? absent, [...path, id])).filter(item => item !== absent);
    }

    // Permit independent changes to trip sections. Individual ledger records stay atomic.
    const trip = path.length === 2 && path[0] === 'projects';
    const plan = path.length === 3 && path[0] === 'projects' && path[2] === 'travelPlan';
    if ((!path.length || trip || plan) && object(base) && object(local) && object(remote)) {
      if (trip && Array.isArray(base.pending)) {
        const localPending = index(local.pending || []);
        const remotePending = index(remote.pending || []);
        if (base.pending.some(item => !localPending.has(item.id) && !remotePending.has(item.id))) {
          throw new Error('รายการตรวจสอบชนกัน');
        }
      }
      const own = (value, key) => Object.hasOwn(value, key) ? value[key] : absent;
      const keys = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
      const merged = Object.fromEntries([...keys].map(key => [key, merge(own(base, key), own(local, key),
        own(remote, key), [...path, key])]).filter(([, item]) => item !== absent));
      if (trip) {
        const members = index(merged.members || []);
        const removedMember = (base.members || []).some(member => !members.has(member.id));
        if (removedMember && !equal(local.members, remote.members)) {
          const referenceKeys = ['expenses', 'pending', 'settlements', 'travelPlan', 'fundCollections', 'paymentPairs', 'supplySuggestions'];
          const changedTogether = referenceKeys.some(key => !equal(base[key], merged[key]));
          if (changedTogether) throw new Error('รายชื่อสมาชิกและรายการทริปเปลี่ยนพร้อมกัน');
        }
      }
      return merged;
    }
    throw new Error('ข้อมูลเดียวกันถูกแก้จากอีกเครื่อง');
  }

  function mergeCloudChanges(base, local, remote) {
    return merge(base, local, remote, []);
  }

  window.mergeCloudChanges = mergeCloudChanges;
})();
