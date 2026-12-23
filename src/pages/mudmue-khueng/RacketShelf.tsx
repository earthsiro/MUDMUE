import { useEffect, useRef } from "react";

import type { Inset } from "./racketScene";
import { createShelfScene } from "./shelfScene";
import { khuengRackets } from "../../configs/khuengRackets";
import styled from "styled-components";

const Host = styled.div`
    position: absolute;
    inset: 0;
    cursor: grab;

    canvas {
        position: absolute;
        inset: 0;
        display: block;
        touch-action: none;
    }
`;

interface Props {
    index: number;
    inset: Inset;
    onIndex: (index: number) => void;
    onChoose: () => void;
}

/** ชั้นวางไม้ 3D — เครื่องที่ไม่มี WebGL ยังเลือกจากปุ่มชื่อไม้ในแถบล่างได้ */
export const RacketShelf = ({ index, inset, onIndex, onChoose }: Props) => {
    const host = useRef<HTMLDivElement>(null);
    const scene = useRef<ReturnType<typeof createShelfScene>>();
    const first = useRef(index);
    const events = useRef({ onIndex, onChoose });
    events.current = { onIndex, onChoose };

    useEffect(() => {
        try {
            scene.current = createShelfScene(host.current!, khuengRackets, first.current, {
                onIndex: (i) => events.current.onIndex(i),
                onChoose: () => events.current.onChoose(),
            });
        } catch {
            return; // ไม่มี WebGL
        }
        return () => {
            scene.current?.dispose();
            scene.current = undefined;
        };
    }, []);
    useEffect(() => scene.current?.setInset(inset), [inset]);
    useEffect(() => scene.current?.go(index), [index]);

    return <Host ref={host} role="img" aria-label={`ชั้นวางไม้ ตอนนี้อยู่ที่ ${khuengRackets[index].name}`} />;
};
