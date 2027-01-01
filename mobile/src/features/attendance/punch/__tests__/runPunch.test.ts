import { runPunch, PunchDeps, PunchRecord, PunchPhase } from '../runPunch';

const setup = (over: Partial<PunchDeps> = {}, records: (PunchRecord | null)[] = [null, { id: 'a', punchIn: '09:32', punchOut: '--:--' }]) => {
  const phases: PunchPhase[] = [];
  const fetchToday = jest.fn(async () => (records.length > 1 ? records.shift()! : records[0]));
  const deps: PunchDeps = {
    isOnline: () => true,
    authenticate: jest.fn(async () => 'ok' as const),
    fetchToday,
    punchIn: jest.fn(async () => {}),
    punchOut: jest.fn(async () => {}),
    onPhase: (p) => phases.push(p),
    ...over,
  };
  return { deps, phases };
};

describe('runPunch', () => {
  it('punches in and takes the time from the server', async () => {
    const { deps, phases } = setup();
    expect(await runPunch(deps, 'in')).toEqual({ ok: true, kind: 'in', time: '09:32' });
    expect(phases).toEqual(['verifying', 'sending', 'success']);
  });

  it('punches out with the record id', async () => {
    const open = { id: 'r1', punchIn: '09:32', punchOut: '--:--' };
    const { deps } = setup({}, [open, { ...open, punchOut: '18:31' }]);
    expect(await runPunch(deps, 'out')).toEqual({ ok: true, kind: 'out', time: '18:31' });
    expect(deps.punchOut).toHaveBeenCalledWith('r1');
    expect(deps.punchIn).not.toHaveBeenCalled();
  });

  it('sends nothing when biometric is cancelled', async () => {
    const { deps, phases } = setup({ authenticate: async () => 'cancelled' });
    expect(await runPunch(deps, 'in')).toMatchObject({ ok: false, reason: 'cancelled' });
    expect(deps.punchIn).not.toHaveBeenCalled();
    expect(phases.at(-1)).toBe('idle');
  });

  it('sends nothing without a network', async () => {
    const { deps, phases } = setup({ isOnline: () => false });
    expect(await runPunch(deps, 'in')).toMatchObject({ ok: false, reason: 'offline' });
    expect(deps.authenticate).not.toHaveBeenCalled();
    expect(phases).toEqual(['offline']);
  });

  it('reports an API error when nothing was saved', async () => {
    const { deps } = setup({ punchIn: async () => { throw new Error('boom'); } }, [null]);
    expect(await runPunch(deps, 'in')).toEqual({ ok: false, reason: 'error', message: 'boom' });
  });

  it('treats a timeout as success when the server did save it', async () => {
    const { deps } = setup({ punchIn: async () => { throw new Error('timeout'); } });
    expect(await runPunch(deps, 'in')).toMatchObject({ ok: true, time: '09:32' });
  });

  it('does not punch out when the screen said punch in but the server already has one', async () => {
    const { deps } = setup({}, [{ id: 'a', punchIn: '09:00', punchOut: '--:--' }]);
    expect(await runPunch(deps, 'in')).toMatchObject({ ok: false, reason: 'changed' });
    expect(deps.punchIn).not.toHaveBeenCalled();
    expect(deps.punchOut).not.toHaveBeenCalled();
  });

  it('does nothing when the shift is already complete', async () => {
    const { deps } = setup();
    expect(await runPunch(deps, 'done')).toMatchObject({ ok: false, reason: 'done' });
    expect(deps.authenticate).not.toHaveBeenCalled();
  });
});
