# 🖐️ Mudmue Web — Project Structure

โปรเจครวม mini-apps ส่วนตัว

> อยากรู้ว่าแต่ละเมนูใช้ทำอะไร ดูที่ [MANUAL.md](MANUAL.md) — คู่มือการใช้งานของทุกแอป
> งานที่ทำแล้ว/ค้างอยู่ของแต่ละแอป ดูที่ [FEATURE_STATUS.md](FEATURE_STATUS.md)

---

## 📁 Directory Structure

```
mudmue-web/
├── public/
│   └── .claude/                      # Design references (เปิดด้วยเบราว์เซอร์ได้เลย)
│       ├── WW Draft Tool - App (standalone).html          # ธีม Modernist ของหน้า WuWa
│       ├── Mudmue Chok - UX Design Review (standalone).html # role map สี/type/hit target ของหน้า Chok
│       ├── ww-draft-tool-task-plan.md
│       └── mudmue-han-badminton-cost-splitter-plan.md      # สเปกของ MUDMUE Han
│
├── src/
│   ├── assets/                       # รูปภาพ, icons
│   │
│   ├── components/                   # Shared components
│   │   ├── Loader.tsx                # ตัวโหลดเต็มจอ (LoaderProvider)
│   │   ├── loaderContext.ts          # context + useLoader hook ของ Loader
│   │   ├── MudmueButton.tsx
│   │   ├── MudmueInput.tsx
│   │   ├── PageHeader.tsx            # breadcrumb + หัวข้อ + คำอธิบาย ของทุกแอป
│   │   ├── Sheet.tsx                 # หน้าต่าง <dialog> กลาง: Sheet (คุมด้วย state) + DialogFrame/DialogBox (คุมด้วย showModal) · มือถือเป็น bottom sheet
│   │   ├── dialogUtils.ts            # closeOnBackdrop — แตะพื้นหลังแล้วปิดหน้าต่าง
│   │   ├── Toast.tsx                 # แจ้งเตือนสั้น ๆ ลอยกลางบนจอ
│   │   ├── appIcons.tsx              # ไอคอนเส้น SVG ที่ใช้ทั้งเว็บ
│   │   └── ...
│   │
│   ├── styles/
│   │   ├── theme.ts                  # design tokens ทั้งเว็บ (สี/มุมโค้ง/เงา/กระจก/ความกว้าง) — แก้สีที่นี่ที่เดียว
│   │   └── breakpoints.ts            # mobile 600 · tablet 900 + media query
│   │
│   ├── configs/
│   │   ├── router.tsx                # React Router config (createBrowserRouter)
│   │   └── appMenu.tsx               # รายชื่อแอป (ชื่อ/คำอธิบาย/ไอคอน/สี) — ใช้ทั้งหน้าแรกและเมนู navbar
│   │
│   ├── pages/
│   │   ├── MainLayout.tsx            # Root layout: navbar กระจกลอย + แผงเมนูมือถือ + พื้นม่วงวงเบลอ + Outlet
│   │   ├── home/
│   │   │   └── HomePage.tsx          # Landing page (hub)
│   │   │
│   │   ├── mudmue-pick/              # 🎯 App 1 - จับคู่ผู้เล่น
│   │   │   ├── MudmuePickPage.tsx    # Layout + Side/Tab menu
│   │   │   ├── components/
│   │   │   │   ├── TabMenu.tsx
│   │   │   │   └── VSLabel.tsx
│   │   │   ├── matchmaker/           # หน้า Spin Roulette
│   │   │   │   ├── MudmueMatchmaker.tsx
│   │   │   │   ├── Matchmaker.css
│   │   │   │   ├── Roulette.css
│   │   │   │   └── components/
│   │   │   │       └── Roulette.tsx
│   │   │   ├── dashboard/            # หน้าแสดง match ที่ยังไม่จบ
│   │   │   │   ├── MudmueDashboard.tsx
│   │   │   │   └── components/
│   │   │   │       └── ScoreStepper.tsx
│   │   │   ├── history/              # ประวัติ match ที่จบแล้ว
│   │   │   │   └── MudmueHistory.tsx
│   │   │   └── profile/              # จัดการ player profile
│   │   │       └── MudmueProfile.tsx
│   │   │
│   │   ├── mudmue-chim/              # 🗺️ App 2 - แผนที่ + รีวิวร้านอาหาร (Leaflet)
│   │   │   ├── MudmueChimPage.tsx
│   │   │   ├── chim.styles.tsx       # ช่องกรอก, ชิป, ดาวคะแนน
│   │   │   └── components/           # FoodMap, Sidebar, PlaceForm (ฟอร์มเพิ่ม/แก้ไขร้าน), mockPlace
│   │   │
│   │   ├── mudmue-han/               # 🧮 App 3 - หารค่าคอร์ท/ค่าลูกแบด
│   │   │   ├── MudmueHanPage.tsx     # Layout + Tab menu (คำนวณ/ประวัติ/ตั้งค่า)
│   │   │   ├── han.styles.ts         # primitives เฉพาะ Han (ยืม token ของ Chok)
│   │   │   ├── context/
│   │   │   │   ├── hanContext.ts     # context + useHan hook
│   │   │   │   └── HanProvider.tsx   # state ของบิล + persist draft
│   │   │   ├── components/           # CourtSection, CourtBoard, TierDeck,
│   │   │   │                         # ShuttleSection, PeopleSection,
│   │   │   │                         # AttendeeOverrides, SummarySection,
│   │   │   │                         # QrModal, NumberField, CountStepper
│   │   │   ├── calculator/MudmueHanCalculator.tsx
│   │   │   ├── history/MudmueHanHistory.tsx
│   │   │   └── settings/MudmueHanSettings.tsx
│   │   │
│   │   └── ww-draft/                 # ⚔️ App 4 - Wuthering Waves Ban & Pick
│   │       ├── WWDraftPage.tsx       # Layout + Side/Tab menu
│   │       ├── ww-draft.styles.ts    # ธีมมืดเฉพาะแอปนี้ + styled primitives
│   │       ├── context/
│   │       │   ├── draftContext.ts   # context + useDraft hook
│   │       │   └── DraftProvider.tsx # state + persist + undo snapshot
│   │       ├── components/           # CharacterTile, PoolGrid, RosterPanel,
│   │       │                         # PhaseHeader, PhaseTimer, BossRollPanel,
│   │       │                         # BattleTracker, MatchSummary, ...
│   │       ├── draft/WWDraftBoard.tsx
│   │       ├── pool/WWPoolManager.tsx
│   │       ├── settings/WWTimerSettings.tsx
│   │       └── history/WWMatchHistory.tsx
│   │   │
│   │   └── mudmue-jim/               # 🎵 App 5 - เกมจังหวะ 4 lane จากเพลง YouTube
│   │       ├── MudmueJimPage.tsx     # Layout + Tab menu (เพลง/ตั้งค่า)
│   │       ├── jim.styles.ts         # ธีมมืดของหน้าเล่น
│   │       ├── jimAudio.ts           # AudioContext กลาง + โหลดเพลง/แทร็กแยก + ถอดรหัส + cache ผลวิเคราะห์
│   │       ├── jimLabels.ts          # ชื่อความยาก + ชื่อปุ่ม
│   │       ├── analysis.worker.ts    # วิเคราะห์เพลง (+ แทร็กกลอง/เสียงร้อง) นอก main thread
│   │       ├── jimClock.ts           # นาฬิกาอิงเสียงที่ลำโพงเล่นจริง (เกม + วัด offset ใช้ร่วม)
│   │       ├── calibrate/JimCalibrate.tsx # /jim/calibrate — กดตามเมโทรนอมเพื่อหา offset
│   │       ├── library/JimLibrary.tsx
│   │       ├── settings/JimSettings.tsx
│   │       ├── piano/                # โหมดฝึกเปียโน (แท็บ "เปียโน" + /jim/piano/play/:id)
│   │       │   ├── PianoLibrary.tsx  # นำเข้า .mid + เพลงตัวอย่าง + สถานะคีย์บอร์ด MIDI
│   │       │   ├── PianoPlay.tsx     # ตั้งค่า → ฝึก → สรุปผล (ตัวเกมอยู่ในไฟล์เดียวกัน)
│   │       │   ├── pianoRenderer.ts  # แท่งโน้ตตกบนคีย์เปียโน (canvas)
│   │       │   ├── pianoInput.ts     # Web MIDI + คีย์บอร์ดคอม
│   │       │   └── pianoAudio.ts     # เสียงเปียโน (smplr) + เสียงสังเคราะห์สำรอง
│   │       └── play/
│   │           ├── JimPlay.tsx       # /jim/play/:trackId — โหลด → พร้อม → เล่น → สรุปผล (เต็มจอ)
│   │           ├── JimGame.tsx       # game loop + รับปุ่ม/แตะ + นาฬิกาจาก AudioContext
│   │           ├── jimRenderer.ts    # วาดเฟรมบน canvas (เส้นต้นห้องเข้มกว่าเส้น beat)
│   │           └── jimFrameStats.ts  # หน้าวัดความลื่น (F2 ระหว่างเล่น)
│   │
│   ├── services/
│   │   ├── matchService.ts           # CRUD match (localStorage)
│   │   ├── profileService.ts         # CRUD player profile ที่ Chok + Han ใช้ร่วมกัน
│   │   ├── hanService.ts             # บิล/ประวัติ/ตั้งค่าของ Han (localStorage)
│   │   ├── wwDraftService.ts         # WW pools/match/timer + Excel import-export
│   │   ├── jimService.ts             # ตั้งค่า/คะแนนสูงสุดของ Jim + client ของ beat-server
│   │   ├── jimAnalysisCache.ts       # เก็บผลวิเคราะห์เพลงใน IndexedDB (ข้ามการรีเฟรช)
│   │   └── pianoService.ts           # ตั้งค่าโหมดเปียโน + ไฟล์ .mid ใน IndexedDB
│   │
│   ├── helpers/                      # pure functions ทั้งหมด มีเทสต์ (*.test.ts) คู่กันเกือบทุกไฟล์
│   │   ├── formatDate.ts
│   │   ├── spinHelp.ts               # สุ่มจับคู่แบบ pool + carry-over ของ Chok
│   │   ├── chokScore.ts              # กติกานับแต้ม/ขยับตำแหน่งยืน/ฝั่งเสิร์ฟของ Chok
│   │   ├── hanCalc.ts                # สูตรหารค่าคอร์ท/ค่าลูก (pure functions)
│   │   ├── wwDraftEngine.ts          # state machine ของ ban/pick (pure functions)
│   │   ├── jimAnalysis.ts            # STFT → onset/BPM/beat tracking + ลักษณะของแทร็กแยก (chroma) (pure)
│   │   ├── jimChart.ts               # สร้างโน้ตจากผลวิเคราะห์ + แพทเทิร์น (ช่วงรัว/ย้ำ) (pure, seed คงที่)
│   │   ├── jimSmoothClock.ts         # เกลี่ยนาฬิกาเสียงให้โน้ตเลื่อนลื่น
│   │   ├── jimJudge.ts               # ตัดสิน/คะแนน/คอมโบ (pure)
│   │   ├── jimCalibrate.ts           # คำนวณ offset จากการกดตามเมโทรนอม (pure)
│   │   ├── midiParse.ts              # อ่านไฟล์ .mid (format 0/1, tempo map, ห้อง) (pure)
│   │   ├── pianoSong.ts              # แยกมือ, ย่อเข้า 25 คีย์, เพลงตัวอย่าง (pure)
│   │   └── pianoPractice.ts          # โหมดรอกด/ตามจังหวะ, คอร์ด, สถิติ (pure)
│   │
│   ├── main.tsx                      # Entry point
│   └── index.css
│
├── beat-server/                      # Python ในเครื่อง (ไม่ deploy) — yt-dlp โหลดเพลงให้ Jim
│   ├── server.py                     # HTTP API ที่ localhost:8765
│   ├── stems.py                      # แยกกลอง/เสียงร้องด้วย Demucs เบื้องหลัง (ตัวเลือก)
│   ├── start.bat                     # สร้าง .venv + ติดตั้ง + รัน
│   ├── requirements.txt
│   └── requirements-stems.txt        # torch + demucs สำหรับแยกเสียง (ไม่ติดตั้งก็ใช้งานได้)
│
├── scripts/                          # เครื่องมือจูนตัวสร้างโน้ตนอกเบราว์เซอร์ (npx vite-node ...)
│   ├── jim-inspect.ts                # BPM + ความถี่โน้ตรายช่วงของทั้งเพลง
│   └── jim-dump.ts                   # โน้ตทีละตัวในช่วงเวลาที่เลือก (ใช้แทร็กแยกถ้ามี)
│
├── index.html
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
├── package.json
└── PROJECT_STRUCTURE.md
```

