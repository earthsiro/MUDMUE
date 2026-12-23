import {
    Backdrop,
    Center,
    DiffButton,
    DiffGroup,
    ErrorText,
    GameButton,
    Hint,
    Meta,
    Overlay,
    Panel,
    PauseButton,
    Row,
    Score,
    SongTitle,
    Spinner,
    Stage,
    StatGrid,
    jim,
} from "../jim.styles";
import { DEMO_SONGS, best25Window, displayRange, fitToRange, isPracticed, songFromMidi } from "../../../helpers/pianoSong";
import { MidiStatus, computerKeyToMidi, connectMidi } from "./pianoInput";
import { PianoHands, PianoMode, PianoSettings, PianoSong } from "../../../types/piano";
import {
    PracticeState,
    createPractice,
    pendingNow,
    practiceAccuracy,
    practiceFinished,
    pressPractice,
    stepPractice,
} from "../../../helpers/pianoPractice";
import { computePianoLayout, drawPiano, keyAt } from "./pianoRenderer";
import { getMidiSong, loadPianoSettings, savePianoSettings } from "../../../services/pianoService";
import { onPianoSoundChange, pianoSoundStatus, playPianoNote, preparePianoSound } from "./pianoAudio";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { getJimAudioContext } from "../jimAudio";
import { parseMidi } from "../../../helpers/midiParse";
import styled from "styled-components";

/**
 * หน้าฝึกเปียโน — /jim/piano/play/:id  (id = "demo:..." หรือไฟล์ .mid ที่เก็บไว้)
 * ตั้งค่า → ฝึก (หยุดได้) → สรุปผล
 */

const Canvas = styled.canvas`
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
`;

const Toggle = styled.label`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 40px;
    font-size: 14px;
    text-align: left;
    cursor: pointer;

    input {
        width: 20px;
        height: 20px;
        accent-color: ${jim.pink};
    }
`;

const SpeedRow = styled.div`
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;

    input {
        flex: 1;
        accent-color: ${jim.pink};
        height: 40px;
    }
    output {
        min-width: 48px;
        font-weight: 800;
        text-align: right;
    }
`;

const Hud = styled.div`
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 2;
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 13px;
    font-weight: 700;
    color: ${jim.ink};

    button {
        min-width: 40px;
        height: 40px;
        border-radius: 10px;
        border: 1px solid ${jim.line};
        background: rgba(0, 0, 0, 0.4);
        color: ${jim.ink};
        font: inherit;
        cursor: pointer;
    }
    span {
        padding: 0 6px;
        background: rgba(0, 0, 0, 0.4);
        border-radius: 8px;
        line-height: 40px;
    }
`;

const HAND_LABEL: Record<PianoHands, string> = { right: "มือขวา", left: "มือซ้าย", both: "สองมือ" };
const MODE_LABEL: Record<PianoMode, { title: string; sub: string }> = {
    wait: { title: "รอกด", sub: "เพลงหยุดรอจนกดถูก" },
    realtime: { title: "ตามจังหวะ", sub: "เพลงเดินต่อ ไม่รอ" },
};

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

/** ย้ายโน้ตที่กดเข้ามาให้อยู่ในช่วงที่วาดบนจอ (ตาม octave) */
const foldInto = (midi: number, low: number, high: number) => {
    let m = midi;
    while (m < low) m += 12;
    while (m > high) m -= 12;
    return m;
};

interface Prepared {
    song: PianoSong;
    low: number;
    high: number;
}

const prepare = (song: PianoSong, settings: PianoSettings): Prepared => {
    if (settings.fit25) {
        const practiced = song.notes.filter((n) => isPracticed(n, settings.hands));
        const low = best25Window(practiced.length ? practiced : song.notes);
        return { song: { ...song, notes: fitToRange(song.notes, low, low + 24) }, low, high: low + 24 };
    }
    const r = displayRange(song.notes);
    return { song, low: r.low, high: r.high };
};

type Phase = "loading" | "error" | "setup" | "playing" | "result";

