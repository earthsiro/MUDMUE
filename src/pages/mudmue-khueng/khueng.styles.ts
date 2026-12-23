import { cardSurface, color, focusRing, layout, radius, tap } from "../../styles/theme";
import styled, { css } from "styled-components";

export const Page = styled.div`
    width: 100%;
    max-width: ${layout.pageMax};
    margin: 0 auto;
`;

export const Body = styled.div`
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    align-items: start;
    gap: 16px;
    padding: 0 24px 24px;

    @media (max-width: 860px) {
        grid-template-columns: minmax(0, 1fr);
        padding: 0 16px 16px;
    }
`;

/** หนึ่งหรือสองจอ — จอมือถือวางซ้อนบนล่าง */
export const Stages = styled.div<{ $split: boolean }>`
    display: grid;
    gap: 12px;
    height: min(68vh, 680px);
    min-height: 340px;
    scroll-margin-top: 88px;
    grid-template-columns: ${({ $split }) => ($split ? "1fr 1fr" : "1fr")};

    @media (min-width: 861px) {
        position: sticky;
        top: 96px;
    }
    @media (max-width: 860px) {
        grid-template-columns: 1fr;
        ${({ $split }) =>
            $split &&
            css`
                height: min(88vh, 760px);
                grid-template-rows: 1fr 1fr;
            `}
    }
`;

export const Panel = styled.div`
    ${cardSurface}
    border-radius: ${radius.lg};
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    color: ${color.ink};

    h2 {
        margin: 8px 0 0;
        padding-top: 16px;
        border-top: 1px solid ${color.lineStrong};
        font-size: 16px;
    }
    label {
        display: block;
        font-size: 14px;
        font-weight: 600;
    }
    input[type="range"] {
        width: 100%;
        height: ${tap};
        accent-color: ${color.primary};
    }
    p {
        margin: 0;
        font-size: 13px;
        color: ${color.muted};
    }
`;

const field = css`
    display: block;
    width: 100%;
    box-sizing: border-box;
    height: ${tap};
    margin-top: 6px;
    padding: 0 12px;
    border-radius: ${radius.md};
    border: 1px solid ${color.lineStrong};
    background: ${color.surface};
    color: ${color.ink};
    font: inherit;
    font-size: 16px;

    &:focus-visible {
        outline: ${focusRing};
        outline-offset: 2px;
    }
`;

export const Select = styled.select`
    ${field}
    cursor: pointer;
`;

export const DateInput = styled.input`
    ${field}
`;

export const Toggles = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
`;

export const Toggle = styled.button`
    min-height: ${tap};
    padding: 0 16px;
    border-radius: ${radius.pill};
    border: 1px solid ${color.lineStrong};
    background: ${color.surface};
    color: ${color.ink};
    font: inherit;
    font-size: 14px;
    cursor: pointer;

    &[aria-pressed="true"] {
        background: ${color.primary};
        border-color: ${color.primary};
        color: ${color.onPrimary};
    }
    &:focus-visible {
        outline: ${focusRing};
        outline-offset: 2px;
    }
`;

export const HitButton = styled(Toggle)`
    background: ${color.primary};
    border-color: ${color.primary};
    color: ${color.onPrimary};
    font-weight: 600;
`;

export const Readout = styled.table`
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;

    th {
        padding: 2px 0;
        text-align: left;
        font-weight: 400;
    }
    thead th {
        font-weight: 600;
    }
    td,
    thead th + th {
        padding: 2px 0 2px 12px;
        text-align: right;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
    }
`;
