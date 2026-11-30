import {
    ChokButton,
    ChokCaption,
    ChokCard,
    ChokEmpty,
    ChokIconButton,
    ChokInput,
    chok,
} from "../../mudmue-pick/chok.styles";
import { JIM_DIFFICULTIES, JimDifficulty, JimStemStatus, JimTrack } from "../../../types/jim";
import {
    addJimTrack,
    deleteJimBests,
    deleteJimTrack,
    jimCoverUrl,
    jimBestSlot,
    jimTrackKey,
    listJimTracks,
    loadJimBests,
    loadJimSettings,
    pingJimServer,
    retryJimStems,
} from "../../../services/jimService";
import { getJimLocalFile, setJimLocalFile } from "../jimAudio";
import { deleteCachedAnalysis } from "../../../services/jimAnalysisCache";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DIFFICULTY_LABEL } from "../jimLabels";
import { breakpoints } from "../../../styles/breakpoints";
import { cardSurface, color, glass, radius } from "../../../styles/theme";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";

/**
 * หน้าเลือกเพลงของ MUDMUE Jim
 *
 * - วางลิงก์ YouTube → beat-server ในเครื่องโหลดเสียง + รูปปก
 * - หรือเลือกไฟล์เพลงในเครื่อง (ไม่ต้องเปิด server)
 */

const Stack = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
`;

const CardHead = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
`;

const CardTitle = styled.h3`
    margin: 0;
    font-size: 16px;
    font-weight: 700;
`;

const StatusDot = styled.span<{ $state: "ok" | "off" | "checking" }>`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: ${({ $state }) => ($state === "ok" ? color.success : $state === "off" ? chok.dangerInk : chok.muted)};

    &::before {
        content: "";
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: currentColor;
    }
`;

const AddRow = styled.form`
    display: flex;
    gap: 8px;

    @media (max-width: ${breakpoints.mobile}px) {
        flex-direction: column;
    }
`;

const Code = styled.code`
    padding: 1px 6px;
    border-radius: 6px;
    background: ${chok.lineSoft};
    font-size: 12.5px;
`;

const ErrorLine = styled.p`
    margin: 8px 0 0;
    font-size: 13px;
    color: ${chok.dangerInk};
    overflow-wrap: anywhere;
`;

const Grid = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: 14px;
`;

const TrackCard = styled.article`
    display: flex;
    flex-direction: column;
    ${cardSurface}
    border-radius: ${radius.lg};
    overflow: hidden;
