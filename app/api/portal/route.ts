import { drawPayslip } from '../../../lib/payslip';
import { documentHeader } from '../../../lib/document-header';
import { isPortalOrigin } from '../../../lib/origin.mjs';
import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient, Employee } from '@prisma/client';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { limits, days, reviewer } from '../../../lib/rules.mjs';
const globalDb = globalThis as unknown as { portalDb?: PrismaClient };
const db = globalDb.portalDb ??= new PrismaClient();
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const key = async () => new TextEncoder().encode((await db.secret.findUniqueOrThrow({ where: { id: 'jwt' } })).value);
async function session(req: NextRequest) {
    try {
        const auth = req.headers.get('authorization');
        const bearer = auth?.startsWith('Bearer ') ? auth.slice(7).trim() : '';
        const token = bearer || req.cookies.get('portal')?.value || '';
        const { payload } = await jwtVerify(token, await key(), { algorithms: ['HS256'] });
        const u = await db.employee.findUnique({ where: { id: String(payload.sub) } });
        return u && u.version === payload.v ? u : null;
    } catch { return null; }
}
async function login(u: Employee, req: NextRequest) {
    const token = await new SignJWT({ v: u.version }).setProtectedHeader({ alg: 'HS256' }).setSubject(u.id).setExpirationTime('8h').sign(await key());
    const res = json({ ok: true, token });
    res.cookies.set('portal', token, { httpOnly: true, secure: req.nextUrl.protocol === 'https:', sameSite: 'strict', path: '/', maxAge: 28800 });
    return res;
}
const safe = { id: true, name: true, email: true, department: true, manager: true, title: true, role: true };
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
const audit = (owner: string, title: string) => db.entry.create({ data: { owner, kind: 'Audit', title, start: today(), end: '', status: 'Recorded', body: '{}' } });
export async function GET(req: NextRequest) {
    const u = await session(req); if (!u) return json({ login: true }, 401); if (u.mustChange) return json({ change: true });
    const directory = await db.employee.findMany({ select: safe });
    const reports = directory.filter(x => x.manager === u.id).map(x => x.id);
    const own = await db.entry.findMany({ where: { OR: [{ owner: u.id }, { owner: 'ALL' }], kind: { not: 'Audit' } }, orderBy: { created: 'desc' } });
    const team = await db.entry.findMany({ where: { owner: u.role === 'HR_ADMIN' ? undefined : { in: u.role === 'MANAGER' ? reports : [] }, kind: { in: ['Leave', 'Regularization', 'WFH', ...(u.role === 'HR_ADMIN' ? ['Profile change', 'Reimbursement', 'Ticket'] : []), 'Attendance'] } }, orderBy: { created: 'desc' } });
    const peerIds = directory.filter(e => e.manager === u.manager && e.id !== u.id).map(e => e.id);
    const away = await db.entry.findMany({ where: { owner: { in: peerIds }, kind: 'Leave', status: 'Approved' }, select: { id: true, owner: true, start: true, end: true } });
    const doc = req.nextUrl.searchParams.get('pdf');
    if (doc) {
        const slip = own.find(x => x.id === doc && x.kind === 'Payroll');
        if (!slip && !['verification', 'policy', 'form', 'offer', 'idproof', 'form16', 'certificate'].includes(doc)) return json({ error: 'Document unavailable' }, 404);
        if (doc === 'certificate' && !own.some(x => x.kind === 'Learning' && x.status === 'Completed')) return json({ error: 'Complete an assigned course first' }, 403);
        const pdf = await PDFDocument.create(), p = pdf.addPage(), font = await pdf.embedFont(StandardFonts.Helvetica);
        await documentHeader(pdf, p);
        let lines = [doc === 'verification' ? 'Employment verification' : doc === 'offer' ? 'offer letter' : doc === 'idproof' ? 'Employee identification summary' : doc === 'form16' ? 'Form 16 learning worksheet' : doc === 'form' ? 'Reimbursement claim form' : doc === 'certificate' ? 'Course completion certificate' : doc === 'policy' ? 'Leave policy' : 'Monthly payslip', u.name, u.id, u.title];
        if (slip) await drawPayslip(pdf, p, u, slip);
        else lines.push(...(doc === 'policy' ? ['Apply in Leave. Pending requests reserve your balance.', 'Your manager reviews leave and attendance requests.'] : doc === 'form' ? ['Expense date: __________', 'Reason: __________', 'Amount (INR): __________'] : doc === 'verification' ? ['Fictional employment record for the portal learning exercise.', u.department] : ['Illustrative document for this learning project.']));
        if (!slip) lines.forEach((l, i) => p.drawText(l.replace(/[^\x20-\x7E]/g, ' '), { x: 48, y: 740 - i * 30, size: i ? 13 : 22, font })); p.drawText('DEMO - FICTIONAL DATA - NOT AFFILIATED WITH MICRON', { x: 42, y: 55, size: 11, color: rgb(.6, .15, .1) }); await audit(u.id, 'Downloaded ' + lines[0]); return new Response(new Uint8Array(await pdf.save()).buffer, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': slip ? 'attachment; filename="demo-payslip-' + slip.start.slice(0, 7) + '.pdf"' : 'attachment; filename="demo-document.pdf"', 'Cache-Control': 'no-store' } });
    }
    if (req.nextUrl.searchParams.has('sensitive')) await audit(u.id, 'Viewed ' + (req.nextUrl.searchParams.get('sensitive') === 'Payroll' ? 'payroll' : 'profile'));
    const pwdReq = own.find(x => x.kind === 'Password change request' && x.status === 'Pending');
    const passwordUnlockAt = pwdReq ? Number(JSON.parse(pwdReq.body).unlockAt || 0) : null;
    const twoFactorRows = own.filter(x => x.kind === 'TwoFactor' && x.status === 'Active');
    const twoFactor = {
        microsoft: twoFactorRows.some(x => x.title === 'microsoft'),
        google: twoFactorRows.some(x => x.title === 'google'),
    };
    const notifReadRow = own.find(x => x.kind === 'NotificationRead');
    const notificationsReadAt = notifReadRow ? Number(JSON.parse(notifReadRow.body).readAt || 0) : 0;
    return json({ me: { ...directory.find(e => e.id === u.id), details: JSON.parse(u.details) }, directory, own: own.filter(x => !['TwoFactor', 'NotificationRead', 'Password change request'].includes(x.kind)), team, away, limits, today: today(), audit: u.role === 'HR_ADMIN' ? await db.entry.findMany({ where: { kind: 'Audit' }, orderBy: { created: 'desc' }, take: 100 }) : [], passwordUnlockAt, twoFactor, notificationsReadAt });
}
const schema = z.object({ action: z.string(), email: z.string().max(254).optional(), password: z.string().max(72).optional(), kind: z.string().max(36).default(''), title: z.string().trim().max(150).default(''), status: z.string().max(24).default(''), start: z.string().max(10).default(''), end: z.string().max(10).default(''), note: z.string().trim().max(1200).default(''), id: z.string().max(100).default(''), half: z.boolean().default(false), file: z.string().max(350000).default(''), amount: z.number().finite().min(0).max(10000000).default(0) });
export async function POST(req: NextRequest) {
    try {
    if (!isPortalOrigin(req)) return json({ error: 'Invalid request origin' }, 403);
    if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return json({ error: 'Expected JSON' }, 415);
    const parsed = schema.safeParse(await req.json().catch(() => null)); if (!parsed.success) return json({ error: 'Check the form fields' }, 400);
    const x = parsed.data, bad = (msg: string) => json({ error: msg }, 400);
    if (x.action === 'login') {
        const email = x.email?.toLowerCase().trim(); if (!z.string().email().safeParse(email).success) return bad('Please enter a valid email address');
        const count = await db.entry.count({ where: { owner: email, kind: 'Login attempt', created: { gte: new Date(Date.now() - 600000) } } }); if (count >= 8) return json({ error: 'Try again in ten minutes' }, 429);
        await db.entry.create({ data: { owner: email!, kind: 'Login attempt', title: 'Login', start: today(), end: '', status: 'Recorded', body: '{}' } });
        const u = await db.employee.findUnique({ where: { email } }); if (!u) return bad('This email address is not registered'); if (!await bcrypt.compare(x.password || '', u.password)) return bad('Incorrect password'); return login(u, req);
    }
    const u = await session(req); if (!u) return json({ error: 'Sign in again' }, 401);
    if (x.action === 'logout') { await db.employee.update({ where: { id: u.id }, data: { version: { increment: 1 } } }); const res = json({ ok: true }); res.cookies.delete('portal'); return res; }
    if (x.action === 'password_request') {
        const existing = await db.entry.findFirst({ where: { owner: u.id, kind: 'Password change request', status: 'Pending' } });
        if (!existing) {
            const unlockAt = Date.now() + 12 * 60 * 60 * 1000;
            await db.entry.create({ data: { owner: u.id, kind: 'Password change request', title: '12-hour security timer', start: today(), end: '', status: 'Pending', body: JSON.stringify({ unlockAt }) } });
            await audit(u.id, 'Requested password change (12h timer)');
        }
        return json({ ok: true });
    }
    if (x.action === 'password') {
        if (!x.password || x.password.length < 12 || await bcrypt.compare(x.password, u.password)) return bad('Choose a new password of at least 12 characters');
        if (!u.mustChange) {
            const reqRow = await db.entry.findFirst({ where: { owner: u.id, kind: 'Password change request', status: 'Pending' }, orderBy: { created: 'desc' } });
            const unlockAt = reqRow ? Number(JSON.parse(reqRow.body).unlockAt || 0) : 0;
            if (!reqRow || Date.now() < unlockAt) return bad('Request a password change and wait for the 12-hour security timer to finish');
            await db.entry.updateMany({ where: { owner: u.id, kind: 'Password change request', status: 'Pending' }, data: { status: 'Completed' } });
        }
        return login(await db.employee.update({ where: { id: u.id }, data: { password: await bcrypt.hash(x.password, 12), mustChange: false, version: { increment: 1 } } }), req);
    }
    if (u.mustChange) return json({ error: 'Change your password first' }, 403);
    try {
        await db.$transaction(async tx => {
            const fail = (msg: string): never => { throw new Error('FORM:' + msg) };
            const rows = await tx.entry.findMany({ where: { owner: u.id } });
            const policy = await tx.entry.findMany({ where: { owner: 'ALL', kind: 'Policy' } });
            const record = async (kind: string, title: string, status: string, body: object = {}, start = today(), end = '') => tx.entry.create({ data: { owner: u.id, kind, title, status, start, end, body: JSON.stringify(body) } });
            if (x.action === 'decision' || x.action === 'cancel') {
                const r = await tx.entry.findUniqueOrThrow({ where: { id: x.id } }), person = await tx.employee.findUniqueOrThrow({ where: { id: r.owner } });
                if (r.status !== 'Pending') fail('Request already processed');
                if (x.action === 'cancel') { if (r.owner !== u.id || r.kind !== 'Leave') fail('Access denied'); }
                else if (!reviewer(u.role, u.id, r.owner, person.manager) || !['Approved', 'Rejected'].includes(x.title) || !['Leave', 'Regularization', 'WFH', ...(u.role === 'HR_ADMIN' ? ['Profile change', 'Ticket', 'Reimbursement'] : [])].includes(r.kind)) fail('Access denied');
                if (r.kind === 'Profile change' && x.title === 'Approved') { const b = JSON.parse(r.body); await tx.employee.update({ where: { id: r.owner }, data: { details: JSON.stringify({ ...JSON.parse(person.details), [r.title]: b.note }) } }); }
                const prevBody = JSON.parse(r.body || '{}');
                const nextBody = x.note ? { ...prevBody, decisionNote: x.note } : prevBody;
                await tx.entry.update({ where: { id: r.id }, data: { status: x.action === 'cancel' ? 'Cancelled' : x.title, body: JSON.stringify(nextBody) } });
            } else if (x.action === 'toggle_2fa') {
                if (!['microsoft', 'google'].includes(x.title)) fail('Invalid authenticator provider');
                const existing = await tx.entry.findFirst({ where: { owner: u.id, kind: 'TwoFactor', title: x.title } });
                if (existing && existing.status === 'Active') {
                    await tx.entry.update({ where: { id: existing.id }, data: { status: 'Disabled' } });
                } else if (existing) {
                    await tx.entry.update({ where: { id: existing.id }, data: { status: 'Active' } });
                } else {
                    await record('TwoFactor', x.title, 'Active', { linkedAt: Date.now() });
                }
            } else if (x.action === 'read_notifications') {
                const existing = await tx.entry.findFirst({ where: { owner: u.id, kind: 'NotificationRead' } });
                const body = JSON.stringify({ readAt: Date.now() });
                if (existing) await tx.entry.update({ where: { id: existing.id }, data: { body } });
                else await record('NotificationRead', 'Notifications', 'Recorded', { readAt: Date.now() });
            } else if (x.action === 'delete_event') {
                const r = await tx.entry.findUniqueOrThrow({ where: { id: x.id } });
                if (r.kind !== 'Calendar') fail('Only calendar events or holidays can be removed');
                if (r.owner !== u.id && !(r.owner === 'ALL' && u.role === 'HR_ADMIN')) fail('Access denied');
                await tx.entry.delete({ where: { id: r.id } });
            } else if (x.action === 'clock') {
                const active = rows.find(r => r.kind === 'Attendance' && r.status === 'Open');
                if (x.title === 'Check out' && active) {
                    await tx.entry.update({ where: { id: active.id }, data: { status: 'Closed', body: JSON.stringify({ ...JSON.parse(active.body), out: new Date().toISOString() }) } });
                } else if (x.title === 'Check in' && !active) {
                    await record('Attendance', 'Shift', 'Open', { in: new Date().toISOString() });
                } else {
                    fail('Shift already open — check out first');
                }
            }
            else if (x.action === 'complete') { const r = rows.find(r => r.id === x.id); if (!r || !['Learning', 'Performance', 'Benefits'].includes(r.kind)) return fail('Record unavailable'); await tx.entry.update({ where: { id: r.id }, data: { status: r.kind === 'Benefits' ? 'Enrolled' : 'Completed', body: JSON.stringify({ ...JSON.parse(r.body), progress: 100 }) } }); }
            else if (x.action === 'admin') { if (u.role !== 'HR_ADMIN') fail('HR access required'); if (x.kind === 'Department') { if (!x.note) fail('Enter a department'); await tx.employee.update({ where: { id: x.id }, data: { department: x.note } }); } else if (x.kind === 'Policy' && Object.hasOwn(limits, x.title)) { await tx.entry.upsert({ where: { id: 'policy-' + x.title }, update: { body: JSON.stringify({ days: x.amount }) }, create: { id: 'policy-' + x.title, owner: 'ALL', kind: 'Policy', title: x.title, start: today(), end: '', status: 'Active', body: JSON.stringify({ days: x.amount }) } }); } else fail('Invalid setting'); }
            else if (x.action === 'create') {
                if (!['Leave', 'Calendar', 'Profile change', 'Regularization', 'WFH', 'Reimbursement', 'Tax declaration', 'Ticket', 'Timesheet', 'Dependent', 'Feedback'].includes(x.kind) || !x.title) fail('Choose a valid request');
                let duration = 0;
                if (['Leave', 'Calendar', 'WFH', 'Regularization', 'Timesheet'].includes(x.kind)) { duration = days(x.start, x.end || x.start, x.half); if (!duration || x.kind === 'Leave' && !x.end) fail('Check the date range'); }
                if (x.kind === 'Leave') { if (!Object.hasOwn(limits, x.title) || !x.note || x.start < today()) fail('Choose a leave type, future dates and a reason'); const active = rows.filter(r => r.kind === 'Leave' && ['Pending', 'Approved'].includes(r.status)); if (active.some(r => r.start <= x.end && r.end >= x.start)) fail('Dates overlap another request'); const limit = policy.find(r => r.title === x.title); if (active.filter(r => r.title === x.title).reduce((s, r) => s + JSON.parse(r.body).days, 0) + duration > (limit ? JSON.parse(limit.body).days : limits[x.title as keyof typeof limits])) fail('Insufficient leave balance'); }
                if (x.kind === 'Profile change' && (!['phone', 'emergency', 'skills', 'education'].includes(x.title) || !x.note)) fail('Choose an editable field and enter its new value');
                if (x.file && !/^data:application\/pdf;base64,JVBER[A-Za-z0-9+/=]*$/.test(x.file)) fail('Upload a PDF up to 250 KB');
                if (x.kind === 'Timesheet' && (x.amount <= 0 || x.amount > 24)) fail('Hours must be between 0 and 24');
                const isHoliday = x.kind === 'Calendar' && x.status === 'Holiday';
                const entryStatus = isHoliday ? 'Holiday' : ['Leave', 'WFH', 'Regularization', 'Reimbursement', 'Profile change', 'Ticket'].includes(x.kind) ? 'Pending' : 'Recorded';
                if (isHoliday && u.role === 'HR_ADMIN') {
                    await tx.entry.create({ data: { owner: 'ALL', kind: 'Calendar', title: x.title, status: 'Holiday', start: x.start || today(), end: x.end || x.start, body: JSON.stringify({ note: x.note, days: duration, amount: 0, file: '' }) } });
                } else {
                    await record(x.kind, x.title, entryStatus, { note: x.note, days: duration, amount: x.amount, file: x.file }, x.start || today(), x.end || x.start);
                }
            } else fail('Unknown action');
            await record('Audit', x.action + ' ' + (x.kind || x.title), 'Recorded');
        }); return json({ ok: true });
    } catch (e) { const m = e instanceof Error ? e.message : ''; return bad(m.startsWith('FORM:') ? m.slice(5) : 'Could not save this change. Refresh and try again.'); }
    } catch {
        return json({ error: 'Server error while processing request' }, 500);
    }
}




