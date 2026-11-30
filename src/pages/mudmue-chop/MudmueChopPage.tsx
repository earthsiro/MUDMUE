import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { loadChop, saveChop } from "../../services/chopService";
import { useCallback, useEffect, useRef, useState } from "react";

import type { ChopData } from "../../types/chop";
import type { ChopOutletContext } from "./chopContext";
import { PageHeader } from "../../components/PageHeader";
import { Toast } from "../../components/Toast";
import { findChopMenu } from "../../configs/chopMenus";
import { layout } from "../../styles/theme";
import styled from "styled-components";

/**
 * MUDMUE Chop (ชอบ) — เมนูที่หนึ่งในใจแบบฟูลคอร์ส
 *
 * เมนู/คอร์สมาจาก `configs/chopMenus.ts` · ข้อมูลเก็บในเครื่อง (localStorage) ก้อนเดียว
 * หน้านี้ถือข้อมูลไว้แล้วส่งให้หน้าลูกผ่าน Outlet context — ทุกหน้าเห็นค่าเดียวกันทันทีที่แก้
 */

const PageContainer = styled.div`
    width: 100%;
    max-width: ${layout.pageMax};
    margin: 0 auto;
    min-height: 100%;
    display: flex;
    flex-direction: column;
`;

/** หัวเพจกว้างเท่าคอลัมน์ใบเมนู (ChopColumn) — จอคอมจะได้ไม่ชิดซ้ายขณะที่ใบเมนูอยู่กลาง */
const Header = styled(PageHeader)`
    width: 100%;
    max-width: 680px;
    margin: 0 auto;
    box-sizing: border-box;
`;

/** /chop/menu/food/edit → crumbs: Chop › อาหาร › แก้ไข */
const crumbsFor = (pathname: string) => {
    const parts = pathname.split("/").filter(Boolean);
    const crumbs: { name: string; url?: string }[] = [{ name: "MUDMUE Chop", url: "/chop" }];
    if (parts[1] === "pick") crumbs.push({ name: "เลือกที่จะโชว์" });
    if (parts[1] === "menu") {
        const menu = findChopMenu(parts[2]);
        if (menu) crumbs.push({ name: menu.name, url: `/chop/menu/${menu.id}` });
        if (parts[3] === "edit") crumbs.push({ name: "แก้ไข" });
    }
    return crumbs;
};

export const MudmueChopPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [data, setData] = useState<ChopData>(loadChop);
    const [toast, setToast] = useState<string | null>(null);
    const toastTimer = useRef<number>();

    const notify = useCallback((message: string) => {
        setToast(message);
        window.clearTimeout(toastTimer.current);
        toastTimer.current = window.setTimeout(() => setToast(null), 2200);
    }, []);

    useEffect(() => () => window.clearTimeout(toastTimer.current), []);

    /* อ่านค่าล่าสุดจาก ref แทน updater ของ setState — จะได้บันทึก/แจ้งเตือนนอกช่วง render */
    const dataRef = useRef(data);
    const update = useCallback<ChopOutletContext["update"]>(
        (fn) => {
            const next = fn(dataRef.current);
            if (next === dataRef.current) return;
            dataRef.current = next;
            setData(next);
            if (!saveChop(next)) notify("บันทึกลงเครื่องไม่ได้ (พื้นที่เต็มหรือโหมดส่วนตัว)");
        },
        [notify]
    );

    const context: ChopOutletContext = { data, update, notify };

    return (
        <PageContainer>
            <Header
                crumbs={crumbsFor(location.pathname)}
                title="MUDMUE Chop"
                subtitle="เมนูที่หนึ่งในใจ แบบฟูลคอร์ส"
                onCrumbClick={(url) => navigate(url)}
            />
            <Outlet context={context} />
            {toast && <Toast message={toast} />}
        </PageContainer>
    );
};
