import {
    ActionRow,
    CardHead,
    CardSub,
    CardTitle,
    ChopColumn,
    CourseLabel,
    CourseNo,
    CourseNote,
    CourseTitle,
    Kicker,
    MenuCard,
    MutedText,
    PillButton,
    RowButton,
    TextLink,
    TextStack,
} from "./chop.styles";
import { IconChevronRight, IconImage, IconStar } from "../../components/appIcons";
import { isHidden, resolveFeatured } from "../../helpers/chop";

import { CHOP_MENUS } from "../../configs/chopMenus";
import { color } from "../../styles/theme";
import { ChopShareSheet } from "./ChopShareSheet";
import styled from "styled-components";
import { useChop } from "./chopContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

const HiddenList = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    padding: 0 4px;
`;

const Footer = styled.p`
    margin: 14px 0 0;
    text-align: center;
    font-size: 12px;
    color: ${color.subtle};
`;

/** หน้ารวม: ที่หนึ่งของแต่ละเมนู (เมนูที่เลือก "ไม่โชว์" ย้ายไปอยู่ใต้ใบเมนู) */
export const ChopOverview = () => {
    const { data } = useChop();
    const navigate = useNavigate();
    const [shareOpen, setShareOpen] = useState(false);

    const shown = CHOP_MENUS.filter((m) => !isHidden(data, m.id));
    const hidden = CHOP_MENUS.filter((m) => isHidden(data, m.id));
    const featuredCount = shown.filter((m) => resolveFeatured(data, m)).length;

    return (
        <ChopColumn>
            <ActionRow>
                <PillButton type="button" $grow onClick={() => navigate("/chop/pick")}>
                    <IconStar size={18} />
                    เลือกที่จะโชว์
                </PillButton>
                <PillButton
                    type="button"
                    $tone="primary"
                    $grow
                    disabled={featuredCount === 0}
                    onClick={() => setShareOpen(true)}
                >
                    <IconImage size={18} />
                    แชร์เป็นรูป
                </PillButton>
            </ActionRow>

            <MenuCard aria-label="ใบเมนูหน้ารวม">
                <CardHead>
                    <Kicker>— MY MENU —</Kicker>
                    <CardTitle $size={24}>
                        เมนูที่หนึ่งในใจ
                    </CardTitle>
                    <CardSub>
                        ที่หนึ่งจาก {featuredCount} เมนู · แตะเพื่อเปิดทั้งคอร์ส
                    </CardSub>
                </CardHead>

                {shown.map((menu, i) => {
                    const f = resolveFeatured(data, menu);
                    return (
                        <RowButton key={menu.id} type="button" onClick={() => navigate(`/chop/menu/${menu.id}`)}>
                            <CourseNo $muted={!f}>{String(i + 1).padStart(2, "0")}</CourseNo>
                            <TextStack>
                                <CourseLabel>{f ? `${menu.name} · ${f.course.name}` : menu.name}</CourseLabel>
                                {f?.entry ? (
                                    <>
                                        <CourseTitle>{f.entry.title}</CourseTitle>
                                        {f.entry.note && <CourseNote>{f.entry.note}</CourseNote>}
                                    </>
                                ) : (
                                    <CourseNote>ยังไม่มีคอร์สไหน · แตะเพื่อเริ่มกรอก</CourseNote>
                                )}
                            </TextStack>
                            <IconChevronRight size={18} />
                        </RowButton>
                    );
                })}

                {shown.length === 0 && (
                    <MutedText style={{ padding: "20px 4px", textAlign: "center" }}>
                        ซ่อนทุกเมนูไว้อยู่ · กด "เลือกที่จะโชว์" เพื่อเอากลับมา
                    </MutedText>
                )}

                <Footer>mudmue · chop</Footer>
            </MenuCard>

            {hidden.length > 0 && (
                <HiddenList>
                    <MutedText>ไม่โชว์บนหน้ารวม:</MutedText>
                    {hidden.map((m) => (
                        <TextLink key={m.id} type="button" onClick={() => navigate(`/chop/menu/${m.id}`)}>
                            {m.name}
                        </TextLink>
                    ))}
                </HiddenList>
            )}

            <ChopShareSheet open={shareOpen} onClose={() => setShareOpen(false)} />
        </ChopColumn>
    );
};
