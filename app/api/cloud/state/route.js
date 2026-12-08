import { createProjectExpense, rememberProjectExpense } from '@/lib/project-expense-create.mjs';
import { recordTripReimbursement } from '@/lib/project-reimbursement-edit.mjs';
import { expenseReimbursements } from '@/public/assets/trip-reimbursements.mjs';
import { applyExpenseChange } from '@/lib/project-expense-edits.mjs';
import { collectionEditsPreservePayments } from '@/public/assets/trip-collections.mjs';
import { isDeepStrictEqual } from 'node:util';
import { NextResponse } from 'next/server';
import { requireAppProfile } from '@/lib/supabase/server-auth';
import { createAdminSupabase } from '@/lib/supabase/server-admin';

export const dynamic = 'force-dynamic';

async function householdContext(auth) {
  if (!auth.profile?.profile_id) throw new Error('ไม่พบโปรไฟล์ที่กำลังใช้งาน');
  const admin = createAdminSupabase();
  const { data: profile, error } = await admin
    .from('profiles')
    .select('id, household_id, display_name')
    .eq('id', auth.profile.profile_id)
    .single();
  if (error || !profile) throw error || new Error('ไม่พบข้อมูลครัวเรือน');
  return { admin, profile };
}

export async function GET(request) {
  try {
    const auth = await requireAppProfile();
    if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });
    const { admin, profile } = await householdContext(auth);
    const knownVersion = new URL(request.url).searchParams.get('version');
    if (knownVersion !== null) {
      const { data: current, error: versionError } = await admin.from('household_app_state')
        .select('version').eq('household_id', profile.household_id).maybeSingle();
      if (versionError) throw versionError;
      if (current && String(current.version) === knownVersion) return NextResponse.json({ exists: true, unchanged: true });
    }
    const { data, error } = await admin
      .from('household_app_state')
      .select('state, version, updated_at, updated_by_profile_id')
      .eq('household_id', profile.household_id)
      .maybeSingle();
    if (error) throw error;
    return NextResponse.json({
      exists: Boolean(data),
      state: data?.state || {},
      version: Number(data?.version || 0),
      updatedAt: data?.updated_at || null,
      activeProfile: { id: profile.id, name: profile.display_name },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error.message || 'โหลดข้อมูล Cloud ไม่สำเร็จ' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const auth = await requireAppProfile();
    if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });
    const body = await request.json();
    const state = body?.state;
    if (!state || typeof state !== 'object' || Array.isArray(state)) {
      return NextResponse.json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' }, { status: 400 });
    }
    const serialized = JSON.stringify(state);
    if (Buffer.byteLength(serialized, 'utf8') > 8 * 1024 * 1024) {
      return NextResponse.json({ error: 'ข้อมูลมีขนาดใหญ่เกินไป กรุณาลบรูปแบบ Base64 หรือย้ายไฟล์แนบไป Storage' }, { status: 413 });
    }
    const { admin, profile } = await householdContext(auth);
    if (!Number.isSafeInteger(body.version) || body.version < 0) {
      return NextResponse.json({ error: 'กรุณาโหลดข้อมูล Cloud ล่าสุดก่อนบันทึก' }, { status: 409 });
    }
    if (body.version > 0) {
      const { data: current, error: readError } = await admin.from('household_app_state')
        .select('state,version').eq('household_id', profile.household_id).maybeSingle();
      if (readError) throw readError;
      if (Number(current?.version) !== body.version) {
        return NextResponse.json({ error: 'Cloud มีข้อมูลใหม่ กรุณาสำรองรายการที่ยังไม่ได้บันทึกและโหลดใหม่' }, { status: 409 });
      }
      const incoming = new Map((Array.isArray(state.projects) ? state.projects : []).map(project => [project?.id, project]));
      for (const project of current.state?.projects || []) {
        const next = incoming.get(project.id);
        if (next && !collectionEditsPreservePayments(project, next.fundCollections || [])) {
          return NextResponse.json({ error: 'รอบหรือสมาชิกที่มีการชำระแล้วหรือรอตรวจไม่สามารถแก้ยอดหรือลบได้' }, { status: 409 });
        }
        if (next) {
          const reimbursedExpenses = trip => (trip.expenses || [])
            .filter(expense => expenseReimbursements(expense).length)
            .map(({ id, payerId, fundSource, amount, baseAmount, exchangeRate, currency, reimbursements }) =>
              ({ id, payerId, fundSource, amount, baseAmount, exchangeRate, currency, reimbursements }))
            .sort((a, b) => a.id.localeCompare(b.id));
          const records = reimbursedExpenses(project);
          const members = new Set((next.members || []).map(member => member.id));
          if (!isDeepStrictEqual(records, reimbursedExpenses(next)) ||
              records.some(expense => !members.has(expense.payerId) ||
                expense.reimbursements.some(record => !members.has(record.holderId)))) {
            return NextResponse.json({ error: 'รายการที่คืนจากกองกลางแล้วต้องเก็บยอด ผู้จ่าย และประวัติการคืนไว้' }, { status: 409 });
          }
        }
        if (project.owner === profile.display_name) continue;
        const protectedFields = item => ({
          pending: item?.pending || [],
          supplies: item?.supplySuggestions || [],
          collections: item?.fundCollections || [],
          confirmedCollections: (item?.travelPlan?.fundContributions || []).filter(row => row.collectionRequestId),
          itinerary: item?.sharedItinerary || null,
          shareVersion: item?.shareVersion || '',
          guestExpenses: (item?.expenses || []).filter(row => row.guestRequestId),
          guestSettlements: (item?.settlements || []).filter(row => row.guestRequestId)
        });
        if ((next && next.owner !== project.owner) ||
            !isDeepStrictEqual(protectedFields(project), protectedFields(next))) {
          return NextResponse.json({ error: 'เฉพาะเจ้าของโปรเจกต์เท่านั้นที่ตรวจรายการหรือจัดการลิงก์ได้' }, { status: 403 });
        }
      }
    }
    const table = admin.from('household_app_state');
    const changes = { state, updated_by_profile_id: profile.id };
    const operation = body.version === 0
      ? table.insert({ ...changes, household_id: profile.household_id })
      : table.update(changes).eq('household_id', profile.household_id).eq('version', body.version);
    const { data, error } = await operation.select('version, updated_at').maybeSingle();
    if (error?.code === '23505' || (!error && !data)) {
      return NextResponse.json({ error: 'Cloud มีข้อมูลใหม่ กรุณาสำรองรายการที่ยังไม่ได้บันทึกและโหลดใหม่' }, { status: 409 });
    }
    if (error) throw error;
    return NextResponse.json({ ok: true, version: Number(data.version), updatedAt: data.updated_at });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error.message || 'บันทึกข้อมูล Cloud ไม่สำเร็จ' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireAppProfile();
    if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });
    const body = await request.json();
    const { admin, profile } = await householdContext(auth);
    const table = admin.from('household_app_state');
    const key = profile.household_id;
    const { data: current, error: readError } = await table.select('state,version')
      .eq('household_id', key).maybeSingle();
    if (readError) throw readError;
    if (!current || Number(current.version) !== body.version) {
      return NextResponse.json({ error: 'ข้อมูลมีการเปลี่ยนแปลง โหลดรายการล่าสุดแล้วลองอีกครั้ง' }, { status: 409 });
    }
    const project = current.state.projects?.find(item => item.id === body.projectId);
    if (!project || project.status !== 'active' || (body.action !== 'create-expense' && project.owner !== profile.display_name)) {
      return NextResponse.json({ error: 'เจ้าของทริปที่กำลังดำเนินการเท่านั้นที่แก้รายการได้' }, { status: 403 });
    }
    let change;
    if (body.action === 'create-expense') {
      const result = createProjectExpense(project, body.expense, profile.display_name);
      if (!result) return NextResponse.json({ error: 'ตรวจคนจ่าย คนหาร แหล่งเงิน และรูปหลักฐาน แล้วลองอีกครั้ง' }, { status: 400 });
      change = { expense: result.expense };
      if (result.replay) return NextResponse.json({ ...change, version: Number(current.version) });
      Object.assign(change, rememberProjectExpense(current.state, result.expense));
    } else if (body.action === 'reimburse-expense') {
      const result = recordTripReimbursement(project, body);
      if (result.error) return NextResponse.json({ error: result.error }, { status: result.status });
      change = result.data;
      if (result.replay) return NextResponse.json({ ...change, version: Number(current.version) });
    } else {
      change = applyExpenseChange(project, body.action, body);
    }
    if (!change) return NextResponse.json({ error: 'ตรวจรายชื่อคนหารและยอดแบ่ง แล้วลองใหม่' }, { status: 400 });
    if (Buffer.byteLength(JSON.stringify(current.state)) > 8 * 1024 * 1024) {
      return NextResponse.json({ error: 'พื้นที่ข้อมูลเต็ม กรุณาลดขนาดรูปแนบหรือจัดการไฟล์เก่า' }, { status: 413 });
    }
    const { data: saved, error } = await table.update({ state: current.state, updated_by_profile_id: profile.id })
      .eq('household_id', key).eq('version', current.version).select('version').maybeSingle();
    if (error) throw error;
    if (!saved) return NextResponse.json({ error: 'ข้อมูลมีการเปลี่ยนแปลง โหลดรายการล่าสุดแล้วลองอีกครั้ง' }, { status: 409 });
    return NextResponse.json({ ...change, version: Number(saved.version) });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'บันทึกรายการไม่สำเร็จ กรุณาลองใหม่' }, { status: 500 });
  }
}
