import { APP_MENU } from "../configs/appMenu";
import { Link, Outlet, useLocation } from "react-router-dom";
import { IconClose, IconHome, IconMenu } from "../components/appIcons";
import { color, glass, layout, radius, shadow } from "../styles/theme";
import { useEffect, useRef, useState } from "react";

import LogoMudmue from "../assets/logo-mudmue.png";
import styled from "styled-components";

/**
 * โครงทุกหน้า: navbar กระจกลอย + พื้นม่วงอ่อนมีวงเบลอ (ทิศทาง B · การ์ดโปร่งแสง)
 *
 * - จอกว้าง (≥ WIDE_NAV) เมนูแอปอยู่บน navbar เลย · จอแคบกว่านั้นใช้ปุ่มเมนู → แผงเลื่อนจากขวา
 * - WuWa และหน้าเต็มจอของ Jim (เล่น/ปรับจังหวะ/เปียโน) มีพื้นหลังของตัวเอง → ไม่วาดวงเบลอ
 * - เลิกใช้ drawer ของ daisyUI แล้ว — แผงเมนูเขียนเอง ปิดด้วย Esc / แตะพื้นหลัง / เลือกเมนู
 */

/** จอกว้างกว่านี้ถึงจะวางเมนู 7 อันบน navbar ได้โดยไม่เบียด */
const WIDE_NAV = 1180;

/** หน้าที่ใช้พื้นหลังของตัวเอง */
const PLAIN_ROUTES = [/^\/ww-draft/, /^\/jim\/(play|calibrate|piano\/play)/];

const NAV_ITEMS = [{ path: "/", short: "หน้าแรก", title: "หน้าแรก", Icon: IconHome }, ...APP_MENU];

const isActive = (pathname: string, path: string) =>
    path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`);

const Shell = styled.div<{ $plain: boolean }>`
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    background: ${({ $plain }) => ($plain ? color.surface : color.page)};
`;

/** วงสีเบลอตกแต่ง — fixed ไว้ด้านหลัง เลื่อนหน้าแล้วไม่วิ่งตาม */
const Blobs = styled.div`
    position: fixed;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;

    span {
        position: absolute;
        border-radius: 50%;
    }
    span:nth-child(1) {
        width: 560px;
        height: 560px;
        top: -200px;
        left: -160px;
        background: ${color.blobLilac};
        filter: blur(100px);
        opacity: 0.9;
    }
    span:nth-child(2) {
        width: 480px;
        height: 480px;
        top: 18%;
        right: -180px;
        background: ${color.blobPink};
        filter: blur(100px);
        opacity: 0.75;
    }
    span:nth-child(3) {
        width: 420px;
        height: 420px;
        bottom: -220px;
        left: 35%;
        background: ${color.blobLilac};
        filter: blur(110px);
        opacity: 0.7;
    }
`;

const HeaderWrap = styled.header`
    position: relative;
    z-index: 1500;
    padding: 12px 16px 4px;

    @media (max-width: 600px) {
        padding: 8px 10px 2px;
    }
`;

const Bar = styled.div`
    max-width: ${layout.navMax};
    margin: 0 auto;
    min-height: 60px;
    padding: 6px 8px 6px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-radius: ${radius.pill};
    background: ${glass.bg};
    border: 1px solid ${glass.border};
    -webkit-backdrop-filter: ${glass.blur};
    backdrop-filter: ${glass.blur};
    box-shadow: ${shadow.card};
