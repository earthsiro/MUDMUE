import {
    ActionSpread,
    CardHead,
    CardSub,
    CardTitle,
    ChopColumn,
    CourseLabel,
    CourseNote,
    CourseTitle,
    DashedAdd,
    Kicker,
    MenuCard,
    PillButton,
    StarBadge,
    TextLink,
    TextStack,
} from "./chop.styles";
import { CHOP_MENUS, findChopMenu } from "../../configs/chopMenus";
import { IconChevronLeft, IconPencil, IconStar } from "../../components/appIcons";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { color, font, radius } from "../../styles/theme";
import { courseViews, filledCount, resolveFeatured } from "../../helpers/chop";

import styled from "styled-components";
import { useChop } from "./chopContext";

const Course = styled.div`
    padding: 16px 4px;
    border-bottom: 1px dashed ${color.line};
    display: flex;
    flex-direction: column;
    gap: 6px;
    align-items: flex-start;
`;

/** คอร์สที่ขึ้นหน้ารวม — ยกให้เด่นกว่าคอร์สอื่น */
const Featured = styled.div`
    margin: 10px -6px 0;
    padding: 16px 14px;
    border-radius: ${radius.lg};
    background: ${color.primaryTint};
    display: flex;
    flex-direction: column;
    gap: 4px;

    ${CourseLabel} {
        color: ${color.inkSoft};
    }
    ${CourseNote} {
        color: ${color.inkSoft};
    }
`;

const FeaturedHead = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
`;

const FeaturedTitle = styled.span`
    font-family: ${font.serif};
    font-size: 22px;
    font-weight: 700;
    line-height: 1.4;
    color: ${color.ink};
    overflow-wrap: anywhere;
`;

const CenterRow = styled.div`
    display: flex;
    justify-content: center;
    margin-top: 12px;
`;

const pad2 = (n: number) => String(n).padStart(2, "0");

/** หน้าเมนูหนึ่งด้าน: ฟูลคอร์สทั้งหมดตามลำดับใน config */
export const ChopMenuPage = () => {
    const { menuId } = useParams();
    const navigate = useNavigate();
    const { data } = useChop();
    const menu = findChopMenu(menuId);

    if (!menu) return <Navigate to="/chop" replace />;

    const views = courseViews(data, menu);
    const featured = resolveFeatured(data, menu);
    const filled = filledCount(data, menu);
    const menuNo = CHOP_MENUS.indexOf(menu) + 1;
    const edit = (courseId?: string) =>
        navigate(`/chop/menu/${menu.id}/edit${courseId ? `?focus=${courseId}` : ""}`);

    return (
        <ChopColumn>
            <ActionSpread>
                <PillButton type="button" $tone="ghost" onClick={() => navigate("/chop")}>
                    <IconChevronLeft size={20} />
                    หน้ารวม
                </PillButton>
                <PillButton type="button" onClick={() => edit()}>
                    <IconPencil size={16} />
                    แก้ไข
                </PillButton>
            </ActionSpread>

            <MenuCard aria-label={`เมนู${menu.name}`}>
                <CardHead>
                    <Kicker>— MENU {pad2(menuNo)} —</Kicker>
                    <CardTitle as="h2" $size={30}>
                        {menu.name}
                    </CardTitle>
                    <CardSub>
                        ฟูลคอร์สของฉัน · กรอกแล้ว {filled} จาก {menu.courses.length} คอร์ส
                    </CardSub>
                </CardHead>

                {views.map(({ course, no, entry }) => {
                    const label = `${pad2(no)} · ${course.name}`;
                    if (entry && featured?.course.id === course.id) {
                        return (
                            <Featured key={course.id}>
                                <FeaturedHead>
                                    <CourseLabel>{label}</CourseLabel>
                                    <StarBadge>
                                        <IconStar size={12} />
                                        บนหน้ารวม
                                    </StarBadge>
                                </FeaturedHead>
                                <FeaturedTitle>{entry.title}</FeaturedTitle>
                                {entry.note && <CourseNote>{entry.note}</CourseNote>}
                            </Featured>
                        );
                    }
                    return (
                        <Course key={course.id}>
                            <CourseLabel>{label}</CourseLabel>
                            {entry ? (
                                <TextStack>
                                    <CourseTitle>{entry.title}</CourseTitle>
                                    {entry.note && <CourseNote>{entry.note}</CourseNote>}
                                </TextStack>
                            ) : (
                                <DashedAdd type="button" onClick={() => edit(course.id)}>
                                    + ยังไม่ได้เลือก แตะเพื่อเพิ่ม
                                </DashedAdd>
                            )}
                        </Course>
                    );
                })}

                {filled > 0 && (
                    <CenterRow>
                        <TextLink type="button" onClick={() => navigate(`/chop/pick#${menu.id}`)}>
                            {featured ? "เปลี่ยนคอร์สที่โชว์บนหน้ารวม" : "เมนูนี้ไม่ได้โชว์บนหน้ารวม · เปลี่ยน"}
                        </TextLink>
                    </CenterRow>
                )}
            </MenuCard>
        </ChopColumn>
    );
};
