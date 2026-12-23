import styled, { css, keyframes } from "styled-components";

/**
 * ธีมของหน้าเล่น MUDMUE Jim — มืด เพื่อให้โน้ตสีชมพู/น้ำเงินเด่น
 * (หน้าเลือกเพลง/ตั้งค่ายังใช้ primitive ของ Chok เหมือนแอปอื่นในเว็บ)
 */
export const jim = {
    bg: "#0d0c1a",
    panel: "rgba(22, 20, 42, 0.86)",
    line: "rgba(255, 255, 255, 0.12)",
    ink: "#f5f3ff",
    muted: "rgba(245, 243, 255, 0.62)",
    pink: "#ff5fae",
    blue: "#8f8fff",
    gold: "#ffe27a",
} as const;

export const GRADE_COLORS: Record<string, string> = {
    S: "#ffe27a",
    A: "#ff8fcf",
    B: "#8fd0ff",
    C: "#b7b3d6",
    D: "#8a8699",
};

export const Stage = styled.div`
    position: fixed;
    inset: 0;
    z-index: 1500;
    background: ${jim.bg};
    color: ${jim.ink};
    overflow: hidden;
`;

export const Backdrop = styled.div<{ $src?: string }>`
    position: absolute;
    inset: -40px;
    background: ${({ $src }) =>
        $src
            ? `center / cover no-repeat url("${$src}")`
            : `radial-gradient(circle at 30% 20%, #3a1d4f, transparent 60%), radial-gradient(circle at 70% 80%, #1d2160, transparent 60%)`};
    filter: blur(28px) brightness(0.45) saturate(1.2);
    pointer-events: none;
    /* แยกเป็น layer ของตัวเอง — เบราว์เซอร์จะไม่ต้อง blur ใหม่ทุกครั้งที่ canvas ด้านบนวาดเฟรมใหม่ */
    will-change: transform;
    transform: translateZ(0);
`;

export const Center = styled.div`
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 24px 16px;
    overflow-y: auto;
`;

export const Panel = styled.div`
    width: min(460px, 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding: 28px 24px;
    background: ${jim.panel};
    border: 1px solid ${jim.line};
    border-radius: 20px;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    text-align: center;
`;

export const Cover = styled.img`
    width: 168px;
    height: 168px;
    object-fit: cover;
    border-radius: 14px;
    box-shadow: 0 16px 40px -12px rgba(0, 0, 0, 0.7);
`;

export const CoverPlaceholder = styled.div`
    width: 168px;
    height: 168px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    font-size: 56px;
    background: linear-gradient(135deg, ${jim.pink}, ${jim.blue});
`;

export const SongTitle = styled.h1`
    margin: 0;
    font-size: 20px;
    font-weight: 800;
    line-height: 1.3;
    overflow-wrap: anywhere;
`;

export const Meta = styled.p`
    margin: 0;
    font-size: 13.5px;
    color: ${jim.muted};
`;

export const Row = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    width: 100%;
`;

export const GameButton = styled.button<{ $tone?: "primary" | "ghost" }>`
    min-height: 46px;
    padding: 0 22px;
    border-radius: 999px;
    font: inherit;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    color: ${jim.ink};
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid ${jim.line};
    transition: background 0.15s ease, transform 0.05s ease;

    &:hover {
        background: rgba(255, 255, 255, 0.16);
    }
    &:active {
        transform: scale(0.97);
    }
    &:focus-visible {
        outline: 3px solid ${jim.pink};
        outline-offset: 2px;
    }

    ${({ $tone }) =>
        $tone === "primary" &&
        css`
            background: linear-gradient(90deg, ${jim.pink}, ${jim.blue});
            border-color: transparent;
            color: #fff;
            &:hover {
                background: linear-gradient(90deg, #ff7abd, #a3a3ff);
            }
        `}
`;

export const DiffGroup = styled.div`
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    width: 100%;
`;

export const DiffButton = styled.button<{ $active: boolean }>`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 10px 6px;
    border-radius: 12px;
    font: inherit;
    cursor: pointer;
    color: ${jim.ink};
    background: ${({ $active }) => ($active ? "rgba(255, 95, 174, 0.18)" : "rgba(255,255,255,0.05)")};
    border: 1.5px solid ${({ $active }) => ($active ? jim.pink : jim.line)};

    strong {
        font-size: 14px;
    }
    span {
        font-size: 11.5px;
        color: ${jim.muted};
    }
    &:focus-visible {
        outline: 3px solid ${jim.pink};
        outline-offset: 2px;
    }
`;

export const Hint = styled.p`
    margin: 0;
    font-size: 12.5px;
    color: ${jim.muted};
    line-height: 1.6;
`;

export const ErrorText = styled.p`
    margin: 0;
    font-size: 14px;
    color: #ff9db8;
    overflow-wrap: anywhere;
`;

const spin = keyframes`
    to { transform: rotate(360deg); }
`;

export const Spinner = styled.div`
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 4px solid rgba(255, 255, 255, 0.15);
    border-top-color: ${jim.pink};
    animation: ${spin} 0.8s linear infinite;
`;

export const PauseButton = styled.button`
    position: absolute;
    top: 12px;
    left: 12px;
    z-index: 2;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    border: 1px solid ${jim.line};
    background: rgba(0, 0, 0, 0.35);
    color: ${jim.ink};
    font-size: 18px;
    cursor: pointer;
    &:focus-visible {
        outline: 3px solid ${jim.pink};
    }
`;

export const Overlay = styled.div`
    position: absolute;
    inset: 0;
    z-index: 3;
    display: grid;
    place-items: center;
    padding: 16px;
    background: rgba(5, 4, 14, 0.66);
`;

export const Grade = styled.div<{ $color: string }>`
    font-size: 96px;
    font-weight: 900;
    line-height: 1;
    color: ${({ $color }) => $color};
    text-shadow: 0 0 32px ${({ $color }) => $color}66;
`;

export const Score = styled.div`
    font-size: 34px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
`;

export const Badge = styled.span<{ $color: string }>`
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.06em;
    color: #14121f;
    background: ${({ $color }) => $color};
`;

export const StatGrid = styled.dl`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 20px;
    width: 100%;
    margin: 0;

    div {
        display: flex;
        justify-content: space-between;
        font-size: 14px;
    }
    dt {
        color: ${jim.muted};
        font-weight: 600;
    }
    dd {
        margin: 0;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
    }
`;
