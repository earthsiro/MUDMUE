import { brand, cardSurface, color, layout, radius, shadow } from "../styles/theme";

import { ChokButton } from "./mudmue-pick/chok.styles";
import { MudmueButton } from "../components/MudmueButton";
import { MudmueInput } from "../components/MudmueInput";
import { PageHeader } from "../components/PageHeader";
import React from "react";
import { Sheet } from "../components/Sheet";
import { breakpoints } from "../styles/breakpoints";
import styled from "styled-components";
import { useLoader } from "../components/loaderContext";

/**
 * Story Book — คลัง component กลางของเว็บ (ทิศทาง B)
 * โครงหน้าเหมือน Chok/Han/Jim: หัวเพจ + เมนูคอลัมน์ซ้าย (กลายเป็นแถวบนแท็บเล็ต/มือถือ)
 */

const Page = styled.div`
    width: 100%;
    max-width: ${layout.pageMax};
    margin: 0 auto;
    min-height: 100%;
    display: flex;
    flex-direction: column;
    color: ${color.ink};
`;

const Body = styled.div`
    display: grid;
    grid-template-columns: 208px minmax(0, 1fr);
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
    }
`;

const NavItem = styled.button<{ $active: boolean }>`
    flex: none;
    min-height: 44px;
    padding: 0 14px;
    font-family: inherit;
    font-size: 14px;
    font-weight: ${({ $active }) => ($active ? 700 : 500)};
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
    border: none;
    border-radius: ${radius.md};
    background: ${({ $active }) => ($active ? color.primaryTint : "transparent")};
    color: ${({ $active }) => ($active ? color.primary : color.inkSoft)};

    &:hover {
        background: ${({ $active }) => ($active ? color.primaryTint : color.hover)};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: -1px;
    }
`;

const Panel = styled.section`
    ${cardSurface}
    border-radius: ${radius.lg};
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-width: 0;

    @media (max-width: ${breakpoints.mobile}px) {
        padding: 16px;
    }
`;

const Group = styled.div`
    display: flex;
    flex-direction: column;
    gap: 12px;

    h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
    }
    p {
        margin: 0;
        font-size: 14px;
        color: ${color.muted};
    }
`;

const Row = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
`;

const Swatches = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 12px;
`;

const Swatch = styled.div<{ $bg: string }>`
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;

    span:first-child {
        height: 64px;
        border-radius: ${radius.md};
        background: ${({ $bg }) => $bg};
        box-shadow: ${shadow.hairline};
    }
    code {
        color: ${color.muted};
        font-size: 12px;
    }
`;

const Sample = styled.div<{ $radius: string; $shadow: string }>`
    width: 120px;
    height: 72px;
    display: grid;
    place-items: center;
    font-size: 13px;
    background: ${color.surface};
    border-radius: ${({ $radius }) => $radius};
    box-shadow: ${({ $shadow }) => $shadow};
    border: 1px solid ${color.lineSoft};
`;

const SWATCHES: { name: string; value: string; note: string }[] = [
    { name: "primary", value: brand.blue, note: "ปุ่มหลัก / สีเน้น" },
    { name: "blueSoft", value: brand.blueSoft, note: "ไอคอนแอป" },
    { name: "danger", value: brand.pink, note: "ลบเท่านั้น" },
    { name: "pinkSoft", value: brand.pinkSoft, note: "ตกแต่ง" },
    { name: "lilac", value: brand.lilac, note: "วงเบลอพื้นหลัง" },
    { name: "pinkBg", value: brand.pinkBg, note: "วงเบลอพื้นหลัง" },
    { name: "ink", value: brand.ink, note: "ตัวหนังสือหลัก" },
    { name: "muted", value: color.muted, note: "ตัวหนังสือรอง" },
    { name: "page", value: color.page, note: "พื้นหน้าเว็บ" },
];

