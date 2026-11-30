import { ChopColumn, CourseNo, FieldCard, MutedText, NoteInput, PillButton, StickyBar, TitleInput } from "./chop.styles";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { getEntry, setEntry } from "../../helpers/chop";
import { useEffect, useMemo, useState } from "react";

import { color } from "../../styles/theme";
import { findChopMenu } from "../../configs/chopMenus";
import styled from "styled-components";
import { useChop } from "./chopContext";

const FieldHead = styled.div`
    display: flex;
    align-items: center;
    gap: 10px;

    ${CourseNo} {
        font-size: 16px;
        width: 26px;
    }
    label {
        font-size: 15px;
        font-weight: 600;
        color: ${color.ink};
    }
`;

const Heading = styled.h2`
    margin: 0;
    font-size: 19px;
    font-weight: 700;
    color: ${color.ink};
`;

type Draft = Record<string, { title: string; note: string }>;

/** แก้คำตอบทั้งเมนูในหน้าเดียว — กดบันทึกถึงจะเขียนลงเครื่อง */
export const ChopEditPage = () => {
    const { menuId } = useParams();
    const [search] = useSearchParams();
    const navigate = useNavigate();
    const { data, update, notify } = useChop();
    const menu = findChopMenu(menuId);

    const initial = useMemo<Draft>(() => {
        const d: Draft = {};
        for (const c of menu?.courses ?? []) {
            const e = getEntry(data, menu!.id, c.id);
            d[c.id] = { title: e?.title ?? "", note: e?.note ?? "" };
        }
        return d;
        // eslint-disable-next-line react-hooks/exhaustive-deps -- ตั้งค่าเริ่มต้นครั้งเดียวตอนเปิดหน้า
    }, [menu]);
    const [draft, setDraft] = useState<Draft>(initial);

    /* มาจากปุ่ม "+ แตะเพื่อเพิ่ม" ของคอร์สไหน ให้โฟกัสช่องนั้นเลย */
    const focusId = search.get("focus");
    useEffect(() => {
        if (!focusId) return;
        const el = document.getElementById(`chop-title-${focusId}`);
        el?.scrollIntoView({ block: "center" });
        el?.focus({ preventScroll: true });
    }, [focusId]);

    if (!menu) return <Navigate to="/chop" replace />;

    const filled = Object.values(draft).filter((d) => d.title.trim()).length;
    const back = () => navigate(`/chop/menu/${menu.id}`);

    const setField = (courseId: string, field: "title" | "note", value: string) =>
        setDraft((prev) => ({ ...prev, [courseId]: { ...prev[courseId], [field]: value } }));

    const save = () => {
        update((prev) =>
            menu.courses.reduce(
                (acc, c) => setEntry(acc, menu.id, c.id, draft[c.id]?.title ?? "", draft[c.id]?.note ?? ""),
                prev
            )
        );
        notify(`บันทึกเมนู${menu.name}แล้ว`);
        back();
    };

    return (
        <ChopColumn as="form" onSubmit={(e: React.FormEvent) => {
                e.preventDefault();
                save();
            }}
        >
            <div>
                <Heading>แก้เมนู{menu.name}</Heading>
                <MutedText>
                    กรอก {filled} จาก {menu.courses.length} คอร์ส · เว้นว่างได้ ลบชื่อออก = ลบคอร์สนั้น
                </MutedText>
            </div>

            {menu.courses.map((course, i) => (
                <FieldCard key={course.id}>
                    <FieldHead>
                        <CourseNo>{String(i + 1).padStart(2, "0")}</CourseNo>
                        <label htmlFor={`chop-title-${course.id}`}>{course.name}</label>
                    </FieldHead>
                    <TitleInput
                        id={`chop-title-${course.id}`}
                        value={draft[course.id]?.title ?? ""}
                        placeholder={course.placeholder}
                        maxLength={80}
                        autoComplete="off"
                        onChange={(e) => setField(course.id, "title", e.target.value)}
                    />
                    <NoteInput
                        aria-label={`เหตุผลของคอร์ส${course.name}`}
                        rows={2}
                        value={draft[course.id]?.note ?? ""}
                        placeholder="ทำไมถึงเป็นที่หนึ่ง (ไม่ใส่ก็ได้)"
                        maxLength={200}
                        onChange={(e) => setField(course.id, "note", e.target.value)}
                    />
                </FieldCard>
            ))}

            <StickyBar>
                <PillButton type="button" $grow onClick={back}>
                    ยกเลิก
                </PillButton>
                <PillButton type="submit" $tone="primary" $grow>
                    บันทึกเมนู
                </PillButton>
            </StickyBar>
        </ChopColumn>
    );
};
