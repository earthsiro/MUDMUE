import { cardSurface, color, radius, shadow } from "../../styles/theme";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

import type { Point } from "../../helpers/khueng";
import type { RacketSpec } from "../../configs/khuengRackets";
import type { Anchors, Inset, SceneEvents, SceneState, ViewName } from "./racketScene";
import { createRacketScene } from "./racketScene";
import styled, { css } from "styled-components";

const Stage = styled.div<{ $bare: boolean }>`
    position: relative;
    ${({ $bare }) =>
        !$bare &&
        css`
            ${cardSurface}
            background: radial-gradient(circle at 50% 42%, ${color.page}, ${color.blobLilac});
            border-radius: ${radius.lg};
        `}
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

const Legend = styled.span`
    position: absolute;
    z-index: 1;
    left: 16px;
    bottom: 14px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: ${color.ink};
    pointer-events: none;

    &::before {
        content: "";
        width: 22px;
        border-top: 2px solid ${color.primary};
    }
`;

const Tag = styled.strong`
    position: absolute;
    z-index: 1;
    left: 16px;
    top: 12px;
    font-size: 15px;
    color: ${color.ink};
    pointer-events: none;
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
    el.style.visibility = at ? "visible" : "hidden";
    if (at) el.style.transform = `translate(${at.x}px, ${at.y}px) ${shift}`;
};

export type StageHandle = Pick<ReturnType<typeof createRacketScene>, "view" | "hit" | "follow">;


interface Props extends Omit<SceneEvents, "onAnchors"> {
    spec: RacketSpec;
    state: SceneState;
    view: ViewName;
    tag?: string;
    /** ไม่มีกรอบการ์ด ให้ไม้ลอยบนพื้นหน้า */
    bare?: boolean;
    inset?: Inset;
    /** ข้อความข้างรอยยุบตอนลูกโดน */
    dentLabel?: string;
    /** เปลี่ยนมุมแบบโคจรไปหา แทนการตัดภาพ */
    animate?: boolean;
}

/** จอ 3D หนึ่งจอ = ไม้หนึ่งอันที่ความตึงหนึ่งค่า */
export const RacketStage = forwardRef<StageHandle, Props>(({ spec, state, view, tag, bare = false, inset, dentLabel, animate = false, onTap, onCamera, onDial }, ref) => {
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
                    if (!el?.textContent) return;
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
            animate && shownSpec.current === spec && !matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (inset) scene.current?.setInset(inset, glide);
        scene.current?.view(view, glide);
        if (!inset || inset.bottom) shownSpec.current = spec;
    }, [view, spec, animate, inset, showDial]);

    useImperativeHandle(ref, () => ({
        view: (name: ViewName) => scene.current?.view(name),
        hit: (p: Point) => scene.current?.hit(p),
        follow: (...camera) => scene.current?.follow(...camera),
    }));

    return (
        <Stage ref={host} $bare={bare} role="img" aria-label={`โมเดล 3D ของ ${spec.name}${tag ? ` ${tag}` : ""}`}>
            {failed && <p>เบราว์เซอร์นี้แสดงภาพ 3D ไม่ได้</p>}
            <DialPin ref={dialPin}>{state.mainLbs}</DialPin>
            <DentPin ref={dentPin}>{dentLabel}</DentPin>
            {tag && !bare && <Tag>{tag}</Tag>}
            {!failed && state.exaggeration > 1 && !bare && <Legend>ทรงก่อนขึงเอ็น</Legend>}
        </Stage>
    );
});
RacketStage.displayName = "RacketStage";
