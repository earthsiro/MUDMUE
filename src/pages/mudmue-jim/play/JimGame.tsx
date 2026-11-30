import { FrameState, HitEffect, Layout, Popup, computeLayout, drawFrame, laneAtX, pxPerSecond } from "./jimRenderer";
import { JimChart, JimResult, JimSettings } from "../../../types/jim";
import { JudgeEvent, createJudge, pressLane, releaseLane, resultOf, scoreOf, updateJudge } from "../../../helpers/jimJudge";
import { useEffect, useRef } from "react";

import { createFrameStats, drawFrameStats, drawLowFpsWarning } from "./jimFrameStats";
import { createAudioClock } from "../jimClock";
import { keyLabel } from "../jimLabels";
import styled from "styled-components";

/**
 * ตัวเกมจริง — mount หนึ่งครั้ง = เล่นหนึ่งรอบ (เริ่มใหม่ = parent เปลี่ยน key)
 *
 * เวลา: ใช้นาฬิกาของ AudioContext (getOutputTimestamp = เวลาที่ลำโพงกำลังเล่นจริง)
 * แล้วเทียบกับ performance.now() ทั้งตอนวาดและตอนรับปุ่ม (event.timeStamp)
 * จึงตัดสินตามจังหวะที่ "ได้ยิน" ไม่ใช่ตามเฟรมที่บังเอิญวาด
 */

interface JimGameProps {
    ctx: AudioContext;
    buffer: AudioBuffer;
    chart: JimChart;
    settings: JimSettings;
    paused: boolean;
    onPause: () => void;
    onFinish: (result: JimResult) => void;
}

const Canvas = styled.canvas`
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    touch-action: none;
    user-select: none;
    will-change: transform;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
`;

/** หลังโน้ตสุดท้ายผ่านไปเท่านี้ (วินาที) ถือว่าจบ ไม่ต้องรอเพลง outro ยาว ๆ */
const END_AFTER_LAST_NOTE = 3;

