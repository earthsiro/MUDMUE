import {
    Backdrop,
    Center,
    GameButton,
    Hint,
    Meta,
    Panel,
    Row,
    Score,
    SongTitle,
    Stage,
    jim,
} from "../jim.styles";
import {
    CALIBRATE_BEATS,
    CALIBRATE_BPM,
    CALIBRATE_COUNT_IN,
    CalibrationResult,
    computeCalibration,
    tapDelta,
} from "../../../helpers/jimCalibrate";
import { loadJimSettings, saveJimSettings } from "../../../services/jimService";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { createAudioClock } from "../jimClock";
import { getJimAudioContext } from "../jimAudio";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";

/**
 * วัด offset — เปิดเสียงคลิก 100 BPM แล้วให้กดตาม (ปุ่มไหนก็ได้ / แตะจอ)
 *
 * ตั้งใจไม่มีอะไรกะพริบตามจังหวะ เพราะถ้ามีภาพให้ดู คนจะกดตามภาพแทนเสียง
 * แล้วค่าที่ได้จะไม่ใช่ความหน่วงของเสียงที่เราต้องการวัด
 */

const BEAT_SEC = 60 / CALIBRATE_BPM;
const LEAD = 0.8;
const SCALE_MS = 200;

const TapArea = styled.div`
    position: absolute;
    inset: 0;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
`;

const BeatCounter = styled.div`
    font-size: 64px;
    font-weight: 900;
    line-height: 1;
    font-variant-numeric: tabular-nums;
`;

const Scale = styled.div`
    position: relative;
    width: 100%;
    height: 44px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid ${jim.line};

    &::before {
        content: "";
        position: absolute;
        left: 50%;
        top: 4px;
        bottom: 4px;
        width: 2px;
        background: rgba(255, 255, 255, 0.5);
    }
`;

const Dot = styled.span<{ $x: number; $color: string }>`
    position: absolute;
    top: 50%;
    left: ${({ $x }) => $x}%;
    width: 10px;
    height: 10px;
    margin: -5px 0 0 -5px;
    border-radius: 50%;
    background: ${({ $color }) => $color};
    opacity: 0.85;
`;

const ScaleLabels = styled.div`
    display: flex;
    justify-content: space-between;
    width: 100%;
    font-size: 11.5px;
    color: ${jim.muted};
`;

type Phase = "intro" | "running" | "done";

const scheduleClicks = (ctx: AudioContext, startAt: number, volume: number): OscillatorNode[] => {
    const nodes: OscillatorNode[] = [];
    for (let i = 0; i < CALIBRATE_BEATS; i++) {
        const t = startAt + i * BEAT_SEC;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = i % 4 === 0 ? 1500 : 1000;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.6 * volume, t + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.09);
        nodes.push(osc);
    }
    return nodes;
};

