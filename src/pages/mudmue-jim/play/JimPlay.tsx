import {
    Backdrop,
    Badge,
    Center,
    Cover,
    CoverPlaceholder,
    DiffButton,
    DiffGroup,
    ErrorText,
    GRADE_COLORS,
    GameButton,
    Grade,
    Hint,
    Meta,
    Overlay,
    Panel,
    PauseButton,
    Row,
    Score,
    SongTitle,
    Spinner,
    Stage,
    StatGrid,
    jim,
} from "../jim.styles";
import { JIM_DIFFICULTIES, JIM_LANE_OPTIONS, JimDifficulty, JimLaneCount, JimResult } from "../../../types/jim";
import { JUDGMENT_STYLE } from "./jimRenderer";
import { DIFFICULTY_LABEL, keyLabel } from "../jimLabels";
import { JimGame } from "./JimGame";
import { JimLoadStage, JimStemName, getJimAudioContext, getJimLocalFile, loadJimTrack } from "../jimAudio";
import {
    getJimBest,
    getJimTrack,
    isJimLaneCount,
    jimAudioUrl,
    jimStemUrl,
    jimCoverUrl,
    jimTrackKey,
    loadJimSettings,
    saveJimBest,
    saveJimSettings,
} from "../../../services/jimService";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import { JimAnalysis } from "../../../helpers/jimAnalysis";
import { generateChart } from "../../../helpers/jimChart";

/**
 * หน้าเล่น MUDMUE Jim — /jim/play/:trackId?d=normal&k=4
 *
 * trackId = id ของเพลงใน beat-server หรือ "local" (ไฟล์ที่เลือกจากหน้าเพลง)
 * ขั้นตอน: โหลด → หน้าพร้อมเล่น (เลือกความยาก) → เล่น (หยุดได้) → สรุปผล
 */


const STAGE_TEXT: Record<JimLoadStage | "meta", string> = {
    meta: "กำลังเปิดเพลง…",
    download: "กำลังโหลดไฟล์เสียง…",
    decode: "กำลังถอดรหัสเสียง…",
    stems: "กำลังโหลดแทร็กกลอง/เสียงร้อง…",
    analyze: "กำลังวิเคราะห์จังหวะ…",
};

const formatTime = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

interface SongMeta {
    key: string;
    title: string;
    artist: string;
    cover?: string;
}

type Phase = "loading" | "error" | "ready" | "playing" | "result";

