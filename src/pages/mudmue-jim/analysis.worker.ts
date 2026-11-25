import { JimAnalysis, analyzeAudio, analyzeStem } from "../../helpers/jimAnalysis";

/**
 * วิเคราะห์เพลงนอก main thread — เพลง 4 นาทีใช้ราว 1–3 วินาที ถ้าทำบนหน้าเว็บจะค้าง
 * ถ้ามีแทร็กแยก (กลอง/เสียงร้อง) จาก beat-server ก็วิเคราะห์ด้วย — ใช้เวลาเพิ่มราวเท่าตัว
 */

export interface JimWorkerInput {
    samples: Float32Array;
    sampleRate: number;
    drums?: Float32Array;
    vocals?: Float32Array;
}

interface WorkerScope {
    onmessage: ((e: MessageEvent<JimWorkerInput>) => void) | null;
    postMessage: (message: unknown, transfer: Transferable[]) => void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = (e) => {
    try {
        const { samples, sampleRate, drums, vocals } = e.data;
        const result: JimAnalysis = analyzeAudio(samples, sampleRate);
        if (drums) result.drums = analyzeStem(drums, sampleRate, "drums");
        if (vocals) result.vocals = analyzeStem(vocals, sampleRate, "vocals");

        const transfer: Transferable[] = [
            result.onset.buffer,
            result.low.buffer,
            result.mid.buffer,
            result.high.buffer,
            result.rms.buffer,
        ];
        for (const stem of [result.drums, result.vocals]) {
            if (!stem) continue;
            transfer.push(stem.onset.buffer, stem.rms.buffer);
            if (stem.chroma) transfer.push(stem.chroma.buffer);
            if (stem.body) transfer.push(stem.body.buffer);
        }
        scope.postMessage({ ok: true, result }, transfer);
    } catch (err) {
        scope.postMessage({ ok: false, error: err instanceof Error ? err.message : String(err) }, []);
    }
};