export const JimCalibrate = () => {
    const navigate = useNavigate();
    const settings = useMemo(loadJimSettings, []);
    const [phase, setPhase] = useState<Phase>("intro");
    const [beat, setBeat] = useState(-1);
    const [deltas, setDeltas] = useState<number[]>([]);
    const [result, setResult] = useState<CalibrationResult | null>(null);
    const [runId, setRunId] = useState(0);
    const taps = useRef<number[]>([]);

    const back = useCallback(() => navigate("/jim/settings"), [navigate]);

    const start = async () => {
        await getJimAudioContext().resume();
        taps.current = [];
        setDeltas([]);
        setResult(null);
        setBeat(-1);
        setRunId((r) => r + 1);
        setPhase("running");
    };

    // รอบวัด
    useEffect(() => {
        if (phase !== "running") return;
        const ctx = getJimAudioContext();
        const clock = createAudioClock(ctx);
        const startAt = ctx.currentTime + LEAD;
        const nodes = scheduleClicks(ctx, startAt, settings.volume / 100);

        const tap = (perf: number) => {
            const t = clock.at(perf) - startAt;
            if (t < -BEAT_SEC / 2) return;
            taps.current.push(t);
            const { beat: b, delta } = tapDelta(t, BEAT_SEC);
            if (b >= CALIBRATE_COUNT_IN && Math.abs(delta) <= 0.22) setDeltas((d) => [...d, delta]);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.code === "Escape") {
                back();
                return;
            }
            e.preventDefault();
            if (!e.repeat) tap(e.timeStamp);
        };
        const onPointer = (e: PointerEvent) => {
            if ((e.target as HTMLElement).closest("button")) return;
            e.preventDefault();
            tap(e.timeStamp);
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("pointerdown", onPointer);

        let raf = 0;
        const loop = () => {
            raf = requestAnimationFrame(loop);
            const t = clock.frame() - startAt;
            setBeat(Math.floor(t / BEAT_SEC));
            if (t > (CALIBRATE_BEATS - 1) * BEAT_SEC + 0.4) {
                cancelAnimationFrame(raf);
                setResult(computeCalibration(taps.current, BEAT_SEC));
                setPhase("done");
            }
        };
        raf = requestAnimationFrame(loop);

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("pointerdown", onPointer);
            for (const n of nodes) {
                try {
                    n.stop();
                } catch {
                    /* หยุดไปแล้ว */
                }
                n.disconnect();
            }
        };
    }, [phase, runId, settings.volume, back]);

    // Space = เริ่ม/ลองใหม่, Esc = กลับ (นอกรอบวัด)
    useEffect(() => {
        if (phase === "running") return;
        const onKey = (e: KeyboardEvent) => {
            if (e.code === "Escape") back();
            else if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
                e.preventDefault();
                void start();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const apply = () => {
        if (!result) return;
        saveJimSettings({ ...settings, offsetMs: Math.max(-300, Math.min(300, result.offsetMs)) });
        back();
    };

    const scale = (
        <>
            <Scale aria-hidden>
                {deltas.map((d, i) => (
                    <Dot
                        key={i}
                        $x={50 + (Math.max(-SCALE_MS, Math.min(SCALE_MS, d * 1000)) / SCALE_MS) * 50}
                        $color={Math.abs(d) <= 0.045 ? "#ffe27a" : d < 0 ? "#8fd0ff" : "#ff8fcf"}
                    />
                ))}
            </Scale>
            <ScaleLabels aria-hidden>
                <span>เร็วไป −{SCALE_MS} ms</span>
                <span>ตรง</span>
                <span>ช้าไป +{SCALE_MS} ms</span>
            </ScaleLabels>
        </>
    );

    const counted = beat - CALIBRATE_COUNT_IN + 1;
    const total = CALIBRATE_BEATS - CALIBRATE_COUNT_IN;

    return (
        <Stage>
            <Backdrop />
            {phase === "running" && <TapArea />}
            <Center style={{ pointerEvents: phase === "running" ? "none" : undefined }}>
                <Panel>
                    {phase === "intro" && (
                        <>
                            <SongTitle>🎧 วัด offset</SongTitle>
                            <Hint style={{ fontSize: 14 }}>
                                จะมีเสียงคลิก {CALIBRATE_BPM} BPM {CALIBRATE_BEATS} ครั้ง — {CALIBRATE_COUNT_IN} ครั้งแรกให้ฟังเฉย ๆ
                                แล้ว<b>กดตามเสียง</b> (ปุ่มไหนก็ได้ หรือแตะจอ) ให้ตรงที่สุด
                                <br />
                                ใส่หูฟัง/ลำโพงตัวที่จะใช้เล่นจริง เพราะแต่ละตัวหน่วงไม่เท่ากัน
                                <br />
                                ไม่มีภาพกะพริบตามจังหวะโดยตั้งใจ — ให้ฟังอย่างเดียว
                            </Hint>
                            <Meta>offset ตอนนี้: {settings.offsetMs > 0 ? "+" : ""}{settings.offsetMs} ms</Meta>
                            <GameButton $tone="primary" style={{ width: "100%" }} onClick={() => void start()}>
                                ▶ เริ่มวัด
                            </GameButton>
                            <GameButton onClick={back}>กลับ</GameButton>
                        </>
                    )}

                    {phase === "running" && (
                        <>
                            <Meta role="status">
                                {beat < CALIBRATE_COUNT_IN ? "ฟังจังหวะก่อน…" : "กดตามเสียงคลิก"}
                            </Meta>
                            <BeatCounter aria-hidden>
                                {beat < CALIBRATE_COUNT_IN
                                    ? Math.max(1, CALIBRATE_COUNT_IN - Math.max(0, beat))
                                    : `${Math.min(counted, total)}/${total}`}
                            </BeatCounter>
                            {scale}
                            <Hint>Esc = ยกเลิก</Hint>
                        </>
                    )}

                    {phase === "done" && (
                        <>
                            {result ? (
                                <>
                                    <Meta>offset ที่แนะนำ</Meta>
                                    <Score>
                                        {result.offsetMs > 0 ? "+" : ""}
                                        {result.offsetMs} ms
                                    </Score>
                                    <Meta>
                                        ความสม่ำเสมอ ±{result.spreadMs} ms ·{" "}
                                        {result.spreadMs <= 15
                                            ? "ดีมาก เชื่อค่านี้ได้"
                                            : result.spreadMs <= 30
                                              ? "พอใช้ได้"
                                              : "ยังแกว่ง ลองอีกรอบจะได้ค่าที่แม่นขึ้น"}
                                    </Meta>
                                    {scale}
                                    <Hint>
                                        {result.offsetMs > 0
                                            ? "คุณกดช้ากว่าเสียงเล็กน้อย (หรืออุปกรณ์เสียงหน่วง) — เกมจะเลื่อนเวลาตัดสินให้"
                                            : result.offsetMs < 0
                                              ? "คุณกดเร็วกว่าเสียงเล็กน้อย — เกมจะเลื่อนเวลาตัดสินให้"
                                              : "ตรงเป๊ะ ไม่ต้องชดเชย"}
                                    </Hint>
                                    <GameButton $tone="primary" style={{ width: "100%" }} onClick={apply}>
                                        ใช้ค่านี้
                                    </GameButton>
                                </>
                            ) : (
                                <>
                                    <SongTitle>ยังวัดไม่ได้</SongTitle>
                                    <Hint>กดตรงจังหวะไม่พอ (ต้องกดตามเสียงอย่างน้อย 12 ครั้ง) ลองใหม่อีกรอบนะ</Hint>
                                </>
                            )}
                            <Row>
                                <GameButton onClick={() => void start()}>↻ วัดอีกรอบ</GameButton>
                                <GameButton onClick={back}>กลับ</GameButton>
                            </Row>
                        </>
                    )}
                </Panel>
            </Center>
        </Stage>
    );
};
