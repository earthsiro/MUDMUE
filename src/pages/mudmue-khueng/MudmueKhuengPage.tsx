import { cardSurface, color, focusRing, layout, radius, tap } from "../../styles/theme";
import { useEffect, useRef, useState } from "react";

import { PageHeader } from "../../components/PageHeader";
import type { SceneState, ViewName } from "./racketScene";
import type { RacketSpec } from "../../configs/khuengRackets";
import { SLOW_MOTION, createRacketScene } from "./racketScene";
import { frameDeform, sweetSpot } from "../../helpers/khueng";
import { impact } from "../../helpers/khuengImpact";
import { khuengRackets } from "../../configs/khuengRackets";
import styled from "styled-components";

const Page = styled.div`
    width: 100%;
    max-width: ${layout.pageMax};
    margin: 0 auto;
`;

const Body = styled.div`
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: 16px;
    padding: 0 24px 24px;

    @media (max-width: 860px) {
        grid-template-columns: minmax(0, 1fr);
        padding: 0 16px 16px;
    }
`;

const Stage = styled.div`
    position: relative;
    ${cardSurface}
    background: radial-gradient(circle at 50% 42%, ${color.page}, ${color.blobLilac});
    border-radius: ${radius.lg};
    height: min(68vh, 680px);
    min-height: 340px;
    overflow: hidden;

    canvas {
        display: block;
        touch-action: none;
    }
`;

const Legend = styled.span`
    position: absolute;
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

const Panel = styled.div`
    ${cardSurface}
    border-radius: ${radius.lg};
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    color: ${color.ink};

    label {
        display: block;
        font-size: 14px;
        font-weight: 600;
    }
    input[type="range"] {
        width: 100%;
        height: ${tap};
        accent-color: ${color.primary};
    }
    p {
        margin: 0;
        font-size: 13px;
        color: ${color.muted};
    }
`;

const Select = styled.select`
    display: block;
    width: 100%;
    height: ${tap};
    margin-top: 6px;
    padding: 0 12px;
    border-radius: ${radius.md};
    border: 1px solid ${color.lineStrong};
    background: ${color.surface};
    color: ${color.ink};
    font: inherit;
    font-size: 16px;
    cursor: pointer;

    &:focus-visible {
        outline: ${focusRing};
        outline-offset: 2px;
    }
`;

const Toggles = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
`;

const Toggle = styled.button`
    min-height: ${tap};
    padding: 0 16px;
    border-radius: ${radius.pill};
    border: 1px solid ${color.lineStrong};
    background: ${color.surface};
    color: ${color.ink};
    font: inherit;
    font-size: 14px;
    cursor: pointer;

    &[aria-pressed="true"] {
        background: ${color.primary};
        border-color: ${color.primary};
        color: ${color.onPrimary};
    }
    &:focus-visible {
        outline: ${focusRing};
        outline-offset: 2px;
    }
`;

const HitButton = styled(Toggle)`
    background: ${color.primary};
    border-color: ${color.primary};
    color: ${color.onPrimary};
    font-weight: 600;

    &:disabled {
        opacity: 0.5;
        cursor: default;
    }
`;

const Readout = styled.dl`
    margin: 0;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 4px 12px;
    font-size: 14px;

    dd {
        margin: 0;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
    }
`;

const VIEWS: { name: ViewName; label: string }[] = [
    { name: "head", label: "หัวไม้" },
    { name: "frame", label: "ลายกรอบ" },
    { name: "shaft", label: "ก้าน" },
    { name: "whole", label: "ทั้งอัน" },
    { name: "hit", label: "จังหวะตี" },
];

/** ความเร็วลูกเทียบกับไม้ (m/s) — ค่าสมมติให้เห็นความต่าง */
const SHOTS = [
    { speed: 10, label: "แตะเบา" },
    { speed: 25, label: "ตีโด่ง" },
    { speed: 40, label: "ตบ" },
];

const mm = (v: number) => `${v > 0.005 ? "+" : ""}${(Math.abs(v) < 0.005 ? 0 : v).toFixed(2)} mm`;

