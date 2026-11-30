import { color, glass, radius, shadow } from "../../styles/theme";

import { APP_MENU } from "../../configs/appMenu";
import { Link } from "react-router-dom";
import { media } from "../../styles/breakpoints";
import { motion } from "framer-motion";
import styled from "styled-components";

/**
 * หน้าแรก — ทิศทาง B · การ์ดโปร่งแสง
 * พื้นม่วงอ่อน + วงเบลอมาจาก MainLayout · หน้านี้วาดแค่หัวข้อกับการ์ดแอป (กระจกฝ้า)
 * grid: 3 คอลัมน์บนจอคอม → 2 บนแท็บเล็ต → 1 บนมือถือ (auto-fill ตามความกว้างการ์ดขั้นต่ำ)
 */

const Page = styled.div`
    max-width: 1120px;
    margin: 0 auto;
    padding: 56px 24px 72px;

    ${media.mobile} {
        padding: 28px 14px 48px;
    }
`;

const Hero = styled(motion.div)`
    text-align: center;
    margin-bottom: 44px;

    ${media.mobile} {
        margin-bottom: 28px;
    }
`;

const Title = styled.h1`
    margin: 0 0 12px;
    font-size: clamp(32px, 6vw, 48px);
    line-height: 1.2;
    font-weight: 700;
    color: ${color.ink};
`;

const Lead = styled.p`
    margin: 0 auto;
    max-width: 520px;
    font-size: clamp(15px, 2.4vw, 17px);
    color: ${color.muted};
`;

const Grid = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 20px;

    ${media.mobile} {
        gap: 12px;
    }
`;

/** ยกการ์ดตอน hover ผ่าน whileHover — framer เขียน transform ลง style เอง ถ้าใส่ใน CSS จะโดนทับ */
const Card = styled(motion.create(Link))`
    display: flex;
    align-items: center;
    gap: 16px;
    min-height: 96px;
    padding: 22px;
    border-radius: 24px;
    background: ${glass.bg};
    border: 1px solid ${glass.border};
    -webkit-backdrop-filter: ${glass.blur};
    backdrop-filter: ${glass.blur};
    box-shadow: ${shadow.card};
    text-decoration: none;
    color: ${color.ink};
    transition: box-shadow 0.18s ease, background 0.18s ease;

    &:hover {
        background: ${glass.bgStrong};
        box-shadow: ${shadow.raised};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 3px;
    }

    ${media.mobile} {
        padding: 16px;
        border-radius: ${radius.lg};
        min-height: 80px;
    }
`;

const IconCircle = styled.span<{ $bg: string; $ink: string }>`
    flex: none;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: ${({ $bg }) => $bg};
    color: ${({ $ink }) => $ink};
    box-shadow: ${shadow.hairline};
`;

const Text = styled.span`
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
`;

const CardTitle = styled.span`
    font-size: 18px;
    font-weight: 600;
`;

const CardDesc = styled.span`
    font-size: 14px;
    color: ${color.muted};
`;

export const HomePage = () => (
    <Page>
        <Hero initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Title>วันนี้จะใช้อะไรดี</Title>
            <Lead>แอปเล็กๆ ของก๊วนเรา — จับคู่ หารเงิน ปักหมุดร้าน เล่นเกมจังหวะ</Lead>
        </Hero>
        <Grid>
            {APP_MENU.map((app, i) => (
                <Card
                    key={app.path}
                    to={app.path}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.1 + i * 0.05 }}
                    whileHover={{ y: -3, transition: { duration: 0.18 } }}
                    whileTap={{ scale: 0.98 }}
                >
                    <IconCircle $bg={app.iconBg} $ink={app.iconInk}>
                        <app.Icon size={24} />
                    </IconCircle>
                    <Text>
                        <CardTitle>{app.title}</CardTitle>
                        <CardDesc>{app.desc}</CardDesc>
                    </Text>
                </Card>
            ))}
        </Grid>
    </Page>
);
