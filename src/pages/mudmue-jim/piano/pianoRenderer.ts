import { isBlackKey, noteLabel, noteName } from "../../../helpers/pianoSong";

import { PracticeState } from "../../../helpers/pianoPractice";

/**
 * วาดหน้าฝึกเปียโน — แท่งโน้ตตกลงบนคีย์เปียโน (แบบคลิปสอนเปียโนบน YouTube)
 * มือขวาชมพู · มือซ้ายเหลือง · มือที่ไม่ได้ฝึกจาง ๆ
 */

export const HAND_COLORS = { right: "#ff5fae", left: "#ffd36b" } as const;
const WRONG = "#ff6b8b";
const FONT = '"Noto Sans", system-ui, sans-serif';
/** มองเห็นล่วงหน้ากี่วินาทีของเพลง */
const LOOKAHEAD = 3;

export interface KeyRect {
    midi: number;
    x: number;
    w: number;
    h: number;
    black: boolean;
}

export interface PianoLayout {
    W: number;
    H: number;
    low: number;
    high: number;
    keyTop: number;
    keyH: number;
    keys: Map<number, KeyRect>;
}

export const computePianoLayout = (W: number, H: number, low: number, high: number): PianoLayout => {
    const keyH = Math.min(170, Math.max(90, H * 0.22));
    const keyTop = H - keyH;
    let whites = 0;
    for (let m = low; m <= high; m++) if (!isBlackKey(m)) whites++;
    const whiteW = W / Math.max(1, whites);
    const keys = new Map<number, KeyRect>();
    let x = 0;
    for (let m = low; m <= high; m++) {
        if (isBlackKey(m)) {
            const bw = whiteW * 0.6;
            keys.set(m, { midi: m, x: x - bw / 2, w: bw, h: keyH * 0.62, black: true });
        } else {
            keys.set(m, { midi: m, x, w: whiteW, h: keyH, black: false });
            x += whiteW;
        }
    }
    return { W, H, low, high, keyTop, keyH, keys };
};

/** คีย์ที่ตำแหน่ง (x, y) บนแป้นเปียโน — เช็กคีย์ดำก่อนเพราะทับคีย์ขาว */
export const keyAt = (l: PianoLayout, x: number, y: number): number | null => {
    if (y < l.keyTop) return null;
    for (const k of l.keys.values()) {
        if (k.black && x >= k.x && x <= k.x + k.w && y <= l.keyTop + k.h) return k.midi;
    }
    for (const k of l.keys.values()) {
        if (!k.black && x >= k.x && x <= k.x + k.w) return k.midi;
    }
    return null;
};

export interface PianoFrame {
    s: PracticeState;
    /** midi (ที่ย้ายเข้าช่วงจอแล้ว) → ผลของการกดล่าสุด */
    pressed: Map<number, "hit" | "wrong">;
    pending: number[];
    showNames: boolean;
    bars: number[];
    speed: number;
}

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    if (typeof g.roundRect === "function") g.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2));
    else g.rect(x, y, w, h);
};