/** MUDMUE Khueng (ขึง) — ต้นแบบ: ดูไม้ 3D แล้วปรับความตึงเอ็น */
export const MudmueKhuengPage = () => {
    const [spec, setSpec] = useState(khuengRackets[0]);
    const host = useRef<HTMLDivElement>(null);
    const scene = useRef<ReturnType<typeof createRacketScene>>();
    const [failed, setFailed] = useState(false);
    const [view, setView] = useState<ViewName>("head");
    const [state, setState] = useState<SceneState>({
        mainLbs: spec.strungLbs,
        crossLbs: spec.strungLbs,
        exaggeration: 10,
        showSweetSpot: true,
        hitSpeed: 40,
    });
    const middle = { x: 0, y: sweetSpot(spec, state.mainLbs, state.crossLbs).y };
    const [hitPoint, setHitPoint] = useState(middle);

    useEffect(() => {
        try {
            scene.current = createRacketScene(host.current!, spec, (p) => {
                setHitPoint(p);
                scene.current?.hit(p);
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

    const set = (patch: Partial<SceneState>) => setState((s) => ({ ...s, ...patch }));
    const pick = (next: RacketSpec) => {
        setSpec(next);
        set({ mainLbs: next.strungLbs, crossLbs: next.strungLbs });
        setHitPoint(middle);
    };
    const hitMiddle = () => {
        setHitPoint(middle);
        setView("hit");
        scene.current?.view("hit");
        scene.current?.hit(middle);
    };
    const bounce = impact(spec, { ...state, speed: state.hitSpeed, hit: hitPoint });
    const d = frameDeform(state.mainLbs, state.crossLbs);
    const diff = state.crossLbs - state.mainLbs;

    return (
        <Page>
            <PageHeader
                crumbs={[{ name: "MUDMUE Khueng" }]}
                title="MUDMUE Khueng"
                subtitle="ขึงเอ็นแล้วหน้าไม้เปลี่ยนไปยังไง"
            />
            <Body>
                <Stage ref={host} role="img" aria-label={`โมเดล 3D ของ ${spec.name}`}>
                    {failed && <p>เบราว์เซอร์นี้แสดงภาพ 3D ไม่ได้</p>}
                    {!failed && state.exaggeration > 1 && <Legend>ทรงก่อนขึงเอ็น</Legend>}
                </Stage>
                <Panel>
                    <label>
                        ไม้
                        <Select
                            value={spec.id}
                            onChange={(e) => pick(khuengRackets.find((r) => r.id === e.target.value)!)}
                        >
                            {khuengRackets.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.name}
                                </option>
                            ))}
                        </Select>
                    </label>
                    <label>
                        เอ็นตั้ง {state.mainLbs} lbs
                        <input
                            type="range"
                            min={18}
                            max={35}
                            step={0.5}
                            value={state.mainLbs}
                            onChange={(e) => set({ mainLbs: +e.target.value, crossLbs: +e.target.value + diff })}
                        />
                    </label>
                    <label>
                        เอ็นนอน {state.crossLbs} lbs ({diff >= 0 ? "+" : ""}
                        {diff})
                        <input
                            type="range"
                            min={-2}
                            max={4}
                            step={0.5}
                            value={diff}
                            onChange={(e) => set({ crossLbs: state.mainLbs + +e.target.value })}
                        />
                    </label>
                    <Toggles>
                        <Toggle
                            aria-pressed={state.exaggeration > 1}
                            onClick={() => set({ exaggeration: state.exaggeration > 1 ? 1 : 10 })}
                        >
                            ดูกรอบโดนบีบ (ภาพเกินจริง 10 เท่า)
                        </Toggle>
                        <Toggle
                            aria-pressed={state.showSweetSpot}
                            onClick={() => set({ showSweetSpot: !state.showSweetSpot })}
                        >
                            Sweet spot
                        </Toggle>
                    </Toggles>
                    <Toggles role="group" aria-label="มุมมอง">
                        {VIEWS.map((v) => (
                            <Toggle
                                key={v.name}
                                aria-pressed={view === v.name}
                                onClick={() => {
                                    setView(v.name);
                                    scene.current?.view(v.name); // กดซ้ำ = กลับมุมตั้งต้นหลังหมุนเอง
                                }}
                            >
                                {v.label}
                            </Toggle>
                        ))}
                    </Toggles>
                    <Toggles role="group" aria-label="แรงตี">
                        {SHOTS.map((shot) => (
                            <Toggle
                                key={shot.speed}
                                aria-pressed={state.hitSpeed === shot.speed}
                                onClick={() => set({ hitSpeed: shot.speed })}
                            >
                                {shot.label}
                            </Toggle>
                        ))}
                    </Toggles>
                    <HitButton onClick={hitMiddle} disabled={failed}>
                        ปล่อยลูกกระทบเอ็น
                    </HitButton>
                    <p>หรือแตะบนหน้าเอ็นเพื่อเลือกจุดที่ลูกโดน ภาพช้ากว่าจริง {SLOW_MOTION} เท่า</p>
                    <Readout>
                        <dt>เอ็นยุบลึกสุด</dt>
                        <dd>~{bounce.depth.toFixed(1)} mm</dd>
                        <dt>ลูกแตะเอ็นนาน</dt>
                        <dd>~{bounce.contactMs.toFixed(2)} ms</dd>
                    </Readout>
                    <p>
                        ระยะยุบเป็นขนาดจริงโดยประมาณ ไม่ได้ขยาย คิดจากเวลาที่ลูกแตะเอ็นซึ่งมีคนวัดไว้ราว 1.4 ms
                        โดยไม่รวมหัวลูกยุบ ก้านงอ และกรอบบิด ของจริงจึงน่าจะยุบน้อยกว่านี้
                    </p>
                    <Readout>
                        <dt>กว้างช่วงบน</dt>
                        <dd>{mm(d.top)}</dd>
                        <dt>กว้างช่วงกลาง</dt>
                        <dd>{mm(d.middle)}</dd>
                        <dt>กว้างช่วงล่าง</dt>
                        <dd>{mm(d.bottom)}</dd>
                        <dt>ความยาวหัว</dt>
                        <dd>{mm(d.length)}</dd>
                    </Readout>
                    <p>ตัวเลขคือระยะที่เปลี่ยนจากก่อนขึงเอ็น เป็นขนาดจริงโดยประมาณเสมอ ไม่ได้คูณ 10 ตามภาพ</p>
                    <p>ประมาณจากการทดลองขึงไม้รุ่นอื่นไม่กี่อัน ใช้ดูแนวโน้ม ไม่ใช่ผลวัดของรุ่นนี้ ขนาดของ sweet spot เป็นภาพประกอบ</p>
                    <p>ทรงหัวและลายเอ็นวัดจากรูปไม้จริงที่ขึง {spec.strungLbs} lbs ความหนากรอบ สี และลายเป็นค่าประมาณ</p>
                </Panel>
            </Body>
        </Page>
    );
};
