import { ChokButton, ChokCaption, ChokCard, ChokEmpty, chok } from "../../mudmue-pick/chok.styles";
import { DEMO_SONGS, songFromMidi } from "../../../helpers/pianoSong";
import { MidiParseError, parseMidi } from "../../../helpers/midiParse";
import { MidiStatus, connectMidi } from "./pianoInput";
import { deleteMidiSong, listMidiSongs, newMidiId, saveMidiSong } from "../../../services/pianoService";
import { useEffect, useRef, useState } from "react";

import { StoredMidi } from "../../../types/piano";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { color } from "../../../styles/theme";

/**
 * แท็บ "เปียโน" — เลือกเพลงฝึก (เพลงตัวอย่าง + ไฟล์ .mid ที่นำเข้า)
 * ไฟล์เก็บใน IndexedDB ของเครื่องนี้ ใช้บนแท็บเล็ตได้โดยไม่ต้องมี beat-server
 */

const Stack = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
`;

const Head = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 10px;

    h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
    }
`;

const List = styled.ul`
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
`;

const Item = styled.li`
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    border-top: 1px solid ${chok.lineSoft};

    &:first-child {
        border-top: none;
    }
    > div {
        flex: 1;
        min-width: 0;
    }
    strong {
        display: block;
        font-size: 15px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
`;

const Status = styled.p<{ $ok: boolean }>`
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    color: ${({ $ok }) => ($ok ? color.success : chok.muted)};
`;

const ErrorLine = styled.p`
    margin: 8px 0 0;
    font-size: 13px;
    color: ${chok.dangerInk};
`;

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

interface Row {
    id: string;
    title: string;
    meta: string;
    stored: boolean;
}

const describe = (m: StoredMidi): Row => {
    try {
        const s = songFromMidi(parseMidi(m.bytes), m.id, m.title);
        const right = s.notes.filter((n) => n.hand === "right").length;
        return { id: m.id, title: m.title, meta: `${fmt(s.duration)} · ขวา ${right} / ซ้าย ${s.notes.length - right} โน้ต`, stored: true };
    } catch {
        return { id: m.id, title: m.title, meta: "อ่านไฟล์ไม่ได้", stored: true };
    }
};

export const PianoLibrary = () => {
    const navigate = useNavigate();
    const fileInput = useRef<HTMLInputElement>(null);
    const [rows, setRows] = useState<Row[]>([]);
    const [error, setError] = useState("");
    const [confirmId, setConfirmId] = useState<string | null>(null);
    const [midi, setMidi] = useState<MidiStatus | null>(null);

    const refresh = async () => {
        try {
            setRows((await listMidiSongs()).map(describe));
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };

    useEffect(() => {
        void refresh();
        return connectMidi(() => {}, () => {}, setMidi);
    }, []);

    const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        setError("");
        for (const file of files) {
            try {
                const bytes = await file.arrayBuffer();
                const parsed = parseMidi(bytes);
                if (parsed.notes.length === 0) throw new MidiParseError("ไฟล์นี้ไม่มีโน้ต");
                const named = parsed.tracks.find((t) => t.name && t.noteCount === 0)?.name;
                await saveMidiSong({
                    id: newMidiId(),
                    title: named && named.length > 2 ? named : file.name.replace(/\.(mid|midi)$/i, ""),
                    fileName: file.name,
                    addedAt: new Date().toISOString(),
                    bytes,
                });
            } catch (err) {
                setError(`${file.name}: ${err instanceof Error ? err.message : String(err)}`);
            }
        }
        await refresh();
    };

    const onDelete = async (id: string) => {
        if (confirmId !== id) {
            setConfirmId(id);
            return;
        }
        setConfirmId(null);
        await deleteMidiSong(id);
        await refresh();
    };

    const play = (id: string) => navigate(`/jim/piano/play/${encodeURIComponent(id)}`);

    return (
        <Stack>
            <ChokCard>
                <Head>
                    <h3>คีย์บอร์ด MIDI</h3>
                </Head>
                {midi === null ? (
                    <Status $ok={false}>กำลังเช็ก…</Status>
                ) : !midi.supported ? (
                    <Status $ok={false}>เบราว์เซอร์นี้ใช้คีย์บอร์ด MIDI ไม่ได้ — ใช้ Chrome บนคอมหรือแท็บเล็ต Android</Status>
                ) : midi.devices.length ? (
                    <Status $ok>🎹 เชื่อมต่อแล้ว: {midi.devices.join(", ")}</Status>
                ) : (
                    <Status $ok={false}>
                        ยังไม่เจอ — เสียบคีย์บอร์ดผ่านสาย USB (แท็บเล็ตใช้สาย OTG) แล้วอนุญาตเมื่อ Chrome ถาม
                        {midi.error ? ` (${midi.error})` : ""}
                    </Status>
                )}
                <ChokCaption as="p" style={{ margin: "8px 0 0" }}>
                    ยังไม่มีคีย์บอร์ดก็ฝึกได้: แตะคีย์บนจอ หรือใช้คีย์บอร์ดคอม A W S E D F T G Y H U J K (Z/X เลื่อน octave)
                </ChokCaption>
            </ChokCard>

            <ChokCard>
                <Head>
                    <h3>เพลงของฉัน (.mid)</h3>
                    <ChokButton $tone="primary" type="button" onClick={() => fileInput.current?.click()}>
                        นำเข้าไฟล์ .mid
                    </ChokButton>
                    <input ref={fileInput} type="file" accept=".mid,.midi,audio/midi,audio/x-midi" multiple hidden onChange={(e) => void onImport(e)} />
                </Head>
                {rows.length === 0 ? (
                    <ChokEmpty style={{ padding: "20px 12px" }}>
                        ยังไม่มีเพลง — หาไฟล์ .mid ได้จาก MuseScore, BitMidi หรือเว็บแจกโน้ตเปียโน
                    </ChokEmpty>
                ) : (
                    <List>
                        {rows.map((r) => (
                            <Item key={r.id}>
                                <div>
                                    <strong title={r.title}>{r.title}</strong>
                                    <ChokCaption>{r.meta}</ChokCaption>
                                </div>
                                <ChokButton type="button" $tone="primary" onClick={() => play(r.id)}>
                                    ฝึก
                                </ChokButton>
                                <ChokButton
                                    type="button"
                                    $tone="danger"
                                    onClick={() => void onDelete(r.id)}
                                    onBlur={() => setConfirmId(null)}
                                >
                                    {confirmId === r.id ? "ยืนยันลบ?" : "ลบ"}
                                </ChokButton>
                            </Item>
                        ))}
                    </List>
                )}
                {error && <ErrorLine role="alert">{error}</ErrorLine>}
            </ChokCard>

            <ChokCard>
                <Head>
                    <h3>เพลงตัวอย่าง</h3>
                </Head>
                <List>
                    {DEMO_SONGS.map((d) => (
                        <Item key={d.id}>
                            <div>
                                <strong>{d.title}</strong>
                                <ChokCaption>
                                    {fmt(d.duration)} · {d.notes.length} โน้ต · สองมือ
                                </ChokCaption>
                            </div>
                            <ChokButton type="button" $tone="primary" onClick={() => play(d.id)}>
                                ฝึก
                            </ChokButton>
                        </Item>
                    ))}
                </List>
            </ChokCard>
        </Stack>
    );
};
