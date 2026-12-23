import { DateInput, Toggle } from "./khueng.styles";
import { daysBetween, remainingTension } from "../../helpers/khuengTension";
import { getStrungOn, saveStrungOn } from "../../services/khuengService";

import type { RacketSpec } from "../../configs/khuengRackets";
import { useState } from "react";

interface Props {
    spec: RacketSpec;
    /** ปรับโมเดลไปที่ความตึงที่น่าจะเหลือ */
    onApply: (lbs: number) => void;
}

/** ขึ้นเอ็นมานานเท่าไร ตอนนี้น่าจะเหลือกี่ปอนด์ — ใส่ key={spec.id} ให้โหลดวันที่ใหม่เมื่อเปลี่ยนไม้ */
export const StringAge = ({ spec, onApply }: Props) => {
    const [date, setDate] = useState(() => getStrungOn(spec.id));
    const today = new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd ตามเวลาเครื่อง
    const days = daysBetween(date, today);
    const left = days === null ? null : remainingTension(spec.strungLbs, days);

    return (
        <>
            <h2>เอ็นหย่อนไปเท่าไรแล้ว</h2>
            <label>
                วันที่ขึ้นเอ็น {spec.strungLbs} lbs
                <DateInput
                    type="date"
                    max={today}
                    value={date}
                    onChange={(e) => {
                        setDate(e.target.value);
                        saveStrungOn(spec.id, e.target.value);
                    }}
                />
            </label>
            {date && days === null && <p role="alert">วันที่ต้องไม่เกินวันนี้</p>}
            {left && (
                <>
                    <p>
                        ผ่านมา {days} วัน น่าจะเหลือราว <strong>{left.likely.toFixed(1)} lbs</strong> (ช่วง{" "}
                        {left.low.toFixed(1)}–{left.high.toFixed(1)})
                    </p>
                    <Toggle onClick={() => onApply(Math.round(left.likely * 2) / 2)}>ดูไม้ที่ความตึงนี้</Toggle>
                </>
            )}
            <p>
                ประมาณจากที่คนขึ้นเอ็นบอกกันว่าวันแรกหย่อน 5–10% แล้วค่อย ๆ ช้าลง
                ไม่ได้คิดว่าตีบ่อยแค่ไหน วันที่เก็บในเครื่องนี้เท่านั้น
            </p>
        </>
    );
};
