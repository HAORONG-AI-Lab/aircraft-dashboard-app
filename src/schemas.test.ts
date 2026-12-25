import { describe, expect, it } from 'vite-plus/test';
import { WsEventSchema } from './schemas';

describe('WsEventSchema (uci_ack)', () => {
  it('accepts valid uci_ack success and failure events', () => {
    const okEvt = WsEventSchema.safeParse({
      type: 'uci_ack',
      data: { req_id: 'abc-123', pkg: 'lights', ok: true, error: null, version: 4 },
    });
    expect(okEvt.success).toBe(true);

    const errEvt = WsEventSchema.safeParse({
      type: 'uci_ack',
      data: { req_id: 'abc-124', pkg: 'wireless', ok: false, error: 'permission denied', version: null },
    });
    expect(errEvt.success).toBe(true);
  });

  it('rejects uci_ack missing required req_id', () => {
    const badEvt = WsEventSchema.safeParse({
      type: 'uci_ack',
      data: { pkg: 'lights', ok: true, error: null, version: 1 },
    });
    expect(badEvt.success).toBe(false);
  });
});
