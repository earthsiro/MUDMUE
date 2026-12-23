import { Body, HitButton, Page, Panel, Readout, Select, Stages, Toggle, Toggles } from "./khueng.styles";
import { HIT_DELAY_S, SLOW_MOTION } from "./racketScene";
import { frameDeform, sweetSpot } from "../../helpers/khueng";
import { playHit, silence } from "./khuengSound";
import { useEffect, useMemo, useRef, useState } from "react";

import { PageHeader } from "../../components/PageHeader";
import type { Point } from "../../helpers/khueng";
import { RacketStage } from "./RacketStage";
import type { SceneState, ViewName } from "./racketScene";
import type { StageHandle } from "./RacketStage";
import { StringAge } from "./StringAge";
import { impact } from "../../helpers/khuengImpact";
import { khuengRackets } from "../../configs/khuengRackets";
import { stringPitch } from "../../helpers/khuengTension";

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

const LBS = { min: 18, max: 35, step: 0.5 };
/** เสียงของ B ตามหลัง A ให้หูแยกออก (วินาที) */
const SECOND_SOUND_S = 0.6;

const mm = (v: number) => `${v > 0.005 ? "+" : ""}${(Math.abs(v) < 0.005 ? 0 : v).toFixed(2)} mm`;

/** MUDMUE Khueng (ขึง) — ดูไม้ 3D ปรับความตึงเอ็น แล้วปล่อยลูกกระทบ */
export const MudmueKhuengPage = () => {
    const [spec, setSpec] = useState(khuengRackets[0]);
    const stages = useRef<(StageHandle | null)[]>([]);
    const stageBox = useRef<HTMLDivElement>(null);
    const [view, setView] = useState<ViewName>("head");
    const [state, setState] = useState<SceneState>({
        mainLbs: spec.strungLbs,
        crossLbs: spec.strungLbs,
        exaggeration: 10,
        showSweetSpot: true,
        hitSpeed: 40,
    });
    const [compare, setCompare] = useState(false);
    const [otherLbs, setOtherLbs] = useState(30);
    const [sound, setSound] = useState(true);
    const [picked, setPicked] = useState<Point>();

    const diff = state.crossLbs - state.mainLbs;
    const other = useMemo(
        () => ({ ...state, mainLbs: otherLbs, crossLbs: otherLbs + state.crossLbs - state.mainLbs }),
        [state, otherLbs]
    );
    const shown = compare ? [state, other] : [state];
    const middle = { x: 0, y: sweetSpot(spec, state.mainLbs, state.crossLbs).y };
    const hitPoint = picked ?? middle;

    useEffect(() => silence, []);

    const set = (patch: Partial<SceneState>) => {
        silence();
        setState((s) => ({ ...s, ...patch }));
    };
    const setBoth = (lbs: number) => set({ mainLbs: lbs, crossLbs: lbs + diff });
    const pick = (id: string) => {
        const next = khuengRackets.find((r) => r.id === id)!;
        setSpec(next);
        setPicked(undefined);
        set({ mainLbs: next.strungLbs, crossLbs: next.strungLbs });
    };
    const goTo = (name: ViewName) => {
        setView(name);
        stages.current.forEach((s) => s?.view(name)); // กดซ้ำ = กลับมุมตั้งต้นหลังหมุนเอง
    };
    const hit = (p: Point) => {
        silence();
        stages.current.forEach((s) => s?.hit(p));
        if (sound) {
            shown.forEach((s, i) =>
                playHit((s.mainLbs + s.crossLbs) / 2, s.hitSpeed / 40, HIT_DELAY_S + i * SECOND_SOUND_S)
            );
        }
    };

    const results = shown.map((s) => ({
        frame: frameDeform(s.mainLbs, s.crossLbs),
        bounce: impact(spec, { ...s, speed: s.hitSpeed, hit: hitPoint }),
        pitch: stringPitch((s.mainLbs + s.crossLbs) / 2),
    }));
    const table = (caption: string, rows: [string, (r: (typeof results)[number]) => string][]) => (
        <Readout aria-label={caption}>
            {compare && (
                <thead>
                    <tr>
                        <th />
                        <th scope="col">A</th>
                        <th scope="col">B</th>
                    </tr>
                </thead>
            )}
            <tbody>
                {rows.map(([label, value]) => (
                    <tr key={label}>
                        <th scope="row">{label}</th>
                        {results.map((r, i) => (
                            <td key={i}>{value(r)}</td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </Readout>
    );

    return (
        <Page>
            <PageHeader
                crumbs={[{ name: "MUDMUE Khueng" }]}
                title="MUDMUE Khueng"
                subtitle="ขึงเอ็นแล้วหน้าไม้เปลี่ยนไปยังไง"
            />
            <Body>
                <Stages ref={stageBox} $split={compare}>
                    {shown.map((s, i) => (
                        <RacketStage
                            key={i}
                            ref={(handle) => {
                                stages.current[i] = handle;
                            }}
                            spec={spec}
                            state={s}
                            view={view}
                            tag={compare ? `${"AB"[i]} · ${s.mainLbs} lbs` : undefined}
                            onTap={(p) => {
                                setPicked(p);
                                hit(p);
                            }}
                            onCamera={(...camera) => stages.current[1 - i]?.follow(...camera)}
                        />
                    ))}
                </Stages>
                <Panel>
                    <label>
                        ไม้
                        <Select value={spec.id} onChange={(e) => pick(e.target.value)}>
                            {khuengRackets.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.name}
                                </option>
                            ))}
                        </Select>
                    </label>
                    <label>
                        {compare && "A: "}เอ็นตั้ง {state.mainLbs} lbs
                        <input type="range" {...LBS} value={state.mainLbs} onChange={(e) => setBoth(+e.target.value)} />
                    </label>
                    {compare && (
                        <label>
                            B: เอ็นตั้ง {otherLbs} lbs
                            <input
                                type="range"
                                {...LBS}
                                value={otherLbs}
                                onChange={(e) => {
                                    silence();
                                    setOtherLbs(+e.target.value);
                                }}
                            />
                        </label>
                    )}
                    <label>
                        เอ็นนอน {compare ? "ต่างจากเอ็นตั้ง" : `${state.crossLbs} lbs`} ({diff >= 0 ? "+" : ""}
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
                    <Toggles role="group" aria-label="มุมมอง">
                        {VIEWS.map((v) => (
                            <Toggle key={v.name} aria-pressed={view === v.name} onClick={() => goTo(v.name)}>
                                {v.label}
                            </Toggle>
                        ))}
                    </Toggles>
                    <Toggles>
                        <Toggle
                            aria-pressed={compare}
                            onClick={() => {
                                silence();
                                setCompare(!compare);
                            }}
                        >
                            เทียบสองความตึง
                        </Toggle>
                        <Toggle
                            aria-pressed={state.showSweetSpot}
                            onClick={() => set({ showSweetSpot: !state.showSweetSpot })}
                        >
                            Sweet spot
                        </Toggle>
                    </Toggles>

                    <h2>ตอนลูกโดนเอ็น</h2>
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
                        <Toggle
                            aria-pressed={sound}
                            onClick={() => {
                                silence();
                                setSound(!sound);
                            }}
                        >
                            เสียง
                        </Toggle>
                    </Toggles>
                    <HitButton
                        onClick={() => {
                            setPicked(undefined);
                            goTo("hit");
                            stageBox.current?.scrollIntoView({ block: "nearest" }); // จอมือถือ ปุ่มอยู่ใต้ไม้
                            hit(middle);
                        }}
                    >
                        ปล่อยลูกกระทบเอ็น
                    </HitButton>
                    <p>หรือแตะบนหน้าเอ็นเพื่อเลือกจุดที่ลูกโดน ภาพช้ากว่าจริง {SLOW_MOTION} เท่า</p>
                    {table("ผลตอนลูกโดนเอ็น", [
                        ["เอ็นยุบลึกสุด", (r) => `~${r.bounce.depth.toFixed(1)} mm`],
                        ["ลูกแตะเอ็นนาน", (r) => `~${r.bounce.contactMs.toFixed(2)} ms`],
                        ["หัวไม้บิด", (r) => `~${Math.abs(r.bounce.twist).toFixed(0)}°`],
                        ["เสียงเอ็น", (r) => `~${Math.round(r.pitch / 10) * 10} Hz`],
                    ])}
                    <p>
                        ใช้เทียบมากน้อย ไม่ใช่ผลวัดของไม้นี้ ระยะยุบคิดจากเวลาที่ลูกแตะเอ็นราว 1.4 ms
                        ของจริงน่าจะยุบน้อยกว่านี้ มุมบิดเป็นค่าสมมติ และเสียงเป็นเสียงสังเคราะห์
                    </p>

                    <h2>กรอบโดนบีบแค่ไหน</h2>
                    <Toggles>
                        <Toggle
                            aria-pressed={state.exaggeration > 1}
                            onClick={() => set({ exaggeration: state.exaggeration > 1 ? 1 : 10 })}
                        >
                            ดูกรอบโดนบีบ (ภาพเกินจริง 10 เท่า)
                        </Toggle>
                    </Toggles>
                    {table("ขนาดหัวที่เปลี่ยนจากก่อนขึงเอ็น", [
                        ["กว้างช่วงบน", (r) => mm(r.frame.top)],
                        ["กว้างช่วงกลาง", (r) => mm(r.frame.middle)],
                        ["กว้างช่วงล่าง", (r) => mm(r.frame.bottom)],
                        ["ความยาวหัว", (r) => mm(r.frame.length)],
                    ])}
                    <p>ตัวเลขคือระยะที่เปลี่ยนจากก่อนขึงเอ็น เป็นขนาดจริงโดยประมาณเสมอ ไม่ได้คูณ 10 ตามภาพ</p>
                    <p>ประมาณจากการทดลองขึงไม้รุ่นอื่นไม่กี่อัน ใช้ดูแนวโน้ม ไม่ใช่ผลวัดของรุ่นนี้ ขนาดของ sweet spot เป็นภาพประกอบ</p>
                    <p>ทรงหัวและลายเอ็นวัดจากรูปไม้จริงที่ขึง {spec.strungLbs} lbs ความหนากรอบ สี และลายเป็นค่าประมาณ</p>

                    <StringAge key={spec.id} spec={spec} onApply={setBoth} />
                </Panel>
            </Body>
        </Page>
    );
};