---

## 🚀 Apps Overview

### 🎯 Mudmue Chok
> จับคู่ผู้เล่นแบบสุ่มด้วย Roulette — route `/chok` (โฟลเดอร์ยังชื่อ `mudmue-pick/`)

| Phase | Feature |
|-------|---------|
| Phase 1 | Spin roulette จับคู่แบบสุ่ม, สร้าง match list, กด Complete เมื่อจบ |
| Phase 2 | จับคู่ตามฝีมือ โดยดูจากประวัติที่เคยบันทึกไว้ |

**Data Model**
```
Player        { id, name, skill? }
MatchSession  { id, date, players[], status }
Match         { id, sessionId, player1, player2, completed, winner? }
```

---

### 🗺️ Mudmue Chim 🟡
> แผนที่ปักหมุดและรีวิวร้านอาหาร (Leaflet + localStorage) — ใช้งานได้ แต่ยังไม่ครบสเปก

| Feature | สถานะ |
|---------|-----------|
| แผนที่ + ตำแหน่งปัจจุบันผ่าน GPS | ✅ |
| ปักหมุด / แก้ไข / ลบ ร้านอาหาร | ✅ |
| รีวิวข้อความ + คะแนน · ค้นหา / เรียง / กรองคะแนน | ✅ |
| รูปภาพในรีวิว · หมวดหมู่ร้าน · วันที่ไป | ⬜ ยังไม่ได้ทำ |

