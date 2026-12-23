import { color, focusRing, glass, radius, shadow, tap } from "../../styles/theme";

import { media } from "../../styles/breakpoints";
import styled from "styled-components";

export const Room = styled.main`
    position: relative;
    height: calc(100dvh - 78px); /* หักแถบเมนูบน */
    min-height: 480px;
    overflow: hidden;
    color: ${color.ink};
`;

export const Rackets = styled.div<{ $split: boolean; $hidden: boolean }>`
    visibility: ${({ $hidden }) => ($hidden ? "hidden" : "visible")};
    position: absolute;
    inset: 0;
    margin: 0 auto;
    max-width: ${({ $split }) => ($split ? "920px" : "none")};
    display: grid;
    grid-template-columns: ${({ $split }) => ($split ? "1fr 1fr" : "1fr")};
`;

const panel = `
    background: ${glass.bg};
    border: 1px solid ${glass.border};
    -webkit-backdrop-filter: ${glass.blur};
    backdrop-filter: ${glass.blur};
    box-shadow: ${shadow.card};
`;

export const Top = styled.div`
    position: absolute;
    z-index: 2;
    top: 10px;
    left: 24px;
    right: 24px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    pointer-events: none;

    & > * {
        pointer-events: auto;
    }
    ${media.mobile} {
        left: 10px;
        right: 10px;
    }
`;

/** ‹ ชื่อไม้ › */
export const Picker = styled.div`
    ${panel}
    display: flex;
    align-items: center;
    border-radius: ${radius.pill};

    ${media.mobile} {
        width: 100%;
    }
`;

export const NameButton = styled.button`
    flex: 1;
    min-width: 0;
    min-height: ${tap};
    padding: 0 8px;
    border: 0;
    border-radius: ${radius.sm};
    background: transparent;
    color: ${color.ink};
    font: inherit;
    font-size: 16px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;

    &:focus-visible {
        outline: ${focusRing};
    }
`;

export const RoundButton = styled.button`
    display: grid;
    place-items: center;
    width: ${tap};
    height: ${tap};
    flex: none;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: ${color.ink};
    font: inherit;
    font-size: 20px;
    cursor: pointer;
    transition: transform 0.12s ease-out;

    &:active {
        transform: scale(0.94);
    }
    &:focus-visible {
        outline: ${focusRing};
    }
    &:disabled {
        color: ${color.disabledInk};
        cursor: default;
    }
    @media (hover: hover) {
        &:hover:not(:disabled) {
            background: ${glass.hover};
        }
    }
`;

export const Corner = styled.div`
    display: flex;
    gap: 8px;
`;

export const Chip = styled.button`
    min-height: ${tap};
    padding: 0 16px;
    border-radius: ${radius.pill};
    border: 1px solid ${color.lineStrong};
    background: ${glass.bgStrong};
    color: ${color.ink};
    font: inherit;
    font-size: 14px;
    white-space: nowrap;
    cursor: pointer;
    transition: transform 0.12s ease-out;

    &[aria-pressed="true"] {
        border-color: ${color.primary};
        background: ${color.primaryTint};
        color: ${color.primaryActive};
        font-weight: 600;
    }
    &:active {
        transform: scale(0.97);
    }
    &:focus-visible {
        outline: ${focusRing};
        outline-offset: 2px;
    }
    @media (hover: hover) {
        &:hover {
            border-color: ${color.lineHover};
        }
    }
`;

export const MainAction = styled(Chip)`
    border-color: ${color.primary};
    background: ${color.primary};
    color: ${color.onPrimary};
    font-weight: 700;

    @media (hover: hover) {
        &:hover {
            background: ${color.primaryHover};
        }
    }
`;

export const Dock = styled.section`
    ${panel}
    background: ${glass.bgStrong};
    position: absolute;
    z-index: 2;
    bottom: 16px;
    left: 50%;
    transform: translateX(-50%);
    box-sizing: border-box;
    width: min(660px, calc(100% - 20px));
    padding: 8px 8px 14px;
    border-radius: ${radius.xl};

    ${media.mobile} {
        bottom: 10px;
    }
`;

export const Modes = styled.div`
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4px;

    button {
        min-height: ${tap};
        padding: 0 4px;
        border: 0;
        border-radius: ${radius.pill};
        background: transparent;
        color: ${color.muted};
        font: inherit;
        font-size: 15px;
        cursor: pointer;
        transition: background-color 0.16s ease-out, color 0.16s ease-out;
    }
    button[aria-pressed="true"] {
        background: ${color.ink};
        color: ${color.onPrimary};
        font-weight: 600;
    }
    button:focus-visible {
        outline: ${focusRing};
        outline-offset: 2px;
    }
`;

export const Tools = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 10px 0;

    p {
        margin: 0;
        font-size: 13px;
        color: ${color.muted};
    }
    label {
        font-size: 14px;
        font-weight: 600;
    }
    input[type="date"] {
        height: ${tap};
        margin-left: 10px;
        padding: 0 10px;
        border: 1px solid ${color.inputBorder};
        border-radius: ${radius.md};
        background: ${color.surface};
        color: ${color.ink};
        font: inherit;
        font-size: 16px;
    }
    input[type="date"]:focus-visible {
        outline: ${focusRing};
    }
`;

export const Row = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
`;

/** ชื่อไม้ทุกอัน — จอมือถือซ่อน เพราะปัดชั้นหรือกดลูกศรข้างชื่อได้ */
export const ShelfNames = styled(Row)`
    ${media.mobile} {
        display: none;
    }
`;

export const Slider = styled.label`
    display: grid;
    grid-template-columns: 104px 1fr;
    align-items: center;
    gap: 12px;
    font-variant-numeric: tabular-nums;

    input {
        width: 100%;
        height: ${tap};
        margin: 0;
        accent-color: ${color.primary};
        cursor: pointer;
    }
`;

export const Stepper = styled.div`
    display: flex;
    align-items: center;
    border: 1px solid ${color.lineStrong};
    border-radius: ${radius.pill};
    background: ${glass.bgStrong};
    font-size: 14px;
    font-variant-numeric: tabular-nums;

    span {
        min-width: 108px;
        text-align: center;
    }
`;

export const Facts = styled.dl`
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 20px;
    margin: 0;
    font-size: 13px;

    div {
        display: flex;
        gap: 6px;
    }
    dt {
        color: ${color.muted};
    }
    dd {
        margin: 0;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
    }
`;

/** A/B เหนือไม้แต่ละอันตอนเทียบ */
export const SideTag = styled.strong<{ $right: boolean }>`
    position: absolute;
    z-index: 1;
    left: ${({ $right }) => ($right ? "75%" : "25%")};
    transform: translateX(-50%);
    font-size: 18px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    pointer-events: none;
`;

export const Sources = styled.ul`
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding-left: 18px;
    list-style: disc;
    font-size: 15px;
    line-height: 1.6;
`;
