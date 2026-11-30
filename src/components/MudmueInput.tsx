import { color, radius, shadow } from "../styles/theme";

import styled from "styled-components";

/**
 * ช่องกรอกกลางของเว็บ — ยืดเต็มพื้นที่ที่ได้ แต่ไม่เกินเพดานของแต่ละขนาด (เดิมกว้างตายตัว
 * 128/237/375px ทำให้ล้นจอมือถือ) · ขอบม่วงอ่อน → น้ำเงินตอนโฟกัส · ผิดพลาด = ขอบชมพู + ข้อความ
 */

type InputType = "text" | "datepicker" | "dropdown";
type SizeType = "small" | "medium" | "large";

const MAX_WIDTH: Record<SizeType, string> = { small: "128px", medium: "237px", large: "375px" };

const Input = styled.input<{ $error: boolean; $size: SizeType }>`
    width: 100%;
    max-width: ${({ $size }) => MAX_WIDTH[$size]};
    min-height: 48px;
    padding: 0 18px;
    font-family: inherit;
    font-size: 16px;
    color: ${color.ink};
    background: ${({ $error }) => ($error ? color.dangerTint : color.surface)};
    border: 1.5px solid ${({ $error }) => ($error ? color.danger : color.inputBorder)};
    border-radius: ${radius.pill};
    transition: border-color 0.15s ease, box-shadow 0.15s ease;

    &:hover:not(:disabled) {
        border-color: ${({ $error }) => ($error ? color.danger : color.inputBorderHover)};
    }
    &:focus-visible {
        outline: none;
        border-color: ${({ $error }) => ($error ? color.danger : color.primary)};
        box-shadow: 0 0 0 3px ${({ $error }) => ($error ? shadow.focusDanger : shadow.focus)};
    }
    &:disabled {
        background: ${color.disabledBg};
        border-color: ${color.disabledBg};
        color: ${color.disabledInk};
        cursor: not-allowed;
    }
`;

const ErrorText = styled.span`
    color: ${color.dangerInk};
    font-size: 13px;
    line-height: 18px;
    text-align: left;
`;

interface MudmueInputProps {
    onChange: (val: string) => void;
    type: InputType;
    value: string;
    disabled?: boolean;
    error?: boolean;
    size: SizeType;
    errorMessage?: string;
}

export const MudmueInput = ({
    type = "text",
    value,
    disabled,
    error = false,
    size = "large",
    errorMessage = "",
    onChange,
}: MudmueInputProps) => (
    <>
        {type === "text" && (
            <Input
                value={value}
                disabled={disabled}
                aria-invalid={error || undefined}
                $error={error}
                $size={size}
                onChange={(e) => onChange(e.target.value)}
            />
        )}
        {errorMessage !== "" && <ErrorText role="alert">{errorMessage}</ErrorText>}
    </>
);