**Data Model** (ที่ใช้จริงตอนนี้ — ดู [mockPlace.ts](src/pages/mudmue-chim/components/mockPlace.ts))
```
Place   { id, name, lat, lng, rating, review }
```
แผนเดิม (ยังไม่ได้ทำ): `Place { category, addedAt }` + `Review { placeId, rating, comment, images[], visitedAt }`

---

### 🧮 MUDMUE Han ✅
> หารค่าคอร์ทและค่าลูกแบดหลังเล่นจบ — route `/han` · สเปก [แผนงาน](public/.claude/mudmue-han-badminton-cost-splitter-plan.md)

| Feature | รายละเอียด |
|---------|-----------|
| ค่าคอร์ท | "ป้ายราคา ชม." เป็นของแยกชิ้น ลาก (หรือแตะเลือกแล้วแตะคอร์ท) ไปแปะบนคอร์ทที่ใช้ช่วงราคานั้น — ป้ายเดียวแปะได้หลายคอร์ท คอร์ทเดียวแปะได้หลายป้าย |
| ค่าลูก | หลายยี่ห้อต่อบิล: ราคาต่อหลอด + ลูกต่อหลอด + stepper จำนวนที่ใช้จริง หารเท่ากันโดย default |
| คนมาวันนี้ | เลือกจาก Profile กลางชุดเดียวกับ MUDMUE Chok เพิ่มชื่อใหม่แล้ว sync กลับ |
| ปรับยอดเฉพาะคน | ใส่จำนวนลูกจริงรายคน ที่เหลือหารเท่าเฉพาะกลุ่มที่ไม่ระบุ · ชั่วโมงรายคน (มาสาย/กลับก่อน) ⬜ ยังไม่ได้ทำ — ค่าคอร์ทหารเท่าทุกคน |
| สรุปผล | breakdown ต่อคน ปัดขึ้นเสมอ ส่วนต่างเข้ากองกลาง + warning แบบไม่บล็อก |
| QR รับเงิน | อัปโหลดรูป QR พร้อมเพย์ครั้งเดียวในแท็บตั้งค่า (ย่อเหลือ 640px ก่อนเก็บ) |
| ประวัติ | บันทึกบิลเป็น JSON เปิดกลับมาแก้ได้ |

