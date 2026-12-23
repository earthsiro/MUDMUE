import { color, glass, radius, shadow } from "../styles/theme";
import styled, { keyframes } from "styled-components";
import { useEffect, useRef } from "react";

import { IconClose } from "./appIcons";
import { media } from "../styles/breakpoints";

/**
 * หน้าต่างกลางของเว็บ (แทน modal ของ daisyUI)
 *
 * - จอคอม/แท็บเล็ต: กล่องกลางจอ · มือถือ (≤600px): แผ่นเลื่อนขึ้นจากล่าง (bottom sheet) กดถึงด้วยนิ้วโป้ง
 * - ใช้ `<dialog>` ของเบราว์เซอร์: อยู่บนสุดเสมอ (ทับแผนที่ Leaflet ได้โดยไม่ต้องยุ่ง z-index),
 *   ขังโฟกัสไว้ข้างใน และปิดด้วย Esc ได้เอง
 * - ปิดได้ 3 ทาง: ปุ่ม ✕ · Esc · แตะพื้นหลัง — ทุกทางเรียก `onClose` ทางเดียว
 */

interface SheetProps {
    open: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    /** ปุ่มท้ายหน้าต่าง (ยกเลิก/บันทึก) — ติดอยู่ล่างเสมอแม้เนื้อหาจะเลื่อน */
    footer?: React.ReactNode;
    /** "tall" = หน้าต่างสูงคงที่สำหรับรายการยาว (เนื้อหาเลื่อนในตัว) */
    size?: "auto" | "tall";
}

const slideUp = keyframes`
    from { transform: translateY(24px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
`;

const Dialog = styled.dialog<{ $tall: boolean }>`
    width: min(460px, calc(100vw - 32px));
    max-width: none;
    /* fit-content ไม่ใช่ auto — <dialog> ที่ auto จะยืดเต็มความสูงจอ */
    height: ${({ $tall }) => ($tall ? "min(80vh, 760px)" : "fit-content")};
    max-height: 88vh;
    margin: auto;
    padding: 0;
    border: 1px solid ${glass.border};
    border-radius: ${radius.xl};
    background: ${color.surface};
    color: ${color.ink};
    box-shadow: ${shadow.raised};
    overflow: hidden;

    &[open] {
        display: flex;
        flex-direction: column;
        animation: ${slideUp} 0.2s ease-out;
    }
    &::backdrop {
        background: ${color.scrim};
    }

    ${media.mobile} {
        width: 100vw;
        max-height: 92vh;
        height: ${({ $tall }) => ($tall ? "85vh" : "fit-content")};
        margin: auto 0 0;
        border-radius: ${radius.xl} ${radius.xl} 0 0;
        border-bottom: none;
    }
`;

/** ขีดเล็กบนหัว bottom sheet — บอกว่าเป็นแผ่นที่เลื่อนขึ้นมา (ตกแต่ง ไม่ได้ลากได้จริง) */
const Grip = styled.div`
    display: none;

    ${media.mobile} {
        display: block;
        width: 40px;
        height: 4px;
        margin: 8px auto 0;
        border-radius: ${radius.pill};
        background: ${color.line};
    }
`;

const Head = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 16px 8px 24px;

    h2 {
        margin: 0;
        font-size: 19px;
        font-weight: 700;
    }

    ${media.mobile} {
        padding: 8px 12px 4px 20px;
    }
`;

const CloseButton = styled.button`
    flex: none;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 50%;
    background: ${glass.hover};
    color: ${color.ink};
    cursor: pointer;

    &:hover {
        background: ${color.surface};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
`;

const Body = styled.div`
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 8px 24px 20px;

    ${media.mobile} {
        padding: 8px 20px 16px;
    }
`;

const Footer = styled.div`
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    padding: 12px 24px calc(20px + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid ${color.line};

    ${media.mobile} {
        padding: 12px 20px calc(16px + env(safe-area-inset-bottom, 0px));

        & > * {
            flex: 1;
        }
    }
`;

/* ------------------------------------------------------------------ */
/* แบบประกอบเอง — สำหรับหน้าต่างเดิมที่เปิด/ปิดผ่าน ref หรือ id ของ <dialog>   */
/* (Chok/Han) หน้าตาเหมือน Sheet แต่ไม่บังคับโครงหัว/ท้าย                    */
/* ------------------------------------------------------------------ */

const FRAME_WIDTH = { sm: "384px", md: "448px", lg: "672px", xl: "768px" } as const;

/**
 * ใช้แทน `<dialog className="modal">` — เปิด/ปิดด้วย `showModal()` / `close()` แบบเดิมได้เลย
 * แตะพื้นหลังแล้วปิด: ส่ง `onClick={closeOnBackdrop}` (ไม่ใส่ = ต้องกดปุ่มในหน้าต่างเท่านั้น)
 */
export const DialogFrame = styled.dialog<{ $width?: keyof typeof FRAME_WIDTH }>`
    width: min(${({ $width = "md" }) => FRAME_WIDTH[$width]}, calc(100vw - 32px));
    max-width: none;
    max-height: 88vh;
    margin: auto;
    padding: 0;
    border: 1px solid ${glass.border};
    border-radius: ${radius.xl};
    background: ${color.surface};
    color: ${color.ink};
    box-shadow: ${shadow.raised};
    overflow: hidden;

    &[open] {
        animation: ${slideUp} 0.2s ease-out;
    }
    &::backdrop {
        background: ${color.scrim};
    }

    ${media.mobile} {
        width: 100vw;
        max-height: 92vh;
        margin: auto 0 0;
        border-radius: ${radius.xl} ${radius.xl} 0 0;
        border-bottom: none;
    }
`;

/** เนื้อหาใน DialogFrame — เลื่อนในตัวเมื่อยาวเกินจอ */
export const DialogBox = styled.div`
    max-height: 88vh;
    overflow-y: auto;
    padding: 24px;

    ${media.mobile} {
        max-height: 92vh;
        padding: 20px 16px calc(20px + env(safe-area-inset-bottom, 0px));
    }
`;

export const Sheet = ({ open, onClose, title, children, footer, size = "auto" }: SheetProps) => {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <Dialog
            ref={ref}
            $tall={size === "tall"}
            aria-label={title}
            // Esc → เบราว์เซอร์ปิดเอง แล้วยิง "close" — ส่งต่อให้ state ข้างนอกตามทัน
            onClose={() => open && onClose()}
            // คลิกโดน <dialog> ตรงๆ = คลิกพื้นหลัง (เนื้อหาทั้งหมดอยู่ในลูกของมัน)
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <Grip aria-hidden="true" />
            <Head>
                <h2>{title}</h2>
                <CloseButton type="button" aria-label="ปิด" onClick={onClose}>
                    <IconClose size={22} />
                </CloseButton>
            </Head>
            <Body>{children}</Body>
            {footer && <Footer>{footer}</Footer>}
        </Dialog>
    );
};
