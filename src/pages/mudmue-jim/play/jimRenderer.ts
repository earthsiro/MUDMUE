import { JimChart, JimJudgment, JimLaneCount } from "../../../types/jim";

import { BEATS_PER_BAR, estimateBarPhase } from "../../../helpers/jimChart";
import { JudgeState } from "../../../helpers/jimJudge";

/**
 * วาดเกมหนึ่งเฟรมบน canvas — ไม่มี state ของตัวเอง ทุกอย่างส่งเข้ามา
 *
 * ราง 4–6 lane ตรงกลาง โน้ตตกจากบนลงล่างหาเส้นตัดสิน
 * สีสมมาตรซ้าย-ขวา (ชมพู/น้ำเงิน/ทอง) จะได้แยกนิ้วง่าย
 * ขอบรางเรืองแสงตามความเข้มของท่อน — ท่อนฮุคสว่างกว่า verse
 */

const PINK = "#ff5fae";
const BLUE = "#8f8fff";
const GOLD = "#ffd36b";

export const LANE_COLORS: Record<JimLaneCount, string[]> = {
    4: [PINK, BLUE, BLUE, PINK],
    5: [PINK, BLUE, GOLD, BLUE, PINK],
    6: [PINK, BLUE, GOLD, GOLD, BLUE, PINK],
};

export const JUDGMENT_STYLE: Record<JimJudgment, { label: string; color: string }> = {
    perfect: { label: "PERFECT", color: "#ffe27a" },
    great: { label: "GREAT", color: "#7df0b0" },
    good: { label: "GOOD", color: "#8fd0ff" },
    miss: { label: "MISS", color: "#ff7096" },
};

const FONT = '"Noto Sans", system-ui, sans-serif';

export interface Layout {
    lanes: JimLaneCount;
    W: number;
    H: number;
    hwX: number;
    hwW: number;
    laneW: number;
    judgeY: number;
}

export const computeLayout = (W: number, H: number, lanes: JimLaneCount = 4): Layout => {
    const hwW = Math.min(W * 0.96, 130 * lanes);
    const hwX = (W - hwW) / 2;
    return { lanes, W, H, hwX, hwW, laneW: hwW / lanes, judgeY: H - Math.max(96, H * 0.15) };
};

/** แตะตรงไหนของจอก็ได้ — นอกรางนับเป็น lane ริมที่ใกล้สุด */
export const laneAtX = (l: Layout, x: number): number =>
    Math.max(0, Math.min(l.lanes - 1, Math.floor((x - l.hwX) / l.laneW)));

export const pxPerSecond = (l: Layout, speed: number): number => l.H * (0.25 + speed * 0.08);

export interface HitEffect {
    lane: number;
    at: number;
    judgment: JimJudgment;
}

export interface Popup {
    judgment: JimJudgment;
    delta: number | null;
    at: number;
}

export interface FrameState {
    t: number;
    now: number;
    chart: JimChart;
    judge: JudgeState;
    pressed: boolean[];
    keyLabels: string[] | null;
    pxPerSec: number;
    effects: HitEffect[];
    popup: Popup | null;
    score: number;
}

const firstAtOrAfter = (arr: number[], t: number): number => {
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (arr[mid] < t) lo = mid + 1;
        else hi = mid;
    }
    return lo;
};

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    if (typeof g.roundRect === "function") g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h);
};

/** ความเข้มของท่อน ณ เวลา t (ไล่ระดับระหว่าง beat) */
/** ต้นห้องของแต่ละ chart — คิดครั้งเดียวต่อ chart ไม่ใช่ทุกเฟรม */
const barPhaseCache = new WeakMap<JimChart, number>();
const barPhaseOf = (chart: JimChart): number => {
    let phase = barPhaseCache.get(chart);
    if (phase === undefined) {
        phase = chart.barPhase ?? estimateBarPhase(chart.beats, chart.notes);
        barPhaseCache.set(chart, phase);
    }
    return phase;
};

export const energyAt = (chart: JimChart, t: number): number => {
    const { beats, beatEnergy } = chart;
    if (beats.length === 0 || beatEnergy.length === 0) return 0;
    const i = firstAtOrAfter(beats, t);
    if (i <= 0) return beatEnergy[0];
    if (i >= beats.length) return beatEnergy[beats.length - 1];
    const f = (t - beats[i - 1]) / (beats[i] - beats[i - 1] || 1);
    return beatEnergy[i - 1] * (1 - f) + beatEnergy[i] * f;
};

/** gradient ที่ไม่เปลี่ยนตามเฟรม สร้างครั้งเดียวต่อ layout (สร้างใหม่ทุกเฟรมเปลือง และทำให้เฟรมสะดุด) */
interface StaticPaint {
    edgeLeft: CanvasGradient;
    edgeRight: CanvasGradient;
    press: CanvasGradient[];
}
const paintCache = new WeakMap<Layout, StaticPaint>();