`;

const Brand = styled(Link)`
    display: flex;
    align-items: center;
    border-radius: ${radius.pill};

    img {
        height: 48px;
        width: auto;
        display: block;
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
`;

const InlineNav = styled.nav`
    display: flex;
    gap: 2px;

    @media (max-width: ${WIDE_NAV - 1}px) {
        display: none;
    }
`;

const NavLink = styled(Link)<{ $active: boolean }>`
    padding: 10px 16px;
    border-radius: ${radius.pill};
    font-size: 15px;
    font-weight: ${({ $active }) => ($active ? 600 : 500)};
    white-space: nowrap;
    text-decoration: none;
    color: ${({ $active }) => ($active ? color.onPrimary : color.inkSoft)};
    background: ${({ $active }) => ($active ? color.primary : "transparent")};
    transition: background 0.15s ease, color 0.15s ease;

    &:hover {
        background: ${({ $active }) => ($active ? color.primaryHover : glass.hover)};
        color: ${({ $active }) => ($active ? color.onPrimary : color.ink)};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
`;

const RoundButton = styled.button`
    flex: none;
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    color: ${color.ink};
    background: ${glass.hover};
    transition: background 0.15s ease;

    &:hover {
        background: ${color.surface};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
`;

const MenuButton = styled(RoundButton)`
    @media (min-width: ${WIDE_NAV}px) {
        display: none;
    }
`;

/** พื้นที่เนื้อหาใต้ navbar — เลื่อนในตัวเอง (ถ้าสูง 100% จะล้น Shell เท่าความสูง navbar → เห็นแถบพื้นขาวท้ายหน้า) */
const Section = styled.div`
    position: relative;
    z-index: 1;
    flex: 1;
    min-height: 0;
    width: 100%;
    overflow-y: auto;
`;

const Overlay = styled.div`
    position: fixed;
    inset: 0;
    z-index: 2000;
    background: ${color.scrim};
`;

const Drawer = styled.div`
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 2001;
    width: min(340px, 88vw);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow-y: auto;
    background: ${color.page};
    box-shadow: ${shadow.raised};
    border-radius: ${radius.xl} 0 0 ${radius.xl};
`;

const DrawerHead = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 0 8px 4px;

    img {
        height: 56px;
        width: auto;
    }
`;

const DrawerLink = styled(Link)<{ $active: boolean }>`
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 60px;
    padding: 8px 12px;
    border-radius: ${radius.lg};
    text-decoration: none;
    font-size: 17px;
    font-weight: ${({ $active }) => ($active ? 700 : 500)};
    color: ${color.ink};
    background: ${({ $active }) => ($active ? color.surface : "transparent")};
    border: 1px solid ${({ $active }) => ($active ? glass.border : "transparent")};
    box-shadow: ${({ $active }) => ($active ? shadow.card : "none")};

    &:hover {
        background: ${color.surface};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }
`;

const DrawerIcon = styled.span<{ $bg: string; $ink: string }>`
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: ${({ $bg }) => $bg};
    color: ${({ $ink }) => $ink};
    box-shadow: ${shadow.hairline};
`;

export const MainLayout = () => {
    const { pathname } = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);
    const closeRef = useRef<HTMLButtonElement>(null);
    const plain = PLAIN_ROUTES.some((re) => re.test(pathname));

    // เปลี่ยนหน้าแล้วปิดเมนูเสมอ (รวมกรณีกดลิงก์หน้าเดิม)
    useEffect(() => setMenuOpen(false), [pathname]);

    useEffect(() => {
        if (!menuOpen) return;
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [menuOpen]);

    return (
        <Shell $plain={plain}>
            {!plain && (
                <Blobs aria-hidden="true">
                    <span />
                    <span />
                    <span />
                </Blobs>
            )}

            <HeaderWrap>
                <Bar>
                    <Brand to="/" aria-label="MUDMUE หน้าแรก">
                        <img src={LogoMudmue} alt="" />
                    </Brand>
                    <InlineNav aria-label="เมนูหลัก">
                        {NAV_ITEMS.map((item) => {
                            const active = isActive(pathname, item.path);
                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    $active={active}
                                    aria-current={active ? "page" : undefined}
                                >
                                    {item.short}
                                </NavLink>
                            );
                        })}
                    </InlineNav>
                    <MenuButton
                        type="button"
                        aria-label="เปิดเมนู"
                        aria-expanded={menuOpen}
                        aria-controls="main-menu"
                        onClick={() => setMenuOpen(true)}
                    >
                        <IconMenu size={24} />
                    </MenuButton>
                </Bar>
            </HeaderWrap>

            <Section>
                <Outlet />
            </Section>

            {menuOpen && (
                <>
                    <Overlay onClick={() => setMenuOpen(false)} />
                    <Drawer id="main-menu" role="dialog" aria-modal="true" aria-label="เมนูหลัก">
                        <DrawerHead>
                            <img src={LogoMudmue} alt="MUDMUE" />
                            <RoundButton
                                ref={closeRef}
                                type="button"
                                aria-label="ปิดเมนู"
                                onClick={() => setMenuOpen(false)}
                            >
                                <IconClose size={22} />
                            </RoundButton>
                        </DrawerHead>
                        <nav aria-label="เมนูหลัก" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            {NAV_ITEMS.map((item) => {
                                const active = isActive(pathname, item.path);
                                const bg = "iconBg" in item ? item.iconBg : color.surface;
                                const ink = "iconInk" in item ? item.iconInk : color.ink;
                                return (
                                    <DrawerLink
                                        key={item.path}
                                        to={item.path}
                                        $active={active}
                                        aria-current={active ? "page" : undefined}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <DrawerIcon $bg={bg} $ink={ink}>
                                            <item.Icon size={20} />
                                        </DrawerIcon>
                                        {item.title}
                                    </DrawerLink>
                                );
                            })}
                        </nav>
                    </Drawer>
                </>
            )}
        </Shell>
    );
};
