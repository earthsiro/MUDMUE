import {
    Chip,
    Corner,
    Dock,
    Facts,
    MainAction,
    Modes,
    NameButton,
    Picker,
    Rackets,
    Room,
    RoundButton,
    Row,
    ShelfNames,
    SideTag,
    Slider,
    Sources,
    Stepper,
    Tools,
    Top,
} from "./khueng.styles";
import { HIT_DELAY_S, SLOW_MOTION } from "./racketScene";
import { IconChevronLeft, IconChevronRight } from "../../components/appIcons";
import type { Inset, SceneState, ViewName } from "./racketScene";
import { LBS, SECOND_SOUND_S, SHOTS, mm } from "./khuengControls";
import { daysBetween, remainingTension, stringPitch } from "../../helpers/khuengTension";
import { frameDeform, sweetSpot } from "../../helpers/khueng";
import { getStrungOn, saveStrungOn } from "../../services/khuengService";
import { playHit, pluck, silence } from "./khuengSound";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { Point } from "../../helpers/khueng";
import { RacketShelf } from "./RacketShelf";
import { RacketStage } from "./RacketStage";
import { Sheet } from "../../components/Sheet";
import type { StageHandle } from "./RacketStage";
import { impact } from "../../helpers/khuengImpact";
import { khuengRackets } from "../../configs/khuengRackets";

type Mode = "string" | "hit" | "age" | "look";

const MODES: { name: Mode; label: string; view: ViewName }[] = [
    { name: "string", label: "ขึงเอ็น", view: "head" },
    { name: "hit", label: "ตีลูก", view: "hit" },
    { name: "age", label: "อายุเอ็น", view: "head" },
    { name: "look", label: "ชมไม้", view: "whole" },
];

const LOOKS: { name: ViewName; label: string }[] = [
    { name: "whole", label: "ทั้งอัน" },
    { name: "head", label: "หัวไม้" },
    { name: "frame", label: "ลายกรอบ" },
    { name: "shaft", label: "ก้าน" },
];

const CROSS_DIFF = { min: -2, max: 4, step: 0.5 };
const signed = (v: number) => `${v >= 0 ? "+" : ""}${v}`;