`;

const Art = styled.div`
    position: relative;
    aspect-ratio: 16 / 9;
    background: linear-gradient(135deg, #ff89c9, #8f8fff);
    display: grid;
    place-items: center;
    font-size: 40px;

    img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
`;

const DeleteSlot = styled.div`
    position: absolute;
    top: 8px;
    right: 8px;
`;

const ConfirmDelete = styled.button`
    min-height: 36px;
    padding: 0 12px;
    border-radius: 999px;
    border: none;
    font: inherit;
    font-size: 12.5px;
    font-weight: 700;
    color: ${color.onPrimary};
    background: ${chok.danger};
    cursor: pointer;
`;

const TrackBody = styled.div`
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px 14px 14px;
    flex: 1;
`;

const TrackTitle = styled.h4`
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    line-height: 1.35;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
`;

const DiffRow = styled.div`
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    margin-top: auto;
    padding-top: 10px;
`;

const DiffPlay = styled.button`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    min-height: 48px;
    padding: 4px;
    border-radius: 10px;
    border: 1px solid ${chok.line};
    background: ${chok.surfaceAlt};
    font: inherit;
    cursor: pointer;
    color: ${chok.ink};

    strong {
        font-size: 13px;
    }
    span {
        font-size: 11px;
        color: ${chok.muted};
    }
    &:hover {
        border-color: ${chok.primary};
        background: ${chok.primaryTint};
    }
    &:focus-visible {
        outline: 3px solid ${chok.primary};
        outline-offset: 2px;
    }
`;

const StemLine = styled.div<{ $tone: "ok" | "wait" | "bad" }>`
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 12px;
    color: ${({ $tone }) => ($tone === "ok" ? chok.inkSoft : $tone === "bad" ? chok.dangerInk : chok.muted)};
`;

const RetryButton = styled.button`
    min-height: 32px;
    padding: 0 10px;
    border-radius: 999px;
    border: 1px solid ${chok.line};
    background: ${chok.surfaceAlt};
    font: inherit;
    font-size: 12px;
    color: ${chok.ink};
    cursor: pointer;
`;

/** ข้อความสถานะการแยกเสียงใต้ชื่อเพลง — ไม่แสดงอะไรถ้า server ไม่มีระบบนี้ */
const STEM_TEXT: Partial<Record<JimStemStatus, { text: string; tone: "ok" | "wait" | "bad" }>> = {
    ready: { text: "✓ แยกกลอง/เสียงร้องแล้ว — โน้ตตามเครื่องดนตรีจริง", tone: "ok" },
    pending: { text: "⏳ รอคิวแยกกลอง/เสียงร้อง (เล่นได้เลย แต่โน้ตจะดีขึ้นเมื่อแยกเสร็จ)", tone: "wait" },
    processing: { text: "⏳ กำลังแยกกลอง/เสียงร้อง… (เล่นได้เลย แต่โน้ตจะดีขึ้นเมื่อแยกเสร็จ)", tone: "wait" },
    failed: { text: "แยกกลอง/เสียงร้องไม่สำเร็จ", tone: "bad" },
};

/** เช็กสถานะใหม่ทุกกี่ ms ระหว่างที่มีเพลงรอแยกเสียง */
const STEM_POLL_MS = 5000;

const formatTime = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

type ServerState = "checking" | "ok" | "off";

export const JimLibrary = () => {
    const navigate = useNavigate();
    const { serverUrl, lanes } = useMemo(loadJimSettings, []);
    const bests = useMemo(loadJimBests, []);
    const fileInput = useRef<HTMLInputElement>(null);

    const [server, setServer] = useState<ServerState>("checking");
    const [tracks, setTracks] = useState<JimTrack[]>([]);
    const [url, setUrl] = useState("");
    const [adding, setAdding] = useState(false);
    const [addError, setAddError] = useState("");
    const [confirmId, setConfirmId] = useState<string | null>(null);
    const [localFile, setLocalFile] = useState<File | null>(getJimLocalFile);

    const refresh = useCallback(async () => {
        setServer("checking");
        const ok = await pingJimServer(serverUrl);
        setServer(ok ? "ok" : "off");
        if (ok) setTracks(await listJimTracks(serverUrl).catch(() => []));
    }, [serverUrl]);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    // มีเพลงกำลังแยกเสียง → ถามสถานะซ้ำเรื่อย ๆ จนเสร็จ
    const waitingStems = tracks.some((t) => t.stems === "pending" || t.stems === "processing");
    useEffect(() => {
        if (!waitingStems || server !== "ok") return;
        const timer = window.setInterval(() => {
            void listJimTracks(serverUrl)
                .then(setTracks)
                .catch(() => undefined);
        }, STEM_POLL_MS);
        return () => window.clearInterval(timer);
    }, [waitingStems, server, serverUrl]);

    const onRetryStems = async (id: string) => {
        try {
            const { stems } = await retryJimStems(serverUrl, id);
            setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, stems } : t)));
        } catch (err) {
            setAddError(err instanceof Error ? err.message : String(err));
        }
    };

    const onAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!url.trim() || adding) return;
        setAdding(true);
        setAddError("");
        try {
            const track = await addJimTrack(serverUrl, url.trim());
            setTracks((prev) => [track, ...prev.filter((t) => t.id !== track.id)]);
            setUrl("");
        } catch (err) {
            setAddError(err instanceof Error ? err.message : String(err));
        } finally {
            setAdding(false);
        }
    };

    const onDelete = async (id: string) => {
        if (confirmId !== id) {
            setConfirmId(id);
            return;
        }
        setConfirmId(null);
        try {
            await deleteJimTrack(serverUrl, id);
            deleteJimBests(jimTrackKey({ id }));
            void deleteCachedAnalysis(jimTrackKey({ id }));
            setTracks((prev) => prev.filter((t) => t.id !== id));
        } catch (err) {
            setAddError(err instanceof Error ? err.message : String(err));
        }
    };

    const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        setJimLocalFile(file);
        setLocalFile(file);
        e.target.value = "";
    };

    const play = (id: string, d: JimDifficulty) =>
        navigate(`/jim/play/${encodeURIComponent(id)}?d=${d}&k=${lanes}`);

    const bestLabel = (key: string, d: JimDifficulty) => {
        const b = bests[key]?.[jimBestSlot(d, lanes)];
        return b ? `${b.grade}${b.fullCombo ? " · FC" : ""}` : "—";
    };

    return (
        <Stack>
            <ChokCard>
                <CardHead>
                    <CardTitle>เพิ่มเพลงจาก YouTube</CardTitle>
                    <StatusDot $state={server}>
                        {server === "ok" ? "beat-server พร้อม" : server === "off" ? "beat-server ปิดอยู่" : "กำลังเช็ก…"}
                    </StatusDot>
                </CardHead>

                {server === "off" ? (
                    <>
                        <ChokCaption as="p" style={{ margin: 0, lineHeight: 1.7 }}>
                            เปิด server ในเครื่องก่อน: ดับเบิลคลิก <Code>beat-server/start.bat</Code> หรือรัน{" "}
                            <Code>python beat-server/server.py</Code> แล้วกดลองใหม่
                            <br />
                            (ที่อยู่ server ตอนนี้: <Code>{serverUrl}</Code> — เปลี่ยนได้ในแท็บตั้งค่า)
                        </ChokCaption>
                        <div style={{ marginTop: 12 }}>
                            <ChokButton type="button" onClick={() => void refresh()}>
                                ลองใหม่
                            </ChokButton>
                        </div>
                    </>
                ) : (
                    <AddRow onSubmit={onAdd}>
                        <ChokInput
                            type="url"
                            inputMode="url"
                            placeholder="วางลิงก์ YouTube / YouTube Music"
                            aria-label="ลิงก์เพลง YouTube"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            disabled={server !== "ok" || adding}
                        />
                        <ChokButton $tone="primary" type="submit" disabled={server !== "ok" || adding || !url.trim()}>
                            {adding ? "กำลังโหลด…" : "เพิ่มเพลง"}
                        </ChokButton>
                    </AddRow>
                )}
                {addError && <ErrorLine role="alert">{addError}</ErrorLine>}
            </ChokCard>

            <ChokCard>
                <CardHead>
                    <CardTitle>เล่นจากไฟล์ในเครื่อง</CardTitle>
                    <ChokButton type="button" onClick={() => fileInput.current?.click()}>
                        เลือกไฟล์เพลง
                    </ChokButton>
                    <input ref={fileInput} type="file" accept="audio/*" hidden onChange={onPickFile} />
                </CardHead>
                {localFile ? (
                    <>
                        <ChokCaption as="p" style={{ margin: 0, overflowWrap: "anywhere" }}>
                            🎵 {localFile.name}
                        </ChokCaption>
                        <DiffRow>
                            {JIM_DIFFICULTIES.map((d) => (
                                <DiffPlay key={d} type="button" onClick={() => play("local", d)}>
                                    <strong>{DIFFICULTY_LABEL[d]}</strong>
                                    <span>{bestLabel(jimTrackKey({ file: localFile }), d)}</span>
                                </DiffPlay>
                            ))}
                        </DiffRow>
                    </>
                ) : (
                    <ChokCaption as="p" style={{ margin: 0 }}>
                        mp3 / m4a / wav ก็ได้ ไม่ต้องเปิด server
                    </ChokCaption>
                )}
            </ChokCard>

            {server === "ok" && tracks.length === 0 && (
                <ChokEmpty>ยังไม่มีเพลง — วางลิงก์ YouTube ด้านบนเพื่อเริ่ม</ChokEmpty>
            )}

            {tracks.length > 0 && (
                <Grid>
                    {tracks.map((t) => (
                        <TrackCard key={t.id}>
                            <Art>
                                <span aria-hidden>🎵</span>
                                {t.hasCover && <img src={jimCoverUrl(serverUrl, t.id)} alt="" loading="lazy" />}
                                <DeleteSlot>
                                    {confirmId === t.id ? (
                                        <ConfirmDelete type="button" onClick={() => void onDelete(t.id)} onBlur={() => setConfirmId(null)} autoFocus>
                                            ยืนยันลบ?
                                        </ConfirmDelete>
                                    ) : (
                                        <ChokIconButton
                                            type="button"
                                            $tone="danger"
                                            aria-label={`ลบ ${t.title}`}
                                            onClick={() => void onDelete(t.id)}
                                            style={{ background: glass.hover }}
                                        >
                                            ✕
                                        </ChokIconButton>
                                    )}
                                </DeleteSlot>
                            </Art>
                            <TrackBody>
                                <TrackTitle title={t.title}>{t.title}</TrackTitle>
                                <ChokCaption>
                                    {t.artist || "—"} · {formatTime(t.duration)}
                                </ChokCaption>
                                {t.stems && STEM_TEXT[t.stems] && (
                                    <StemLine $tone={STEM_TEXT[t.stems]!.tone} role="status">
                                        {STEM_TEXT[t.stems]!.text}
                                        {t.stems === "failed" && (
                                            <RetryButton type="button" onClick={() => void onRetryStems(t.id)}>
                                                ลองใหม่
                                            </RetryButton>
                                        )}
                                    </StemLine>
                                )}
                                <DiffRow>
                                    {JIM_DIFFICULTIES.map((d) => (
                                        <DiffPlay key={d} type="button" onClick={() => play(t.id, d)}>
                                            <strong>{DIFFICULTY_LABEL[d]}</strong>
                                            <span>{bestLabel(jimTrackKey({ id: t.id }), d)}</span>
                                        </DiffPlay>
                                    ))}
                                </DiffRow>
                            </TrackBody>
                        </TrackCard>
                    ))}
                </Grid>
            )}
        </Stack>
    );
};
