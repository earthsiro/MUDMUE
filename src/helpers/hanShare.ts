import { HanCalcResult, HanSession } from "../types/han";
import { formatBaht } from "./hanCalc";

/**
 * ข้อความสรุปบิลสำหรับแปะลงไลน์กลุ่ม — ทุกคนเห็นยอดของตัวเองได้ทันทีโดยไม่ต้องเปิดเว็บ
 *
 * ตั้งใจให้สั้นและอ่านบนมือถือง่าย: หัวบิล → ยอดรวม → รายคน (เรียงตามลำดับที่เลือกคน) → หมายเหตุ
 * ไม่ใส่ตาราง/ช่องว่างจัดแนว เพราะฟอนต์ในไลน์ไม่ใช่ monospace จัดแนวไปก็เบี้ยว
 */
export const formatHanSummaryText = (session: HanSession, result: HanCalcResult): string => {
    const title = session.title.trim() || "ค่าแบด";
    const lines: string[] = [`🏸 ${title} · ${formatThaiDate(session.date)}`];

    const shuttles = result.shuttleSubtotal > 0 ? ` · ค่าลูก ${formatBaht(result.shuttleSubtotal)}` : "";
    lines.push(`ค่าคอร์ท ${formatBaht(result.courtSubtotal)}${shuttles} · รวม ${formatBaht(result.grandTotal)}`);

    if (result.people.length === 0) return lines.join("\n");

    lines.push("");
    result.people.forEach((person, i) => lines.push(`${i + 1}. ${person.name} ${formatBaht(person.total)}`));

    lines.push("");
    lines.push(`รวมเก็บ ${formatBaht(result.collectedTotal)} (${result.people.length} คน · ปัดขึ้นแล้ว)`);
    if (result.roundingDiff > 0) lines.push(`ส่วนต่าง ${formatBaht(result.roundingDiff)} เข้ากองกลาง`);
    return lines.join("\n");
};

const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

/** "2026-11-23" / ISO → "23 พ.ย. 69" (ปี พ.ศ. สองหลักแบบที่คนไทยเขียนในแชต) */
export const formatThaiDate = (iso: string): string => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const beYear = (d.getFullYear() + 543) % 100;
    return `${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${String(beYear).padStart(2, "0")}`;
};