export const JimGame = ({ ctx, buffer, chart, settings, paused, onPause, onFinish }: JimGameProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const pausedRef = useRef(paused);
    const onPauseRef = useRef(onPause);
    const onFinishRef = useRef(onFinish);
    pausedRef.current = paused;
    onPauseRef.current = onPause;
    onFinishRef.current = onFinish;

    useEffect(() => {
        if (paused) void ctx.suspend();
        else void ctx.resume();
    }, [paused, ctx]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const g = canvas?.getContext("2d");
        if (!canvas || !g) return;

        /* --- layout ---------------------------------------------------- */
        const lanes = chart.lanes;
        const keys = settings.keyMap[lanes];
        let layout: Layout = computeLayout(1, 1, lanes);
        let drewPaused = false;
        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(rect.width * dpr);
            canvas.height = Math.round(rect.height * dpr);
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            layout = computeLayout(rect.width, rect.height, lanes);
            drewPaused = false; // เปลี่ยนขนาด canvas = ภาพถูกล้าง ต้องวาดใหม่แม้หยุดอยู่
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(canvas);

        /* --- เสียง ------------------------------------------------------ */
        const judge = createJudge(chart.notes, lanes);
        const speed = settings.speed;
        const visibleSec = layout.judgeY / pxPerSecond(layout, speed);
        const firstNote = chart.notes[0]?.time ?? 0;
        const lead = Math.max(1.2, visibleSec + 0.5 - firstNote);
        const lastNoteEnd = chart.notes.reduce((m, n) => Math.max(m, n.end ?? n.time), 0);

        const gain = ctx.createGain();
        gain.gain.value = settings.volume / 100;
        gain.connect(ctx.destination);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(gain);
        const startAt = ctx.currentTime + lead;
        src.start(startAt);
        const offset = settings.offsetMs / 1000;

        const clock = createAudioClock(ctx);
        const frameClock = clock.frame;
        const eventClock = clock.at;
        const songTime = (clock: number) => clock - startAt - offset;

        /* --- ผลการกด -------------------------------------------------- */
        const effects: HitEffect[] = [];
        let popup: Popup | null = null;
        const onEvent = (ev: JudgeEvent) => {
            const now = performance.now();
            if (ev.judgment !== "miss") {
                effects.push({ lane: ev.lane, at: now, judgment: ev.judgment });
                if (effects.length > 24) effects.shift();
            }
            // หางโน้ตค้างที่จบสวยไม่ต้องเด้งคำซ้ำ ให้เห็นแค่วงเอฟเฟกต์
            if (ev.part === "head" || ev.judgment === "miss") popup = { judgment: ev.judgment, delta: ev.delta, at: now };
        };

        const pressCount = new Array(lanes).fill(0);
        const pressed = new Array(lanes).fill(false);
        const down = (lane: number, perf: number) => {
            pressCount[lane]++;
            if (pressCount[lane] > 1) return;
            pressed[lane] = true;
            if (pausedRef.current) return;
            const ev = pressLane(judge, lane, songTime(eventClock(perf)));
            if (ev) onEvent(ev);
        };
        const up = (lane: number, perf: number) => {
            if (pressCount[lane] === 0) return;
            pressCount[lane]--;
            if (pressCount[lane] > 0) return;
            pressed[lane] = false;
            const ev = releaseLane(judge, lane, songTime(eventClock(perf)));
            if (ev) onEvent(ev);
        };

        /* --- คีย์บอร์ด -------------------------------------------------- */
        const keysDown = new Set<string>();
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.code === "F2") {
                e.preventDefault();
                stats.show = !stats.show;
                return;
            }
            if (e.code === "Escape" || e.code === "KeyP") {
                e.preventDefault();
                if (!pausedRef.current) onPauseRef.current();
                return;
            }
            const lane = keys.indexOf(e.code);
            if (lane < 0) return;
            e.preventDefault();
            if (e.repeat || keysDown.has(e.code)) return;
            keysDown.add(e.code);
            down(lane, e.timeStamp);
        };
        const onKeyUp = (e: KeyboardEvent) => {
            const lane = keys.indexOf(e.code);
            if (lane < 0 || !keysDown.has(e.code)) return;
            keysDown.delete(e.code);
            up(lane, e.timeStamp);
        };

        /* --- แตะจอ / เมาส์ ------------------------------------------------ */
        const pointerLane = new Map<number, number>();
        const onPointerDown = (e: PointerEvent) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const lane = laneAtX(layout, e.clientX - rect.left);
            try {
                canvas.setPointerCapture(e.pointerId);
            } catch {
                /* pointer อาจหายไปแล้ว */
            }
            pointerLane.set(e.pointerId, lane);
            down(lane, e.timeStamp);
        };
        const onPointerUp = (e: PointerEvent) => {
            const lane = pointerLane.get(e.pointerId);
            if (lane === undefined) return;
            pointerLane.delete(e.pointerId);
            up(lane, e.timeStamp);
        };
        const onContextMenu = (e: Event) => e.preventDefault();
        const onVisibility = () => {
            if (document.hidden && !pausedRef.current) onPauseRef.current();
        };

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        canvas.addEventListener("pointerdown", onPointerDown);
        canvas.addEventListener("pointerup", onPointerUp);
        canvas.addEventListener("pointercancel", onPointerUp);
        canvas.addEventListener("contextmenu", onContextMenu);
        document.addEventListener("visibilitychange", onVisibility);

        /* --- จบเพลง ---------------------------------------------------- */
        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            updateJudge(judge, Infinity);
            onFinishRef.current(resultOf(judge));
        };
        src.onended = finish;

        /* --- loop ------------------------------------------------------ */
        const isCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
        const keyLabels = isCoarse ? null : keys.map(keyLabel);
        let raf = 0;
        const stats = createFrameStats();
        /* ระหว่างหยุดชั่วคราวภาพนิ่งอยู่แล้ว — วาดเฟรมเดียวพอ ไม่งั้นเบราว์เซอร์ต้อง blur
           แผงหยุดชั่วคราวใหม่ทุกเฟรม และสถิติ F2 จะนับเวลาเพลงที่หยุดเป็น "ก้าวแกว่ง" */
        const frame = (rafTime: number) => {
            raf = requestAnimationFrame(frame);
            const audioNow = frameClock(rafTime);
            const t = songTime(audioNow);
            if (pausedRef.current) {
                stats.reset();
                if (drewPaused) return;
                drewPaused = true;
            } else {
                drewPaused = false;
                stats.tick(rafTime, audioNow - startAt, clock.lastError());
            }
            if (!pausedRef.current && !finished) {
                for (const ev of updateJudge(judge, t)) onEvent(ev);
                if (t > lastNoteEnd + END_AFTER_LAST_NOTE && judge.judged >= judge.total) {
                    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
                    finish();
                }
            }
            const state: FrameState = {
                t,
                now: performance.now(),
                chart,
                judge,
                pressed,
                keyLabels,
                pxPerSec: pxPerSecond(layout, speed),
                effects,
                popup,
                score: scoreOf(judge),
            };
            drawFrame(g, layout, state);
            if (stats.show) drawFrameStats(g, stats.summary(), layout.W);
            else if (stats.lowFps(rafTime)) drawLowFpsWarning(g, stats.summary().fps, layout.W);
        };
        raf = requestAnimationFrame(frame);

        return () => {
            cancelAnimationFrame(raf);
            finished = true;
            src.onended = null;
            try {
                src.stop();
            } catch {
                /* ยังไม่เริ่ม/หยุดไปแล้ว */
            }
            src.disconnect();
            gain.disconnect();
            ro.disconnect();
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            canvas.removeEventListener("pointerdown", onPointerDown);
            canvas.removeEventListener("pointerup", onPointerUp);
            canvas.removeEventListener("pointercancel", onPointerUp);
            canvas.removeEventListener("contextmenu", onContextMenu);
            document.removeEventListener("visibilitychange", onVisibility);
        };
        // ตั้งใจให้รันครั้งเดียวต่อ mount — parent เปลี่ยน key เมื่อต้องการเริ่มใหม่
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return <Canvas ref={canvasRef} aria-label="สนามเกม MUDMUE Jim" />;
};
