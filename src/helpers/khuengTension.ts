/** เรื่องความตึงที่ไม่เกี่ยวกับทรงไม้: เสียง และการหย่อนตามเวลา — ค่าประมาณทั้งคู่ */

/**
 * เสียงหน้าเอ็น (Hz) — ยึดที่คนวัดไม้ราว 26 lbs ได้ 1127–1143 Hz (BadmintonCentral thread 124011)
 * แล้วแปรตามรากที่สองของความตึงแบบสายทั่วไป เอ็นต่างรุ่นต่างขนาดเสียงไม่เท่ากัน
 */
export const stringPitch = (lbs: number) => 1135 * Math.sqrt(lbs / 26);

/** สัดส่วนที่หย่อนไป: เร็วในวันแรก (~8%) แล้วช้าลง (~13% ที่ 7 วัน, ~17% ที่ 30 วัน) */
const lossAfter = (days: number) => 0.0263 * Math.log(1 + Math.max(0, days) / 0.05);

/**
 * ความตึงที่น่าจะเหลือ — แหล่งข้อมูลให้วันแรกต่างกันตั้งแต่ 5 ถึง 10% จึงคืนเป็นช่วง
 * เส้นโค้งหลังวันแรกเป็นค่าสมมติ และไม่ได้คิดว่าตีบ่อยแค่ไหน
 */
export const remainingTension = (lbs: number, days: number) => {
    const loss = lossAfter(days);
    return { likely: lbs * (1 - loss), low: lbs * (1 - loss * 1.3), high: lbs * (1 - loss * 0.65) };
};

/** จำนวนวันระหว่างวันที่แบบ yyyy-mm-dd · null = วันที่ใช้ไม่ได้หรืออยู่ในอนาคต */
export const daysBetween = (from: string, to: string) => {
    const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
    return days >= 0 ? days : null;
};