**Data Model** — ดู [src/types/han.ts](src/types/han.ts)
```
RateTier      { id, label, pricePerHour, hours }
HanCourt      { id, index, tierIds[] }
AttendeeEntry { profileUuid, name, courtHours|null, shuttleCount|null }
ShuttleBrand  { id, name, pricePerTube, piecesPerTube, usedCount }
HanSession    { id, date, title, tiers[], courts[], shuttles[], attendees[], savedAt? }
HanSettings   { paymentQrImage }
```

**localStorage keys**
```
mudmue_han_draft | mudmue_han_sessions | mudmue_han_settings
```

> หมายเหตุ: `PlayerProfile` มีฟิลด์ `archived?` เพิ่มเข้ามาเพื่องานนี้ — คนที่ติดอยู่ในบิลของ Han
> จะลบไม่ได้ หน้า Profile ของ Chok จะเสนอให้ "ซ่อน" แทน

---

### ⚔️ WuWa MudMue ✅
> เครื่องมือ Ban & Pick สำหรับทัวร์นาเมนต์ Wuthering Waves (กรรมการคุมจอเดียว)

| Feature | รายละเอียด |
|---------|-----------|
| Draft | 5 เฟสตามกติกา: ban1 → pick1 → ban2 → pick2 → lastban ตามตารางเทิร์นเป๊ะ |
| Guided UI | คลิกได้เฉพาะเป้าหมายที่ถูกกติกาในเทิร์นนั้น ที่เหลือถูก disable |
| Undo | ย้อนกลับ 1 ขั้น (snapshot ทั้ง state) |
| Override | โหมดข้ามกติกาสำหรับเคสพิเศษ พร้อมแบนเนอร์เตือน |
| Timer | นับถอยหลังต่อเฟส ตั้งค่าได้ กะพริบ+เสียงเมื่อหมดเวลา (ไม่ข้ามเทิร์นเอง) |
| Battle | สุ่มบอส 5 ตัว, บันทึกผลการตี, ตัด "ชีวิต" ตัวละคร 3 ครั้งอัตโนมัติ |
| Pool | CRUD ตัวละคร/บอส + Import/Export `.xlsx` |

