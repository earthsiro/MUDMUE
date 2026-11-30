import { cardSurface, color, font, radius, shadow, tap } from "../../styles/theme";
import styled, { css } from "styled-components";

import { media } from "../../styles/breakpoints";

/**
 * หน้าตาของ MUDMUE Chop — ใบเมนูร้านอาหารบนการ์ดกระจก (mockup 2026-11-30)
 * หัวข้อกับเลขคอร์สใช้ `font.serif` ให้ฟีลเมนู ที่เหลือเป็นฟอนต์หลักของเว็บ
 */

/** คอลัมน์เดียวแคบๆ — ใบเมนูอ่านง่ายกว่าเมื่อไม่กว้างเกิน */
export const ChopColumn = styled.div`
    width: 100%;
    max-width: 680px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 0 24px 40px;
    box-sizing: border-box;

    ${media.tablet} {
        padding: 0 16px 32px;
    }
    ${media.mobile} {
        padding: 0 12px 24px;
    }
`;

export const ActionRow = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
`;

export const ActionSpread = styled(ActionRow)`
    justify-content: space-between;
    align-items: center;
`;

const pillBase = css`
    min-height: 48px;
    padding: 0 20px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: ${radius.pill};
    font-family: inherit;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;

    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
    &:disabled {
        background: ${color.disabledBg};
        border-color: ${color.disabledBg};
        color: ${color.disabledInk};
        box-shadow: none;
        cursor: not-allowed;
    }
`;

export const PillButton = styled.button<{ $tone?: "primary" | "outline" | "ghost"; $grow?: boolean }>`
    ${pillBase}
    flex: ${({ $grow }) => ($grow ? "1 1 160px" : "0 0 auto")};

    ${({ $tone = "outline" }) =>
        $tone === "primary"
            ? css`
                  border: 0;
                  background: ${color.primary};
                  color: ${color.onPrimary};
                  box-shadow: ${shadow.primary};
                  &:hover:not(:disabled) {
                      background: ${color.primaryHover};
                  }
                  &:active:not(:disabled) {
                      background: ${color.primaryActive};
                  }
              `
            : $tone === "ghost"
              ? css`
                    min-height: ${tap};
                    padding: 0 14px 0 10px;
                    border: 1px solid ${color.surface};
                    background: rgba(255, 255, 255, 0.62);
                    color: ${color.ink};
                    font-size: 14px;
                    &:hover:not(:disabled) {
                        background: ${color.surface};
                    }
                `
              : css`
                    border: 1.5px solid ${color.inputBorder};
                    background: ${color.surface};
                    color: ${color.ink};
                    &:hover:not(:disabled) {
                        border-color: ${color.inputBorderHover};
                        background: ${color.hover};
                    }
                `}
`;

/** ใบเมนู */
export const MenuCard = styled.article`
    ${cardSurface}
    border-radius: ${radius.xl};
    padding: 28px 20px 16px;

    ${media.mobile} {
        padding: 24px 14px 12px;
    }
`;

export const CardHead = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding-bottom: 18px;
    border-bottom: 1px solid ${color.line};
    text-align: center;
`;

export const Kicker = styled.span`
    font-size: 12px;
    letter-spacing: 0.24em;
    color: ${color.muted};
`;

export const CardTitle = styled.h2<{ $size?: number }>`
    margin: 0;
    font-family: ${font.serif};
    font-size: ${({ $size = 22 }) => $size}px;
    font-weight: 700;
    line-height: 1.3;
    color: ${color.ink};
`;

export const CardSub = styled.p`
    margin: 0;
    font-size: 14px;
    color: ${color.muted};
`;

export const CourseNo = styled.span<{ $muted?: boolean }>`
    font-family: ${font.serif};
    font-size: 18px;
    font-weight: 700;
    line-height: 1.5;
    color: ${({ $muted }) => ($muted ? color.disabledInk : color.primary)};
`;

export const CourseLabel = styled.span`
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: ${color.subtle};
`;

export const CourseTitle = styled.span`
    font-size: 18px;
    font-weight: 600;
    line-height: 1.4;
    color: ${color.ink};
    overflow-wrap: anywhere;
`;

export const CourseNote = styled.span`
    font-size: 14px;
    line-height: 1.5;
    color: ${color.muted};
    overflow-wrap: anywhere;
`;

export const TextStack = styled.div`
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
`;

/** แถวของใบเมนูที่กดได้ทั้งแถว */
export const RowButton = styled.button`
    width: 100%;
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr) 20px;
    column-gap: 10px;
    align-items: center;
    padding: 16px 8px;
    border: 0;
    border-bottom: 1px dashed ${color.line};
    border-radius: ${radius.md};
    background: transparent;
    font-family: inherit;
    text-align: left;
    color: ${color.subtle};
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
        background: ${color.primaryTint};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: -3px;
    }
    > ${CourseNo} {
        align-self: start;
    }
`;

export const DashedAdd = styled.button`
    min-height: ${tap};
    padding: 0 16px;
    border-radius: ${radius.pill};
    border: 1.5px dashed ${color.inputBorder};
    background: transparent;
    font-family: inherit;
    font-size: 14px;
    font-weight: 500;
    color: ${color.inkSoft};
    cursor: pointer;

    &:hover {
        background: ${color.hover};
        border-color: ${color.inputBorderHover};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
`;

export const StarBadge = styled.span`
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 10px;
    border-radius: ${radius.pill};
    background: ${color.primary};
    color: ${color.onPrimary};
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
`;

export const TextLink = styled.button`
    min-height: ${tap};
    padding: 0 8px;
    border: 0;
    background: none;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    color: ${color.primary};
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 3px;

    &:hover {
        color: ${color.primaryActive};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
        border-radius: 6px;
    }
`;

/** การ์ดย่อยในหน้าแก้ไข/หน้าเลือก */
export const FieldCard = styled.section`
    ${cardSurface}
    border-radius: ${radius.lg};
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
`;

export const fieldBase = css`
    width: 100%;
    box-sizing: border-box;
    border-radius: 14px;
    border: 1.5px solid ${color.inputBorder};
    background: ${color.surface};
    font-family: inherit;
    color: ${color.ink};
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

export const TitleInput = styled.input`
    ${fieldBase}
    height: 48px;
    padding: 0 16px;
    font-size: 16px;
`;

export const NoteInput = styled.textarea`
    ${fieldBase}
    padding: 10px 16px;
    font-size: 16px;
    line-height: 1.5;
    resize: vertical;
    min-height: 68px;
`;

/** แถบปุ่มติดล่างจอของหน้าแก้ไข */
export const StickyBar = styled.div`
    position: sticky;
    bottom: 0;
    z-index: 5;
    display: flex;
    gap: 10px;
    padding: 12px 0 calc(12px + env(safe-area-inset-bottom, 0px));
    background: linear-gradient(to top, ${color.page} 70%, rgba(243, 242, 251, 0));
`;

export const Chip = styled.button<{ $on: boolean }>`
    min-height: ${tap};
    padding: 0 14px;
    border-radius: ${radius.pill};
    border: 1.5px solid ${({ $on }) => ($on ? color.primary : color.inputBorder)};
    background: ${({ $on }) => ($on ? color.primary : color.surface)};
    color: ${({ $on }) => ($on ? color.onPrimary : color.ink)};
    font-family: inherit;
    font-size: 14px;
    font-weight: ${({ $on }) => ($on ? 600 : 500)};
    cursor: pointer;

    &:hover {
        border-color: ${({ $on }) => ($on ? color.primaryHover : color.inputBorderHover)};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
`;

export const MutedText = styled.p`
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
    color: ${color.muted};
`;