/** MUDMUE Khueng (ขึง) — ไม้เต็มจอ ปรับความตึงด้วยวงแหวนรอบหัวไม้ เครื่องมือแยกตามโหมดอยู่ในแถบล่าง */
export const MudmueKhuengPage = () => {
    const [index, setIndex] = useState(0);
    const spec = khuengRackets[index];
    const [mode, setMode] = useState<Mode>("string");
    const [view, setView] = useState<ViewName>("head");
    const [lbs, setLbs] = useState(spec.strungLbs);
    const [otherLbs, setOtherLbs] = useState(30);
    const [diff, setDiff] = useState(0);
    const [squeeze, setSqueeze] = useState(true);
    const [spot, setSpot] = useState(false);
    const [speed, setSpeed] = useState(40);
    const [compare, setCompare] = useState(false);
    const [sound, setSound] = useState(true);
    const [picked, setPicked] = useState<Point>();
    const [strungOn, setStrungOn] = useState(() => getStrungOn(spec.id));
    /** อันที่อยู่กลางชั้นวาง · undefined = ชั้นปิดอยู่ */
    const [shelfIndex, setShelfIndex] = useState<number>();
    const [showSources, setShowSources] = useState(false);

    const stages = useRef<(StageHandle | null)[]>([]);
    const top = useRef<HTMLDivElement>(null);
    const dock = useRef<HTMLElement>(null);
    const [inset, setInset] = useState<Inset>({ top: 0, bottom: 0 });

    /* ไม้อยู่กลางช่องว่างระหว่างแถบบนกับแถบล่างเสมอ */
    useLayoutEffect(() => {
        const measure = () =>
            setInset({ top: top.current!.offsetHeight + 16, bottom: dock.current!.offsetHeight + 24 });
        const observer = new ResizeObserver(measure);
        observer.observe(top.current!);
        observer.observe(dock.current!);
        measure();
        return () => observer.disconnect();
    }, []);
    useEffect(() => silence, []);

    const split = compare && mode === "hit";
    const states = useMemo(() => {
        const at = (mainLbs: number): SceneState => ({
            mainLbs,
            crossLbs: mainLbs + diff,
            exaggeration: squeeze && mode === "string" ? 10 : 1,
            showSweetSpot: spot && mode === "string",
            hitSpeed: speed,
            showDial: mode === "string",
        });
        return split ? [at(lbs), at(otherLbs)] : [at(lbs)];
    }, [lbs, otherLbs, diff, squeeze, spot, speed, mode, split]);

    const middle = { x: 0, y: sweetSpot(spec, lbs, lbs + diff).y };
    const average = (s: SceneState) => (s.mainLbs + s.crossLbs) / 2;
    const bounces = states.map((s) => impact(spec, { ...s, speed, hit: picked ?? middle }));
    const both = (value: (i: number) => string) => states.map((_, i) => value(i)).join(" / ");
    const frame = frameDeform(lbs, lbs + diff);

    const today = new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd ตามเวลาเครื่อง
    const days = daysBetween(strungOn, today);
    const left = days === null ? null : remainingTension(spec.strungLbs, days);

    const tune = (next: number) => {
        silence();
        setLbs(next);
        if (sound) pluck(next + diff / 2);
    };
    const go = (next: Mode) => {
        silence();
        setMode(next);
        setView(MODES.find((m) => m.name === next)!.view);
    };
    const pick = (next: number) => {
        silence();
        const at = (next + khuengRackets.length) % khuengRackets.length;
        setIndex(at);
        setLbs(khuengRackets[at].strungLbs);
        setDiff(0);
        setPicked(undefined);
        setShelfIndex(undefined);
        setStrungOn(getStrungOn(khuengRackets[at].id));
    };
    /** ลูกศรบนแถบชื่อ: ชั้นเปิดอยู่ = เลื่อนชั้น ปิดอยู่ = เปลี่ยนไม้เลย */
    const step = (by: number) => {
        if (shelfIndex === undefined) pick(index + by);
        else setShelfIndex((shelfIndex + by + khuengRackets.length) % khuengRackets.length);
    };
    const hit = (p: Point) => {
        silence();
        stages.current.forEach((s) => s?.hit(p));
        if (sound) states.forEach((s, i) => playHit(average(s), speed / 40, HIT_DELAY_S + i * SECOND_SOUND_S));
    };

    return (
        <Room>
            <Rackets
                $split={split}
                $hidden={shelfIndex !== undefined}
                // ไม้จางหายหลังแถบล่าง ไม่โผล่ออกมาข้างใต้
                style={{ maskImage: `linear-gradient(black calc(100% - ${inset.bottom}px), transparent calc(100% - ${inset.bottom / 2}px))` }}
            >
                {states.map((s, i) => (
                    <RacketStage
                        key={i}
                        ref={(handle) => {
                            stages.current[i] = handle;
                        }}
                        spec={spec}
                        state={s}
                        view={view}
                        inset={inset}
                        tag={split ? `${"AB"[i]} ${s.mainLbs} lbs` : undefined}
                        dentLabel={`ยุบ ~${bounces[i].depth.toFixed(1)} mm`}
                        onDial={tune}
                        onTap={(p) => {
                            if (mode !== "hit") return;
                            setPicked(p);
                            hit(p);
                        }}
                        onCamera={(...camera) => stages.current[1 - i]?.follow(...camera)}
                    />
                ))}
                {split &&
                    states.map((s, i) => (
                        <SideTag key={i} $right={i === 1} style={{ top: inset.top }}>
                            {"AB"[i]} {s.mainLbs} lbs
                        </SideTag>
                    ))}
            </Rackets>
            {shelfIndex !== undefined && (
                <RacketShelf
                    index={shelfIndex}
                    inset={inset}
                    onIndex={setShelfIndex}
                    onChoose={() => pick(shelfIndex)}
                />
            )}

            <Top ref={top}>
                <Picker>
                    <RoundButton aria-label="ไม้ก่อนหน้า" onClick={() => step(-1)}>
                        <IconChevronLeft size={20} />
                    </RoundButton>
                    <NameButton
                        aria-expanded={shelfIndex !== undefined}
                        onClick={() => {
                            silence();
                            setShelfIndex(shelfIndex === undefined ? index : undefined);
                        }}
                    >
                        {khuengRackets[shelfIndex ?? index].name}
                    </NameButton>
                    <RoundButton aria-label="ไม้ถัดไป" onClick={() => step(1)}>
                        <IconChevronRight size={20} />
                    </RoundButton>
                </Picker>
                <Corner>
                    <Chip
                        aria-pressed={sound}
                        onClick={() => {
                            silence();
                            setSound(!sound);
                        }}
                    >
                        เสียง
                    </Chip>
                    <Chip onClick={() => setShowSources(true)}>ที่มาของตัวเลข</Chip>
                </Corner>
            </Top>

            <Dock ref={dock} aria-label="เครื่องมือ">
                {shelfIndex !== undefined ? (
                    <Tools>
                        <ShelfNames role="group" aria-label="ไม้บนชั้น">
                            {khuengRackets.map((r, i) => (
                                <Chip key={r.id} aria-pressed={shelfIndex === i} onClick={() => setShelfIndex(i)}>
                                    {r.name}
                                </Chip>
                            ))}
                        </ShelfNames>
                        <Row>
                            <Chip onClick={() => setShelfIndex(undefined)}>ยกเลิก</Chip>
                            <MainAction onClick={() => pick(shelfIndex)}>หยิบไม้นี้</MainAction>
                        </Row>
                    </Tools>
                ) : (
                    <>
                        <Modes role="group" aria-label="โหมด">
                            {MODES.map((m) => (
                                <button key={m.name} aria-pressed={mode === m.name} onClick={() => go(m.name)}>
                                    {m.label}
                                </button>
                            ))}
                        </Modes>

                        {mode === "string" && (
                            <Tools>
                                <Slider>
                                    เอ็นตั้ง {lbs} lbs
                                    <input type="range" {...LBS} value={lbs} onChange={(e) => tune(+e.target.value)} />
                                </Slider>
                                <Row>
                                    <Stepper role="group" aria-label="เอ็นนอนต่างจากเอ็นตั้ง">
                                        <RoundButton
                                            aria-label="ลดเอ็นนอน"
                                            disabled={diff <= CROSS_DIFF.min}
                                            onClick={() => setDiff(diff - CROSS_DIFF.step)}
                                        >
                                            −
                                        </RoundButton>
                                        <span aria-live="polite">เอ็นนอน {signed(diff)} lbs</span>
                                        <RoundButton
                                            aria-label="เพิ่มเอ็นนอน"
                                            disabled={diff >= CROSS_DIFF.max}
                                            onClick={() => setDiff(diff + CROSS_DIFF.step)}
                                        >
                                            +
                                        </RoundButton>
                                    </Stepper>
                                    <Chip aria-pressed={squeeze} onClick={() => setSqueeze(!squeeze)}>
                                        ขยายการบีบ 10 เท่า
                                    </Chip>
                                    <Chip aria-pressed={spot} onClick={() => setSpot(!spot)}>
                                        Sweet spot
                                    </Chip>
                                </Row>
                                <Facts aria-label="ความกว้างหัวที่เปลี่ยนจากก่อนขึง ขนาดจริงโดยประมาณ">
                                    <div>
                                        <dt>กว้างช่วงบน</dt>
                                        <dd>{mm(frame.top)}</dd>
                                    </div>
                                    <div>
                                        <dt>กลาง</dt>
                                        <dd>{mm(frame.middle)}</dd>
                                    </div>
                                    <div>
                                        <dt>ล่าง</dt>
                                        <dd>{mm(frame.bottom)}</dd>
                                    </div>
                                </Facts>
                            </Tools>
                        )}

                        {mode === "hit" && (
                            <Tools>
                                {split && (
                                    <div>
                                        <Slider>
                                            A {lbs} lbs
                                            <input type="range" {...LBS} value={lbs} onChange={(e) => tune(+e.target.value)} />
                                        </Slider>
                                        <Slider>
                                            B {otherLbs} lbs
                                            <input
                                                type="range"
                                                {...LBS}
                                                value={otherLbs}
                                                onChange={(e) => {
                                                    setOtherLbs(+e.target.value);
                                                    if (sound) pluck(+e.target.value + diff / 2);
                                                }}
                                            />
                                        </Slider>
                                    </div>
                                )}
                                <Row>
                                    {SHOTS.map((shot) => (
                                        <Chip
                                            key={shot.speed}
                                            aria-pressed={speed === shot.speed}
                                            onClick={() => {
                                                silence();
                                                setSpeed(shot.speed);
                                            }}
                                        >
                                            {shot.label}
                                        </Chip>
                                    ))}
                                    <Chip
                                        aria-pressed={compare}
                                        onClick={() => {
                                            silence();
                                            setCompare(!compare);
                                        }}
                                    >
                                        เทียบ 2 ความตึง
                                    </Chip>
                                    <MainAction
                                        onClick={() => {
                                            setPicked(undefined);
                                            hit(middle);
                                        }}
                                    >
                                        ปล่อยลูก
                                    </MainAction>
                                </Row>
                                <Facts>
                                    <div>
                                        <dt>เอ็นยุบ</dt>
                                        <dd>~{both((i) => bounces[i].depth.toFixed(1))} mm</dd>
                                    </div>
                                    <div>
                                        <dt>แตะเอ็น</dt>
                                        <dd>~{both((i) => bounces[i].contactMs.toFixed(2))} ms</dd>
                                    </div>
                                    <div>
                                        <dt>หัวไม้บิด</dt>
                                        <dd>~{Math.abs(bounces[0].twist).toFixed(0)}°</dd>
                                    </div>
                                </Facts>
                                <p style={{ textAlign: "center" }}>แตะบนเอ็นเพื่อเลือกจุดที่ลูกโดน ภาพช้ากว่าจริง {SLOW_MOTION} เท่า</p>
                            </Tools>
                        )}

                        {mode === "age" && (
                            <Tools>
                                <Row>
                                    <label>
                                        ขึ้นเอ็น {spec.strungLbs} lbs เมื่อ
                                        <input
                                            type="date"
                                            max={today}
                                            value={strungOn}
                                            onChange={(e) => {
                                                setStrungOn(e.target.value);
                                                saveStrungOn(spec.id, e.target.value);
                                            }}
                                        />
                                    </label>
                                </Row>
                                {left ? (
                                    <>
                                        <Facts>
                                            <div>
                                                <dt>ผ่านมา</dt>
                                                <dd>{days} วัน</dd>
                                            </div>
                                            <div>
                                                <dt>น่าจะเหลือ</dt>
                                                <dd>
                                                    ~{left.likely.toFixed(1)} lbs ({left.low.toFixed(1)}–{left.high.toFixed(1)})
                                                </dd>
                                            </div>
                                        </Facts>
                                        <Row>
                                            <MainAction
                                                onClick={() => {
                                                    go("string");
                                                    tune(Math.max(LBS.min, Math.round(left.likely * 2) / 2));
                                                }}
                                            >
                                                ดูไม้ที่ความตึงนี้
                                            </MainAction>
                                        </Row>
                                    </>
                                ) : (
                                    <p style={{ textAlign: "center" }} role={strungOn ? "alert" : undefined}>
                                        {strungOn ? "วันที่ต้องไม่เกินวันนี้" : "ใส่วันที่ แล้วดูว่าตอนนี้น่าจะเหลือกี่ปอนด์"}
                                    </p>
                                )}
                            </Tools>
                        )}

                        {mode === "look" && (
                            <Tools>
                                <Row>
                                    {LOOKS.map((l) => (
                                        <Chip
                                            key={l.name}
                                            aria-pressed={view === l.name}
                                            onClick={() => {
                                                setView(l.name);
                                                // กดซ้ำ = กลับมุมตั้งต้นหลังหมุนเอง
                                                if (view === l.name) stages.current[0]?.view(l.name, true);
                                            }}
                                        >
                                            {l.label}
                                        </Chip>
                                    ))}
                                </Row>
                                <p style={{ textAlign: "center" }}>ลากเพื่อหมุน เลื่อนล้อหรือถ่างนิ้วเพื่อซูม</p>
                            </Tools>
                        )}
                    </>
                )}
            </Dock>

            <Sheet open={showSources} onClose={() => setShowSources(false)} title="ที่มาของตัวเลข">
                <Sources>
                    <li>ทุกค่าเป็นค่าประมาณไว้ดูแนวโน้ม ไม่ใช่ผลวัดของไม้รุ่นนี้</li>
                    <li>กรอบโดนบีบ: มาจากการทดลองขึงไม้รุ่นอื่นไม่กี่อัน ตัวเลขเป็นขนาดจริงเสมอ แม้ภาพจะขยาย 10 เท่า</li>
                    <li>เอ็นยุบ: คิดจากเวลาที่ลูกแตะเอ็นราว 1.4 ms ไม่ได้หักหัวลูกยุบและก้านงอ ของจริงน่าจะยุบน้อยกว่านี้</li>
                    <li>แรงตีแต่ละแบบ มุมที่หัวไม้บิด และขนาดของ sweet spot เป็นค่าสมมติ</li>
                    <li>เสียง: สังเคราะห์จากค่าที่มีคนวัดไว้ราว 1,135 Hz ที่ 26 lbs ตอนนี้ราว {Math.round(stringPitch(average(states[0])) / 10) * 10} Hz</li>
                    <li>เอ็นหย่อน: คนขึ้นเอ็นบอกกันว่าวันแรกหย่อน 5–10% หลังจากนั้นเป็นการคาดเดา และไม่ได้คิดว่าตีบ่อยแค่ไหน</li>
                    <li>ทรงหัวและแนวเอ็นวัดจากรูปไม้จริงที่ขึง {spec.strungLbs} lbs ส่วนความหนากรอบ สี และลายเป็นค่าประมาณ</li>
                </Sources>
            </Sheet>
        </Room>
    );
};
