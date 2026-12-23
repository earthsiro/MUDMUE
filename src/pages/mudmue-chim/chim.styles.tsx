import { color, glass, radius, shadow } from "../../styles/theme";
import styled, { css } from "styled-components";

/**
 * ของใช้ร่วมของ MUDMUE Chim (แทน input/chip ของ daisyUI)
 *
 * สี: น้ำเงิน = แอ็กชัน (เพิ่มร้าน, บันทึก, ตัวกรองที่เลือก) เหมือนแอปอื่น · ชมพูเข้ม = ลบเท่านั้น
 * ดาวคะแนนยังเป็นชมพูได้ เพราะเป็น "ข้อมูล" ไม่ใช่ปุ่ม
 */

const STAR_COLOR = color.danger;
const STAR_EMPTY = "#dcdbe6";

/* ------------------------------------------------------------------ */
/* ช่องกรอก                                                            */
/* ------------------------------------------------------------------ */

export const FieldLabel = styled.label`
    display: block;
    margin-bottom: 6px;
    font-size: 14px;
    font-weight: 600;
    color: ${color.ink};
`;

/** ป้ายเล็กเหนือกลุ่มตัวเลือก (ไม่ผูกกับ input ตัวเดียว จึงไม่ใช่ <label>) */
export const GroupLabel = styled.div`
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
    color: ${color.muted};
`;

const control = css`
    width: 100%;
    padding: 0 14px;
    font-family: inherit;
    font-size: 16px; /* 16px ขึ้นไป iOS จะไม่ซูมเข้าเองตอนแตะ */
    color: ${color.ink};
    background: ${color.surface};
    border: 1.5px solid ${color.inputBorder};
    border-radius: ${radius.md};
    transition: border-color 0.15s ease, box-shadow 0.15s ease;

    &::placeholder {
        color: ${color.subtle};
    }
    &:hover {
        border-color: ${color.inputBorderHover};
    }
    &:focus-visible {
        outline: none;
        border-color: ${color.primary};
        box-shadow: ${shadow.focus};
    }
`;

export const TextInput = styled.input`
    ${control}
    height: 48px;
`;

export const TextArea = styled.textarea`
    ${control}
    padding-top: 12px;
    padding-bottom: 12px;
    line-height: 1.5;
    resize: vertical;
`;

/* ------------------------------------------------------------------ */
/* ชิปตัวเลือก (เรียง/กรอง)                                             */
/* ------------------------------------------------------------------ */

export const ChipRow = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
`;

export const Chip = styled.button<{ $active: boolean }>`
    min-height: 40px;
    padding: 0 16px;
    border-radius: ${radius.pill};
    font-family: inherit;
    font-size: 14px;
    font-weight: ${({ $active }) => ($active ? 600 : 500)};
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    background: ${({ $active }) => ($active ? color.primary : color.surface)};
    color: ${({ $active }) => ($active ? color.onPrimary : color.inkSoft)};
    border: 1px solid ${({ $active }) => ($active ? color.primary : color.line)};

    &:hover {
        border-color: ${color.primary};
        background: ${({ $active }) => ($active ? color.primaryHover : color.primaryTint)};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
`;

/* ------------------------------------------------------------------ */
/* ดาว                                                                 */
/* ------------------------------------------------------------------ */

const StarShape = ({ fill, size }: { fill: string; size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} aria-hidden="true" style={{ display: "block" }}>
        <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.6 6.1 20.7l1.2-6.6L2.5 9.5l6.6-.9L12 2.5z" />
    </svg>
);

/** ดาวหนึ่งดวง — `amount` 0..1 รองรับครึ่งดาว */
const Star = ({ amount, size }: { amount: number; size: number }) => (
    <span style={{ position: "relative", display: "inline-block", width: size, height: size }}>
        <StarShape fill={STAR_EMPTY} size={size} />
        <span style={{ position: "absolute", inset: 0, width: `${amount * 100}%`, overflow: "hidden" }}>
            <StarShape fill={STAR_COLOR} size={size} />
        </span>
    </span>
);

/** ดาวแสดงคะแนน (อ่านอย่างเดียว) */
export const Stars = ({ rating, size = 14 }: { rating: number; size?: number }) => (
    <span role="img" aria-label={`${rating} จาก 5 ดาว`} style={{ display: "inline-flex", gap: 2 }}>
        {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} amount={Math.min(1, Math.max(0, rating - i))} size={size} />
        ))}
    </span>
);

const StarButton = styled.button`
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: ${radius.md};
    background: transparent;
    cursor: pointer;
    transition: background 0.15s ease, transform 0.1s ease;

    &:hover {
        background: ${glass.hover};
    }
    &:active {
        transform: scale(0.92);
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 1px;
    }
`;

/** ให้คะแนน 1–5 ดาว */
export const StarPicker = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
        {[1, 2, 3, 4, 5].map((n) => (
            <StarButton
                key={n}
                type="button"
                aria-label={`${n} ดาว`}
                aria-pressed={n <= value}
                onClick={() => onChange(n)}
            >
                <StarShape fill={n <= value ? STAR_COLOR : STAR_EMPTY} size={30} />
            </StarButton>
        ))}
        <span style={{ marginLeft: 8, fontSize: 15, color: color.muted }}>{value} / 5</span>
    </div>
);
