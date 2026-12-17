import { AnimatePresence, motion } from 'motion/react';
import QrScannerLib from 'qr-scanner';
import { useEffect, useRef, useState } from 'react';
import { loadCode128Detector, readPosBarcode, type Code128Detector } from '@/lib/qr/code128';
import { ClayButton } from './ClayButton';

/** Decodes a QR from an uploaded image file. Returns null when no code is found. */
export async function scanImageFile(file: File): Promise<string | null> {
    try {
        const result = await QrScannerLib.scanImage(file, { returnDetailedScanResult: true });
        return result.data || null;
    } catch {
        return null;
    }
}

type Props = {
    open: boolean;
    allowCode128?: boolean;
    onClose: () => void;
    onResult: (text: string) => void;
};

/** Camera scanner modal. Falls back to an image upload when there is no camera or permission. */
export function QrScannerModal({ open, allowCode128 = false, onClose, onResult }: Props) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const attempt = useRef<{ finish: (text: string) => void; detector: Promise<Code128Detector | null> } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [barcodeUnavailable, setBarcodeUnavailable] = useState(false);
    const title = allowCode128 ? 'Scan customer QR or barcode' : 'Scan QR code';

    useEffect(() => {
        const video = videoRef.current;
        if (!open || !video) return;
        setError(null);
        setBarcodeUnavailable(false);

        let active = true;
        let nextFrame: number | undefined;
        const detector = allowCode128 ? loadCode128Detector() : Promise.resolve(null);
        const finish = (text: string) => {
            if (!active) return;
            active = false;
            scanner.stop();
            onResult(text);
            onClose();
        };

        const scanner = new QrScannerLib(video, (result) => finish(result.data), {
            returnDetailedScanResult: true,
            preferredCamera: 'environment',
            highlightScanRegion: !allowCode128,
        });
        attempt.current = { finish, detector };

        async function scanBarcode(reader: Code128Detector) {
            if (!active || !video) return;
            try {
                if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !video.paused) {
                    const text = await readPosBarcode(reader, video);
                    if (text) {
                        finish(text);
                        return;
                    }
                }
            } catch {
                if (active) setBarcodeUnavailable(true);
                return;
            }
            if (active) nextFrame = window.setTimeout(() => void scanBarcode(reader), 125);
        }

        scanner.start().then(async () => {
            const reader = await detector;
            if (reader) void scanBarcode(reader);
        }).catch(() => {
            if (active) setError('Camera unavailable or permission denied. Upload an image instead.');
        });
        if (allowCode128) {
            void detector.then((reader) => { if (active && !reader) setBarcodeUnavailable(true); });
        }

        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);

        return () => {
            active = false;
            attempt.current = null;
            window.clearTimeout(nextFrame);
            document.removeEventListener('keydown', onKey);
            scanner.destroy();
        };
    }, [open, allowCode128, onClose, onResult]);

    async function onFile(file: File | undefined) {
        const current = attempt.current;
        if (!file || !current) return;

        let text = await scanImageFile(file);
        if (!text) {
            const detector = await current.detector;
            if (detector && attempt.current === current) {
                const url = URL.createObjectURL(file);
                try {
                    const image = new Image();
                    image.src = url;
                    await image.decode();
                    text = await readPosBarcode(detector, image);
                } catch {
                    // A file the browser cannot decode is treated as an unreadable image.
                } finally {
                    URL.revokeObjectURL(url);
                }
            }
        }

        if (attempt.current !== current) return;
        if (text) current.finish(text);
        else setError(allowCode128 ? 'No supported customer code found in that image.' : 'No QR code found in that image.');
    }

    return (
        <AnimatePresence>
            {open ? (
                <motion.div
                    key="scanner"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-clay-ink/45 p-4"
                    onClick={onClose}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={title}
                        onClick={(e) => e.stopPropagation()}
                        className="clay-surface w-full max-w-md rounded-clay bg-card p-5 sm:p-6"
                    >
                        <h2 className="font-display text-xl font-semibold">{title}</h2>
                        <div className="clay-inset mt-4 overflow-hidden rounded-blob bg-clay-ink/90">
                            <video ref={videoRef} className="aspect-square w-full object-contain" muted playsInline />
                        </div>
                        {barcodeUnavailable ? <p role="status" className="mt-3 text-sm text-clay-muted">Code 128 is unavailable in this browser. Scan the QR or enter the POS code in the field.</p> : null}
                        {error ? <p role="alert" className="mt-3 text-sm font-semibold text-pink-deep">{error}</p> : null}
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                            <label className="clay-pressable flex-1 cursor-pointer rounded-blob bg-sun px-4 py-2.5 text-center font-display text-sm font-semibold focus-within:outline-3 focus-within:outline-lav-deep">
                                Upload image
                                <input type="file" accept="image/*" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
                            </label>
                            <ClayButton tone="ghost" compact type="button" onClick={onClose} className="flex-1">Close</ClayButton>
                        </div>
                    </div>
                </motion.div>
            ) : null}
        </AnimatePresence>
    );
}
