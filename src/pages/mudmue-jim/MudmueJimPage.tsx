import { ChokSectionTitle, chok } from "../mudmue-pick/chok.styles";
import { cardSurface, layout, radius } from "../../styles/theme";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/PageHeader";
import { breakpoints } from "../../styles/breakpoints";
import styled from "styled-components";

/**
 * MUDMUE Jim (จิ้ม) — เกมจังหวะ 4 lane จากเพลง YouTube
 *
 * โครงหน้าเหมือน Han/Chok (หัวเพจกลาง + เมนูคอลัมน์ที่กลายเป็นแถวบนแท็บเล็ต)
 * ส่วนหน้าเล่นจริง (/jim/play/...) อยู่นอก layout นี้ เพราะต้องเต็มจอ
 */

const PageContainer = styled.div`
    width: 100%;
    max-width: ${layout.pageMax};
    margin: 0 auto;
    min-height: 100%;
    display: flex;
    flex-direction: column;
    color: ${chok.ink};
`;

const Body = styled.div`
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 208px minmax(0, 1fr);
    /* แถวสูงตามเนื้อหา — ไม่งั้น grid แบ่งพื้นที่ว่างให้แถวเมนูกับเนื้อหาครึ่งๆ บนจอแคบ */
    align-content: start;
    gap: 24px;
    padding: 0 24px 32px;

    @media (max-width: ${breakpoints.tablet}px) {
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
        padding: 0 16px 24px;
    }
    @media (max-width: ${breakpoints.mobile}px) {
        padding: 0 12px 16px;
    }
`;

const Nav = styled.nav`
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-self: start;
    padding: 8px;
    ${cardSurface}
    border-radius: ${radius.lg};

    @media (max-width: ${breakpoints.tablet}px) {
        flex-direction: row;
        overflow-x: auto;
        padding: 6px;
        gap: 2px;
    }

    /* สามแท็บ แบ่งเท่า ๆ กันบนมือถือ */
    @media (max-width: ${breakpoints.mobile}px) {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 4px;
        overflow: visible;
    }
`;

const NavItem = styled.button<{ $active: boolean }>`
    display: flex;
    align-items: center;
    min-height: 44px;
    padding: 0 14px;
    font-family: inherit;
    font-size: 14px;
    font-weight: ${({ $active }) => ($active ? 700 : 500)};
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
    border: none;
    border-radius: 8px;
    background: ${({ $active }) => ($active ? chok.primaryTint : "transparent")};
    color: ${({ $active }) => ($active ? chok.primary : chok.inkSoft)};
    box-shadow: ${({ $active }) => ($active ? `inset 3px 0 0 ${chok.primary}` : "none")};
    transition: background 0.15s ease, color 0.15s ease;

    &:hover {
        background: ${({ $active }) => ($active ? chok.primaryTint : chok.hover)};
        color: ${({ $active }) => ($active ? chok.primary : chok.ink)};
    }
    &:active {
        background: ${({ $active }) => ($active ? chok.primaryTintStrong : chok.pressed)};
    }
    &:focus-visible {
        outline: 3px solid ${chok.primary};
        outline-offset: -1px;
    }

    @media (max-width: ${breakpoints.tablet}px) {
        flex: 1 0 auto;
        justify-content: center;
        box-shadow: ${({ $active }) => ($active ? `inset 0 -3px 0 ${chok.primary}` : "none")};
    }

    @media (max-width: ${breakpoints.mobile}px) {
        padding: 0 8px;
        font-size: 13.5px;
    }
`;

const Content = styled.main`
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
`;

const breadcrumbMap: { [key: string]: string } = {
    "/jim": "MUDMUE Jim",
    "/jim/songs": "เพลง",
    "/jim/piano": "เปียโน",
    "/jim/settings": "ตั้งค่า",
};

const tabList = [
    { label: "เพลง", path: "songs" },
    { label: "เปียโน", path: "piano" },
    { label: "ตั้งค่า", path: "settings" },
];

export const MudmueJimPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const pathName = location.pathname;
    const parts = pathName.split("/").filter(Boolean);

    const crumbs = parts.map((part, index) => {
        const url = "/" + parts.slice(0, index + 1).join("/");
        return { name: breadcrumbMap[url] || part, url };
    });

    const handleClickMenu = (path: string) => {
        navigate(path.startsWith("/jim") ? path : `/jim/${path}`);
    };

    const activeTab = tabList.find((tab) => pathName.includes(tab.path)) ?? tabList[0];

    return (
            <PageContainer>
                <PageHeader
                    crumbs={crumbs}
                    title="MUDMUE Jim"
                    subtitle="เกมจิ้มตามจังหวะ จากเพลง YouTube ของคุณ"
                    onCrumbClick={handleClickMenu}
                />

                <Body>
                    <Nav aria-label="เมนู Mudmue Jim">
                        {tabList.map((tab) => (
                            <NavItem
                                key={tab.path}
                                type="button"
                                $active={activeTab.path === tab.path}
                                aria-current={activeTab.path === tab.path ? "page" : undefined}
                                onClick={() => handleClickMenu(tab.path)}
                            >
                                {tab.label}
                            </NavItem>
                        ))}
                    </Nav>

                    <Content>
                        <ChokSectionTitle>{activeTab.label}</ChokSectionTitle>
                        <Outlet />
                    </Content>
                </Body>
            </PageContainer>
    );
};
