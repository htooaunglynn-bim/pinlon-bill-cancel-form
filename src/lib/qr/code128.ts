import { parsePosScanQr } from './scan.ts';

export type Code128Detector = {
    detect(source: HTMLVideoElement | HTMLImageElement): Promise<{ rawValue: string }[]>;
};

type BarcodeDetectorConstructor = {
    new (options: { formats: ['code_128'] }): Code128Detector;
    getSupportedFormats(): Promise<string[]>;
};

export async function loadCode128Detector(
    Detector = (globalThis as typeof globalThis & { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector,
): Promise<Code128Detector | null> {
    try {
        if (Detector && (await Detector.getSupportedFormats()).includes('code_128')) {
            return new Detector({ formats: ['code_128'] });
        }
    } catch {
        // QR scanning still works when native barcode detection is unavailable.
    }
    return null;
}

export async function readPosBarcode(detector: Code128Detector, source: HTMLVideoElement | HTMLImageElement) {
    const codes = await detector.detect(source);
    return codes.find(({ rawValue }) => parsePosScanQr(rawValue))?.rawValue ?? null;
}