export const drawPiano = (g: CanvasRenderingContext2D, l: PianoLayout, f: PianoFrame): void => {
    const { W, H, keyTop } = l;
    const { s } = f;
    const pps = keyTop / LOOKAHEAD;
    const yOf = (time: number) => keyTop - (time - s.t) * pps;

    g.fillStyle = "#0b0a14";
    g.fillRect(0, 0, W, H);

    // เส้นแนวตั้งที่ทุก C — ช่วยกะตำแหน่งคีย์
    g.fillStyle = "rgba(255,255,255,0.06)";
    for (const k of l.keys.values()) if (!k.black && k.midi % 12 === 0) g.fillRect(k.x, 0, 1, keyTop);

    // เส้นห้อง + เลขห้อง
    g.font = `600 12px ${FONT}`;
    g.textAlign = "left";
    g.textBaseline = "bottom";
    f.bars.forEach((b, i) => {
        const y = yOf(b);
        if (y < -10 || y > keyTop) return;
        g.fillStyle = "rgba(255,255,255,0.14)";
        g.fillRect(0, y, W, 1);
        g.fillStyle = "rgba(255,255,255,0.35)";
        g.fillText(String(i + 1), 6, y - 2);
    });

    // แท่งโน้ต
    const pendingSet = new Set(f.pending);
    for (let i = 0; i < s.notes.length; i++) {
        const n = s.notes[i];
        if (n.start > s.t + LOOKAHEAD) break;
        if (n.end < s.t - 0.3) continue;
        const k = l.keys.get(n.midi);
        if (!k) continue;
        const yBottom = yOf(n.start);
        const yTop = yOf(n.end);
        const h = Math.max(6, yBottom - yTop);
        const pad = k.black ? 1 : 2;
        const result = s.result[i];
        const practiced = s.practiced[i];
        const color = HAND_COLORS[n.hand];

        g.globalAlpha = !practiced ? 0.35 : result === "missed" ? 0.3 : 1;
        g.fillStyle = result === "missed" ? "#8a8699" : color;
        roundRect(g, k.x + pad, yBottom - h, k.w - pad * 2, h, 5);
        g.fill();
        if (pendingSet.has(i)) {
            g.strokeStyle = "#ffffff";
            g.lineWidth = 2;
            g.stroke();
        }
        if (f.showNames && h >= 16 && k.w >= 12) {
            g.fillStyle = "rgba(20, 16, 30, 0.85)";
            g.font = `800 ${Math.min(13, k.w * 0.55)}px ${FONT}`;
            g.textAlign = "center";
            g.textBaseline = "bottom";
            g.fillText(noteName(n.midi), k.x + k.w / 2, Math.min(yBottom, keyTop) - 3);
        }
        g.globalAlpha = 1;
    }

    // เส้นเหนือคีย์
    g.fillStyle = "rgba(120, 200, 255, 0.25)";
    g.fillRect(0, keyTop - 6, W, 6);
    g.fillStyle = "#8fd8ff";
    g.fillRect(0, keyTop - 2, W, 2);

    // คีย์ที่ควรกดตอนนี้ (สีตามมือ)
    const want = new Map<number, string>();
    for (const i of f.pending) want.set(s.notes[i].midi, HAND_COLORS[s.notes[i].hand]);

    const drawKey = (k: KeyRect) => {
        const press = f.pressed.get(k.midi);
        const base = k.black ? "#1d1b26" : "#f3f2f7";
        g.fillStyle = press === "wrong" ? WRONG : press === "hit" ? want.get(k.midi) ?? "#8fd8ff" : base;
        if (press === "hit" && !want.has(k.midi)) g.fillStyle = "#8fd8ff";
        g.fillRect(k.x + (k.black ? 0 : 0.5), keyTop, k.w - (k.black ? 0 : 1), k.h);
        const hint = want.get(k.midi);
        if (hint && !press) {
            g.fillStyle = hint;
            g.globalAlpha = 0.75;
            g.fillRect(k.x + 2, keyTop + k.h - (k.black ? 14 : 22), k.w - 4, k.black ? 10 : 18);
            g.globalAlpha = 1;
        }
        if (!k.black && k.midi % 12 === 0) {
            g.fillStyle = "rgba(40, 36, 60, 0.6)";
            g.font = `700 ${Math.min(12, k.w * 0.4)}px ${FONT}`;
            g.textAlign = "center";
            g.textBaseline = "bottom";
            g.fillText(noteLabel(k.midi), k.x + k.w / 2, keyTop + k.h - 4);
        }
    };
    for (const k of l.keys.values()) if (!k.black) drawKey(k);
    for (const k of l.keys.values()) if (k.black) drawKey(k);

    // HUD
    const progress = s.duration > 0 ? Math.min(1, Math.max(0, s.t / s.duration)) : 0;
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.fillRect(0, 0, W, 3);
    g.fillStyle = HAND_COLORS.right;
    g.fillRect(0, 0, W * progress, 3);

    if (s.waiting && f.pending.length > 0) {
        const names = f.pending.map((i) => noteLabel(s.notes[i].midi)).join("  ");
        g.font = `800 20px ${FONT}`;
        g.textAlign = "center";
        g.textBaseline = "top";
        g.fillStyle = "rgba(0,0,0,0.55)";
        const w = g.measureText(`กด ${names}`).width + 32;
        g.fillRect(W / 2 - w / 2, 14, w, 34);
        g.fillStyle = "#ffffff";
        g.fillText(`กด ${names}`, W / 2, 20);
    }
};
