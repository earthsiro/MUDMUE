import { ANALYSIS_SAMPLE_RATE, JimAnalysis } from "../../helpers/jimAnalysis";
import type { JimWorkerInput } from "./analysis.worker";
import { loadCachedAnalysis, saveCachedAnalysis } from "../../services/jimAnalysisCache";

/**
 * เสียงของ MUDMUE Jim — AudioContext ตัวเดียวทั้งแอป + cache ผลวิเคราะห์
 *
 * เล่นเพลงด้วย AudioBufferSourceNode (ไม่ใช่ <audio>) เพราะเวลาของ AudioContext
 * แม่นระดับ sample — เวลาโน้ตกับเพลงตรงกันโดยไม่ต้องไล่ชดเชยเอง
 */

let sharedContext: AudioContext | null = null;

export const getJimAudioContext = (): AudioContext => {
    if (!sharedContext || sharedContext.state === "closed") {
        sharedContext = new AudioContext({ latencyHint: "interactive" });
    }
    return sharedContext;
};

/* ------------------------------------------------------------------ */
/* ไฟล์ในเครื่องที่เลือกไว้ (ส่งข้ามหน้าโดยไม่ต้องใส่ใน URL)               */
/* ------------------------------------------------------------------ */

let pendingLocalFile: File | null = null;

export const setJimLocalFile = (file: File | null) => {
    pendingLocalFile = file;
};

export const getJimLocalFile = () => pendingLocalFile;

/* ------------------------------------------------------------------ */
/* Cache                                                              */
/* ------------------------------------------------------------------ */

/** ผลวิเคราะห์ (~1–2 MB/เพลง) — ในหน่วยความจำสำหรับหน้านี้ + IndexedDB ข้ามการรีเฟรช (jimAnalysisCache) */
const analysisCache = new Map<string, JimAnalysis>();
/** AudioBuffer ใหญ่ (~90MB สำหรับเพลง 4 นาที) เก็บแค่เพลงล่าสุดไว้กดเล่นซ้ำ */
let lastBuffer: { key: string; buffer: AudioBuffer } | null = null;

const runWorker = (input: JimWorkerInput): Promise<JimAnalysis> =>
    new Promise((resolve, reject) => {
        const worker = new Worker(new URL("./analysis.worker.ts", import.meta.url), { type: "module" });
        worker.onmessage = (e: MessageEvent<{ ok: boolean; result?: JimAnalysis; error?: string }>) => {
            worker.terminate();
            if (e.data.ok && e.data.result) resolve(e.data.result);
            else reject(new Error(e.data.error ?? "วิเคราะห์เพลงไม่สำเร็จ"));
        };
        worker.onerror = (e) => {
            worker.terminate();
            reject(new Error(e.message || "วิเคราะห์เพลงไม่สำเร็จ"));
        };
        const transfer = [input.samples, input.drums, input.vocals].flatMap((a) => (a ? [a.buffer] : []));
        worker.postMessage(input, transfer);
    });

/** ย่อเป็น mono 22050 Hz ด้วย OfflineAudioContext (เร็ว ทำโดยเบราว์เซอร์) */
const toAnalysisSamples = async (buffer: AudioBuffer): Promise<Float32Array> => {
    const length = Math.ceil(buffer.duration * ANALYSIS_SAMPLE_RATE);
    const offline = new OfflineAudioContext(1, length, ANALYSIS_SAMPLE_RATE);
    const src = offline.createBufferSource();
    src.buffer = buffer;
    src.connect(offline.destination);
    src.start();
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0).slice();
};

export type JimLoadStage = "download" | "decode" | "stems" | "analyze";

/** แทร็กแยกที่ beat-server ทำไว้ให้ */
export type JimStemName = "drums" | "vocals";

/** โหลดแทร็กแยกทั้งสองแทร็ก — แทร็กไหนพังก็ข้ามทั้งชุด (กลับไปใช้เพลงผสมอย่างเดียว) */
const loadStems = async (
    fetchStem: (name: JimStemName) => Promise<ArrayBuffer>
): Promise<{ drums: Float32Array; vocals: Float32Array } | null> => {
    try {
        const ctx = getJimAudioContext();
        const [drums, vocals] = await Promise.all(
            (["drums", "vocals"] as const).map(async (name) =>
                toAnalysisSamples(await ctx.decodeAudioData(await fetchStem(name)))
            )
        );
        return { drums, vocals };
    } catch (err) {
        console.warn("[jim] โหลดแทร็กแยกไม่สำเร็จ ใช้เพลงผสมอย่างเดียว", err);
        return null;
    }
};

export const loadJimTrack = async (
    key: string,
    fetchBytes: () => Promise<ArrayBuffer>,
    onStage: (stage: JimLoadStage) => void,
    fetchStem?: (name: JimStemName) => Promise<ArrayBuffer>
): Promise<{ buffer: AudioBuffer; analysis: JimAnalysis }> => {
    let buffer: AudioBuffer;
    if (lastBuffer?.key === key) {
        buffer = lastBuffer.buffer;
    } else {
        lastBuffer = null;
        onStage("download");
        const bytes = await fetchBytes();
        onStage("decode");
        buffer = await getJimAudioContext().decodeAudioData(bytes);
        lastBuffer = { key, buffer };
    }

    // แยก cache ตามว่ามีแทร็กแยกไหม — แยกเสียงเสร็จทีหลังจะได้วิเคราะห์ใหม่ ไม่ใช้ผลเก่า
    const cacheKey = fetchStem ? `${key}#stems` : key;
    let analysis = analysisCache.get(cacheKey) ?? (await loadCachedAnalysis(key, Boolean(fetchStem))) ?? undefined;
    if (analysis) analysisCache.set(cacheKey, analysis);
    if (!analysis) {
        let stems: { drums: Float32Array; vocals: Float32Array } | null = null;
        if (fetchStem) {
            onStage("stems");
            stems = await loadStems(fetchStem);
        }
        onStage("analyze");
        analysis = await runWorker({
            samples: await toAnalysisSamples(buffer),
            sampleRate: ANALYSIS_SAMPLE_RATE,
            ...(stems ?? {}),
        });
        analysisCache.set(cacheKey, analysis);
        // เก็บถ้าได้แบบที่ขอจริง (แทร็กแยกโหลดไม่สำเร็จ = ผลไม่มีแทร็กแยก ไม่เก็บไว้ใต้ key ของแบบมีแทร็กแยก)
        if (!fetchStem || stems) void saveCachedAnalysis(key, Boolean(fetchStem), analysis);
    }
    return { buffer, analysis };
};
