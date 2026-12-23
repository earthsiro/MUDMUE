import { ChokButton, ChokCaption, ChokCard, ChokInput, chok } from "../../mudmue-pick/chok.styles";
import { defaultJimSettings, loadJimSettings, pingJimServer, saveJimSettings } from "../../../services/jimService";
import { useEffect, useState } from "react";

import { JIM_LANE_OPTIONS, JimLaneCount, JimSettings as JimSettingsType } from "../../../types/jim";
import { LANE_COLORS } from "../play/jimRenderer";
import { keyLabel } from "../jimLabels";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";

/**
 * ตั้งค่า MUDMUE Jim — บันทึกทันทีที่เปลี่ยน
 */

const Stack = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
`;

const Title = styled.h3`
    margin: 0 0 4px;
    font-size: 16px;
    font-weight: 700;
`;

const Help = styled.p`
    margin: 0 0 12px;
    font-size: 13px;
    color: ${chok.muted};
    line-height: 1.6;
`;

const KeyGroup = styled.div`
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr);
    align-items: center;
    gap: 10px;
    & + & {
        margin-top: 10px;
    }
    > b {
        font-size: 14px;
        color: ${chok.muted};
    }
`;

const KeyRow = styled.div<{ $n: number }>`
    display: grid;
    grid-template-columns: repeat(${({ $n }) => $n}, minmax(0, 60px));
    gap: 6px;
`;

const KeyCap = styled.button<{ $listening: boolean; $color: string }>`
    height: 56px;
    border-radius: 12px;
    font: inherit;
    font-size: 20px;
    font-weight: 800;
    cursor: pointer;
    color: ${chok.ink};
    background: ${({ $listening }) => ($listening ? chok.primaryTint : chok.surfaceAlt)};
    border: 2px solid ${({ $listening, $color }) => ($listening ? chok.primary : $color)};

    &:focus-visible {
        outline: 3px solid ${chok.primary};
        outline-offset: 2px;
    }
`;

const SliderRow = styled.label`
    display: grid;
    grid-template-columns: minmax(0, 1fr) 72px;
    align-items: center;
    gap: 12px;

    input[type="range"] {
        width: 100%;
        accent-color: ${chok.primary};
        height: 44px;
    }
    output {
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        text-align: right;
    }
