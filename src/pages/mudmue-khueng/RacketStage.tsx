import { color, radius, shadow } from "../../styles/theme";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

import type { Point } from "../../helpers/khueng";
import type { RacketSpec } from "../../configs/khuengRackets";
import type { Anchors, Inset, SceneEvents, SceneState, ViewName } from "./racketScene";
import { createRacketScene } from "./racketScene";
import styled from "styled-components";

const Stage = styled.div`
    position: relative;
    min-width: 0;
    min-height: 0;
    overflow: hidden;

    canvas {
        position: absolute;
        inset: 0;
        display: block;
        touch-action: none;
    }
    p {
        padding: 16px;
    }
`;

/** ป้ายที่เกาะจุดในฉาก 3D — ฉากเป็นคนขยับผ่าน transform */
const Pin = styled.span`
    position: absolute;
    z-index: 1;
    left: 0;
    top: 0;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    pointer-events: none;
    visibility: hidden;
`;

const DialPin = styled(Pin)`
    padding: 5px 11px;
    border-radius: ${radius.pill};
    background: ${color.primary};
    color: ${color.onPrimary};
    box-shadow: ${shadow.primary};
    font-size: 16px;
`;

const DentPin = styled(Pin)`
    padding: 6px 12px;
    border-radius: ${radius.md};
    background: ${color.surface};
    color: ${color.ink};
    box-shadow: ${shadow.raised};
    font-size: 14px;

    &::before {
        content: "";
        position: absolute;
        right: 100%;
        top: 50%;
        width: 34px;
        border-top: 2px solid ${color.surface};
    }
    &[data-below]::before {
        display: none;
    }
`;

const pin = (el: HTMLElement | null, at: Anchors["dial"], shift: string) => {
    if (!el) return;
    el.style.visibility = at ? "inherit" : "hidden";
    if (at) el.style.transform = `translate(${at.x}px, ${at.y}px) ${shift}`;
};

export type StageHandle = Pick<ReturnType<typeof createRacketScene>, "view" | "hit" | "follow">;


interface Props extends Omit<SceneEvents, "onAnchors"> {
    spec: RacketSpec;
    state: SceneState;
    view: ViewName;
    tag?: string;
    inset: Inset;
    /** ข้อความข้างรอยยุบตอนลูกโดน */
    dentLabel: string;
}

/** จอ 3D หนึ่งจอ = ไม้หนึ่งอันที่ความตึงหนึ่งค่า */
export const RacketStage = forwardRef<StageHandle, Props>(({ spec, state, view, tag, inset, dentLabel, onTap, onCamera, onDial }, ref) => {
    const host = useRef<HTMLDivElement>(null);
    const scene = useRef<ReturnType<typeof createRacketScene>>();
    const dialPin = useRef<HTMLSpanElement>(null);
    const dentPin = useRef<HTMLSpanElement>(null);
    const events = useRef({ onTap, onCamera, onDial });
    const [failed, setFailed] = useState(false);
    events.current = { onTap, onCamera, onDial };

    useEffect(() => {
        try {
            scene.current = createRacketScene(host.current!, spec, {
                onTap: (p) => events.current.onTap(p),
                onCamera: (position, target) => events.current.onCamera(position, target),
                onDial: (lbs) => events.current.onDial?.(lbs),
                onAnchors: ({ dial, dent }) => {
                    pin(dialPin.current, dial, "translate(-50%, -50%)");
                    const el = dentPin.current;
                    if (!el) return;
                    // จอแคบไม่พอวางข้าง ๆ ก็ย้ายลงไปใต้จุดที่โดน
                    const below = !!dent && dent.x + 50 + el.offsetWidth > host.current!.clientWidth;
                    el.toggleAttribute("data-below", below);
                    pin(el, dent, below ? "translate(-50%, 40px)" : "translate(44px, -50%)");
                },
            });
        } catch {
            setFailed(true); // เครื่องไม่รองรับ WebGL
        }
        return () => {
            scene.current?.dispose();
            scene.current = undefined;
        };
    }, [spec]);

    useEffect(() => scene.current?.update(state), [state, spec]);
    const shownSpec = useRef<RacketSpec>();
    const { showDial } = state;
    useEffect(() => {
        // ไม้ใหม่เริ่มที่มุมนั้นเลย ไม้เดิมค่อยโคจรไป
        const glide =
            shownSpec.current === spec && !matchMedia("(prefers-reduced-motion: reduce)").matches;
        scene.current?.setInset(inset, glide);
        scene.current?.view(view, glide);
        if (inset.bottom) shownSpec.current = spec;
    }, [view, spec, inset, showDial]);

    useImperativeHandle(ref, () => ({
        view: (name: ViewName) => scene.current?.view(name),
        hit: (p: Point) => scene.current?.hit(p),
        follow: (...camera) => scene.current?.follow(...camera),
    }));

    return (
        <Stage ref={host} role="img" aria-label={`โมเดล 3D ของ ${spec.name}${tag ? ` ${tag}` : ""}`}>
            {failed && <p>เบราว์เซอร์นี้แสดงภาพ 3D ไม่ได้</p>}
            <DialPin ref={dialPin}>{state.mainLbs}</DialPin>
            <DentPin ref={dentPin}>{dentLabel}</DentPin>
        </Stage>
    );
});
RacketStage.displayName = "RacketStage";
