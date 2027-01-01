/** One hold = at most one punch. Server record decides in/out; success only after the server confirms. */
export type PunchPhase = 'idle' | 'holding' | 'verifying' | 'sending' | 'success' | 'failed' | 'offline';

export interface PunchRecord {
  id?: string;
  _id?: string;
  punchIn?: string;
  punchOut?: string;
}

export const punched = (time?: string) => !!time && time !== '--:--';
export const punchKind = (record?: PunchRecord | null): 'in' | 'out' | 'done' =>
  !punched(record?.punchIn) ? 'in' : !punched(record?.punchOut) ? 'out' : 'done';

export interface PunchDeps {
  isOnline: () => boolean;
  /** Device biometric or screen lock. */
  authenticate: () => Promise<'ok' | 'cancelled' | 'unavailable'>;
  /** Fresh read from the server. */
  fetchToday: () => Promise<PunchRecord | null>;
  punchIn: () => Promise<unknown>;
  punchOut: (id: string) => Promise<unknown>;
  onPhase: (phase: PunchPhase) => void;
}

export type PunchResult =
  | { ok: true; kind: 'in' | 'out'; time: string }
  | { ok: false; reason: 'offline' | 'cancelled' | 'unavailable' | 'done' | 'changed' | 'error'; message?: string };

export async function runPunch(deps: PunchDeps, expected: 'in' | 'out' | 'done'): Promise<PunchResult> {
  const fail = (reason: Extract<PunchResult, { ok: false }>['reason'], message?: string): PunchResult => {
    deps.onPhase(reason === 'offline' ? 'offline' : reason === 'error' ? 'failed' : 'idle');
    return { ok: false, reason, message };
  };
  const succeed = (kind: 'in' | 'out', record: PunchRecord): PunchResult => {
    deps.onPhase('success');
    return { ok: true, kind, time: (kind === 'in' ? record.punchIn : record.punchOut)! };
  };
  const confirmed = (kind: 'in' | 'out', record?: PunchRecord | null) =>
    !!record && punched(kind === 'in' ? record.punchIn : record.punchOut);

  if (!deps.isOnline()) return fail('offline');
  if (expected === 'done') return fail('done');

  deps.onPhase('verifying');
  const auth = await deps.authenticate();
  if (auth !== 'ok') return fail(auth);
  if (!deps.isOnline()) return fail('offline');

  deps.onPhase('sending');
  let before: PunchRecord | null;
  try {
    before = await deps.fetchToday();
  } catch (e: any) {
    return fail('error', e?.message);
  }
  // The screen was stale (punched elsewhere): never turn a punch-in into a punch-out.
  if (punchKind(before) !== expected) return fail('changed');

  let error: any;
  try {
    if (expected === 'in') await deps.punchIn();
    else await deps.punchOut((before!.id || before!._id)!);
  } catch (e) {
    error = e;
  }

  // Re-read even after an error: a timed-out request may still have been saved.
  try {
    const after = await deps.fetchToday();
    if (confirmed(expected, after)) return succeed(expected, after!);
  } catch (e) {
    error = error ?? e;
  }
  return fail('error', error?.response?.data?.message || error?.message);
}
