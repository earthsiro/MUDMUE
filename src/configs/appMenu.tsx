import { IconBook, IconMapPin, IconMusic, IconRacket, IconReceipt, IconShield, IconShuffle, IconStar } from "../components/appIcons";

import { brand, color } from "../styles/theme";

/** รายชื่อแอปชุดเดียว — navbar กับการ์ดหน้าแรกอ่านจากที่นี่ เพิ่มแอปใหม่แก้ที่เดียว */
export interface AppMenuItem {
    path: string;
    /** ชื่อเต็ม (การ์ดหน้าแรก + เมนูมือถือ) */
    title: string;
    /** ชื่อสั้นบน navbar จอกว้าง */
    short: string;
    desc: string;
    Icon: (p: { size?: number }) => JSX.Element;
    /** พื้นวงกลมของไอคอน + สีเส้นไอคอน — วนสีแบรนด์ ไม่ใช้ชมพูเข้ม (สงวนไว้ให้ปุ่มลบ) */
    iconBg: string;
    iconInk: string;
}

export const APP_MENU: AppMenuItem[] = [
    {
        path: "/chok",
        title: "MUDMUE Chok",
        short: "Chok",
        desc: "จับคู่ผู้เล่นแบดมินตันแบบสุ่มด้วยรูเล็ต",
        Icon: IconShuffle,
        iconBg: brand.blue,
        iconInk: color.onPrimary,
    },
    {
        path: "/han",
        title: "MUDMUE Han",
        short: "Han",
        desc: "หารค่าคอร์ท & ค่าลูกแบดหลังเล่นจบ",
        Icon: IconReceipt,
        iconBg: brand.blueSoft,
        iconInk: color.onPrimary,
    },
    {
        path: "/chim",
        title: "MUDMUE Chim",
        short: "Chim",
        desc: "แผนที่ปักหมุด & รีวิวร้านอาหาร",
        Icon: IconMapPin,
        iconBg: brand.pinkSoft,
        iconInk: brand.ink,
    },
    {
        path: "/jim",
        title: "MUDMUE Jim",
        short: "Jim",
        desc: "เกมจิ้มตามจังหวะ จากเพลง YouTube",
        Icon: IconMusic,
        iconBg: brand.blue,
        iconInk: color.onPrimary,
    },
    {
        path: "/chop",
        title: "MUDMUE Chop",
        short: "Chop",
        desc: "เมนูที่หนึ่งในใจ แบบฟูลคอร์ส",
        Icon: IconStar,
        iconBg: brand.pinkSoft,
        iconInk: brand.ink,
    },
    {
        path: "/khueng",
        title: "MUDMUE Khueng",
        short: "Khueng",
        desc: "ไม้แบด 3D ปรับความตึงเอ็นแล้วลองตี",
        Icon: IconRacket,
        iconBg: brand.blue,
        iconInk: color.onPrimary,
    },
    {
        path: "/ww-draft",
        title: "WuWa MudMue",
        short: "WuWa",
        desc: "Ban & Pick ทัวร์นาเมนต์ Wuthering Waves",
        Icon: IconShield,
        iconBg: brand.blueSoft,
        iconInk: color.onPrimary,
    },
    {
        path: "/story-book",
        title: "Story Book",
        short: "Story Book",
        desc: "คลัง component ของเว็บ",
        Icon: IconBook,
        iconBg: color.surface,
        iconInk: brand.ink,
    },
];