**Data Model** — ดู [src/types/wwDraft.ts](src/types/wwDraft.ts)
```
WWCharacter  { id, name, imageUrl, element?, weaponType?, rarity? }
WWBoss       { id, name, imageUrl }
DraftState   { pool[], bannedPool[], rosterP1/P2[], lastBannedP1/P2[],
               phase, turnIndex, turnProgress, bossPoolRolled[],
               battleLog[], phaseHistory[], livesP1/P2, scoreP1/P2 }
```

**localStorage keys**
```
ww_draft_characters | ww_draft_bosses | ww_draft_current_match
ww_draft_matches    | ww_draft_timer_settings | ww_draft_undo
```

### 🎵 MUDMUE Jim ✅
> เกมจังหวะ 4/5/6 lane (คีย์บอร์ด + แตะจอ) — route `/jim`, หน้าเล่น `/jim/play/:trackId?d=easy|normal|hard&k=4|5|6`, วัด offset `/jim/calibrate`

| ส่วน | ทำงานที่ | รายละเอียด |
|------|---------|-----------|
| โหลดเพลง | `beat-server/server.py` | yt-dlp โหลด m4a + รูปปกลง `beat-server/cache/` · CORS เฉพาะ localhost + GitHub Pages · ตรวจ Origin ก่อน POST/DELETE |
| วิเคราะห์ | Web Worker | ย่อเป็น mono 22050 Hz → spectral flux 3 ย่าน → BPM (autocorrelation) → beat (DP แบบ Ellis/librosa) |
| สร้างโน้ต | `jimChart.ts` | ความเข้มของท่อนต่อ beat (rms+onset เกลี่ย ±2 ห้อง) → grid จาก beat แบ่งย่อยตามความยาก → เลือกจุดที่มีเสียงจริง ถ่วงด้วยความเข้ม (ฮุคถี่กว่า) → lane ตามย่านเสียง + กระจาย → โน้ตคู่ (เฉพาะท่อนเข้ม)/โน้ตค้าง |
| แยกเสียง (ตัวเลือก) | `beat-server/stems.py` | Demucs แยกแทร็กกลอง/เสียงร้องเบื้องหลัง → ช่วงรัวเฉพาะฟิลกลองจริง · ย้ำช่องเดิมเมื่อร้องโน้ตเดิมซ้ำ |
| เล่น | `JimGame.tsx` | เพลงเล่นผ่าน AudioBufferSourceNode · เวลาอิง `getOutputTimestamp()` ทั้งวาดและรับปุ่ม (event.timeStamp) |

**localStorage keys**
```
mudmue_jim_settings | mudmue_jim_bests | mudmue_jim_piano_settings
```
**IndexedDB:** `mudmue-jim-analysis` (ผลวิเคราะห์) · `mudmue-jim-piano` (ไฟล์ .mid)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + Vite |
| Routing | React Router v6 |
| Styling | styled-components + design tokens (`src/styles/theme.ts`) · Tailwind CSS (utility class บางจุด เหลือใช้ใน WuWa เป็นหลัก) · เลิกใช้ DaisyUI แล้ว |
| Animation | Framer Motion |
| Storage | localStorage (Phase 1) |
| Excel | SheetJS (`xlsx`) — import/export พูล WuWa MudMue |
| Image export | `html-to-image` — export สรุปผลแมตช์เป็น PNG |
| Test | Vitest |
| Jim (ในเครื่อง) | Python · yt-dlp · Demucs/PyTorch (ตัวเลือก) · smplr (เสียงเปียโน) |
| Language | TypeScript |