export const PianoPlay = () => {
    const { id = "" } = useParams();
    const navigate = useNavigate();
    const [settings, setSettings] = useState<PianoSettings>(loadPianoSettings);
    const [phase, setPhase] = useState<Phase>("loading");
    const [error, setError] = useState("");
    const [song, setSong] = useState<PianoSong | null>(null);
    const [midi, setMidi] = useState<MidiStatus>({ supported: true, devices: [] });
    const [sound, setSound] = useState(pianoSoundStatus());
    const [paused, setPaused] = useState(false);
    const [runId, setRunId] = useState(0);
    const [result, setResult] = useState<PracticeState | null>(null);
    const [speed, setSpeed] = useState(settings.speed);

    const back = useCallback(() => navigate("/jim/piano"), [navigate]);

    const update = (patch: Partial<PianoSettings>) => {
        setSettings((prev) => {
            const next = { ...prev, ...patch };
            savePianoSettings(next);
            return next;
        });
        if (patch.speed !== undefined) setSpeed(patch.speed);
    };

    useEffect(() => {
        preparePianoSound();
        return onPianoSoundChange(() => setSound(pianoSoundStatus()));
    }, []);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const demo = DEMO_SONGS.find((d) => d.id === id);
                if (demo) {
                    setSong(demo);
                } else {
                    const stored = await getMidiSong(id);
                    if (!stored) throw new Error("ไม่พบเพลงนี้ในเครื่อง");
                    const parsed = parseMidi(stored.bytes);
                    if (parsed.notes.length === 0) throw new Error("ไฟล์นี้ไม่มีโน้ตเลย");
                    if (!cancelled) setSong(songFromMidi(parsed, stored.id, stored.title));
                }
                if (!cancelled) setPhase("setup");
            } catch (err) {
                if (cancelled) return;
                setError(err instanceof Error ? err.message : String(err));
                setPhase("error");
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [id]);

    const prepared = useMemo(() => (song ? prepare(song, settings) : null), [song, settings]);

    const start = async () => {
        await getJimAudioContext().resume();
        setPaused(false);
        setResult(null);
        setRunId((r) => r + 1);
        setPhase("playing");
    };

    const onFinish = useCallback((s: PracticeState) => {
        setResult(s);
        setPhase("result");
    }, []);

    // Space = เริ่ม/หยุด/เล่นต่อ, Esc = ออก/หยุด
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement) return;
            if (phase === "playing") {
                if (e.code === "Space" || e.code === "Escape") {
                    e.preventDefault();
                    setPaused((p) => !p);
                }
            } else if (phase === "setup" || phase === "result") {
                if (e.code === "Space") {
                    e.preventDefault();
                    void start();
                } else if (e.code === "Escape") {
                    if (phase === "result") setPhase("setup");
                    else back();
                }
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const midiText = !midi.supported
        ? "เบราว์เซอร์นี้ใช้คีย์บอร์ด MIDI ไม่ได้ (ใช้ Chrome บนคอม/Android)"
        : midi.error
          ? `ใช้คีย์บอร์ด MIDI ไม่ได้: ${midi.error}`
          : midi.devices.length
            ? `🎹 เชื่อมต่อ: ${midi.devices.join(", ")}`
            : "ยังไม่เจอคีย์บอร์ด MIDI — เสียบสาย USB (OTG) ได้เลย · ระหว่างนี้ใช้คีย์บอร์ดคอม A–; หรือแตะคีย์บนจอ";

    return (
        <Stage>
            <Backdrop />
            {phase === "loading" && (
                <Center>
                    <Panel>
                        <Spinner aria-hidden />
                        <Meta>กำลังเปิดเพลง…</Meta>
                    </Panel>
                </Center>
            )}
            {phase === "error" && (
                <Center>
                    <Panel>
                        <SongTitle>เปิดเพลงไม่ได้</SongTitle>
                        <ErrorText>{error}</ErrorText>
                        <GameButton onClick={back}>กลับ</GameButton>
                    </Panel>
                </Center>
            )}

            {phase === "setup" && song && prepared && (
                <Center>
                    <Panel style={{ width: "min(500px, 100%)" }}>
                        <div>
                            <SongTitle>{song.title}</SongTitle>
                            <Meta>
                                {fmt(song.duration)} · {song.notes.length} โน้ต · ช่วงคีย์ที่ใช้{" "}
                                {prepared.high - prepared.low + 1} คีย์
                            </Meta>
                        </div>
                        <DiffGroup role="radiogroup" aria-label="มือที่ฝึก">
                            {(["right", "left", "both"] as const).map((h) => (
                                <DiffButton key={h} role="radio" aria-checked={settings.hands === h} $active={settings.hands === h} onClick={() => update({ hands: h })}>
                                    <strong>{HAND_LABEL[h]}</strong>
                                    <span>{song.notes.filter((n) => isPracticed(n, h)).length} โน้ต</span>
                                </DiffButton>
                            ))}
                        </DiffGroup>
                        <DiffGroup role="radiogroup" aria-label="โหมด" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
                            {(["wait", "realtime"] as const).map((m) => (
                                <DiffButton key={m} role="radio" aria-checked={settings.mode === m} $active={settings.mode === m} onClick={() => update({ mode: m })}>
                                    <strong>{MODE_LABEL[m].title}</strong>
                                    <span>{MODE_LABEL[m].sub}</span>
                                </DiffButton>
                            ))}
                        </DiffGroup>
                        <SpeedRow>
                            <Meta>ความเร็ว</Meta>
                            <input
                                type="range"
                                min={0.25}
                                max={1.5}
                                step={0.05}
                                value={settings.speed}
                                aria-label="ความเร็ว"
                                onChange={(e) => update({ speed: Number(e.target.value) })}
                            />
                            <output>{Math.round(settings.speed * 100)}%</output>
                        </SpeedRow>
                        <Toggle>
                            ย่อให้อยู่ใน 25 คีย์ (2 octave)
                            <input type="checkbox" checked={settings.fit25} onChange={(e) => update({ fit25: e.target.checked })} />
                        </Toggle>
                        <Toggle>
                            กด octave ไหนก็ได้ ขอแค่ตัวโน้ตถูก
                            <input type="checkbox" checked={settings.anyOctave} onChange={(e) => update({ anyOctave: e.target.checked })} />
                        </Toggle>
                        <Toggle>
                            แสดงชื่อโน้ตบนแท่ง
                            <input type="checkbox" checked={settings.showNames} onChange={(e) => update({ showNames: e.target.checked })} />
                        </Toggle>
                        <Toggle>
                            เล่นเสียงมืออีกข้างให้ฟัง
                            <input type="checkbox" checked={settings.playOtherHand} onChange={(e) => update({ playOtherHand: e.target.checked })} />
                        </Toggle>
                        <Hint>
                            {midiText}
                            <br />
                            {sound === "ready" ? "🔊 เสียงเปียโนพร้อม" : sound === "loading" ? "⏳ กำลังโหลดเสียงเปียโน (ครั้งแรกต้องใช้เน็ต)…" : "🔈 โหลดเสียงเปียโนไม่ได้ ใช้เสียงสังเคราะห์แทน"}
                        </Hint>
                        <GameButton $tone="primary" style={{ width: "100%" }} onClick={() => void start()}>
                            ▶ เริ่มฝึก
                        </GameButton>
                        <GameButton onClick={back}>← เลือกเพลงอื่น</GameButton>
                    </Panel>
                </Center>
            )}

            {(phase === "playing" || phase === "setup" || phase === "result") && (
                <MidiBridge onStatus={setMidi} />
            )}

            {phase === "playing" && prepared && (
                <>
                    <PianoGame
                        key={runId}
                        prepared={prepared}
                        settings={settings}
                        speed={speed}
                        paused={paused}
                        onFinish={onFinish}
                    />
                    <PauseButton aria-label="หยุดชั่วคราว" onClick={() => setPaused(true)}>
                        ❚❚
                    </PauseButton>
                    <Hud>
                        <button type="button" aria-label="ช้าลง" onClick={() => update({ speed: Math.max(0.25, +(speed - 0.05).toFixed(2)) })}>
                            −
                        </button>
                        <span>{Math.round(speed * 100)}%</span>
                        <button type="button" aria-label="เร็วขึ้น" onClick={() => update({ speed: Math.min(1.5, +(speed + 0.05).toFixed(2)) })}>
                            +
                        </button>
                    </Hud>
                    {paused && (
                        <Overlay>
                            <Panel>
                                <SongTitle>หยุดชั่วคราว</SongTitle>
                                <GameButton $tone="primary" style={{ width: "100%" }} onClick={() => setPaused(false)}>
                                    ▶ เล่นต่อ
                                </GameButton>
                                <Row>
                                    <GameButton onClick={() => void start()}>↻ เริ่มใหม่</GameButton>
                                    <GameButton onClick={() => setPhase("setup")}>ตั้งค่า</GameButton>
                                    <GameButton onClick={back}>ออก</GameButton>
                                </Row>
                            </Panel>
                        </Overlay>
                    )}
                </>
            )}

            {phase === "result" && result && song && (
                <Center>
                    <Panel>
                        <Meta>
                            {song.title} · {HAND_LABEL[settings.hands]} · {MODE_LABEL[settings.mode].title} ·{" "}
                            {Math.round(speed * 100)}%
                        </Meta>
                        <Score>{practiceAccuracy(result).toFixed(1)}%</Score>
                        <StatGrid>
                            <div>
                                <dt>กดถูก</dt>
                                <dd>
                                    {result.correct}/{result.total}
                                </dd>
                            </div>
                            <div>
                                <dt>กดผิด</dt>
                                <dd>{result.wrong}</dd>
                            </div>
                            <div>
                                <dt>พลาด</dt>
                                <dd>{result.missed}</dd>
                            </div>
                            <div>
                                <dt>ถูกติดกัน</dt>
                                <dd>{result.bestStreak}</dd>
                            </div>
                        </StatGrid>
                        <GameButton $tone="primary" style={{ width: "100%" }} onClick={() => void start()}>
                            ↻ ฝึกอีกรอบ
                        </GameButton>
                        <Row>
                            <GameButton onClick={() => setPhase("setup")}>ปรับตั้งค่า</GameButton>
                            <GameButton onClick={back}>เลือกเพลง</GameButton>
                        </Row>
                    </Panel>
                </Center>
            )}
        </Stage>
    );
};

