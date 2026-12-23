/**
 * เมนูและคอร์สของ MUDMUE Chop — แก้ที่ไฟล์นี้ไฟล์เดียว
 *
 * - เพิ่ม/ลบ/เรียงคอร์สได้ตามใจ หน้าเว็บอ่านจากลิสต์นี้ตรงๆ
 * - ⚠️ **อย่าเปลี่ยน `id`** ของเมนูหรือคอร์สที่มีคนกรอกไปแล้ว: คำตอบที่เก็บไว้อ้างด้วย id
 *   (เปลี่ยน `name` ได้ตามสบาย) · ลบคอร์สออก = แค่ซ่อน คำตอบเดิมยังอยู่ ใส่ id เดิมกลับมาก็เห็นอีก
 * - `id` ใช้ได้แค่ a-z 0-9 และ `-` เพราะเป็นส่วนหนึ่งของ URL (`/chop/menu/<id>`)
 */

export interface ChopCourseConfig {
    id: string;
    name: string;
    /** ตัวอย่างในช่องกรอก */
    placeholder: string;
}

export interface ChopMenuConfig {
    id: string;
    name: string;
    courses: ChopCourseConfig[];
}

export const CHOP_MENUS: ChopMenuConfig[] = [
    {
        id: "food",
        name: "อาหาร",
        courses: [
            { id: "starter", name: "จานเรียกน้ำย่อย", placeholder: "เช่น เมี่ยงคำ" },
            { id: "soup", name: "ซุป", placeholder: "เช่น แกงจืดเต้าหู้หมูสับ" },
            { id: "main", name: "จานหลัก", placeholder: "เช่น ข้าวมันไก่เจ้าประจำ" },
            { id: "snack", name: "ของทานเล่น", placeholder: "เช่น ลูกชิ้นทอด" },
            { id: "dessert", name: "ของหวาน", placeholder: "เช่น บัวลอยไข่หวาน" },
            { id: "drink", name: "เครื่องดื่ม", placeholder: "เช่น โกโก้ปั่น" },
        ],
    },
    {
        id: "music",
        name: "เพลง",
        courses: [
            { id: "thai", name: "เพลงไทย", placeholder: "ชื่อเพลง — ศิลปิน" },
            { id: "inter", name: "เพลงสากล", placeholder: "ชื่อเพลง — ศิลปิน" },
            { id: "sad", name: "เพลงฟังตอนเศร้า", placeholder: "ชื่อเพลง — ศิลปิน" },
            { id: "hype", name: "เพลงปลุกพลัง", placeholder: "ชื่อเพลง — ศิลปิน" },
        ],
    },
    {
        id: "game",
        name: "เกม",
        courses: [
            { id: "long", name: "เกมเล่นยาว", placeholder: "ชื่อเกม" },
            { id: "party", name: "เกมเล่นกับเพื่อน", placeholder: "ชื่อเกม" },
            { id: "mobile", name: "เกมมือถือ", placeholder: "ชื่อเกม" },
        ],
    },
    {
        id: "anime",
        name: "อนิเมะ",
        courses: [
            { id: "action", name: "แอ็กชัน", placeholder: "ชื่อเรื่อง" },
            { id: "mystery", name: "สยองขวัญ / ลึกลับ", placeholder: "ชื่อเรื่อง" },
            { id: "romance", name: "โรแมนซ์", placeholder: "ชื่อเรื่อง" },
            { id: "fantasy", name: "แฟนตาซี / ต่างโลก", placeholder: "ชื่อเรื่อง" },
            { id: "film", name: "อนิเมะเดอะมูฟวี่", placeholder: "ชื่อเรื่อง" },
        ],
    },
    {
        id: "movie",
        name: "หนัง / ซีรีส์",
        courses: [
            { id: "action", name: "แอ็กชัน", placeholder: "ชื่อเรื่อง" },
            { id: "scifi", name: "ไซไฟ", placeholder: "ชื่อเรื่อง" },
            { id: "horror", name: "สยองขวัญ", placeholder: "ชื่อเรื่อง" },
            { id: "drama", name: "ดราม่า", placeholder: "ชื่อเรื่อง" },
            { id: "comedy", name: "ตลก", placeholder: "ชื่อเรื่อง" },
            { id: "series", name: "ซีรีส์ยาว", placeholder: "ชื่อเรื่อง" },
        ],
    },
    {
        id: "book",
        name: "หนังสือ",
        courses: [
            { id: "novel", name: "นิยาย", placeholder: "ชื่อเรื่อง" },
            { id: "comic", name: "มังงะ / การ์ตูน", placeholder: "ชื่อเรื่อง" },
            { id: "nonfiction", name: "หนังสือความรู้", placeholder: "ชื่อหนังสือ" },
        ],
    },
    {
        id: "place",
        name: "สถานที่",
        courses: [
            { id: "often", name: "ที่ไปบ่อยที่สุด", placeholder: "เช่น สนามแบดประจำแก๊ง" },
            { id: "trip", name: "ที่เที่ยวที่อยากกลับไปอีก", placeholder: "เช่น เชียงคาน" },
            { id: "chill", name: "ร้านนั่งชิล", placeholder: "ชื่อร้าน" },
        ],
    },
];

export const findChopMenu = (menuId: string | undefined): ChopMenuConfig | undefined =>
    CHOP_MENUS.find((m) => m.id === menuId);