`;

const InlineRow = styled.div`
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: center;
`;

export const JimSettings = () => {
    const [settings, setSettings] = useState<JimSettingsType>(loadJimSettings);
    const navigate = useNavigate();
    const [listening, setListening] = useState<{ k: JimLaneCount; lane: number } | null>(null);
    const [serverCheck, setServerCheck] = useState<"" | "ok" | "fail" | "checking">("");

    const update = (patch: Partial<JimSettingsType>) => {
        setSettings((prev) => {
            const next = { ...prev, ...patch };
            saveJimSettings(next);
            return next;
        });
    };

    // จับปุ่มถัดไปเมื่อกดเปลี่ยนปุ่มของ lane — ปุ่มซ้ำกับ lane อื่นจะสลับกันให้
    useEffect(() => {
        if (listening === null) return;
        const { k, lane } = listening;
        const onKey = (e: KeyboardEvent) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.code !== "Escape" && e.code !== "KeyP") {
                setSettings((prev) => {
                    const keys = [...prev.keyMap[k]];
                    const other = keys.indexOf(e.code);
                    if (other >= 0) keys[other] = keys[lane];
                    keys[lane] = e.code;
                    const next = { ...prev, keyMap: { ...prev.keyMap, [k]: keys } };
                    saveJimSettings(next);
                    return next;
                });
            }
            setListening(null);
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [listening]);

    const testServer = async () => {
        setServerCheck("checking");
        setServerCheck((await pingJimServer(settings.serverUrl)) ? "ok" : "fail");
    };

    return (
        <Stack>
            <ChokCard>
                <Title>ปุ่มของแต่ละ lane</Title>
                <Help>
                    กดที่ปุ่มแล้วกดคีย์ที่ต้องการ (Esc = ยกเลิก) · ใช้ตำแหน่งปุ่ม จึงกดได้แม้แป้นพิมพ์เป็นภาษาไทย ·
                    Esc / P ระหว่างเล่น = หยุดชั่วคราว
                </Help>
                {JIM_LANE_OPTIONS.map((k) => (
                    <KeyGroup key={k}>
                        <b>{k}K</b>
                        <KeyRow $n={k}>
                            {settings.keyMap[k].map((code, lane) => {
                                const active = listening?.k === k && listening.lane === lane;
                                return (
                                    <KeyCap
                                        key={lane}
                                        type="button"
                                        $color={LANE_COLORS[k][lane]}
                                        $listening={active}
                                        aria-label={`${k}K ปุ่ม lane ${lane + 1}: ${keyLabel(code)}`}
                                        onClick={() => setListening({ k, lane })}
                                    >
                                        {active ? "…" : keyLabel(code)}
                                    </KeyCap>
                                );
                            })}
                        </KeyRow>
                    </KeyGroup>
                ))}
            </ChokCard>

            <ChokCard>
                <Title>ความเร็วโน้ต</Title>
                <Help>ยิ่งเร็ว โน้ตยิ่งห่างกันบนจอ อ่านง่ายขึ้นในเพลงถี่ ๆ</Help>
                <SliderRow>
                    <input
                        type="range"
                        min={1}
                        max={15}
                        step={0.5}
                        value={settings.speed}
                        onChange={(e) => update({ speed: Number(e.target.value) })}
                    />
                    <output>{settings.speed.toFixed(1)}</output>
                </SliderRow>
            </ChokCard>

            <ChokCard>
                <Title>ชดเชยเวลา (offset)</Title>
                <Help>
                    ถ้ากดแล้วขึ้น <b>LATE</b> บ่อย ๆ ทั้งที่รู้สึกว่าตรงจังหวะ ให้เพิ่มค่า · ขึ้น <b>EARLY</b> บ่อยให้ลดค่า
                    · หูฟังบลูทูธมักต้อง +100 ถึง +250 ms
                </Help>
                <div style={{ marginBottom: 12 }}>
                    <ChokButton type="button" $tone="primary" onClick={() => navigate("/jim/calibrate")}>
                        🎧 วัด offset อัตโนมัติ
                    </ChokButton>
                </div>
                <SliderRow>
                    <input
                        type="range"
                        min={-300}
                        max={300}
                        step={5}
                        value={settings.offsetMs}
                        onChange={(e) => update({ offsetMs: Number(e.target.value) })}
                    />
                    <output>
                        {settings.offsetMs > 0 ? "+" : ""}
                        {settings.offsetMs} ms
                    </output>
                </SliderRow>
            </ChokCard>

            <ChokCard>
                <Title>ความดังเพลง</Title>
                <SliderRow>
                    <input
                        type="range"
                        min={0}
                        max={100}
                        value={settings.volume}
                        onChange={(e) => update({ volume: Number(e.target.value) })}
                    />
                    <output>{settings.volume}%</output>
                </SliderRow>
            </ChokCard>

            <ChokCard>
                <Title>beat-server</Title>
                <Help>ที่อยู่ของ server ในเครื่องที่ใช้โหลดเพลงจาก YouTube</Help>
                <InlineRow>
                    <div style={{ flex: "1 1 240px" }}>
                        <ChokInput
                            value={settings.serverUrl}
                            aria-label="ที่อยู่ beat-server"
                            onChange={(e) => {
                                setServerCheck("");
                                update({ serverUrl: e.target.value });
                            }}
                        />
                    </div>
                    <ChokButton type="button" onClick={() => void testServer()}>
                        ทดสอบ
                    </ChokButton>
                    <ChokCaption role="status">
                        {serverCheck === "checking"
                            ? "กำลังเช็ก…"
                            : serverCheck === "ok"
                              ? "✓ เชื่อมต่อได้"
                              : serverCheck === "fail"
                                ? "✕ เชื่อมต่อไม่ได้"
                                : ""}
                    </ChokCaption>
                </InlineRow>
            </ChokCard>

            <div>
                <ChokButton
                    type="button"
                    onClick={() => {
                        setSettings(defaultJimSettings());
                        saveJimSettings(defaultJimSettings());
                    }}
                >
                    คืนค่าเริ่มต้นทั้งหมด
                </ChokButton>
            </div>
        </Stack>
    );
};
