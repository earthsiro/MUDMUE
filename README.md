# Mudmue Web

เว็บรวม mini-apps ส่วนตัว — เริ่มจากปัญหาเสียเวลาจับคู่ตอนตีแบด แล้วค่อย ๆ มีแอปอื่นตามมา

| แอป | ทำอะไร | URL |
|---|---|---|
| 🏸 MUDMUE Chok | สุ่มจับคู่แบด + นับคะแนน + เก็บสถิติผู้เล่น | `/chok` |
| 🧮 MUDMUE Han | หารค่าคอร์ท/ค่าลูกแบดหลังเล่นจบ + QR รับเงิน | `/han` |
| ⚔️ WuWa MudMue | กระดาน Ban & Pick ทัวร์นาเมนต์ Wuthering Waves | `/ww-draft` |
| 🗺️ MUDMUE Chim | แผนที่ปักหมุด + รีวิวร้านอาหาร | `/chim` |
| 🎵 MUDMUE Jim | เกมจังหวะจากเพลง YouTube + ฝึกเปียโนจากไฟล์ .mid | `/jim` |

ทุกแอปเก็บข้อมูลในเบราว์เซอร์ (localStorage / IndexedDB) — ไม่มี backend

## Docs

- [MANUAL.md](MANUAL.md) — คู่มือการใช้งาน: ทุกเมนูทำอะไร ใช้ยังไง กติกา/สูตร และข้อมูลเก็บที่ไหน
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) — โครงสร้างไดเรกทอรีและสถาปัตยกรรม
- [FEATURE_STATUS.md](FEATURE_STATUS.md) — ฟีเจอร์ของแต่ละแอป แตกเป็นงานย่อย พร้อมสถานะว่าทำแล้ว/ค้างอยู่

## Getting Started

```sh
npm install
npm run dev        # โหมดพัฒนา (HMR)
npm run build      # tsc + vite build
npm run preview    # ดูผล build
npm run lint
```

### Test

ยูนิตเทสของ helpers/services (Vitest) — สูตรคิดเงินของ Han, กติกาดราฟท์ WuWa, การสุ่มจับคู่/นับแต้มของ Chok,
การวิเคราะห์เพลงและสร้างโน้ตของ Jim, การอ่านไฟล์ .mid และการอ่าน-เขียน localStorage

```sh
npm test
npm run test:watch
```

### MUDMUE Jim: beat-server (เฉพาะเพลงจาก YouTube)

เพลงจาก YouTube โหลดผ่าน server Python ที่รันในเครื่องตัวเอง (ไม่ได้ deploy) — ดับเบิลคลิก `beat-server/start.bat`
ต้องมี Python 3.10+ · ตัวเลือกแยกกลอง/เสียงร้อง (Demucs) และวิธีติดตั้งอยู่ใน [MANUAL.md §6.0](MANUAL.md)

## โครงสร้างโปรเจค (ย่อ)

```
src/
  pages/        # หนึ่งโฟลเดอร์ต่อหนึ่งแอป (mudmue-pick = Chok, mudmue-han, ww-draft, mudmue-chim, mudmue-jim)
  components/   # component ที่ใช้ร่วมกัน
  helpers/      # pure functions (สูตร/กติกา/วิเคราะห์เพลง) + เทสต์
  services/     # อ่าน-เขียน localStorage / IndexedDB / beat-server
  types/        # TypeScript types ของแต่ละแอป
  configs/      # router
beat-server/    # Python ในเครื่องสำหรับ Jim
scripts/        # เครื่องมือจูนตัวสร้างโน้ตของ Jim
```

รายละเอียดเต็มดู [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)

## Tech Stack

React 18 · TypeScript · Vite · React Router · TailwindCSS + DaisyUI · styled-components · Framer Motion · Leaflet ·
SheetJS · Vitest · ESLint — และฝั่ง beat-server: Python · yt-dlp · Demucs/PyTorch (ตัวเลือก)

## Contact

aka Hamonezz