const staticPaint = (g: CanvasRenderingContext2D, l: Layout): StaticPaint => {
    const cached = paintCache.get(l);
    if (cached) return cached;
    const edge = (x: number, dir: number) => {
        const grad = g.createLinearGradient(x, 0, x + dir * 26, 0);
        grad.addColorStop(0, "rgba(255, 95, 174, 1)");
        grad.addColorStop(1, "rgba(255, 95, 174, 0)");
        return grad;
    };
    const paint: StaticPaint = {
        edgeLeft: edge(l.hwX, -1),
        edgeRight: edge(l.hwX + l.hwW, 1),
        press: LANE_COLORS[l.lanes].map((c) => {
            const grad = g.createLinearGradient(0, l.judgeY, 0, l.judgeY - l.H * 0.45);
            grad.addColorStop(0, `${c}55`);
            grad.addColorStop(1, `${c}00`);
            return grad;
        }),
    };
    paintCache.set(l, paint);
    return paint;
};

export const drawFrame = (g: CanvasRenderingContext2D, l: Layout, s: FrameState): void => {
    const { W, H, hwX, hwW, laneW, judgeY, lanes } = l;
    const colors = LANE_COLORS[lanes];
    const { t, pxPerSec, chart, judge } = s;
    const yOf = (time: number) => judgeY - (time - t) * pxPerSec;
    const topTime = t + judgeY / pxPerSec + 0.1;

    g.clearRect(0, 0, W, H);

    // --- ราง ---------------------------------------------------------
    const energy = energyAt(chart, t);
    // ขอบรางเรืองแสงตามท่อน — เพิ่มแบบโค้ง ให้ท่อนฮุคเด่นชัด ท่อนกลาง ๆ ไม่ค่อยเปลี่ยน
    const glow = 0.06 + 0.5 * energy ** 1.6;
    const paint = staticPaint(g, l);
    g.globalAlpha = glow;
    g.fillStyle = paint.edgeLeft;
    g.fillRect(hwX - 26, 0, 26, H);
    g.fillStyle = paint.edgeRight;
    g.fillRect(hwX + hwW, 0, 26, H);
    g.globalAlpha = 1;

    g.fillStyle = "rgba(9, 8, 22, 0.78)";
    g.fillRect(hwX, 0, hwW, H);

    for (let lane = 0; lane < lanes; lane++) {
        const x = hwX + lane * laneW;
        if (s.pressed[lane]) {
            g.fillStyle = paint.press[lane];
            g.fillRect(x, 0, laneW, judgeY);
        }
        if (lane > 0) {
            g.fillStyle = "rgba(255,255,255,0.07)";
            g.fillRect(x - 0.5, 0, 1, H);
        }
    }
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fillRect(hwX - 1, 0, 1.5, H);
    g.fillRect(hwX + hwW - 0.5, 0, 1.5, H);

    // เส้นจังหวะ — ทุก beat จาง ๆ, ต้นห้อง (ทุก 4 beat) ชัดกว่า จะได้อ่านโน้ตเป็นก้อนห้องละชุด
    const beats = chart.beats;
    const phase = barPhaseOf(chart);
    for (let i = firstAtOrAfter(beats, t - 0.2); i < beats.length && beats[i] <= topTime; i++) {
        const y = yOf(beats[i]);
        if (i % BEATS_PER_BAR === phase) {
            g.fillStyle = "rgba(255,255,255,0.22)";
            g.fillRect(hwX, y - 1, hwW, 2);
        } else {
            g.fillStyle = "rgba(255,255,255,0.06)";
            g.fillRect(hwX, y, hwW, 1);
        }
    }

    // --- เส้นตัดสิน -----------------------------------------------------
    // เรืองแสงด้วยแถบโปร่งซ้อนกัน แทน shadowBlur ที่ช้ามากเมื่อวาดทุกเฟรม
    const halo = 4 + 10 * energy;
    g.fillStyle = `rgba(255, 180, 230, ${0.1 + 0.12 * energy})`;
    g.fillRect(hwX, judgeY - halo, hwW, halo * 2);
    g.fillRect(hwX, judgeY - halo / 2, hwW, halo);
    g.fillStyle = "#ffffff";
    g.fillRect(hwX, judgeY - 1.5, hwW, 3);

    for (let lane = 0; lane < lanes; lane++) {
        const cx = hwX + lane * laneW + laneW / 2;
        g.fillStyle = s.pressed[lane] ? colors[lane] : "rgba(255,255,255,0.12)";
        roundRect(g, cx - laneW * 0.36, judgeY + 10, laneW * 0.72, 8, 4);
        g.fill();
        if (s.keyLabels) {
            g.fillStyle = s.pressed[lane] ? "#ffffff" : "rgba(255,255,255,0.45)";
            g.font = `700 16px ${FONT}`;
            g.textAlign = "center";
            g.textBaseline = "top";
            g.fillText(s.keyLabels[lane], cx, judgeY + 28);
        }
    }

    // --- โน้ต --------------------------------------------------------
    const notes = chart.notes;
    const noteH = Math.max(14, Math.min(22, laneW * 0.18));
    // โน้ตค้างยาวได้ ~2.5 วิ เริ่มไล่จากก่อนหน้านั้น
    let start = 0;
    {
        let lo = 0;
        let hi = notes.length;
        const from = t - 3;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (notes[mid].time < from) lo = mid + 1;
            else hi = mid;
        }
        start = lo;
    }
    for (let i = start; i < notes.length && notes[i].time <= topTime; i++) {
        const note = notes[i];
        const st = judge.states[i];
        const color = colors[note.lane];
        const x = hwX + note.lane * laneW + 5;
        const w = laneW - 10;

        if (note.end !== undefined) {
            if (st.tail !== null && st.tail !== "miss") continue;
            const missed = st.head === "miss" || st.tail === "miss";
            const headY = st.holding ? judgeY : yOf(note.time);
            const tailY = yOf(note.end);
            if (tailY > H + 20 && !st.holding) continue;
            g.globalAlpha = missed ? 0.3 : 1;
            const bodyW = w * 0.56;
            g.fillStyle = st.holding ? `${color}cc` : `${color}77`;
            g.fillRect(x + (w - bodyW) / 2, tailY, bodyW, Math.max(0, headY - tailY));
            g.fillStyle = color;
            roundRect(g, x + (w - bodyW) / 2 - 2, tailY - 4, bodyW + 4, 8, 4);
            g.fill();
            roundRect(g, x, headY - noteH / 2, w, noteH, 6);
            g.fill();
            g.fillStyle = "rgba(255,255,255,0.75)";
            g.fillRect(x + 6, headY - noteH / 2 + 3, w - 12, 2.5);
            g.globalAlpha = 1;
            continue;
        }

        if (st.head !== null && st.head !== "miss") continue;
        const y = yOf(note.time);
        if (y > H + 20) continue;
        g.globalAlpha = st.head === "miss" ? 0.3 : 1;
        g.fillStyle = color;
        roundRect(g, x, y - noteH / 2, w, noteH, 6);
        g.fill();
        g.fillStyle = "rgba(255,255,255,0.75)";
        g.fillRect(x + 6, y - noteH / 2 + 3, w - 12, 2.5);
        g.globalAlpha = 1;
    }

    // --- เอฟเฟกต์ตอนกดโดน ------------------------------------------------
    for (const e of s.effects) {
        const age = (s.now - e.at) / 320;
        if (age < 0 || age > 1) continue;
        const cx = hwX + e.lane * laneW + laneW / 2;
        g.strokeStyle = JUDGMENT_STYLE[e.judgment].color;
        g.globalAlpha = 1 - age;
        g.lineWidth = 3 * (1 - age) + 1;
        g.beginPath();
        g.ellipse(cx, judgeY, laneW * (0.3 + age * 0.45), noteH * (0.8 + age * 1.6), 0, 0, Math.PI * 2);
        g.stroke();
        g.globalAlpha = 1;
    }

    // --- คอมโบ + คำตัดสิน -----------------------------------------------
    const cx = hwX + hwW / 2;
    if (judge.combo >= 3) {
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.fillStyle = "rgba(255,255,255,0.9)";
        g.font = `800 ${Math.round(Math.min(72, hwW * 0.15))}px ${FONT}`;
        g.fillText(String(judge.combo), cx, H * 0.36);
        g.fillStyle = "rgba(255,255,255,0.5)";
        g.font = `700 13px ${FONT}`;
        g.fillText("COMBO", cx, H * 0.36 + 20);
    }
    if (s.popup) {
        const age = (s.now - s.popup.at) / 450;
        if (age >= 0 && age <= 1) {
            const style = JUDGMENT_STYLE[s.popup.judgment];
            const scale = 1 + 0.25 * Math.max(0, 1 - age * 5);
            g.save();
            g.globalAlpha = age < 0.7 ? 1 : 1 - (age - 0.7) / 0.3;
            g.translate(cx, H * 0.48);
            g.scale(scale, scale);
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillStyle = style.color;
            g.font = `800 28px ${FONT}`;
            g.fillText(style.label, 0, 0);
            if (s.popup.delta !== null && s.popup.judgment !== "perfect" && s.popup.judgment !== "miss") {
                g.font = `700 12px ${FONT}`;
                g.fillStyle = "rgba(255,255,255,0.7)";
                g.fillText(s.popup.delta < 0 ? "EARLY" : "LATE", 0, 24);
            }
            g.restore();
        }
    }

    // --- HUD ---------------------------------------------------------
    const progress = chart.duration > 0 ? Math.max(0, Math.min(1, t / chart.duration)) : 0;
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.fillRect(0, 0, W, 3);
    g.fillStyle = PINK;
    g.fillRect(0, 0, W * progress, 3);

    g.textAlign = "right";
    g.textBaseline = "top";
    g.fillStyle = "#ffffff";
    g.font = `800 24px ${FONT}`;
    g.fillText(s.score.toLocaleString("en-US").padStart(9, " "), W - 16, 14);
    const acc = judge.judged > 0 ? (100 * judge.raw) / judge.judged : 100;
    g.fillStyle = "rgba(255,255,255,0.6)";
    g.font = `600 13px ${FONT}`;
    g.fillText(`${acc.toFixed(2)}%`, W - 16, 44);
};
