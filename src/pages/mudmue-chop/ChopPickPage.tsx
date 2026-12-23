import { ChopColumn, Chip, FieldCard, MutedText, PillButton } from "./chop.styles";
import { color, font, radius } from "../../styles/theme";
import { courseViews, filledCount, isHidden, resolveFeatured, setFeatured } from "../../helpers/chop";
import { useEffect, useRef } from "react";

import { CHOP_MENUS } from "../../configs/chopMenus";
import { IconStar } from "../../components/appIcons";
import styled from "styled-components";
import { useChop } from "./chopContext";
import { Link, useLocation, useNavigate } from "react-router-dom";

const CardHead = styled.div`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;

    h2 {
        margin: 0;
        font-family: ${font.serif};
        font-size: 18px;
        font-weight: 700;
        color: ${color.ink};
    }
    span {
        font-size: 12.5px;
        color: ${color.subtle};
    }
`;

const Chips = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
`;

const Preview = styled.div<{ $on: boolean }>`
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-radius: ${radius.md};
    background: ${({ $on }) => ($on ? color.primaryTint : color.disabledBg)};
    color: ${({ $on }) => ($on ? color.primary : color.subtle)};
    font-size: 14px;

    span {
        color: ${color.inkSoft};
        min-width: 0;
        overflow-wrap: anywhere;
    }
    svg {
        flex: none;
        fill: ${({ $on }) => ($on ? "currentColor" : "none")};
    }
`;

/** เลือกว่าแต่ละเมนูจะเอาคอร์สไหนขึ้นหน้ารวม — กดแล้วบันทึกทันที */
export const ChopPickPage = () => {
    const { data, update } = useChop();
    const navigate = useNavigate();
    const { hash } = useLocation();
    const shownCount = CHOP_MENUS.filter((m) => resolveFeatured(data, m)).length;

    /* มาจากหน้าเมนูไหน (#food) ให้เลื่อนไปการ์ดนั้น */
    const scrolled = useRef(false);
    useEffect(() => {
        if (scrolled.current || !hash) return;
        scrolled.current = true;
        document.getElementById(`chop-pick-${hash.slice(1)}`)?.scrollIntoView({ block: "center" });
    }, [hash]);

    return (
        <ChopColumn>
            <MutedText>
                เมนูละ 1 คอร์ส · โชว์อยู่ {shownCount} จาก {CHOP_MENUS.length} เมนู · กดแล้วบันทึกทันที
            </MutedText>

            {CHOP_MENUS.map((menu) => {
                const filled = courseViews(data, menu).filter((v) => v.entry);
                const featured = resolveFeatured(data, menu);
                const hidden = isHidden(data, menu.id);
                const pick = (courseId: string | null) => update((d) => setFeatured(d, menu.id, courseId));

                return (
                    <FieldCard key={menu.id} id={`chop-pick-${menu.id}`}>
                        <CardHead>
                            <h2>{menu.name}</h2>
                            <span>
                                กรอกแล้ว {filledCount(data, menu)} จาก {menu.courses.length} คอร์ส
                            </span>
                        </CardHead>

                        {filled.length > 0 ? (
                            <>
                                <Chips role="radiogroup" aria-label={`คอร์สที่จะโชว์ของเมนู${menu.name}`}>
                                    {filled.map(({ course }) => {
                                        const on = !hidden && featured?.course.id === course.id;
                                        return (
                                            <Chip
                                                key={course.id}
                                                type="button"
                                                role="radio"
                                                aria-checked={on}
                                                $on={on}
                                                onClick={() => pick(course.id)}
                                            >
                                                {course.name}
                                            </Chip>
                                        );
                                    })}
                                    <Chip
                                        type="button"
                                        role="radio"
                                        aria-checked={hidden}
                                        $on={hidden}
                                        onClick={() => pick(null)}
                                    >
                                        ไม่โชว์
                                    </Chip>
                                </Chips>
                                <Preview $on={!!featured}>
                                    <IconStar size={16} />
                                    <span>
                                        {featured?.entry
                                            ? `หน้ารวมจะโชว์: ${featured.entry.title}`
                                            : "เมนูนี้จะไม่ขึ้นบนหน้ารวม"}
                                    </span>
                                </Preview>
                            </>
                        ) : (
                            <MutedText>
                                ยังไม่ได้กรอกคอร์สไหนในเมนูนี้ เลยยังเลือกไม่ได้ ·{" "}
                                <Link to={`/chop/menu/${menu.id}/edit`}>ไปกรอก</Link>
                            </MutedText>
                        )}
                    </FieldCard>
                );
            })}

            <PillButton type="button" $tone="primary" onClick={() => navigate("/chop")}>
                เสร็จแล้ว ดูหน้ารวม
            </PillButton>
        </ChopColumn>
    );
};