export const JimPlay = () => {
    const { trackId = "" } = useParams();
    const [search, setSearch] = useSearchParams();
    const navigate = useNavigate();
    const settings = useMemo(loadJimSettings, []);
    const dParam = search.get("d") as JimDifficulty | null;
    const difficulty: JimDifficulty = dParam && JIM_DIFFICULTIES.includes(dParam) ? dParam : "normal";
    const kParam = Number(search.get("k"));
    const lanes: JimLaneCount = isJimLaneCount(kParam) ? kParam : settings.lanes;
    const keys = settings.keyMap[lanes];

    const [phase, setPhase] = useState<Phase>("loading");
    const [stage, setStage] = useState<JimLoadStage | "meta">("meta");
    const [error, setError] = useState("");
    const [meta, setMeta] = useState<SongMeta | null>(null);
    const [loaded, setLoaded] = useState<{ buffer: AudioBuffer; analysis: JimAnalysis } | null>(null);
    const [paused, setPaused] = useState(false);
    const [runId, setRunId] = useState(0);
    const [result, setResult] = useState<{ res: JimResult; newBest: boolean } | null>(null);

    const goBack = useCallback(() => navigate("/jim/songs"), [navigate]);

    /* --- โหลดเพลง ------------------------------------------------------ */
    useEffect(() => {
        let cancelled = false;
        const run = async () => {
            try {
                let song: SongMeta;
                let fetchBytes: () => Promise<ArrayBuffer>;
                let fetchStem: ((name: JimStemName) => Promise<ArrayBuffer>) | undefined;
                if (trackId === "local") {
                    const file = getJimLocalFile();
                    if (!file) {
                        goBack();
                        return;
                    }
                    song = {
                        key: jimTrackKey({ file }),
                        title: file.name.replace(/\.[^.]+$/, ""),
                        artist: "ไฟล์ในเครื่อง",
                    };
                    fetchBytes = () => file.arrayBuffer();
                } else {
                    const track = await getJimTrack(settings.serverUrl, trackId);
                    song = {
                        key: jimTrackKey({ id: track.id }),
                        title: track.title,
                        artist: track.artist,
                        cover: track.hasCover ? jimCoverUrl(settings.serverUrl, track.id) : undefined,
                    };
                    fetchBytes = async () => {
                        const res = await fetch(jimAudioUrl(settings.serverUrl, track.id));
                        if (!res.ok) throw new Error(`โหลดไฟล์เสียงไม่สำเร็จ (${res.status})`);
                        return res.arrayBuffer();
                    };
                    if (track.stems === "ready") {
                        fetchStem = async (name) => {
                            const res = await fetch(jimStemUrl(settings.serverUrl, track.id, name));
                            if (!res.ok) throw new Error(`โหลดแทร็ก ${name} ไม่สำเร็จ (${res.status})`);
                            return res.arrayBuffer();
                        };
                    }
                }
                if (cancelled) return;
                setMeta(song);
                const data = await loadJimTrack(song.key, fetchBytes, (s) => !cancelled && setStage(s), fetchStem);
                if (cancelled) return;
                setLoaded(data);
                setPhase("ready");
            } catch (err) {
                if (cancelled) return;
                const message = err instanceof Error ? err.message : String(err);
                setError(
                    message === "Failed to fetch"
                        ? "ติดต่อ beat-server ไม่ได้ — เปิด server แล้วลองใหม่"
                        : message
                );
                setPhase("error");
            }
        };
        void run();
        return () => {
            cancelled = true;
        };
    }, [trackId, settings.serverUrl, goBack]);

    const chart = useMemo(
        () => (loaded && meta ? generateChart(loaded.analysis, difficulty, meta.key, lanes) : null),
        [loaded, meta, difficulty, lanes]
    );

    const bests = useMemo(() => {
        if (!meta) return null;
        return Object.fromEntries(JIM_DIFFICULTIES.map((d) => [d, getJimBest(meta.key, d, lanes)]));
        // result เปลี่ยน = อาจมีสถิติใหม่ ต้องอ่านใหม่
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [meta, result, lanes]);

    /* --- ควบคุมเกม ------------------------------------------------------ */
    const start = useCallback(async () => {
        await getJimAudioContext().resume();
        setPaused(false);
        setResult(null);
        setRunId((r) => r + 1);
        setPhase("playing");
    }, []);

    const setDifficulty = (d: JimDifficulty) => setSearch({ d, k: String(lanes) }, { replace: true });
    const setLanes = (k: JimLaneCount) => {
        settings.lanes = k;
        saveJimSettings(settings);
        setSearch({ d: difficulty, k: String(k) }, { replace: true });
    };

    const onFinish = useCallback(
        (res: JimResult) => {
            const newBest = meta ? saveJimBest(meta.key, difficulty, res, lanes) : false;
            setResult({ res, newBest });
            setPhase("result");
        },
        [meta, difficulty, lanes]
    );

    // ปุ่มลัดนอกเกม: Space = เริ่ม/เล่นต่อ, Esc = กลับ/เล่นต่อ
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.target instanceof HTMLElement && e.target.closest("button")) {
                if (e.code === "Space" || e.code === "Enter") return; // ให้ปุ่มที่โฟกัสทำงานเอง
            }
            if (phase === "ready" || phase === "result") {
                if (e.code === "Space") {
                    e.preventDefault();
                    void start();
                } else if (e.code === "Escape") {
                    if (phase === "result") setPhase("ready");
                    else goBack();
                }
            } else if (phase === "playing" && paused && (e.code === "Escape" || e.code === "Space")) {
                e.preventDefault();
                setPaused(false);
            } else if (phase === "error" && e.code === "Escape") {
                goBack();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [phase, paused, start, goBack]);

    /* --- render ------------------------------------------------------- */
    const coverEl = meta?.cover ? <Cover src={meta.cover} alt="" /> : <CoverPlaceholder aria-hidden>🎵</CoverPlaceholder>;

    return (
        <Stage>
            <Backdrop $src={meta?.cover} />

            {phase === "loading" && (
                <Center>
                    <Panel>
                        <Spinner aria-hidden />
                        {meta && <SongTitle>{meta.title}</SongTitle>}
                        <Meta role="status">{STAGE_TEXT[stage]}</Meta>
                        <GameButton onClick={goBack}>ยกเลิก</GameButton>
                    </Panel>
                </Center>
            )}

            {phase === "error" && (
                <Center>
                    <Panel>
                        <SongTitle>เปิดเพลงไม่ได้</SongTitle>
                        <ErrorText>{error}</ErrorText>
                        <GameButton onClick={goBack}>กลับไปเลือกเพลง</GameButton>
                    </Panel>
                </Center>
            )}

            {phase === "ready" && meta && chart && loaded && (
                <Center>
                    <Panel>
                        {coverEl}
                        <div>
                            <SongTitle>{meta.title}</SongTitle>
                            <Meta>{meta.artist}</Meta>
                        </div>
                        <Meta>
                            {Math.round(chart.bpm)} BPM · {formatTime(chart.duration)} · {chart.notes.length} โน้ต
                        </Meta>
                        <DiffGroup role="radiogroup" aria-label="จำนวนปุ่ม">
                            {JIM_LANE_OPTIONS.map((k) => (
                                <DiffButton
                                    key={k}
                                    role="radio"
                                    aria-checked={k === lanes}
                                    $active={k === lanes}
                                    onClick={() => setLanes(k)}
                                >
                                    <strong>{k}K</strong>
                                    <span>{settings.keyMap[k].map(keyLabel).join(" ")}</span>
                                </DiffButton>
                            ))}
                        </DiffGroup>
                        <DiffGroup role="radiogroup" aria-label="ความยาก">
                            {JIM_DIFFICULTIES.map((d) => {
                                const best = bests?.[d];
                                return (
                                    <DiffButton
                                        key={d}
                                        role="radio"
                                        aria-checked={d === difficulty}
                                        $active={d === difficulty}
                                        onClick={() => setDifficulty(d)}
                                    >
                                        <strong>{DIFFICULTY_LABEL[d]}</strong>
                                        <span>{best ? `${best.grade} · ${best.score.toLocaleString()}` : "ยังไม่เคยเล่น"}</span>
                                    </DiffButton>
                                );
                            })}
                        </DiffGroup>
                        <GameButton $tone="primary" onClick={() => void start()} style={{ width: "100%" }}>
                            ▶ เริ่มเล่น
                        </GameButton>
                        <Hint>
                            ปุ่ม {keys.map(keyLabel).join(" ")} หรือแตะตาม lane
                            <br />
                            Space เริ่ม · Esc หยุดชั่วคราว
                        </Hint>
                        <GameButton onClick={goBack}>← เลือกเพลงอื่น</GameButton>
                    </Panel>
                </Center>
            )}

            {phase === "playing" && chart && loaded && (
                <>
                    <JimGame
                        key={runId}
                        ctx={getJimAudioContext()}
                        buffer={loaded.buffer}
                        chart={chart}
                        settings={settings}
                        paused={paused}
                        onPause={() => setPaused(true)}
                        onFinish={onFinish}
                    />
                    {!paused && (
                        <PauseButton aria-label="หยุดชั่วคราว" onClick={() => setPaused(true)}>
                            ❚❚
                        </PauseButton>
                    )}
                    {paused && (
                        <Overlay>
                            <Panel>
                                <SongTitle>หยุดชั่วคราว</SongTitle>
                                <GameButton $tone="primary" style={{ width: "100%" }} onClick={() => setPaused(false)}>
                                    ▶ เล่นต่อ
                                </GameButton>
                                <Row>
                                    <GameButton onClick={() => void start()}>↻ เริ่มใหม่</GameButton>
                                    <GameButton onClick={() => setPhase("ready")}>ออก</GameButton>
                                </Row>
                            </Panel>
                        </Overlay>
                    )}
                </>
            )}

            {phase === "result" && result && meta && (
                <Center>
                    <Panel>
                        <Meta>
                            {meta.title} · {DIFFICULTY_LABEL[difficulty]} {lanes}K
                        </Meta>
                        <Grade $color={GRADE_COLORS[result.res.grade]}>{result.res.grade}</Grade>
                        <Score>{result.res.score.toLocaleString("en-US")}</Score>
                        <Row>
                            {result.newBest && <Badge $color={jim.pink}>NEW BEST</Badge>}
                            {result.res.allPerfect ? (
                                <Badge $color={jim.gold}>ALL PERFECT</Badge>
                            ) : (
                                result.res.fullCombo && <Badge $color="#7df0b0">FULL COMBO</Badge>
                            )}
                        </Row>
                        <StatGrid>
                            {(["perfect", "great", "good", "miss"] as const).map((j) => (
                                <div key={j}>
                                    <dt style={{ color: JUDGMENT_STYLE[j].color }}>{JUDGMENT_STYLE[j].label}</dt>
                                    <dd>{result.res.counts[j]}</dd>
                                </div>
                            ))}
                            <div>
                                <dt>MAX COMBO</dt>
                                <dd>{result.res.maxCombo}</dd>
                            </div>
                            <div>
                                <dt>ACCURACY</dt>
                                <dd>{result.res.accuracy.toFixed(2)}%</dd>
                            </div>
                        </StatGrid>
                        <GameButton $tone="primary" style={{ width: "100%" }} onClick={() => void start()}>
                            ↻ เล่นอีกครั้ง
                        </GameButton>
                        <Row>
                            <GameButton onClick={() => setPhase("ready")}>เปลี่ยนความยาก</GameButton>
                            <GameButton onClick={goBack}>เลือกเพลง</GameButton>
                        </Row>
                    </Panel>
                </Center>
            )}
        </Stage>
    );
};
