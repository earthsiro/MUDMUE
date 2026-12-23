import { cardSurface, color, radius } from "../../styles/theme";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

import type { Point } from "../../helpers/khueng";
import type { RacketSpec } from "../../configs/khuengRackets";
import type { SceneEvents, SceneState, ViewName } from "./racketScene";
import { createRacketScene } from "./racketScene";
import styled from "styled-components";

const Stage = styled.div`
    position: relative;
    ${cardSurface}
    background: radial-gradient(circle at 50% 42%, ${color.page}, ${color.blobLilac});
    border-radius: ${radius.lg};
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

export type StageHandle = Pick<ReturnType<typeof createRacketScene>, "view" | "hit" | "follow">;

interface Props extends SceneEvents {
    spec: RacketSpec;
    state: SceneState;
    view: ViewName;
    tag?: string;
}

/** จอ 3D หนึ่งจอ = ไม้หนึ่งอันที่ความตึงหนึ่งค่า */
export const RacketStage = forwardRef<StageHandle, Props>(({ spec, state, view, tag, onTap, onCamera }, ref) => {
    const host = useRef<HTMLDivElement>(null);
    const scene = useRef<ReturnType<typeof createRacketScene>>();
    const events = useRef({ onTap, onCamera });
    const [failed, setFailed] = useState(false);
    events.current = { onTap, onCamera };

    useEffect(() => {
        try {
            scene.current = createRacketScene(host.current!, spec, {
                onTap: (p) => events.current.onTap(p),
                onCamera: (position, target) => events.current.onCamera(position, target),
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
    useEffect(() => scene.current?.view(view), [view, spec]);

    useImperativeHandle(ref, () => ({
        view: (name: ViewName) => scene.current?.view(name),
        hit: (p: Point) => scene.current?.hit(p),
        follow: (...camera) => scene.current?.follow(...camera),
    }));

    return (
        <Stage ref={host} role="img" aria-label={`โมเดล 3D ของ ${spec.name}${tag ? ` ${tag}` : ""}`}>
            {failed && <p>เบราว์เซอร์นี้แสดงภาพ 3D ไม่ได้</p>}
            {tag && <Tag>{tag}</Tag>}
            {!failed && state.exaggeration > 1 && <Legend>ทรงก่อนขึงเอ็น</Legend>}
        </Stage>
    );
});
RacketStage.displayName = "RacketStage";