/* ------------------------------------------------------------------ */
/* MIDI — ส่งการกดไปให้เกมผ่าน event กลาง                                */
/* ------------------------------------------------------------------ */

type NoteListener = (kind: "down" | "up", midi: number, velocity: number, perf: number) => void;
const noteListeners = new Set<NoteListener>();
const emitNote: NoteListener = (kind, m, v, perf) => noteListeners.forEach((l) => l(kind, m, v, perf));

/** เชื่อม Web MIDI ไว้ตลอดตอนอยู่หน้านี้ (สถานะโชว์ในหน้าตั้งค่า) */
const MidiBridge = ({ onStatus }: { onStatus: (s: MidiStatus) => void }) => {
    useEffect(
        () =>
            connectMidi(
                (m, v) => emitNote("down", m, v, performance.now()),
                (m) => emitNote("up", m, 0, performance.now()),
                onStatus
            ),
        [onStatus]
    );
    return null;
};

/* ------------------------------------------------------------------ */
/* ตัวเกม                                                              */
/* ------------------------------------------------------------------ */

interface PianoGameProps {
    prepared: Prepared;
    settings: PianoSettings;
    speed: number;
    paused: boolean;
    onFinish: (s: PracticeState) => void;
}

const PianoGame = ({ prepared, settings, speed, paused, onFinish }: PianoGameProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const speedRef = useRef(speed);
    const pausedRef = useRef(paused);
    const finishRef = useRef(onFinish);
    speedRef.current = speed;
    pausedRef.current = paused;
    finishRef.current = onFinish;

    useEffect(() => {
        const canvas = canvasRef.current;
        const g = canvas?.getContext("2d");
        if (!canvas || !g) return;
        const { song, low, high } = prepared;
        const volume = settings.volume / 100;

        let layout = computePianoLayout(1, 1, low, high);
        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(rect.width * dpr);
            canvas.height = Math.round(rect.height * dpr);
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            layout = computePianoLayout(rect.width, rect.height, low, high);
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(canvas);

        // เริ่มก่อนโน้ตแรก 2 วินาที (เวลาเพลง) ให้ทันเห็นโน้ตตกลงมา
        const firstStart = song.notes.reduce((m, n) => Math.min(m, n.start), Infinity);
        const state = createPractice(song, { mode: settings.mode, hands: settings.hands, anyOctave: settings.anyOctave });
        state.t = Math.min(0, (Number.isFinite(firstStart) ? firstStart : 0) - 2);

        /* --- การกด ------------------------------------------------------ */
        const pressed = new Map<number, "hit" | "wrong">();
        const sounding = new Map<number, (t?: number) => void>();
        const toScreen = (m: number) => (settings.anyOctave || settings.fit25 ? foldInto(m, low, high) : m);

        const down = (m: number, velocity: number) => {
            sounding.get(m)?.();
            sounding.set(m, playPianoNote(m, velocity, volume));
            if (pausedRef.current) return;
            // ไม่ได้ย่อโน้ต + ต้องกดให้ตรง octave → เทียบกับเสียงจริงที่กด
            const target = settings.fit25 && !settings.anyOctave ? foldInto(m, low, high) : m;
            const res = pressPractice(state, target, speedRef.current);
            pressed.set(toScreen(m), res);
        };
        const up = (m: number) => {
            sounding.get(m)?.();
            sounding.delete(m);
            pressed.delete(toScreen(m));
        };
        const onNote: NoteListener = (kind, m, v) => (kind === "down" ? down(m, v) : up(m));
        noteListeners.add(onNote);

        // คีย์บอร์ดคอม
        let baseC = low;
        const heldCodes = new Map<string, number>();
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.repeat) return;
            if (e.code === "KeyZ") baseC = Math.max(12, baseC - 12);
            else if (e.code === "KeyX") baseC = Math.min(96, baseC + 12);
            const m = computerKeyToMidi(e.code, baseC);
            if (m === null || heldCodes.has(e.code)) return;
            e.preventDefault();
            heldCodes.set(e.code, m);
            down(m, 90);
        };
        const onKeyUp = (e: KeyboardEvent) => {
            const m = heldCodes.get(e.code);
            if (m === undefined) return;
            heldCodes.delete(e.code);
            up(m);
        };

        // แตะคีย์บนจอ
        const pointerKey = new Map<number, number>();
        const onPointerDown = (e: PointerEvent) => {
            const rect = canvas.getBoundingClientRect();
            const m = keyAt(layout, e.clientX - rect.left, e.clientY - rect.top);
            if (m === null) return;
            e.preventDefault();
            try {
                canvas.setPointerCapture(e.pointerId);
            } catch {
                /* ไม่เป็นไร */
            }
            pointerKey.set(e.pointerId, m);
            down(m, 90);
        };
        const onPointerUp = (e: PointerEvent) => {
            const m = pointerKey.get(e.pointerId);
            if (m === undefined) return;
            pointerKey.delete(e.pointerId);
            up(m);
        };
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        canvas.addEventListener("pointerdown", onPointerDown);
        canvas.addEventListener("pointerup", onPointerUp);
        canvas.addEventListener("pointercancel", onPointerUp);

        /* --- loop ------------------------------------------------------ */
        let autoPtr = 0;
        let last = 0;
        let raf = 0;
        let done = false;
        const frame = (now: number) => {
            raf = requestAnimationFrame(frame);
            const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
            last = now;
            if (!pausedRef.current && !done) {
                const before = state.t;
                stepPractice(state, dt, speedRef.current);
                // เสียงของมือที่ไม่ได้ฝึก
                while (autoPtr < state.notes.length && state.notes[autoPtr].start <= state.t) {
                    const n = state.notes[autoPtr];
                    if (!state.practiced[autoPtr] && settings.playOtherHand && n.start >= before - 0.05) {
                        playPianoNote(n.midi, n.velocity, volume * 0.8, (n.end - n.start) / speedRef.current);
                    }
                    autoPtr++;
                }
                if (practiceFinished(state)) {
                    done = true;
                    finishRef.current(state);
                }
            }
            drawPiano(g, layout, {
                s: state,
                pressed,
                pending: pendingNow(state),
                showNames: settings.showNames,
                bars: song.bars,
                speed: speedRef.current,
            });
        };
        raf = requestAnimationFrame(frame);

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            noteListeners.delete(onNote);
            sounding.forEach((stop) => stop());
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            canvas.removeEventListener("pointerdown", onPointerDown);
            canvas.removeEventListener("pointerup", onPointerUp);
            canvas.removeEventListener("pointercancel", onPointerUp);
        };
        // เล่นหนึ่งรอบต่อ mount — เริ่มใหม่ = parent เปลี่ยน key
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return <Canvas ref={canvasRef} aria-label="หน้าฝึกเปียโน" />;
};
