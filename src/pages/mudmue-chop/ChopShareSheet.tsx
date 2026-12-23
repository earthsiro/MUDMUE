import { brand, color, font, radius } from "../../styles/theme";
import { chopSummaryText, resolveFeatured } from "../../helpers/chop";
import { useEffect, useRef, useState } from "react";

import { CHOP_MENUS } from "../../configs/chopMenus";
import { MutedText, PillButton } from "./chop.styles";
import { Sheet } from "../../components/Sheet";
import styled from "styled-components";
import { toPng } from "html-to-image";
import { useChop } from "./chopContext";

/**
 * แชร์หน้ารวมเป็นรูปสตอรี่ 9:16
 * วาดโปสเตอร์ไว้นอกจอที่ 360×640 แล้วถ่ายด้วย html-to-image ที่ pixelRatio 3 → 1080×1920
 */

const W = 360;
const H = 640;

const Offscreen = styled.div`
    position: fixed;
    left: -10000px;
    top: 0;
    pointer-events: none;
`;

const Poster = styled.div`
    width: ${W}px;
    height: ${H}px;
    box-sizing: border-box;
    position: relative;
    overflow: hidden;
    background: ${color.primary};
    font-family: ${font.family};
    color: ${color.ink};
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 32px 24px;
`;

const Blob = styled.div<{ $c: string; $pos: string }>`
    position: absolute;
    width: 260px;
    height: 260px;
    border-radius: 50%;
    background: ${({ $c }) => $c};
    filter: blur(60px);
    opacity: 0.8;
    ${({ $pos }) => $pos}
`;

const Head = styled.div`
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    margin-bottom: 16px;
    color: ${color.onPrimary};
    text-align: center;

    small {
        font-size: 10px;
        letter-spacing: 0.3em;
    }
    strong {
        font-family: ${font.serif};
        font-size: 28px;
        line-height: 1.3;
    }
`;

const Card = styled.div`
    position: relative;
    width: 100%;
    box-sizing: border-box;
    border-radius: ${radius.lg};
    padding: 6px 18px 8px;
    background: rgba(255, 255, 255, 0.95);
`;

const Row = styled.div`
    display: grid;
    grid-template-columns: 26px minmax(0, 1fr);
    column-gap: 6px;
    align-items: baseline;
    padding: 9px 0;
    border-bottom: 1px dashed ${color.line};

    &:last-child {
        border-bottom: 0;
    }
    b {
        font-family: ${font.serif};
        font-size: 13px;
        color: ${color.primary};
    }
    span {
        display: block;
        font-size: 10px;
        font-weight: 600;
        color: ${color.muted};
    }
    p {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        line-height: 1.4;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
`;

const Brand = styled.div`
    position: relative;
    margin-top: 16px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: ${color.onPrimary};
`;

const PreviewBox = styled.div`
    display: flex;
    justify-content: center;
    min-height: 200px;
    align-items: center;

    img {
        width: min(100%, 300px);
        border-radius: ${radius.lg};
        box-shadow: 0 12px 32px rgba(0, 0, 60, 0.2);
    }
`;

const Buttons = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    width: 100%;
`;

interface Props {
    open: boolean;
    onClose: () => void;
}

export const ChopShareSheet = ({ open, onClose }: Props) => {
    const { data, notify } = useChop();
    const posterRef = useRef<HTMLDivElement>(null);
    const [png, setPng] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    const rows = CHOP_MENUS.flatMap((menu) => {
        const f = resolveFeatured(data, menu);
        return f?.entry ? [{ id: menu.id, label: `${menu.name} · ${f.course.name}`, title: f.entry.title }] : [];
    });

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        setPng(null);
        setFailed(false);
        (async () => {
            try {
                await document.fonts?.ready;
                if (!posterRef.current) return;
                const url = await toPng(posterRef.current, { pixelRatio: 3, width: W, height: H });
                if (!cancelled) setPng(url);
            } catch {
                if (!cancelled) setFailed(true);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [open, data]);

    const fileName = "mudmue-chop.png";

    const download = () => {
        if (!png) return;
        const a = document.createElement("a");
        a.download = fileName;
        a.href = png;
        a.click();
    };

    const toFile = async () => new File([await (await fetch(png!)).blob()], fileName, { type: "image/png" });

    const canShareFiles =
        typeof navigator !== "undefined" &&
        "canShare" in navigator &&
        navigator.canShare?.({ files: [new File([""], fileName, { type: "image/png" })] });

    const share = async () => {
        if (!png) return;
        try {
            await navigator.share({ files: [await toFile()], title: "เมนูที่หนึ่งในใจ" });
        } catch (e) {
            if ((e as DOMException)?.name !== "AbortError") notify("แชร์ไม่สำเร็จ ลองกดบันทึกรูปแทน");
        }
    };

    const copyText = async () => {
        try {
            await navigator.clipboard.writeText(chopSummaryText(data, CHOP_MENUS));
            notify("คัดลอกข้อความแล้ว");
        } catch {
            notify("คัดลอกไม่ได้ในเบราว์เซอร์นี้");
        }
    };

    return (
        <>
            {open && (
                <Offscreen aria-hidden="true">
                    <Poster ref={posterRef}>
                        <Blob $c={brand.blueSoft} $pos="left: -120px; top: -90px;" />
                        <Blob $c={brand.pinkSoft} $pos="right: -120px; bottom: -80px;" />
                        <Head>
                            <small>— MY MENU —</small>
                            <strong>เมนูที่หนึ่งในใจ</strong>
                        </Head>
                        <Card>
                            {rows.map((r, i) => (
                                <Row key={r.id}>
                                    <b>{String(i + 1).padStart(2, "0")}</b>
                                    <div>
                                        <span>{r.label}</span>
                                        <p>{r.title}</p>
                                    </div>
                                </Row>
                            ))}
                        </Card>
                        <Brand>MUDMUE · CHOP</Brand>
                    </Poster>
                </Offscreen>
            )}

            <Sheet
                open={open}
                onClose={onClose}
                title="แชร์เป็นรูป"
                footer={
                    <Buttons>
                        <PillButton type="button" $grow onClick={copyText}>
                            คัดลอกข้อความ
                        </PillButton>
                        {canShareFiles && (
                            <PillButton type="button" $grow disabled={!png} onClick={share}>
                                แชร์
                            </PillButton>
                        )}
                        <PillButton type="button" $tone="primary" $grow disabled={!png} onClick={download}>
                            บันทึกรูป
                        </PillButton>
                    </Buttons>
                }
            >
                <PreviewBox>
                    {png ? (
                        <img src={png} alt="รูปเมนูที่หนึ่งในใจสำหรับแชร์" />
                    ) : failed ? (
                        <MutedText>สร้างรูปไม่สำเร็จ · ยังคัดลอกเป็นข้อความได้</MutedText>
                    ) : (
                        <MutedText role="status">กำลังสร้างรูป…</MutedText>
                    )}
                </PreviewBox>
            </Sheet>
        </>
    );
};
