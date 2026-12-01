import { expenseReimbursements, reimbursementLimit } from '../public/assets/trip-reimbursements.mjs';

export function recordTripReimbursement(project, body) {
  const expense = project.expenses?.find(item => item.id === body.id);
  if (!(project.travelPlan || project.type === 'international_trip') || !expense || expense.fundSource === 'central') return { error: 'รายการนี้ไม่ใช่ค่าใช้จ่ายที่สมาชิกสำรองจ่าย', status: 400 };
  const { requestId, cents, date, image } = body;
  if (typeof requestId !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(requestId) ||
      !Number.isSafeInteger(cents) || cents < 1 || typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date ||
      typeof image !== 'string' || image.length > 250000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    return { error: 'กรุณาตรวจยอด วันที่ และแนบรูปสลิปก่อนบันทึก', status: 400 };
  }

  const records = expenseReimbursements(expense);
  const prior = records.find(record => record.id === requestId);
  if (prior) {
    return prior.cents === cents && prior.date === date && prior.image === image
      ? { data: { reimbursement: prior }, replay: true }
      : { error: 'ข้อมูลการส่งซ้ำต่างจากรายการเดิม กรุณาเปิดรายละเอียดอีกครั้ง', status: 409 };
  }

  const limit = reimbursementLimit(project, expense);
  if (!limit || limit.holderId !== body.holderId || cents > limit.maxCents) {
    return { error: 'ยอดคืนเกินยอดที่เหลือหรือเงินที่ผู้ถือกองกลางมี กรุณาตรวจข้อมูลล่าสุด', status: 409 };
  }
  const reimbursement = { id: requestId, cents, date, image, holderId: limit.holderId };
  expense.reimbursements = [...records, reimbursement];
  return { data: { reimbursement } };
}
