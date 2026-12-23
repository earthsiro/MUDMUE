import { color, radius, shadow } from "../styles/theme";
import styled, { keyframes } from "styled-components";

/** แจ้งเตือนสั้นๆ ลอยกลางบนจอ (แทน toast/alert ของ daisyUI) — คนเรียกคุมเองว่าจะโชว์นานแค่ไหน */

const drop = keyframes`
    from { transform: translate(-50%, -12px); opacity: 0; }
    to { transform: translate(-50%, 0); opacity: 1; }
`;

const Bubble = styled.div`
    position: fixed;
    top: calc(16px + env(safe-area-inset-top, 0px));
    left: 50%;
    transform: translateX(-50%);
    z-index: 2500;
    max-width: calc(100vw - 32px);
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 20px;
    border-radius: ${radius.pill};
    background: ${color.ink};
    color: ${color.onPrimary};
    font-size: 15px;
    font-weight: 500;
    box-shadow: ${shadow.raised};
    animation: ${drop} 0.2s ease-out;
`;

export const Toast = ({ message }: { message: string }) => (
    <Bubble role="status" aria-live="polite">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7dffb0" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
        </svg>
        {message}
    </Bubble>
);
