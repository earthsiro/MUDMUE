import { FieldLabel, GroupLabel, StarPicker, TextArea, TextInput } from "../chim.styles";

import { color } from "../../../styles/theme";

/**
 * ฟอร์มข้อมูลร้าน — ใช้ร่วมกันทั้ง "ปักหมุดใหม่" และ "แก้ไขร้าน" (เดิมเขียนซ้ำสองชุด)
 * ปุ่มบันทึกอยู่ใน footer ของ Sheet และผูกกับฟอร์มนี้ผ่าน attribute `form` → กด Enter ในช่องชื่อก็บันทึกได้
 */

export interface PlaceDraft {
    name: string;
    review: string;
    rating: number;
}

interface PlaceFormProps {
    id: string;
    value: PlaceDraft;
    onChange: (next: PlaceDraft) => void;
    onSubmit: () => void;
    /** พิกัดที่เพิ่งคลิก (เฉพาะตอนปักหมุดใหม่) */
    coords?: { lat: number; lng: number } | null;
}

export const PlaceForm = ({ id, value, onChange, onSubmit, coords }: PlaceFormProps) => (
    <form
        id={id}
        onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
        }}
        style={{ display: "flex", flexDirection: "column", gap: 18 }}
    >
        <div>
            <FieldLabel htmlFor={`${id}-name`}>ชื่อร้าน *</FieldLabel>
            <TextInput
                id={`${id}-name`}
                type="text"
                placeholder="เช่น ก๋วยเตี๋ยวเรือ..."
                value={value.name}
                onChange={(e) => onChange({ ...value, name: e.target.value })}
                maxLength={80}
                required
                autoComplete="off"
            />
        </div>
        <div>
            <FieldLabel htmlFor={`${id}-review`}>รีวิว / รายละเอียด</FieldLabel>
            <TextArea
                id={`${id}-review`}
                placeholder="รสชาติ บรรยากาศ สิ่งที่ชอบ..."
                value={value.review}
                onChange={(e) => onChange({ ...value, review: e.target.value })}
                rows={3}
                maxLength={200}
            />
        </div>
        <div>
            <GroupLabel>คะแนน</GroupLabel>
            <StarPicker value={value.rating} onChange={(rating) => onChange({ ...value, rating })} />
        </div>
        {coords && (
            <div style={{ fontSize: 13, color: color.muted }}>
                ตำแหน่ง {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </div>
        )}
    </form>
);