export const StoryBookPage = () => {
    const [current, setCurrent] = React.useState("colors");
    const [sheetOpen, setSheetOpen] = React.useState(false);
    const [inputValue, setInputValue] = React.useState("ตัวอย่างข้อความ");
    const { showLoader, hideLoader } = useLoader();

    const sections: { id: string; name: string; content: React.ReactNode }[] = [
        {
            id: "colors",
            name: "สี & ค่ากลาง",
            content: (
                <>
                    <Group>
                        <h3>สี (src/styles/theme.ts)</h3>
                        <Swatches>
                            {SWATCHES.map((s) => (
                                <Swatch key={s.name} $bg={s.value}>
                                    <span />
                                    <strong>{s.name}</strong>
                                    <code>{s.value}</code>
                                    <span style={{ color: color.muted }}>{s.note}</span>
                                </Swatch>
                            ))}
                        </Swatches>
                    </Group>
                    <Group>
                        <h3>มุมโค้ง + เงา</h3>
                        <Row>
                            <Sample $radius={radius.sm} $shadow="none">sm 8</Sample>
                            <Sample $radius={radius.md} $shadow="none">md 12</Sample>
                            <Sample $radius={radius.lg} $shadow={shadow.card}>lg 20 + card</Sample>
                            <Sample $radius={radius.xl} $shadow={shadow.raised}>xl 28 + raised</Sample>
                        </Row>
                    </Group>
                </>
            ),
        },
        {
            id: "buttons",
            name: "ปุ่ม",
            content: (
                <>
                    <Group>
                        <h3>ChokButton — ปุ่มหลักของแอป</h3>
                        <Row>
                            <ChokButton type="button" $tone="primary">
                                บันทึก
                            </ChokButton>
                            <ChokButton type="button" $tone="neutral">
                                ยกเลิก
                            </ChokButton>
                            <ChokButton type="button" $tone="danger">
                                ลบ
                            </ChokButton>
                            <ChokButton type="button" $tone="primary" disabled>
                                กดไม่ได้
                            </ChokButton>
                        </Row>
                    </Group>
                    <Group>
                        <h3>MudmueButton — ยืดตามพื้นที่ ไม่เกินเพดานของแต่ละขนาด</h3>
                        <Row>
                            <MudmueButton theme="primary">Primary</MudmueButton>
                            <MudmueButton theme="outline-primary" size="medium">
                                Outline primary
                            </MudmueButton>
                            <MudmueButton theme="secondary" size="small">
                                Secondary
                            </MudmueButton>
                            <MudmueButton theme="outline-secondary" size="small">
                                Outline secondary
                            </MudmueButton>
                            <MudmueButton theme="primary" size="small" disabled>
                                Disabled
                            </MudmueButton>
                        </Row>
                    </Group>
                </>
            ),
        },
        {
            id: "inputs",
            name: "ช่องกรอก",
            content: (
                <Group>
                    <h3>MudmueInput</h3>
                    <MudmueInput value={inputValue} type="text" size="large" onChange={setInputValue} />
                    <MudmueInput value="กรอกไม่ได้" type="text" size="medium" disabled onChange={() => {}} />
                    <MudmueInput
                        value="ผิดพลาด"
                        type="text"
                        size="medium"
                        error
                        errorMessage="ข้อความแจ้งข้อผิดพลาด"
                        onChange={() => {}}
                    />
                </Group>
            ),
        },
        {
            id: "sheet",
            name: "หน้าต่าง (Sheet)",
            content: (
                <Group>
                    <h3>Sheet</h3>
                    <p>จอคอม = กล่องกลางจอ · มือถือ = แผ่นเลื่อนขึ้นจากล่าง · ปิดด้วย ✕ / Esc / แตะพื้นหลัง</p>
                    <Row>
                        <ChokButton type="button" $tone="primary" onClick={() => setSheetOpen(true)}>
                            เปิดหน้าต่างตัวอย่าง
                        </ChokButton>
                    </Row>
                    <Sheet
                        open={sheetOpen}
                        onClose={() => setSheetOpen(false)}
                        title="หน้าต่างตัวอย่าง"
                        footer={
                            <>
                                <ChokButton type="button" $tone="neutral" onClick={() => setSheetOpen(false)}>
                                    ยกเลิก
                                </ChokButton>
                                <ChokButton type="button" $tone="primary" onClick={() => setSheetOpen(false)}>
                                    ตกลง
                                </ChokButton>
                            </>
                        }
                    >
                        <p style={{ margin: 0 }}>เนื้อหาในหน้าต่าง — ยาวเกินจอจะเลื่อนเฉพาะส่วนนี้ ปุ่มด้านล่างอยู่กับที่</p>
                    </Sheet>
                </Group>
            ),
        },
        {
            id: "loader",
            name: "ตัวโหลด",
            content: (
                <Group>
                    <h3>Loader</h3>
                    <p>แสดง 3 วินาทีแล้วหายเอง</p>
                    <Row>
                        <ChokButton
                            type="button"
                            $tone="primary"
                            onClick={() => {
                                showLoader();
                                setTimeout(hideLoader, 3000);
                            }}
                        >
                            แสดงตัวโหลด
                        </ChokButton>
                    </Row>
                </Group>
            ),
        },
    ];

    const active = sections.find((s) => s.id === current) ?? sections[0];

    return (
        <Page>
            <PageHeader
                crumbs={[{ name: "Story Book" }, { name: active.name }]}
                title="Story Book"
                subtitle="คลัง component กลางของเว็บ"
            />
            <Body>
                <Nav aria-label="หมวด component">
                    {sections.map((s) => (
                        <NavItem
                            key={s.id}
                            type="button"
                            $active={s.id === current}
                            aria-current={s.id === current ? "page" : undefined}
                            onClick={() => setCurrent(s.id)}
                        >
                            {s.name}
                        </NavItem>
                    ))}
                </Nav>
                <Panel>{active.content}</Panel>
            </Body>
        </Page>
    );
};
