import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadCode128Detector, readPosBarcode } from '../src/lib/qr/code128.ts';

const token = 'POSSCANpinlonPS0123456789ABCDEF0123456789ABCDEF';

class Detector {
    static async getSupportedFormats() {
        return ['qr_code', 'code_128'];
    }

    constructor(options: { formats: ['code_128'] }) {
        assert.deepEqual(options.formats, ['code_128']);
    }

    async detect() {
        return [{ rawValue: 'UNRELATED' }, { rawValue: token }];
    }
}

test('requests only Code 128 and forwards the exact customer token', async () => {
    const reader = await loadCode128Detector(Detector);
    assert.ok(reader);
    assert.equal(await readPosBarcode(reader, {} as HTMLImageElement), token);
});

test('keeps the QR fallback when the browser lacks Code 128 or cannot initialize detection', async () => {
    class QrOnly extends Detector {
        static async getSupportedFormats() { return ['qr_code']; }
    }

    class Unavailable extends Detector {
        static async getSupportedFormats(): Promise<string[]> { throw new Error('Unavailable'); }
    }

    assert.equal(await loadCode128Detector(QrOnly), null);
    assert.equal(await loadCode128Detector(Unavailable), null);
    assert.equal(await loadCode128Detector(), null);
});

test('ignores an unrelated barcode', async () => {
    const reader = { detect: async () => [{ rawValue: '012345678912' }] };
    assert.equal(await readPosBarcode(reader, {} as HTMLImageElement), null);
});
