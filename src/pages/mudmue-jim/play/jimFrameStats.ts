/**
 * หน้าจอวัดความลื่น (กด F2 ระหว่างเล่น) — แยกให้ออกว่า "กระตุก" เพราะอะไร
 *
 * - FPS / เฟรมหลุด  : เครื่องวาดไม่ทัน → ต้องลดงานวาด
 * - ก้าวเวลาเพลงแกว่ง : วาดทันแต่ note ขยับไม่เท่ากัน → ปัญหาที่นาฬิกา
 * - นาฬิกาเสียงคลาด  : ค่าที่เบราว์เซอร์รายงานต่างจากค่าที่ใช้ (ถ้ากระโดดบ่อย = ระบบเสียงสะดุด)
 *
 * เก็บสถิติย้อนหลัง 2 วินาที
 */

interface Sample {
    perf: number;
    frameMs: number;
    /** ก้าวของเวลาเพลงในเฟรมนี้ − ก้าวที่ควรเป็น (ตามเวลาจริงที่ผ่านไป) (ms) */
    stepErrMs: number;
    clockErrMs: number;
}

export interface FrameStatsSummary {
    fps: number;
    avgFrameMs: number;
    worstFrameMs: number;
    /** เฟรมที่นานเกิน 1.5 เท่าของปกติ */
    dropped: number;
    /** ก้าวเวลาเพลงต่อเฟรมคลาดสูงสุด (ms) */
    worstStepErrMs: number;
    /** นาฬิกาเสียงคลาดสูงสุด (ms) */
    worstClockErrMs: number;
    dpr: number;
}

const WINDOW_MS = 2000;

/** เฟรมเรตต่ำกว่านี้ note จะเห็นเป็นภาพซ้อน (แต่ละภาพค้างบนจอ 2 รอบรีเฟรช) */
const LOW_FPS = 48;

export const createFrameStats = () => {
    const samples: Sample[] = [];
    let lastPerf = 0;
    let lastSong = 0;
    let firstPerf = 0;
    return {
        show: false,
        /** เล่นมาเกิน 3 วิแล้ว และเฟรมเรต 2 วิล่าสุดต่ำ — ไม่เตือนช่วงแรกที่ยังโหลด/กระตุกตามปกติ */
        lowFps(perf: number): boolean {
            if (firstPerf === 0) firstPerf = perf;
            if (perf - firstPerf < 3000 || samples.length < 20) return false;
            return this.summary().fps < LOW_FPS;
        },
        /** เริ่มนับใหม่ — ใช้ตอนหยุดชั่วคราว ไม่ให้ช่วงที่เพลงหยุดถูกนับเป็นเฟรมหลุด/ก้าวแกว่ง */
        reset() {
            samples.length = 0;
            lastPerf = 0;
            firstPerf = 0;
        },
        tick(perf: number, songTime: number, clockErr: number) {
            if (lastPerf > 0) {
                const frameMs = perf - lastPerf;
                const stepErrMs = (songTime - lastSong) * 1000 - frameMs;
                samples.push({ perf, frameMs, stepErrMs, clockErrMs: clockErr * 1000 });
            }
            lastPerf = perf;
            lastSong = songTime;
            while (samples.length > 0 && perf - samples[0].perf > WINDOW_MS) samples.shift();
        },
        summary(): FrameStatsSummary {
            const n = samples.length || 1;
            const frames = samples.map((s) => s.frameMs).sort((a, b) => a - b);
            const median = frames[Math.floor(frames.length / 2)] ?? 16.7;
            const total = samples.reduce((sum, s) => sum + s.frameMs, 0);
            return {
                fps: total > 0 ? (samples.length * 1000) / total : 0,
                avgFrameMs: total / n,
                worstFrameMs: frames[frames.length - 1] ?? 0,
                dropped: samples.filter((s) => s.frameMs > median * 1.5).length,
                worstStepErrMs: Math.max(0, ...samples.map((s) => Math.abs(s.stepErrMs))),
                worstClockErrMs: Math.max(0, ...samples.map((s) => Math.abs(s.clockErrMs))),
                dpr: Math.min(window.devicePixelRatio || 1, 2),
            };
        },
    };
};

export const drawFrameStats = (g: CanvasRenderingContext2D, s: FrameStatsSummary, W: number): void => {
    const lines = [
        `FPS ${s.fps.toFixed(0)}  (เฉลี่ย ${s.avgFrameMs.toFixed(1)} ms · แย่สุด ${s.worstFrameMs.toFixed(1)} ms)`,
        `เฟรมหลุด ${s.dropped} ใน 2 วิ`,
        `ก้าวเวลาเพลงแกว่ง ±${s.worstStepErrMs.toFixed(2)} ms`,
        `นาฬิกาเสียงคลาด ±${s.worstClockErrMs.toFixed(1)} ms`,
        `ความละเอียด ×${s.dpr}  ·  F2 ปิด`,
    ];
    const x = Math.min(64, W * 0.1);
    g.fillStyle = "rgba(0,0,0,0.7)";
    g.fillRect(x - 8, 12, 330, lines.length * 18 + 12);
    g.fillStyle = "#9cffb0";
    g.font = '600 12.5px "Noto Sans", monospace';
    g.textAlign = "left";
    g.textBaseline = "top";
    lines.forEach((line, i) => g.fillText(line, x, 18 + i * 18));
};

export const drawLowFpsWarning = (g: CanvasRenderingContext2D, fps: number, W: number): void => {
    const lines = [
        `เฟรมเรตแค่ ~${Math.round(fps)} FPS — note จะดูซ้อนเป็น 2 เงา`,
        "มักเกิดจากโหมดประหยัดพลังงานของเบราว์เซอร์ (Chrome: Energy Saver,",
        "Edge: Efficiency mode) ตอนไม่เสียบสายชาร์จ — ปิดโหมดนั้นหรือเสียบสายชาร์จ",
    ];
    const w = Math.min(W - 24, 470);
    const x = (W - w) / 2;
    g.fillStyle = "rgba(60, 10, 30, 0.85)";
    g.fillRect(x, 56, w, lines.length * 18 + 14);
    g.fillStyle = "#ffd0e2";
    g.font = '600 12.5px "Noto Sans", sans-serif';
    g.textAlign = "center";
    g.textBaseline = "top";
    lines.forEach((line, i) => g.fillText(line, W / 2, 63 + i * 18));
};
