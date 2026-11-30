import { color, radius } from "../styles/theme";

import React from "react";
import styled from "styled-components";

/**
 * ปุ่มกลางของเว็บ (ทิศทาง B: ทรงแคปซูล · ไม่มีเงาเรือง · focus ring ชัด)
 *
 * ความกว้าง: ยืดเต็มพื้นที่ที่ได้ แต่ไม่เกินเพดานของแต่ละขนาด — บนมือถือจึงไม่ล้นจอ
 * theme "secondary" (ชมพู) ใช้ชมพูเข้มขึ้น (`dangerInk`) เป็นพื้น เพราะตัวหนังสือขาวบน
 * `#ff1493` คอนทราสต์ไม่ถึง 4.5:1
 */

type SizeType = "small" | "medium" | "large";
type ThemeType = "primary" | "secondary" | "outline-primary" | "outline-secondary";

const MAX_WIDTH: Record<SizeType, string> = { small: "186px", medium: "261px", large: "375px" };

const TONE: Record<ThemeType, string> = {
    primary: `
        background: ${color.primary};
        color: ${color.onPrimary};
        &:hover:not(:disabled) { background: ${color.primaryHover}; }
        &:active:not(:disabled) { background: ${color.primaryActive}; }
    `,
    secondary: `
        background: ${color.dangerInk};
        color: ${color.onPrimary};
        &:hover:not(:disabled) { background: ${color.dangerHover}; }
        &:active:not(:disabled) { background: ${color.dangerActive}; }
    `,
    "outline-primary": `
        background: ${color.surface};
        color: ${color.primary};
        box-shadow: inset 0 0 0 1.5px ${color.primary};
        &:hover:not(:disabled) { background: ${color.primaryTint}; }
        &:active:not(:disabled) { background: ${color.primaryTintStrong}; }
    `,
    "outline-secondary": `
        background: ${color.surface};
        color: ${color.dangerInk};
        box-shadow: inset 0 0 0 1.5px ${color.danger};
        &:hover:not(:disabled) { background: ${color.dangerTint}; }
        &:active:not(:disabled) { background: ${color.dangerTintStrong}; }
    `,
};

const Button = styled.button<{ $size: SizeType; $tone: ThemeType }>`
    width: 100%;
    max-width: ${({ $size }) => MAX_WIDTH[$size]};
    min-height: 52px;
    padding: 0 20px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border: none;
    border-radius: ${radius.pill};
    font-family: inherit;
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;

    ${({ $tone }) => TONE[$tone]}

    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
    &:disabled {
        background: ${color.disabledBg};
        color: ${color.disabledInk};
        box-shadow: none;
        cursor: not-allowed;
    }
`;

interface MudmueButtonProps {
    onClick?: () => void;
    children?: React.ReactNode;
    size?: SizeType;
    theme?: ThemeType;
    disabled?: boolean;
}

export const MudmueButton = ({
    onClick = () => {},
    children = <span>Hello</span>,
    size = "large",
    theme = "primary",
    disabled = false,
}: MudmueButtonProps) => (
    <Button type="button" $size={size} $tone={theme} onClick={onClick} disabled={disabled}>
        {children}
    </Button>
);
