ข้อมูลเชิงวิศวกรรมและสเปกเชิงตัวเลขสำหรับพัฒนาโมเดล 3D (Three.js) แบ่งออกเป็น 4 ส่วนตามรูปแบบที่กำหนด โดยคัดเลือกรุ่นที่ยังวางจำหน่ายในปัจจุบันเพิ่มอีก **6 รุ่น** (รวมกับรุ่นที่ระบุมา 6 รุ่น เป็นทั้งหมด **12 รุ่น**) เพื่อให้ครอบคลุมทั้งไม้หัวหนัก (Head-Heavy), สมดุล (Even-Balance), หัวเบา (Head-Light) และรูปทรงหัวไม้ทั้งแบบ **Isometric** (มาตรฐาน, หน้ากว้าง, กะทัดรัด) และ **Oval** (ทรงไข่/วงรีดั้งเดิม)

---

### 1. สรุปสิ่งสำคัญสำหรับใช้สร้างโมเดล 3D (ไม่เกิน 10 ข้อ)

1. **ความยาวมาตรฐานและขอบเขต BWF:** ไม้แบดมินตันยุคใหม่ทั้งหมดในชุดข้อมูลมีความยาวรวม **675 mm** (อยู่ในเกณฑ์ BWF ไม่เกิน 680 mm) โดยพื้นที่ขึงเอ็นด้านในตามกฎ BWF ต้องไม่เกิน 280 × 220 mm และหัวไม้ภายนอกไม่เกิน 230 mm ([Chalmers FEA Study](https://publications.lib.chalmers.se/records/fulltext/250350/250350.pdf))
2. **ความแตกต่างของทรงหัว Isometric vs Oval:** หัวทรง Standard Isometric มีขนาดพื้นที่เอ็นด้านในเฉลี่ย **~187 × 240 mm** ส่วน Compact Isometric อยู่ที่ **~185 × 234 mm** ขณะที่ทรง Oval (เช่น Yonex Carbonex 8000 N และ Babolat X-Feel Essential) มีส่วนบนของหัวโค้งมนแคบกว่า ทำให้พื้นที่ Sweet Spot กระจุกตัวอยู่ตรงกลางมากกว่า ([BadmintonHouse 2026](https://badmintonhouse.ca/blogs/news/isometric-vs-conventional-racket-head))
3. **การเปลี่ยนรูปของกรอบเมื่อขึงเอ็น (Frame Deformation):** การขึ้นเอ็นทำให้หัวไม้เปลี่ยนรูปในระดับ **0.1 – 2.33 mm** โดยระหว่างดึงเอ็นตั้ง (Mains) หัวไม้จะสั้นลงและกว้างออก ก่อนที่จะถูกดึงกลับให้ยาวขึ้นและแคบลงเมื่อดึงเอ็นนอน (Crosses) ([BadmintonCentral Experiment](https://www.badmintoncentral.com/forums/index.php?threads/experiment-how-do-you-want-to-deform-your-racket.188125/))
4. **ผลของการตั้งเอ็นตั้งและเอ็นนอนไม่เท่ากัน:** สูตรของ Yonex (เพิ่มเอ็นนอน +10% ยกเว้น 5 เส้นบนสุด +0%) ช่วยรักษาความยาวหัวไม้ได้ดี แต่ทำให้ความกว้างช่วงกลางและช่วงบนของหัวไม้บีบแคบลง **1.5 mm และ 1.8 mm** ตามลำดับ ส่วนการขึงเท่ากัน (Square M=C) หรือเพิ่มเอ็นนอน +1 ถึง +2 lbs จะคงความกว้างหน้าไม้ได้ดีกว่า ([BadmintonCentral Experiment](https://www.badmintoncentral.com/forums/index.php?threads/experiment-how-do-you-want-to-deform-your-racket.188125/))
5. **การตกของความตึงเอ็นตามเวลา (Tension Loss):** หลังขึ้นเอ็นเสร็จ ความตึงจะตกลงทันทีและต่อเนื่อง **~1 – 3 lbs (หรือ ~5 – 10%) ภายใน 24 ชั่วโมงแรก** และค่อย ๆ คงที่หลังผ่านไป 7 วันหรือ 10–20 ชั่วโมงการเล่น ([Reddit r/badminton Stringer Data](https://www.reddit.com/r/badminton/comments/1tssigm/badminton_strings_lose_tension_is_up_to_3_lbs/), [ERR Badminton Restring](https://errbadmintonrestring.my/badminton_strings/li-ning-no-1/))
6. **ตำแหน่ง Sweet Spot ทั้ง 3 จุดทางฟิสิกส์:** (ก) **Vibration Node** (จุดสั่นน้อยสุด) อยู่ใกล้กึ่งกลางหน้าไม้ (~150 mm จากยอดหัวไม้) (ข) **Center of Percussion (COP)** (จุดที่แรงกระแทกที่มือเป็นศูนย์) อยู่ใกล้จุดศูนย์กลางหน้าไม้เช่นกันแต่ขึ้นกับจุดหมุนที่มือ และ (ค) **Max ACOR** (จุดลูกเด้งเร็วสุดขณะเหวี่ยง) อยู่ค่อนไปทางโคนหน้าไม้ (proximal) ต่ำกว่าจุดกึ่งกลางหน้าไม้ลงมา **~20.5 mm** ([Kwan 2010](https://www.worldbadminton.com/reference/documents/Kwan_2010_Designing_Racket.pdf), [Towler 2022](https://repository.lboro.ac.uk/ndownloader/files/34939320/1))
7. **ผลของความตึงเอ็นต่อความเร็วลูกและ Sweet Spot:** งานวิจัยเชิงทดลองกับไม้จริงพบว่า **ความตึงเอ็นต่ำ (เช่น 180 N ≈ 20 lbs) ให้ความเร็วลูกเด้งกลับสูงกว่าความตึงสูง (280 N ≈ 31.5 lbs)** (108.1 vs 105.3 km/h) เนื่องจากเอ็นยืดและคืนพลังงานได้ดีกว่า แต่ความตึงสูงจะลดพื้นที่ Sweet Spot ที่ตีแล้วไม่สะท้านมือและเพิ่มความแม่นยำ ([PMC10346262](https://pmc.ncbi.nlm.nih.gov/articles/PMC10346262/), [ResearchGate 227727446](https://www.researchgate.net/publication/227727446_Flexible_beam_analysis_of_the_effects_of_string_tension_and_frame_stiffness_on_racket_performance))
8. **ความแข็งหน้าเอ็นและการยุบตัว (Stringbed Stiffness & Deflection):** ความแข็งแนวตั้งฉากกับหน้าเอ็น (Out-of-plane stiffness) ของไม้แบดมินตันอยู่ที่ประมาณ **10 – 20 N/mm** (สำหรับแบบจำลอง FEA ไม่เชิงเส้นที่ความตึง ~24 lbs) และเมื่อรับแรงกระแทกลูกขนไก่ (5 – 50 N) หน้าเอ็นจะยุบตัวประมาณ **2 – 5 mm** ขึ้นกับความตึงและตำแหน่งกระทบ ([ResearchGate 342205091](https://www.researchgate.net/publication/342205091_A_Study_on_the_Mechanical_Characteristics_of_String_Planes_of_Badminton_Racquets_by_Nonlinear_Finite_Element_Analysis))
9. **สมการจำลองการยุบตัวแบบ Real-Time:** สำหรับใช้ใน Three.js สามารถใช้สมการสปริงไม่เชิงเส้นควบคู่ความตึง $F(w) = k_1(T)\,w + k_3(E,A,L)\,w^3$ ซึ่งสะท้อนทั้งแรงดึงตั้งต้น $T$ และแรงตึงเพิ่มจากการยืดตัวของเส้นเอ็น $w^3$ ทำให้คำนวณ Vertex Displacement บนหน้าเอ็นได้แบบ Real-Time ([TWU String Stiffness](https://twu.tennis-warehouse.com/learning_center/spinandstiffness.php))
10. **ข้อจำกัดของข้อมูลผู้ผลิต:** ผู้ผลิตเกือบทุกค่ายไม่เปิดเผยความหนา/กว้างของหน้าตัดกรอบที่ตำแหน่ง 12, 3/9 และ 6 นาฬิกา รวมถึงระยะห่างเส้นเอ็นเป็นมิลลิเมตรในสเปกสาธารณะ จึงใส่เป็น `null` ตามกติกาเพื่อให้โค้ดรองรับค่าเริ่มต้น (Fallback) ได้อย่างปลอดภัย

---

### 2. JSON ของส่วนที่ 1: สเปกรายรุ่น (12 รุ่น)

*หมายเหตุโครงสร้างข้อมูล:* ทุกรุ่นใช้ Key ภาษาอังกฤษชุดเดียวกันทั้งหมด ค่าตัวเลขทุกตัวอยู่ในรูปแบบ `{"value": ..., "unit": "...", "type": "official|measured|estimated", "source": "URL"}` หากมีข้อมูลขัดแย้งกันระหว่างแหล่งข้อมูล จะระบุค่าหลักใน `value` และแสดงค่าจากอีกแหล่งใน `conflict_values` พร้อม URL อ้างอิงครบถ้วน ส่วนค่าที่ไม่พบในแหล่งข้อมูลจริงจะใส่เป็น `null`

```json
[
  {
    "brand": "Li-Ning",
    "full_model_name": "Li-Ning Halbertec 8000 (Black/Blue/Pink)",
    "model_code": "AYPT369 / AYPT371",
    "release_year": {
      "value": 2023,
      "unit": "year",
      "type": "official",
      "source": "https://www.lining.my/SalePage/Index/266772"
    },
    "currently_sold": true,
    "currently_sold_source": "https://www.lining.my/SalePage/Index/266772",
    "manufacturer_url": "https://www.lining.my/SalePage/Index/266772",
    "weight_classes": [
      {
        "class": "3U",
        "weight_g": {
          "value": 87.5,
          "unit": "g",
          "type": "official",
          "source": "https://www.lining.my/SalePage/Index/266772",
          "range_note": "85.0-89.9 g"
        }
      },
      {
        "class": "4U",
        "weight_g": {
          "value": 82.5,
          "unit": "g",
          "type": "official",
          "source": "https://www.lining.my/SalePage/Index/266772",
          "range_note": "80.0-84.9 g"
        }
      }
    ],
    "balance_point": {
      "value": 295,
      "unit": "mm",
      "type": "official",
      "source": "https://www.sohu.com/a/1118261340_123075498",
      "conflict_values": [
        {
          "value": 301,
          "unit": "mm",
          "type": "measured",
          "source": "https://errbadmintonrestring.my/li-ning-halbertec-8000-badminton-racket-review/"
        },
        {
          "value": 302,
          "unit": "mm",
          "type": "measured",
          "source": "https://badmintonlovers.ae/product/li-ning-halbertec-7000-87g-3u-green-orange-badminton-racket/"
        }
      ]
    },
    "shaft_stiffness": "Medium",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://www.youngones.com.my/LINING-HALBERTEC-8000"
    },
    "shaft_length": null,
    "shaft_diameter": {
      "value": 6.8,
      "unit": "mm",
      "type": "official",
      "source": "https://www.lining.my/SalePage/Index/266772",
      "conflict_values": [
        {
          "value": 7.0,
          "unit": "mm",
          "type": "measured",
          "source": "https://bbs.badmintoncn.com/forum.php/utility/forum?mod=viewthread&tid=2356089&extra=page%3D1&ordertype=1",
          "note": "Measured with paint coating"
        }
      ]
    },
    "handle_length": {
      "value": 215,
      "unit": "mm",
      "type": "measured",
      "source": "https://errbadmintonrestring.my/li-ning-halbertec-8000-badminton-racket-review/"
    },
    "grip_sizes": ["G5"],
    "head_shape": "Isometric (Dynamic Optimum Frame)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": {
      "value": 76,
      "unit": "holes",
      "type": "official",
      "source": "https://www.sohu.com/a/1118261340_123075498"
    },
    "string_pattern": null,
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "3U",
        "min_lbs": null,
        "max_lbs": {
          "value": 31,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.lining.my/SalePage/Index/266772"
        }
      },
      {
        "weight_class": "4U",
        "min_lbs": null,
        "max_lbs": {
          "value": 30,
          "unit": "lbs",
          "type": "official",
          "source": "https://errbadmintonrestring.my/li-ning-halbertec-8000-badminton-racket-review/"
        }
      }
    ],
    "colorways": [
      {
        "name": "Black / Turquoise Blue / Neon Pink",
        "primary_hex": "#1A1D24",
        "secondary_hex": "#2EC4B6",
        "accent_hex": "#FF4D8D",
        "finish": "mixed (matte base with glossy/laser decals)",
        "color_band_positions": "Asymmetric split hoop: left half turquoise blue (#2EC4B6), right half neon pink (#FF4D8D), black/white split shaft with purple/pink accents",
        "hex_type": "estimated",
        "hex_method_and_error": "Sampled from official product photography and review descriptions; approximate RGB variance ±12 per channel under studio lighting",
        "source": "https://www.lining.my/SalePage/Index/266772"
      }
    ],
    "reference_images": {
      "front_view_url": "https://www.lining.my/SalePage/Index/266772",
      "side_view_url": null,
      "note": "Official product page hosts full-length front-facing studio render; straight 90-degree side profile image not published"
    }
  },
  {
    "brand": "Li-Ning",
    "full_model_name": "Li-Ning Halbertec 7000 (Green/Orange)",
    "model_code": "AYPU013",
    "release_year": {
      "value": 2024,
      "unit": "year",
      "type": "official",
      "source": "https://bbs.badmintoncn.com/forum.php?mod=viewthread&tid=3204156"
    },
    "currently_sold": true,
    "currently_sold_source": "https://www.lining.my/SalePage/Index/327059",
    "manufacturer_url": "https://www.lining.my/SalePage/Index/327059",
    "weight_classes": [
      {
        "class": "3U",
        "weight_g": {
          "value": 88.0,
          "unit": "g",
          "type": "official",
          "source": "https://badmintonlovers.ae/product/li-ning-halbertec-7000-87g-3u-green-orange-badminton-racket/",
          "range_note": "87.0-89.9 g"
        }
      },
      {
        "class": "4U",
        "weight_g": {
          "value": 84.0,
          "unit": "g",
          "type": "official",
          "source": "https://badmintonhq.co.uk/products/li-ning-halbertec-7000-4u-badminton-racket-arcadia-orange-juice",
          "range_note": "80.0-84.9 g"
        }
      }
    ],
    "balance_point": {
      "value": 298,
      "unit": "mm",
      "type": "official",
      "source": "https://post.m.smzdm.com/p/ae6k9dok/",
      "conflict_values": [
        {
          "value": 301,
          "unit": "mm",
          "type": "official",
          "source": "https://badmintonhq.co.uk/products/li-ning-halbertec-7000-4u-badminton-racket-arcadia-orange-juice"
        },
        {
          "value": 284,
          "unit": "mm",
          "type": "measured",
          "source": "https://bbs.badmintoncn.com/forum.php?mod=viewthread&tid=3204156",
          "note": "Measured strung with base grip removed/modified"
        }
      ]
    },
    "shaft_stiffness": "Medium",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://www.lining.my/SalePage/Index/327059"
    },
    "shaft_length": {
      "value": 212,
      "unit": "mm",
      "type": "measured",
      "source": "https://bbs.badmintoncn.com/forum.php?mod=viewthread&tid=3204156"
    },
    "shaft_diameter": {
      "value": 6.8,
      "unit": "mm",
      "type": "official",
      "source": "https://bbs.badmintoncn.com/forum.php?mod=viewthread&tid=3204156"
    },
    "handle_length": {
      "value": 215,
      "unit": "mm",
      "type": "official",
      "source": "https://www.lining.my/SalePage/Index/327059"
    },
    "grip_sizes": ["G5", "G6"],
    "head_shape": "Isometric (Dynamic Optimum Frame)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": {
      "value": 76,
      "unit": "holes",
      "type": "measured",
      "source": "https://bbs.badmintoncn.com/forum.php?mod=viewthread&tid=3204156"
    },
    "string_pattern": null,
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "3U",
        "min_lbs": null,
        "max_lbs": {
          "value": 31,
          "unit": "lbs",
          "type": "official",
          "source": "https://badmintonlovers.ae/product/li-ning-halbertec-7000-87g-3u-green-orange-badminton-racket/"
        }
      },
      {
        "weight_class": "4U",
        "min_lbs": null,
        "max_lbs": {
          "value": 30,
          "unit": "lbs",
          "type": "official",
          "source": "https://badmintonhq.co.uk/products/li-ning-halbertec-7000-4u-badminton-racket-arcadia-orange-juice"
        }
      }
    ],
    "colorways": [
      {
        "name": "Arcadia Green / Fluorescent Orange",
        "primary_hex": "#1B9AAA",
        "secondary_hex": "#FF6B35",
        "accent_hex": "#1E2229",
        "finish": "glossy",
        "color_band_positions": "Asymmetric split hoop: one side teal/emerald green (#1B9AAA), opposite side fluorescent orange (#FF6B35), dark charcoal base at T-joint and shaft",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from Li-Ning catalog color names (青碧绿荧光耀橙 / Arcadia-Orange Juice); ±15 RGB error",
        "source": "https://static.11yd.com/upload/202506/05/08/2025%E5%B9%B4%E6%9D%8E%E5%AE%81%E7%BE%BD%E6%AF%9B%E7%90%83%E7%B3%BB%E5%88%97%E6%98%A5%E5%A4%8F%E5%99%A8%E6%9D%90%E4%BA%A7%E5%93%81%E7%94%BB%E5%86%8C.pdf"
      }
    ],
    "reference_images": {
      "front_view_url": "https://www.lining.my/SalePage/Index/327059",
      "side_view_url": null,
      "note": "Official product page provides front-facing studio image; no orthogonal side image"
    }
  },
  {
    "brand": "Venson (VS)",
    "full_model_name": "Venson High Carbon 890 / HC 890-II",
    "model_code": "HC 890 / HC 890-II",
    "release_year": null,
    "currently_sold": true,
    "currently_sold_source": "https://vssportsthailand.com/products/hc-890",
    "manufacturer_url": "https://vssportsthailand.com/products/hc-890",
    "weight_classes": [
      {
        "class": "6U",
        "weight_g": {
          "value": 72.0,
          "unit": "g",
          "type": "official",
          "source": "https://vssportsthailand.com/products/hc-890",
          "range_note": "72±2 g (some markets list 73±2 g)"
        }
      }
    ],
    "balance_point": {
      "value": 312,
      "unit": "mm",
      "type": "official",
      "source": "https://vssportsthailand.com/products/hc-890",
      "tolerance_note": "±3 mm"
    },
    "shaft_stiffness": "Medium",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://vssportsthailand.com/products/hc-890"
    },
    "shaft_length": null,
    "shaft_diameter": null,
    "handle_length": null,
    "grip_sizes": ["G6", "G5"],
    "head_shape": "Isometric (Aero Box Frame)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": null,
    "string_pattern": null,
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "6U",
        "min_lbs": {
          "value": 22,
          "unit": "lbs",
          "type": "official",
          "source": "https://vssportsthailand.com/products/hc-890"
        },
        "max_lbs": {
          "value": 28,
          "unit": "lbs",
          "type": "official",
          "source": "https://vssportsthailand.com/products/hc-890"
        }
      }
    ],
    "colorways": [
      {
        "name": "Light Blue-Pink",
        "primary_hex": "#89CFF0",
        "secondary_hex": "#F49AC2",
        "accent_hex": "#FFFFFF",
        "finish": "glossy",
        "color_band_positions": "Pastel light blue and pink dual-tone pattern around 10-2 o'clock and 4-8 o'clock hoop sections with white shaft highlights",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from official Light Blue-Pink listing; ±15 RGB variance",
        "source": "https://vssportsthailand.com/products/hc-890"
      }
    ],
    "reference_images": {
      "front_view_url": "https://vssportsthailand.com/products/hc-890",
      "side_view_url": null,
      "note": "Official product page contains front-on product photo; side profile not available"
    }
  },
  {
    "brand": "Venson (VS)",
    "full_model_name": "Venson Titan-8",
    "model_code": "TITAN 8",
    "release_year": null,
    "currently_sold": true,
    "currently_sold_source": "https://vssportsthailand.com/products/titan-8",
    "manufacturer_url": "https://vssportsthailand.com/products/titan-8",
    "weight_classes": [
      {
        "class": "4U",
        "weight_g": {
          "value": 82.0,
          "unit": "g",
          "type": "official",
          "source": "https://shopee.co.th/VS-Badminton-Racket-%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B9%81%E0%B8%9A%E0%B8%94%E0%B8%A1%E0%B8%B4%E0%B8%99%E0%B8%95%E0%B8%B1%E0%B8%99-VS-%E0%B8%A3%E0%B8%B8%E0%B9%88%E0%B8%99-TITAN-8-82g-2g-4U-balance295-(%E0%B9%81%E0%B8%96%E0%B8%A1%E0%B8%9F%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%AD%E0%B9%87%E0%B8%99-%E0%B8%8B%E0%B8%AD%E0%B8%87%E0%B9%80%E0%B8%95%E0%B9%87%E0%B8%A1)-i.288206097.54455849885",
          "range_note": "82±2 g"
        }
      }
    ],
    "balance_point": {
      "value": 295,
      "unit": "mm",
      "type": "official",
      "source": "https://shopee.co.th/VS-Badminton-Racket-%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B9%81%E0%B8%9A%E0%B8%94%E0%B8%A1%E0%B8%B4%E0%B8%99%E0%B8%95%E0%B8%B1%E0%B8%99-VS-%E0%B8%A3%E0%B8%B8%E0%B9%88%E0%B8%99-TITAN-8-82g-2g-4U-balance295-(%E0%B9%81%E0%B8%96%E0%B8%A1%E0%B8%9F%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%AD%E0%B9%87%E0%B8%99-%E0%B8%8B%E0%B8%AD%E0%B8%87%E0%B9%80%E0%B8%95%E0%B9%87%E0%B8%A1)-i.288206097.54455849885"
    },
    "shaft_stiffness": "Medium",
    "shaft_stiffness_index": {
      "value": 8.8,
      "unit": "flex_index",
      "type": "official",
      "source": "https://shopee.co.th/VS-Badminton-Racket-%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B9%81%E0%B8%9A%E0%B8%94%E0%B8%A1%E0%B8%B4%E0%B8%99%E0%B8%95%E0%B8%B1%E0%B8%99-VS-%E0%B8%A3%E0%B8%B8%E0%B9%88%E0%B8%99-TITAN-8-82g-2g-4U-balance295-(%E0%B9%81%E0%B8%96%E0%B8%A1%E0%B8%9F%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%AD%E0%B9%87%E0%B8%99-%E0%B8%8B%E0%B8%AD%E0%B8%87%E0%B9%80%E0%B8%95%E0%B9%87%E0%B8%A1)-i.288206097.54455849885"
    },
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://shopee.co.th/VS-Badminton-Racket-%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B9%81%E0%B8%9A%E0%B8%94%E0%B8%A1%E0%B8%B4%E0%B8%99%E0%B8%95%E0%B8%B1%E0%B8%99-VS-%E0%B8%A3%E0%B8%B8%E0%B9%88%E0%B8%99-TITAN-8-82g-2g-4U-balance295-(%E0%B9%81%E0%B8%96%E0%B8%A1%E0%B8%9F%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%AD%E0%B9%87%E0%B8%99-%E0%B8%8B%E0%B8%AD%E0%B8%87%E0%B9%80%E0%B8%95%E0%B9%87%E0%B8%A1)-i.288206097.54455849885"
    },
    "shaft_length": null,
    "shaft_diameter": null,
    "handle_length": null,
    "grip_sizes": ["G5", "G6"],
    "head_shape": "Isometric",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": null,
    "string_pattern": null,
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "4U",
        "min_lbs": {
          "value": 24,
          "unit": "lbs",
          "type": "official",
          "source": "https://shopee.co.th/VS-Badminton-Racket-%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B9%81%E0%B8%9A%E0%B8%94%E0%B8%A1%E0%B8%B4%E0%B8%99%E0%B8%95%E0%B8%B1%E0%B8%99-VS-%E0%B8%A3%E0%B8%B8%E0%B9%88%E0%B8%99-TITAN-8-82g-2g-4U-balance295-(%E0%B9%81%E0%B8%96%E0%B8%A1%E0%B8%9F%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%AD%E0%B9%87%E0%B8%99-%E0%B8%8B%E0%B8%AD%E0%B8%87%E0%B9%80%E0%B8%95%E0%B9%87%E0%B8%A1)-i.288206097.54455849885"
        },
        "max_lbs": {
          "value": 35,
          "unit": "lbs",
          "type": "official",
          "source": "https://shopee.co.th/VS-Badminton-Racket-%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B9%81%E0%B8%9A%E0%B8%94%E0%B8%A1%E0%B8%B4%E0%B8%99%E0%B8%95%E0%B8%B1%E0%B8%99-VS-%E0%B8%A3%E0%B8%B8%E0%B9%88%E0%B8%99-TITAN-8-82g-2g-4U-balance295-(%E0%B9%81%E0%B8%96%E0%B8%A1%E0%B8%9F%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%AD%E0%B9%87%E0%B8%99-%E0%B8%8B%E0%B8%AD%E0%B8%87%E0%B9%80%E0%B8%95%E0%B9%87%E0%B8%A1)-i.288206097.54455849885"
        }
      }
    ],
    "colorways": [
      {
        "name": "Matte Black / Gold / White variants",
        "primary_hex": "#1C1C1E",
        "secondary_hex": "#D4AF37",
        "accent_hex": "#E5E5EA",
        "finish": "matte",
        "color_band_positions": "Symmetrical metallic gold/silver decal stripes at 3/9 o'clock and 10/2 o'clock on matte carbon base",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from VS Sports Thailand product page; ±15 RGB error",
        "source": "https://vssportsthailand.com/products/titan-8"
      }
    ],
    "reference_images": {
      "front_view_url": "https://vssportsthailand.com/products/titan-8",
      "side_view_url": null,
      "note": "Official product page shows front view; side profile not available"
    }
  },
  {
    "brand": "ALP Sports",
    "full_model_name": "ALPSPORT 5U Cyberpunk Badminton Racket",
    "model_code": "ALP SBPK",
    "release_year": null,
    "currently_sold": true,
    "currently_sold_source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket",
    "manufacturer_url": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket",
    "weight_classes": [
      {
        "class": "5U",
        "weight_g": {
          "value": 77.0,
          "unit": "g",
          "type": "official",
          "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket",
          "range_note": "75-80 g (unstrung)"
        }
      }
    ],
    "balance_point": {
      "value": 295,
      "unit": "mm",
      "type": "official",
      "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket",
      "tolerance_note": "±5 mm (±2 mm in Thai distributor listing)"
    },
    "shaft_stiffness": "Moderately Hard (Medium-Stiff)",
    "shaft_stiffness_index": {
      "value": 8.25,
      "unit": "flex_index",
      "type": "official",
      "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket",
      "range_note": "8.0-8.5"
    },
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket"
    },
    "shaft_length": null,
    "shaft_diameter": {
      "value": 7.0,
      "unit": "mm",
      "type": "official",
      "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket"
    },
    "handle_length": null,
    "grip_sizes": ["G5"],
    "head_shape": "Isometric (Wind-breaking Aero Frame)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": {
      "value": 76,
      "unit": "holes",
      "type": "official",
      "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket"
    },
    "string_pattern": null,
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "5U",
        "min_lbs": {
          "value": 22,
          "unit": "lbs",
          "type": "official",
          "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket"
        },
        "max_lbs": {
          "value": 28,
          "unit": "lbs",
          "type": "official",
          "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket",
          "conflict_values": [
            {
              "value": 30,
              "unit": "lbs",
              "type": "official",
              "source": "https://shopee.co.th/ALPSPORT-SBPK-Cyberpunk-%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B9%81%E0%B8%9A%E0%B8%94%E0%B8%A1%E0%B8%B4%E0%B8%99%E0%B8%95%E0%B8%B1%E0%B8%99-5U-G5-30LBS-%E0%B8%84%E0%B8%B2%E0%B8%A3%E0%B9%8C%E0%B8%9A%E0%B8%AD%E0%B8%99%E0%B9%84%E0%B8%9F%E0%B9%80%E0%B8%9A%E0%B8%AD%E0%B8%A3%E0%B9%8C-%E0%B8%AA%E0%B8%B2%E0%B8%A2%E0%B8%A3%E0%B8%B8%E0%B8%81-%E0%B8%99%E0%B9%89%E0%B8%B3%E0%B8%AB%E0%B8%99%E0%B8%B1%E0%B8%81%E0%B9%80%E0%B8%9A%E0%B8%B2-%E0%B8%95%E0%B8%9A%E0%B9%81%E0%B8%A3%E0%B8%87-%E0%B8%95%E0%B8%B5%E0%B9%84%E0%B8%A7-%E0%B8%84%E0%B8%B8%E0%B8%A1%E0%B8%94%E0%B8%B5-%E0%B8%82%E0%B8%AD%E0%B8%87%E0%B9%81%E0%B8%97%E0%B9%89-%E0%B8%9E%E0%B8%A3%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%AA%E0%B9%88%E0%B8%87%E0%B8%88%E0%B8%B2%E0%B8%81%E0%B9%84%E0%B8%97%E0%B8%A2-i.1418133061190539219",
              "note": "Retail listing states 20-30 lbs while shaft decal prints <=28 lbs"
            }
          ]
        }
      }
    ],
    "colorways": [
      {
        "name": "Blue / Black Cyberpunk",
        "primary_hex": "#12151C",
        "secondary_hex": "#00B4D8",
        "accent_hex": "#FF2A85",
        "finish": "glossy",
        "color_band_positions": "Cyberpunk geometric decals in cyan blue (#00B4D8) on 10/2 and 4/8 o'clock hoop sections over dark carbon (#12151C)",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from ALPSPORT official Blue/Pink colorway photos; ±15 RGB variance",
        "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket"
      },
      {
        "name": "Pink / Black Cyberpunk",
        "primary_hex": "#12151C",
        "secondary_hex": "#FF2A85",
        "accent_hex": "#00B4D8",
        "finish": "glossy",
        "color_band_positions": "Neon pink (#FF2A85) geometric bands on 10/2 and 4/8 o'clock hoop sections with cyan accents on shaft",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from ALPSPORT official Blue/Pink colorway photos; ±15 RGB variance",
        "source": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket"
      }
    ],
    "reference_images": {
      "front_view_url": "https://alp-sport.com/products/alpsport-5u-cyberpunk-badminton-racket",
      "side_view_url": null,
      "note": "Official product page displays front studio images for Blue and Pink variants"
    }
  },
  {
    "brand": "Venson (VS)",
    "full_model_name": "Venson Ultra Woven 70X",
    "model_code": "ULTRA WOVEN 70X",
    "release_year": null,
    "currently_sold": true,
    "currently_sold_source": "https://shopee.co.th/%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B9%81%E0%B8%9A%E0%B8%94%E0%B8%A1%E0%B8%B4%E0%B8%99%E0%B8%95%E0%B8%B1%E0%B8%99-VS-ULTRA-WOVEN-70X-4U-%E0%B9%81%E0%B8%96%E0%B8%A1%E0%B9%80%E0%B8%AD%E0%B9%87%E0%B8%99-%E0%B8%9E%E0%B8%B1%E0%B8%99%E0%B8%94%E0%B9%89%E0%B8%B2%E0%B8%A1-%E0%B8%8B%E0%B8%AD%E0%B8%87-(%E0%B9%82%E0%B8%9B%E0%B8%A3%E0%B8%94%E0%B8%AD%E0%B9%88%E0%B8%B2%E0%B8%99%E0%B8%A3%E0%B8%B2%E0%B8%A2%E0%B8%A5%E0%B8%B0%E0%B9%80%E0%B8%AD%E0%B8%B5%E0%B8%A2%E0%B8%94%E0%B8%81%E0%B9%88%E0%B8%AD%E0%B8%99%E0%B8%AA%E0%B8%B1%E0%B9%88%E0%B8%87)-i.1060411158.26252004403",
    "manufacturer_url": "https://vssportsthailand.com/",
    "weight_classes": [
      {
        "class": "4U",
        "weight_g": {
          "value": 82.0,
          "unit": "g",
          "type": "official",
          "source": "https://shopee.co.th/Ultra-Woven-70-X-(%E0%B8%AA%E0%B8%B5%E0%B9%80%E0%B8%82%E0%B8%B5%E0%B8%A2%E0%B8%A7-%E0%B8%94%E0%B8%B3-%E0%B8%A7%E0%B8%B1%E0%B8%AA%E0%B8%94%E0%B8%B8%E0%B9%80%E0%B8%81%E0%B8%A3%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%A1%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%A1)-i.16191235440752723017",
          "range_note": "82±2 g"
        }
      }
    ],
    "balance_point": {
      "value": 295,
      "unit": "mm",
      "type": "official",
      "source": "https://shopee.co.th/%E0%B9%84%E0%B8%A1%E0%B9%89%E0%B9%81%E0%B8%9A%E0%B8%94%E0%B8%A1%E0%B8%B4%E0%B8%99%E0%B8%95%E0%B8%B1%E0%B8%99-VS-ULTRA-WOVEN-70X-4U-%E0%B9%81%E0%B8%96%E0%B8%A1%E0%B9%80%E0%B8%AD%E0%B9%87%E0%B8%99-%E0%B8%9E%E0%B8%B1%E0%B8%99%E0%B8%94%E0%B9%89%E0%B8%B2%E0%B8%A1-%E0%B8%8B%E0%B8%AD%E0%B8%87-(%E0%B9%82%E0%B8%9B%E0%B8%A3%E0%B8%94%E0%B8%AD%E0%B9%88%E0%B8%B2%E0%B8%99%E0%B8%A3%E0%B8%B2%E0%B8%A2%E0%B8%A5%E0%B8%B0%E0%B9%80%E0%B8%AD%E0%B8%B5%E0%B8%A2%E0%B8%94%E0%B8%81%E0%B9%88%E0%B8%AD%E0%B8%99%E0%B8%AA%E0%B8%B1%E0%B9%88%E0%B8%87)-i.1060411158.26252004403",
      "tolerance_note": "±3 mm"
    },
    "shaft_stiffness": "Medium",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://shopee.co.th/Ultra-Woven-70-X-(%E0%B8%AA%E0%B8%B5%E0%B9%80%E0%B8%82%E0%B8%B5%E0%B8%A2%E0%B8%A7-%E0%B8%94%E0%B8%B3-%E0%B8%A7%E0%B8%B1%E0%B8%AA%E0%B8%94%E0%B8%B8%E0%B9%80%E0%B8%81%E0%B8%A3%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%A1%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%A1)-i.16191235440752723017"
    },
    "shaft_length": null,
    "shaft_diameter": null,
    "handle_length": null,
    "grip_sizes": ["G5", "G6"],
    "head_shape": "Isometric (Hexagon Frame)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": null,
    "string_pattern": null,
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "4U",
        "min_lbs": {
          "value": 24,
          "unit": "lbs",
          "type": "official",
          "source": "https://shopee.co.th/Ultra-Woven-70-X-(%E0%B8%AA%E0%B8%B5%E0%B9%80%E0%B8%82%E0%B8%B5%E0%B8%A2%E0%B8%A7-%E0%B8%94%E0%B8%B3-%E0%B8%A7%E0%B8%B1%E0%B8%AA%E0%B8%94%E0%B8%B8%E0%B9%80%E0%B8%81%E0%B8%A3%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%A1%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%A1)-i.16191235440752723017"
        },
        "max_lbs": {
          "value": 30,
          "unit": "lbs",
          "type": "official",
          "source": "https://shopee.co.th/Ultra-Woven-70-X-(%E0%B8%AA%E0%B8%B5%E0%B9%80%E0%B8%82%E0%B8%B5%E0%B8%A2%E0%B8%A7-%E0%B8%94%E0%B8%B3-%E0%B8%A7%E0%B8%B1%E0%B8%AA%E0%B8%94%E0%B8%B8%E0%B9%80%E0%B8%81%E0%B8%A3%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%A1%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%A1)-i.16191235440752723017"
        }
      }
    ],
    "colorways": [
      {
        "name": "Emerald Green / Exposed Woven Black Carbon",
        "primary_hex": "#181A1B",
        "secondary_hex": "#00875A",
        "accent_hex": "#C0C0C0",
        "finish": "glossy (clear-coated woven carbon)",
        "color_band_positions": "Exposed 1K/3K woven carbon texture across frame & shaft with emerald green (#00875A) accents at 3/9 o'clock and T-joint",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from Thai retail listing (เขียว-ดำ ลายถักคาร์บอน); ±15 RGB error",
        "source": "https://shopee.co.th/Ultra-Woven-70-X-(%E0%B8%AA%E0%B8%B5%E0%B9%80%E0%B8%82%E0%B8%B5%E0%B8%A2%E0%B8%A7-%E0%B8%94%E0%B8%B3-%E0%B8%A7%E0%B8%B1%E0%B8%AA%E0%B8%94%E0%B8%B8%E0%B9%80%E0%B8%81%E0%B8%A3%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%A1%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%A1)-i.16191235440752723017"
      }
    ],
    "reference_images": {
      "front_view_url": null,
      "side_view_url": null,
      "note": "Official standalone front/side CDN images not hosted on vssportsthailand.com"
    }
  },
  {
    "brand": "Yonex",
    "full_model_name": "Yonex Astrox 88D Pro (3rd Gen)",
    "model_code": "3AX88D-P",
    "release_year": {
      "value": 2024,
      "unit": "year",
      "type": "official",
      "source": "https://www.yonex.com/3ax88d-p"
    },
    "currently_sold": true,
    "currently_sold_source": "https://www.yonex.com/3ax88d-p",
    "manufacturer_url": "https://www.yonex.com/3ax88d-p",
    "weight_classes": [
      {
        "class": "4U",
        "weight_g": {
          "value": 83.0,
          "unit": "g",
          "type": "official",
          "source": "https://www.yonex.com/3ax88d-p"
        }
      },
      {
        "class": "3U",
        "weight_g": {
          "value": 88.0,
          "unit": "g",
          "type": "official",
          "source": "https://www.yonex.com/3ax88d-p"
        }
      }
    ],
    "balance_point": {
      "value": 305,
      "unit": "mm",
      "type": "measured",
      "source": "https://www.badmintonbay.com/yonex-astrox-88d-pro-camel-gold-4ug5-badminton-racket.html",
      "tolerance_note": "Head Heavy (±3 mm)"
    },
    "shaft_stiffness": "Stiff",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://www.yonex.com/3ax88d-p",
      "note": "Listed as 10mm Longer than 665mm classic standard = 675mm"
    },
    "shaft_length": null,
    "shaft_diameter": null,
    "handle_length": null,
    "grip_sizes": ["G4", "G5", "G6"],
    "head_shape": "Isometric (Aero+Box Frame)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": {
      "value": 76,
      "unit": "holes",
      "type": "official",
      "source": "https://www.badmintonbay.com/yonex-astrox-88d-pro-camel-gold-4ug5-badminton-racket.html"
    },
    "string_pattern": {
      "mains": {
        "value": 22,
        "unit": "strings",
        "type": "official",
        "source": "https://www.yonex.com/3ax88d-p"
      },
      "crosses": {
        "value": 21,
        "unit": "strings",
        "type": "official",
        "source": "https://www.yonex.com/3ax88d-p"
      }
    },
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "4U",
        "min_lbs": {
          "value": 20,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.yonex.com/3ax88d-p"
        },
        "max_lbs": {
          "value": 28,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.yonex.com/3ax88d-p"
        }
      },
      {
        "weight_class": "3U",
        "min_lbs": {
          "value": 21,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.yonex.com/3ax88d-p"
        },
        "max_lbs": {
          "value": 29,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.yonex.com/3ax88d-p"
        }
      }
    ],
    "colorways": [
      {
        "name": "Black / Silver",
        "primary_hex": "#16181D",
        "secondary_hex": "#B8C0C8",
        "accent_hex": "#3B82F6",
        "finish": "mixed (matte black carbon with glossy silver/blue decals)",
        "color_band_positions": "Matte black base across top 11-1 o'clock Power-Assist Bumper, metallic silver bands at 3/9 and 5/7 o'clock with electric blue pinstripes",
        "hex_type": "estimated",
        "hex_method_and_error": "Sampled from official Yonex 3AX88D-P product render; ±12 RGB error",
        "source": "https://www.yonex.com/3ax88d-p"
      }
    ],
    "reference_images": {
      "front_view_url": "https://www.yonex.com/3ax88d-p",
      "side_view_url": null,
      "note": "Official Yonex product page displays orthographic front render; side profile not hosted separately"
    }
  },
  {
    "brand": "Yonex",
    "full_model_name": "Yonex Nanoflare 800 Pro",
    "model_code": "NF-800P",
    "release_year": {
      "value": 2023,
      "unit": "year",
      "type": "official",
      "source": "https://www.yonex.com/products/nanoflare-800pro"
    },
    "currently_sold": true,
    "currently_sold_source": "https://www.yonex.com/products/nanoflare-800pro",
    "manufacturer_url": "https://www.yonex.com/products/nanoflare-800pro",
    "weight_classes": [
      {
        "class": "4U",
        "weight_g": {
          "value": 83.0,
          "unit": "g",
          "type": "official",
          "source": "https://www.yonex.com/products/nanoflare-800pro"
        }
      },
      {
        "class": "3U",
        "weight_g": {
          "value": 88.0,
          "unit": "g",
          "type": "official",
          "source": "https://www.yonex.com/products/nanoflare-800pro"
        }
      }
    ],
    "balance_point": {
      "value": 285,
      "unit": "mm",
      "type": "measured",
      "source": "https://probadmintonworld.com/shop/yonex-nanoflare-800-pro-green/",
      "note": "Head Light (~285 mm)"
    },
    "shaft_stiffness": "Stiff",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://www.yonex.com/products/nanoflare-800pro"
    },
    "shaft_length": null,
    "shaft_diameter": null,
    "handle_length": null,
    "grip_sizes": ["G5", "G6"],
    "head_shape": "Wide-Profile Isometric (Aero Frame)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": {
      "value": 76,
      "unit": "holes",
      "type": "official",
      "source": "https://probadmintonworld.com/shop/yonex-nanoflare-800-pro-green/"
    },
    "string_pattern": {
      "mains": {
        "value": 22,
        "unit": "strings",
        "type": "official",
        "source": "https://www.yonex.com/products/nanoflare-800pro"
      },
      "crosses": {
        "value": 22,
        "unit": "strings",
        "type": "official",
        "source": "https://www.yonex.com/products/nanoflare-800pro"
      }
    },
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "4U",
        "min_lbs": {
          "value": 20,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.yonex.com/products/nanoflare-800pro"
        },
        "max_lbs": {
          "value": 28,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.yonex.com/products/nanoflare-800pro"
        }
      },
      {
        "weight_class": "3U",
        "min_lbs": {
          "value": 21,
          "unit": "lbs",
          "type": "official",
          "source": "https://probadmintonworld.com/shop/yonex-nanoflare-800-pro-green/"
        },
        "max_lbs": {
          "value": 29,
          "unit": "lbs",
          "type": "official",
          "source": "https://probadmintonworld.com/shop/yonex-nanoflare-800-pro-green/"
        }
      }
    ],
    "colorways": [
      {
        "name": "Deep Green",
        "primary_hex": "#0F3D3E",
        "secondary_hex": "#181B20",
        "accent_hex": "#38BDF8",
        "finish": "matte",
        "color_band_positions": "Matte deep forest green (#0F3D3E) along 2-4 and 8-10 o'clock hoop and shaft, dark charcoal top/bottom with cyan/copper graphic accents",
        "hex_type": "estimated",
        "hex_method_and_error": "Sampled from official Yonex Deep Green product render; ±12 RGB error",
        "source": "https://www.yonex.com/products/nanoflare-800pro"
      }
    ],
    "reference_images": {
      "front_view_url": "https://www.yonex.com/products/nanoflare-800pro",
      "side_view_url": null,
      "note": "Official Yonex product page contains front studio image; no standalone side image"
    }
  },
  {
    "brand": "Yonex",
    "full_model_name": "Yonex Carbonex 8000 N",
    "model_code": "CAB8N",
    "release_year": {
      "value": 2021,
      "unit": "year",
      "type": "official",
      "source": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review"
    },
    "currently_sold": true,
    "currently_sold_source": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review",
    "manufacturer_url": "https://www.yonex.com/pages/our-history",
    "weight_classes": [
      {
        "class": "3U",
        "weight_g": {
          "value": 88.0,
          "unit": "g",
          "type": "official",
          "source": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review",
          "conflict_values": [
            {
              "value": 90.2,
              "unit": "g",
              "type": "measured",
              "source": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review"
            }
          ]
        }
      }
    ],
    "balance_point": {
      "value": 311,
      "unit": "mm",
      "type": "measured",
      "source": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review"
    },
    "shaft_stiffness": "Medium",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review"
    },
    "shaft_length": null,
    "shaft_diameter": null,
    "handle_length": null,
    "grip_sizes": ["G5"],
    "head_shape": "Conventional Oval (Box-Section)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": {
      "value": 72,
      "unit": "holes",
      "type": "official",
      "source": "https://contents.raku-uru.jp/01/23935/69/YonexBadmintonPatterns_1671613143976.pdf",
      "note": "Standard Carbonex 22M x 22C 72-hole oval pattern"
    },
    "string_pattern": {
      "mains": {
        "value": 22,
        "unit": "strings",
        "type": "official",
        "source": "https://contents.raku-uru.jp/01/23935/69/YonexBadmintonPatterns_1671613143976.pdf"
      },
      "crosses": {
        "value": 22,
        "unit": "strings",
        "type": "official",
        "source": "https://contents.raku-uru.jp/01/23935/69/YonexBadmintonPatterns_1671613143976.pdf"
      }
    },
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "3U",
        "min_lbs": {
          "value": 19,
          "unit": "lbs",
          "type": "official",
          "source": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review"
        },
        "max_lbs": {
          "value": 24,
          "unit": "lbs",
          "type": "official",
          "source": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review"
        }
      }
    ],
    "colorways": [
      {
        "name": "Black / Red",
        "primary_hex": "#1A1A1A",
        "secondary_hex": "#C81E1E",
        "accent_hex": "#FFFFFF",
        "finish": "glossy",
        "color_band_positions": "Glossy black hoop top and lower throat with crimson red (#C81E1E) bands at 3/9 o'clock and white pinstripes",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from CAB8N catalogue photos; ±15 RGB error",
        "source": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review"
      }
    ],
    "reference_images": {
      "front_view_url": "https://badmintonhouse.ca/blogs/news/yonex-carbonex-8000-n-review",
      "side_view_url": null,
      "note": "Review hosts Yonex press image of oval head front profile"
    }
  },
  {
    "brand": "Victor",
    "full_model_name": "Victor Auraspeed 100X",
    "model_code": "ARS-100X",
    "release_year": {
      "value": 2022,
      "unit": "year",
      "type": "official",
      "source": "https://jzonebadminton.com/products/victor-auraspeed-100x-b"
    },
    "currently_sold": true,
    "currently_sold_source": "https://th.victorsport.com/product/auraspeed-100x-ultra-c",
    "manufacturer_url": "https://th.victorsport.com/product/auraspeed-100x-ultra-c",
    "weight_classes": [
      {
        "class": "4U",
        "weight_g": {
          "value": 82.5,
          "unit": "g",
          "type": "official",
          "source": "https://jzonebadminton.com/products/victor-auraspeed-100x-b",
          "range_note": "80.0-84.9 g"
        }
      },
      {
        "class": "3U",
        "weight_g": {
          "value": 87.5,
          "unit": "g",
          "type": "official",
          "source": "https://th.victorsport.com/product/auraspeed-100x-ultra-c",
          "range_note": "85.0-89.9 g"
        }
      }
    ],
    "balance_point": {
      "value": 290,
      "unit": "mm",
      "type": "estimated",
      "source": "https://jzonebadminton.com/products/victor-auraspeed-100x-b",
      "note": "Listed qualitatively as Head Light / Even-Speed (approx. 288-292 mm)"
    },
    "shaft_stiffness": "Stiff",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://jzonebadminton.com/products/victor-auraspeed-100x-b"
    },
    "shaft_length": null,
    "shaft_diameter": {
      "value": 6.8,
      "unit": "mm",
      "type": "official",
      "source": "https://jzonebadminton.com/products/victor-auraspeed-100x-b",
      "conflict_values": [
        {
          "value": 5.8,
          "unit": "mm",
          "type": "official",
          "source": "https://th.victorsport.com/product/auraspeed-100x-ultra-c",
          "note": "2025 ARS-100X Ultra edition uses 5.8 mm shaft"
        }
      ]
    },
    "handle_length": null,
    "grip_sizes": ["G5"],
    "head_shape": "Isometric (Dynamic-Sword Aero Frame)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": {
      "value": 76,
      "unit": "holes",
      "type": "official",
      "source": "https://jzonebadminton.com/products/victor-auraspeed-100x-b"
    },
    "string_pattern": null,
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "4U",
        "min_lbs": null,
        "max_lbs": {
          "value": 28,
          "unit": "lbs",
          "type": "official",
          "source": "https://jzonebadminton.com/products/victor-auraspeed-100x-b"
        }
      },
      {
        "weight_class": "3U",
        "min_lbs": null,
        "max_lbs": {
          "value": 29,
          "unit": "lbs",
          "type": "official",
          "source": "https://th.victorsport.com/product/auraspeed-100x-ultra-c"
        }
      }
    ],
    "colorways": [
      {
        "name": "Deep Sea Blue / Black / Orange",
        "primary_hex": "#1B2A4A",
        "secondary_hex": "#141619",
        "accent_hex": "#F97316",
        "finish": "matte",
        "color_band_positions": "Matte navy blue (#1B2A4A) on upper hoop and shaft, matte black lower hoop with orange (#F97316) geometric slashes at 3/9 o'clock",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from official Victor ARS-100X product photos; ±15 RGB error",
        "source": "https://jzonebadminton.com/products/victor-auraspeed-100x-b"
      }
    ],
    "reference_images": {
      "front_view_url": "https://th.victorsport.com/product/auraspeed-100x-ultra-c",
      "side_view_url": null,
      "note": "Official Victor product page shows front view"
    }
  },
  {
    "brand": "Mizuno",
    "full_model_name": "Mizuno Fortius 11 Quick",
    "model_code": "73JTB11109",
    "release_year": {
      "value": 2022,
      "unit": "year",
      "type": "official",
      "source": "https://www.mizunobadminton-asia.com/product-page/fortius-11-quick"
    },
    "currently_sold": true,
    "currently_sold_source": "https://www.mizunobadminton-asia.com/product-page/fortius-11-quick",
    "manufacturer_url": "https://www.mizunobadminton-asia.com/product-page/fortius-11-quick",
    "weight_classes": [
      {
        "class": "4U",
        "weight_g": {
          "value": 83.0,
          "unit": "g",
          "type": "official",
          "source": "https://www.mizunobadminton-asia.com/product-page/fortius-11-quick"
        }
      }
    ],
    "balance_point": {
      "value": 295,
      "unit": "mm",
      "type": "measured",
      "source": "https://www.carousell.sg/sports-equipment/racket-ball-sports/mizuno-badminton-racket/q-5968/",
      "note": "Rated Head Heavy on Mizuno balance chart"
    },
    "shaft_stiffness": "Stiff",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://www.mizunobadminton-asia.com/product-page/fortius-11-quick"
    },
    "shaft_length": null,
    "shaft_diameter": {
      "value": 6.7,
      "unit": "mm",
      "type": "measured",
      "source": "https://probadmintonworld.com/shop/mizuno-fortius-11-power-73jtb11209-jp-ver-badminton-racket/",
      "range_note": "6.6-6.8 mm"
    },
    "handle_length": null,
    "grip_sizes": ["G6"],
    "head_shape": "Isometric (Aero Groove Frame)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": null,
    "string_pattern": null,
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "4U",
        "min_lbs": {
          "value": 22,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.mizunobadminton-asia.com/product-page/fortius-11-quick"
        },
        "max_lbs": {
          "value": 29,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.mizunobadminton-asia.com/product-page/fortius-11-quick"
        }
      }
    ],
    "colorways": [
      {
        "name": "Black / Red / Gold",
        "primary_hex": "#141414",
        "secondary_hex": "#DC2626",
        "accent_hex": "#D4AF37",
        "finish": "glossy",
        "color_band_positions": "Glossy black carbon frame with crimson red (#DC2626) and gold (#D4AF37) bands at 3/9 o'clock and T-joint",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from official Mizuno Asia product photos; ±15 RGB error",
        "source": "https://www.mizunobadminton-asia.com/product-page/fortius-11-quick"
      }
    ],
    "reference_images": {
      "front_view_url": "https://www.mizunobadminton-asia.com/product-page/fortius-11-quick",
      "side_view_url": null,
      "note": "Official Mizuno Asia product page shows front render"
    }
  },
  {
    "brand": "Babolat",
    "full_model_name": "Babolat X-Feel Essential",
    "model_code": "602437",
    "release_year": null,
    "currently_sold": true,
    "currently_sold_source": "https://www.babolat.com/us/news-articles-blog-badminton-racquet-choice/badminton-racquet-choice.html",
    "manufacturer_url": "https://www.babolat.com/us/news-articles-blog-badminton-racquet-choice/badminton-racquet-choice.html",
    "weight_classes": [
      {
        "class": "4U/3U",
        "weight_g": {
          "value": 84.0,
          "unit": "g",
          "type": "official",
          "source": "https://www.badmintoncentral.com/forums/index.php?threads/2016-babolat-x-feel-blast-ii-power-ii-essential-ii-lite-ii-reviews.165817/"
        }
      }
    ],
    "balance_point": {
      "value": 295,
      "unit": "mm",
      "type": "official",
      "source": "https://www.badmintoncentral.com/forums/index.php?threads/2016-babolat-x-feel-blast-ii-power-ii-essential-ii-lite-ii-reviews.165817/"
    },
    "shaft_stiffness": "Stiff (Medium-Stiff Metric Flex)",
    "shaft_stiffness_index": null,
    "total_length": {
      "value": 675,
      "unit": "mm",
      "type": "official",
      "source": "https://www.badmintoncentral.com/forums/index.php?threads/2016-babolat-x-feel-blast-ii-power-ii-essential-ii-lite-ii-reviews.165817/"
    },
    "shaft_length": null,
    "shaft_diameter": null,
    "handle_length": null,
    "grip_sizes": ["G5"],
    "head_shape": "Oval (XP Aero Tubing)",
    "head_outer_width": null,
    "head_outer_length": null,
    "stringbed_inner_width": null,
    "stringbed_inner_length": null,
    "widest_point_from_top": null,
    "frame_cross_section": {
      "top_12_oclock": { "width": null, "thickness": null },
      "side_3_9_oclock": { "width": null, "thickness": null },
      "bottom_6_oclock_t_joint": { "width": null, "thickness": null }
    },
    "grommet_count": null,
    "string_pattern": null,
    "string_spacing": {
      "center": null,
      "edge": null
    },
    "recommended_tension_by_weight": [
      {
        "weight_class": "4U/3U",
        "min_lbs": {
          "value": 22,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.badmintoncentral.com/forums/index.php?threads/2016-babolat-x-feel-blast-ii-power-ii-essential-ii-lite-ii-reviews.165817/",
          "note": "10-12 kg (22-26.5 lbs)"
        },
        "max_lbs": {
          "value": 26.5,
          "unit": "lbs",
          "type": "official",
          "source": "https://www.badmintoncentral.com/forums/index.php?threads/2016-babolat-x-feel-blast-ii-power-ii-essential-ii-lite-ii-reviews.165817/"
        }
      }
    ],
    "colorways": [
      {
        "name": "Blue / Black / Silver",
        "primary_hex": "#1D4ED8",
        "secondary_hex": "#111827",
        "accent_hex": "#D1D5DB",
        "finish": "glossy",
        "color_band_positions": "Royal blue (#1D4ED8) bands at 2/10 and 4/8 o'clock over black carbon base with silver Babolat double-line stripes",
        "hex_type": "estimated",
        "hex_method_and_error": "Estimated from Babolat X-Feel Essential product images; ±15 RGB error",
        "source": "https://www.babolat.com/us/news-articles-blog-badminton-racquet-choice/badminton-racquet-choice.html"
      }
    ],
    "reference_images": {
      "front_view_url": "https://www.babolat.com/us/news-articles-blog-badminton-racquet-choice/badminton-racquet-choice.html",
      "side_view_url": null,
      "note": "Babolat blog/product guide displays front view; side profile not hosted"
    }
  }
]
```

*(หมายเหตุค่าอ้างอิงขนาดพื้นที่หน้าเอ็นทั่วไปสำหรับใส่เป็น Default ในโค้ด Three.js: Standard Isometric มีพื้นที่เอ็นด้านใน ~**187 × 240 mm**, Compact Isometric ~**185 × 234 mm** ตามการวัดเปรียบเทียบของ [BadmintonHouse 2026](https://badmintonhouse.ca/blogs/news/isometric-vs-conventional-racket-head) และตามกฎ BWF พื้นที่เอ็นด้านในต้องไม่เกิน **220 × 280 mm** และขอบนอกไม่เกิน **230 mm** จาก [Chalmers FEA Study](https://publications.lib.chalmers.se/records/fulltext/250350/250350.pdf))*

---

### 3. ตารางของส่วนที่ 2 – 4 พร้อม URL

#### ส่วนที่ 2: การเปลี่ยนรูปของกรอบ (Frame Deformation)

**ตารางที่ 2.1: การเปลี่ยนแปลงมิติของหัวไม้เมื่อขึ้นเอ็นและแรงกระแทก**

| หัวข้อ / สภาวะการทดสอบ | การเปลี่ยนรูปแนวตั้ง (Length) | การเปลี่ยนรูปแนวนอน (Width) | ประเภทข้อมูล | แหล่งอ้างอิง (URL) |
| :--- | :--- | :--- | :--- | :--- |
| **ระหว่างดึงเอ็นตั้ง (Mains เสร็จ ยังไม่ดึง Crosses)** | หัวไม้หดสั้นลง (ประมาณ **-1 ถึง -3 mm** ขึ้นกับความตึงและจุดยึดแท่น) | ด้านข้าง (3 และ 9 นาฬิกา) บานกว้างออก (**+0.5 ถึง +5 mm**) | `measured` | [BadmintonCentral Experiment](https://www.badmintoncentral.com/forums/index.php?threads/experiment-how-do-you-want-to-deform-your-racket.188125/), [Talk Tennis Frame Warp](https://tt.tennis-warehouse.com/index.php?threads/is-it-true-cheaper-2-point-stringing-machines-can-warp-a-racket-head.309952/) |
| **ขึงเอ็นเสร็จแบบ Square (Mains = Crosses เช่น 28 × 28 lbs)** | ยาวคืนกลับใกล้เคียงเดิม (คลาดเคลื่อน **+0.1 ถึง +0.5 mm**) | ช่วงล่างกว้างออก **~+0.5 mm** ช่วงบนแคบลงเล็กน้อย (ทรงออกป้อมคล้ายไข่) | `measured` | [BadmintonCentral Experiment](https://www.badmintoncentral.com/forums/index.php?threads/experiment-how-do-you-want-to-deform-your-racket.188125/) |
| **ขึงเอ็นเสร็จแบบ Yonex (+10% Crosses, 5 เส้นบน +0%)** | รักษาความยาวได้ใกล้เคียงค่าตั้งต้นมากที่สุด (คลาดเคลื่อน **< 0.5 mm**) | ช่วงกลางบีบแคบลง **-1.5 mm** และช่วงบนบีบแคบลง **-1.8 mm** | `measured` | [BadmintonCentral Experiment](https://www.badmintoncentral.com/forums/index.php?threads/experiment-how-do-you-want-to-deform-your-racket.188125/) |
| **ขึงเอ็นเกินขีดจำกัดกรอบ (>32–34 lbs)** | เกิดการยุบตัวถาวร (Warping) และมีความเสี่ยงกรอบร้าว/ยุบที่จุดรับแรงตาไก่ | บีบเข้าด้านในอย่างถาวร (Plastic deformation / Frame collapse) | `measured` / `FEA` | [PMC10346262](https://pmc.ncbi.nlm.nih.gov/articles/PMC10346262/) |

**ตารางที่ 2.2: ผลของการตั้งความตึงเอ็นตั้ง (Mains) กับเอ็นนอน (Crosses) ไม่เท่ากัน และค่าที่ช่างขึงนิยมใช้**

| รูปแบบการตั้งความตึง (M vs C) | ค่าที่ช่างขึงนิยมใช้ | ผลต่อรูปทรงกรอบและหน้าเอ็น | ประเภทข้อมูล | แหล่งอ้างอิง (URL) |
| :--- | :--- | :--- | :--- | :--- |
| **Square (M = C)** | เช่น 26 × 26 lbs หรือ 28 × 28 lbs | แรงดึงตามยาว (22 เส้น) ชนะแรงดึงตามขวางเล็กน้อย ทำให้หลังเล่นไปสักพักหัวไม้มีแนวโน้มป้อมสั้นลง | `measured` | [BadmintonCentral Experiment](https://www.badmintoncentral.com/forums/index.php?threads/experiment-how-do-you-want-to-deform-your-racket.188125/) |
| **เพิ่มเอ็นนอนเล็กน้อย (+1 ถึง +2 lbs)** | เช่น Mains 26 lbs / Crosses 27–28 lbs (หรือ +0.6 kg) | ชดเชยแรงเสียดทานขณะสอดเอ็นนอนผ่านเอ็นตั้ง และต้านแรงบีบแนวตั้งของเอ็นตั้ง ทำให้คงรูปหัวไม้เดิมได้ดีโดยไม่บีบช่วงบนเกินไป | `measured` | [BadmintonCentral Experiment](https://www.badmintoncentral.com/forums/index.php?threads/experiment-how-do-you-want-to-deform-your-racket.188125/), [BadmintonCentral Main/Cross](https://www.badmintoncentral.com/forums/index.php?threads/tension-difference-in-main-cross.8822/) |
| **สูตรมาตรฐาน Yonex (+10% Crosses)** | Mains $T$, Crosses $1.10 T$ (ยกเว้น 5 เส้นบนสุดใช้ $1.00 T$) | หน้าเอ็นแน่นและดีดตัว (Repulsion) เร็วขึ้น แต่บีบความกว้างช่วงกลางและบนของหัวไม้เข้า **1.5–1.8 mm** | `official` / `measured` | [BadmintonCentral Experiment](https://www.badmintoncentral.com/forums/index.php?threads/experiment-how-do-you-want-to-deform-your-racket.188125/) |
| **Proportional Stringing (ปรับตามความยาวเส้น)** | ลดความตึงเส้นสั้นริมกรอบลง ~10% | กระจายความเค้น (von Mises stress) ให้สม่ำเสมอขึ้น ลดแรงบีบที่ขอบหัวไม้ส่วนบนและล่าง | `FEA` | [MDPI Proceedings 49(1) 106](https://www.mdpi.com/2504-3900/49/1/106) |

**ตารางที่ 2.3: ความแข็งของกรอบและหน้าเอ็น (Stiffness) และความตึงที่เหลือจริงหลังขึง**

| พารามิเตอร์ | ค่าเชิงตัวเลข | หน่วย | รายละเอียด / เงื่อนไข | ประเภทข้อมูล | แหล่งอ้างอิง (URL) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Out-of-plane Stringbed Stiffness (FEA ไม่เชิงเส้น)** | **10 – 20** (แปรผันตามตำแหน่ง $x$ บนหน้าไม้) | `N/mm` | ทดสอบที่ความตึงตั้งต้น $T = 106.76\text{ N}$ (~24 lbs) รับแรงกดตั้งฉาก 10–50 N | `FEA` | [ResearchGate 342205091](https://www.researchgate.net/publication/342205091_A_Study_on_the_Mechanical_Characteristics_of_String_Planes_of_Badminton_Racquets_by_Nonlinear_Finite_Element_Analysis) |
| **Stringbed Stiffness (Flexible Beam Model)** | **40 – 60** | `N/mm` (`kN/m`) | ช่วงความแข็งหน้าเอ็นที่ใช้จำลองความเร็วลูกตบในการวิเคราะห์คานยืดหยุ่น | `FEA` | [ResearchGate 227727446](https://www.researchgate.net/publication/227727446_Flexible_beam_analysis_of_the_effects_of_string_tension_and_frame_stiffness_on_racket_performance) |
| **In-plane Frame Stiffness (แนวตั้งและแนวนอน)** | `null` | `N/mm` | ไม่พบค่าทดสอบแยกแกน $X/Y$ ในหน่วย N/mm สำหรับไม้แบดมินตันในเอกสารสาธารณะ | `null` | — |
| **ความตึงที่เหลือจริงทันทีหลังปลดออกจากเครื่อง** | **ต่ำกว่าค่าตั้งเครื่อง ~1 – 2 lbs (~4 – 8%)** | `lbs` / `%` | เกิดจากการยุบตัวของปม (Knot setback) การคลายตัวของเอ็นนอนที่เสียดสีกับเอ็นตั้ง และการคืนรูปของเฟรม | `measured` | [BadmintonCentral Main/Cross](https://www.badmintoncentral.com/forums/index.php?threads/tension-difference-in-main-cross.8822/), [Reddit Tension Loss](https://www.reddit.com/r/badminton/comments/1tssigm/badminton_strings_lose_tension_is_up_to_3_lbs/) |
| **การตกของความตึงภายใน 24 ชั่วโมงแรก** | **ลดลง ~1 – 3 lbs (หรือ ~5 – 10%)** | `lbs` / `%` | วัดจากความถี่เสียง (Frequency) และค่า DT (เช่น Li-Ning No.1 ที่ 26 lbs ลดจาก 53–55 DT ในวันที่ 1 เหลือ 49–51 DT ในวันที่ 2 และ 45–48 DT ในวันที่ 3) | `measured` | [ERR Badminton Restring](https://errbadmintonrestring.my/badminton_strings/li-ning-no-1/), [Reddit Tension Loss](https://www.reddit.com/r/badminton/comments/1tssigm/badminton_strings_lose_tension_is_up_to_3_lbs/) |
| **การตกของความตึงในระยะ 1 – 4 สัปดาห์** | **รวม ~2 – 4 lbs** (หลัง 10–20 ชม. การเล่น) | `lbs` | ความชันการตกของความตึงจะเริ่มคงที่หลังผ่านช่วง Creep ระยะแรก ขึ้นกับความหนาเอ็นและอุณหภูมิ | `measured` | [Reddit How Fast Strings Lose Tension](https://www.reddit.com/r/badminton/comments/1dgw96g/how_fast_do_strings_lose_their_tension/) |

---

#### ส่วนที่ 3: Sweet Spot

**ตารางที่ 3.1: นิยามและตำแหน่งของ Sweet Spot ทั้ง 3 รูปแบบบนหน้าไม้แบดมินตัน**

| ประเภท Sweet Spot | นิยามทางกลศาสตร์ | ตำแหน่งบนหน้าไม้ (mm) | ความแตกต่างสำคัญ | ประเภทข้อมูล | แหล่งอ้างอิง (URL) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Vibration Node (จุดบัพการสั่นสะเทือน)** | จุดที่แอมพลิจูดของโหมดการสั่นพื้นฐาน (1st bending mode) เป็นศูนย์ ทำให้มือไม่รู้สึกสะท้าน (Vibrotactile sensation ต่ำสุด) | อยู่ใกล้กึ่งกลางหน้าไม้ (~**150 mm** จากยอดหัวไม้ โดยโหมดพื้นฐานมีความยาวคลื่น ~0.8 m และจุดบัพอยู่ห่างจากปลายไม้ ~15 cm) | ลดอาการสั่นสะท้านที่มือได้มากที่สุด แต่ไม่ใช่จุดที่ส่งถ่ายพลังงานความเร็วลูกได้สูงสุดเสมอไป | `measured` / `FEA` | [Kwan 2010](https://www.worldbadminton.com/reference/documents/Kwan_2010_Designing_Racket.pdf), [Chalmers FEA](https://publications.lib.chalmers.se/records/fulltext/250350/250350.pdf), [Cross 1998](https://www.researchgate.net/publication/227676970_The_sweet_spots_of_a_tennis_racquet) |
| **2. Center of Percussion (COP)** | จุดกระทบที่แรงกระทำเชิงเส้น (Linear recoil) และแรงบิดหมุน (Rotational kick) หักล้างกันพอดี ทำให้แรงปฏิกิริยาที่ข้อมือเป็นศูนย์ ($l_{\text{COP}} = I / (M \cdot a)$) | อยู่ใกล้ศูนย์กลางหน้าไม้ (ค่อนไปทางกึ่งกลางหรือสูงกว่าเล็กน้อย ขึ้นกับจุดหมุนของมือและค่า MoI ซึ่งไม้แบดทั่วไปอยู่ที่ **90–97 kg·cm²**) | เป็นจุดที่ไม้ไม่กระชากหรือสะบัดข้อมือ แต่ในไม้ที่มีความยืดหยุ่นสูง COP แบบวัตถุแข็งเกร็ง (Rigid body) จะคลาดเคลื่อนจากจุดไร้แรงกระแทกจริง | `measured` / `FEA` | [Kwan 2010](https://www.worldbadminton.com/reference/documents/Kwan_2010_Designing_Racket.pdf), [MDPI 2504-477x/10/1/37](https://www.mdpi.com/2504-477x/10/1/37), [PMC10462755](https://pmc.ncbi.nlm.nih.gov/articles/PMC10462755/) |
| **3. Max ACOR / Power Region (จุดสัมประสิทธิ์การกระดอนสูงสุด)** | จุดที่อัตราส่วนความเร็วลูกสะท้อนต่อความเร็วสัมพัทธ์ก่อนปะทะสูงสุด (เกิดสมดุลระหว่างความเร็วเชิงเส้นของหัวไม้ $\omega r$ กับมวลประสิทธิผล $M_{\text{eff}}$) | ค่อนไปทางโคนหน้าไม้ (Proximal) **ต่ำกว่าจุดกึ่งกลางหน้าไม้ลงมา ~20.5 mm** และเยื้องเข้าด้านใน (Medial) **~7.3 mm** จากแนวแกนกลาง (ผลวิจัยลูกตบนักกีฬาทีมชาติ 2,386 ลูก) | ให้ความเร็วลูกหลังปะทะสูงที่สุด (Maximum power) แม้จะอยู่ต่ำกว่าจุด Vibration Node และจุดกึ่งกลางเรขาคณิต | `measured` | [Towler 2022 (Loughborough PhD)](https://repository.lboro.ac.uk/ndownloader/files/34939320/1), [ResearchGate 342919196](https://www.researchgate.net/publication/342919196_Effect_of_racket-shuttlecock_impact_location_on_shot_outcome_for_badminton_smashes_by_elite_players) |

**ตารางที่ 3.2: ผลของการเพิ่มความตึงเอ็น ทรงหัวไม้ และลายเอ็น ต่อ Sweet Spot**

| ปัจจัยที่เปลี่ยนแปลง | ผลต่อตำแหน่ง ขนาด และค่า COR ของ Sweet Spot | แหล่งข้อมูล (แบดมินตัน / เทนนิส) | ประเภทข้อมูล | แหล่งอ้างอิง (URL) |
| :--- | :--- | :--- | :--- | :--- |
| **การเพิ่มความตึงเอ็น (เช่น 20 → 34 lbs)** | **ความเร็วลูกและ COR:** งานทดลองไม้แบดมินตันจริงพบว่าความตึงต่ำ (180 N ≈ 20 lbs) ให้ความเร็วลูกเด้งสูงกว่าความตึงสูง (280 N ≈ 31.5 lbs) (**108.1 vs 105.3 km/h**) เพราะหน้าเอ็นยุบตัวและคืนพลังงานได้มากกว่า (Trampoline effect) ส่วนความตึงสูง (34 lbs) ลดการยุบตัว ทำให้ **พื้นที่ Sweet Spot แคบลง** แต่เพิ่มความแม่นยำ *(หมายเหตุ: แบบจำลอง FEA ที่ยึดกรอบแข็งตายตัวบางชิ้นให้ค่า COR เพิ่มตามความตึงเพราะตัดการสูญเสียพลังงานในเฟรมออก)* | แบดมินตัน (งานทดลองจริง + FEA) | `measured` / `FEA` | [PMC10346262](https://pmc.ncbi.nlm.nih.gov/articles/PMC10346262/), [ResearchGate 227727446](https://www.researchgate.net/publication/227727446_Flexible_beam_analysis_of_the_effects_of_string_tension_and_frame_stiffness_on_racket_performance), [ResearchGate 272634730](https://www.researchgate.net/publication/272634730_Finite-Element_Study_on_Effect_of_String_Tension_toward_Coefficient_of_Restitution_of_a_Badminton_Racket_String-Bed) |
| **ทรงหัว Isometric vs Oval** | ทรง **Isometric** ปรับความยาวเอ็นตั้งและเอ็นนอนให้ใกล้เคียงกันมากขึ้น ทำให้พื้นที่ Sweet Spot ขยายกว้างขึ้นไปทางมุมบน (10 และ 2 นาฬิกา) และมีค่า Polar MoI สูงขึ้น ต้านการบิดตัวเมื่อตีไม่ตรงกลางได้ดี ส่วนทรง **Oval** มีจุดกระทบที่แน่นกระจุกตัวตรงกลาง (Central pocket) แต่นอกจุดศูนย์กลางความเร็วลูกตกฮวบ | แบดมินตัน | `official` / `measured` | [BadmintonHouse 2026](https://badmintonhouse.ca/blogs/news/isometric-vs-conventional-racket-head), [ResearchGate 342919196](https://www.researchgate.net/publication/342919196_Effect_of_racket-shuttlecock_impact_location_on_shot_outcome_for_badminton_smashes_by_elite_players) |
| **ลายเอ็น (76 รู vs 72 รู / ช่องไฟถี่ vs ห่าง)** | ลายเอ็นที่ถี่ขึ้น (เช่น 22 × 22 / 76 รู แยกเดี่ยว) เพิ่มความแข็งแนวตั้งฉากของหน้าเอ็น (Transverse stiffness) ช่วยคุมทิศทางและลดการเสียดสีขาดของเอ็น ส่วนลายเอ็นที่ห่างขึ้น (Open pattern) ทำให้เอ็นยืดตัวได้มากขึ้น เพิ่มการดีดกลับ (Repulsion) แต่เอ็นขยับเสียดสีและขาดง่ายกว่า | แบดมินตัน + เทนนิส (กลศาสตร์หน้าเอ็น) | `FEA` / `measured` | [PMC10346262](https://pmc.ncbi.nlm.nih.gov/articles/PMC10346262/), [MDPI 2504-477x/10/1/37](https://www.mdpi.com/2504-477x/10/1/37) |

**ตารางที่ 3.3: การแยกแยะระหว่าง ผลวิจัยทางวิทยาศาสตร์ vs คำโฆษณา vs ความเชื่อของผู้เล่น**

| ประเด็น | ผลวิจัยทางวิทยาศาสตร์ (Verified Research) | คำโฆษณาของผู้ผลิต (Marketing Claims) | ความเชื่อของผู้เล่น (Player Beliefs / Myths) | แหล่งอ้างอิง (URL) |
| :--- | :--- | :--- | :--- | :--- |
| **ความตึงสูง = ตบแรงขึ้น** | **ไม่จริงสำหรับคนทั่วไป:** ความตึงสูงลดการยุบตัวของเอ็นและลดความเร็วลูกสะท้อน (COR ต่ำลง) จะตบแรงขึ้นได้ก็ต่อเมื่อผู้เล่นมีแรงเหวี่ยงสูงพอที่จะทำให้ลูกขนไก่ยุบตัวแทนเอ็นได้ | "รองรับความตึงสูงสุด 30–35 lbs เพื่อพลังตบสูงสุด" | "ขึ้นเอ็น 28–30 lbs แล้วจะตบแรงเหมือนนักกีฬาทีมชาติ" | [ResearchGate 227727446](https://www.researchgate.net/publication/227727446_Flexible_beam_analysis_of_the_effects_of_string_tension_and_frame_stiffness_on_racket_performance), [PMC10346262](https://pmc.ncbi.nlm.nih.gov/articles/PMC10346262/) |
| **ขนาดพื้นที่ Sweet Spot** | Sweet Spot ไม่ใช่พื้นที่ตายตัวที่มีเส้นขอบชัดเจน แต่เป็น **Contour ของค่า ACOR และความเร่งการสั่น** ที่ค่อย ๆ ลดลงจากจุดศูนย์กลาง | "เทคโนโลยี Isometric เพิ่มพื้นที่ Sweet Spot ขึ้น 7%" (Yonex) | "ไม้หัว Isometric ตีตรงไหนของหน้าไม้ก็แรงเท่ากันหมด" | [Yonex Nanoflare 800 Pro](https://www.yonex.com/products/nanoflare-800pro), [ResearchGate 342919196](https://www.researchgate.net/publication/342919196_Effect_of_racket-shuttlecock_impact_location_on_shot_outcome_for_badminton_smashes_by_elite_players) |
| **ตำแหน่ง Sweet Spot เดียว** | มีจุดเหมาะสมทางฟิสิกส์ **3 จุดแยกกัน** (Node, COP, Max ACOR) โดยจุดที่ตีแรงสุดอยู่ต่ำกว่าจุดกึ่งกลางหน้าไม้ ~20.5 mm | มักวาดวงกลม Sweet Spot ไว้ตรงกึ่งกลางหน้าไม้เพียงจุดเดียว | เชื่อว่าจุดกลางหน้าไม้คือจุดที่ตบแรงที่สุดและไม่สั่นที่สุดพร้อมกัน | [Kwan 2010](https://www.worldbadminton.com/reference/documents/Kwan_2010_Designing_Racket.pdf), [Towler 2022](https://repository.lboro.ac.uk/ndownloader/files/34939320/1) |

---

#### ส่วนที่ 4: เอ็นและแบบจำลองการยุบตัว (Strings & Real-Time Deflection Model)

**ตารางที่ 4.1: สเปกเอ็นแบดมินตันยอดนิยม 5 รุ่น**

| รุ่นเอ็น | เส้นผ่านศูนย์กลาง (mm) | วัสดุแกนกลาง (Core) | วัสดุเปลือกนอก (Outer / Coating) | ค่า Stiffness / Elasticity | ประเภทข้อมูล | แหล่งอ้างอิง (URL) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Yonex BG65** | **0.70 mm** | High Polymer Nylon Multifilament | Special Braided High Polymer Nylon | Stiffness ต่ำกว่าเอ็นเส้นเล็ก (นุ่ม/ซับแรงดี); งานวิจัยระบุเอ็น 0.70 mm มีค่า Elasticity ต่ำกว่า 0.62 mm (0.447 vs 0.529) | `official` / `measured` | [Pro Racquet Yonex Comparison](https://proracquet.com.au/blogs/string-comparison/yonex-badminton-strings-comparison), [BadmintonOutlet](https://badmintonoutlet.in/shuttlerstalk/post/bg65-or-bg65-titanium-guide-what-to-buy), [PMC10346262](https://pmc.ncbi.nlm.nih.gov/articles/PMC10346262/) |
| **Yonex BG80** | **0.68 mm** | High Polymer Nylon Multifilament + **Vectran** | Special Braided Oval-Shaped High Polymer Nylon | **High Stiffness (แข็ง/ดีดตรง)** จากเส้นใย Vectran; คงความตึงได้ดีกว่าเอ็นไนลอนล้วน | `official` | [Pro Racquet Yonex Comparison](https://proracquet.com.au/blogs/string-comparison/yonex-badminton-strings-comparison) |
| **Yonex Exbolt 63** | **0.63 mm** | High-Intensity Nylon Multifilament | Special Braided **Forged Fiber** | **High Repulsion / Quick Elastic Recovery** (ดีดตัวไวมากจากเส้นใย Forged Fiber ขนาด 0.63 mm) | `official` | [Yonex Official Exbolt 63](https://www.yonex.com/products/exbolt-63-set) |
| **Yonex Aerobite** | **0.67 mm** (Mains) / **0.61 mm** (Crosses) | High-Intensity Nylon Multifilament | Braided Nylon + **Polyurethane (PU) Coating** (Mains) | Hybrid Stiffness (เอ็นตั้งหนากว่าและเคลือบ PU เพิ่มแรงเสียดทานลูก ส่วนเอ็นนอนบาง 0.61 mm เพิ่มแรงดีด) | `official` | [Pro Racquet Yonex Comparison](https://proracquet.com.au/blogs/string-comparison/yonex-badminton-strings-comparison) |
| **Li-Ning No. 1** | **0.65 mm** | Heat-Resistant High-Intensity Nylon Multifilament | Heat-Resistant High-Intensity Nylon | Repulsion Rating **10/10** (ค่า DT วัดจริงที่ 26 lbs: วันแรก 53–55 DT, วันที่ 2 เหลือ 49–51 DT) | `official` / `measured` | [ERR Badminton Restring No.1](https://errbadmintonrestring.my/lining-no-1-badminton-restring/), [ERR Short Review](https://errbadmintonrestring.my/badminton_strings/li-ning-no-1/) |

**ตารางที่ 4.2: ระยะที่หน้าเอ็นยุบตัว ($w_{\max}$) เมื่อรับแรงกระแทกลูกขนไก่ ที่ความตึงต่าง ๆ**

*หมายเหตุ:* แรงกระแทกของลูกขนไก่บนหน้าไม้แบดมินตันอยู่ในช่วง **5 – 50 N** ([ResearchGate 272634730](https://www.researchgate.net/publication/272634730_Finite-Element_Study_on_Effect_of_String_Tension_toward_Coefficient_of_Restitution_of_a_Badminton_Racket_String-Bed)) โดยค่าอ้างอิงที่ 22–24 lbs มาจากผลวัด/FEA ส่วนค่าที่ 20, 28, 32 lbs คำนวณด้วยแบบจำลองไม่เชิงเส้น $F = k_1(T)w + k_3 w^3$ เทียบเคียงจากฐานข้อมูลดังกล่าว

| ความตึงเอ็น (lbs) | แรงตึงต่อเส้น $T$ (N) | ระยะยุบตัวเมื่อรับแรงเบา $F = 20\text{ N}$ (mm) | ระยะยุบตัวเมื่อรับแรงตบ $F = 45\text{ N}$ (mm) | ประเภทข้อมูล | แหล่งอ้างอิง (URL) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **20 lbs** | 88.96 N | **~2.2 mm** | **~4.7 mm** | `estimated` | คำนวณจากโมเดลไม่เชิงเส้นอ้างอิง [ResearchGate 342205091](https://www.researchgate.net/publication/342205091_A_Study_on_the_Mechanical_Characteristics_of_String_Planes_of_Badminton_Racquets_by_Nonlinear_Finite_Element_Analysis) |
| **22 – 24 lbs** | 97.86 – 106.76 N | **~1.8 – 2.0 mm** | **4.2 mm** (ที่ 22 lbs) / **~4.0 mm** (ที่ 24 lbs, $k \approx 11.2\text{ N/mm}$) | `measured` / `FEA` | [RacketSportswear Test](https://www.racketsportswear.com/padel/oem-padel-racket-control-and-power-company.html), [ResearchGate 342205091](https://www.researchgate.net/publication/342205091_A_Study_on_the_Mechanical_Characteristics_of_String_Planes_of_Badminton_Racquets_by_Nonlinear_Finite_Element_Analysis) |
| **28 lbs** | 124.55 N | **~1.5 mm** | **~3.4 mm** | `estimated` | คำนวณจากโมเดลไม่เชิงเส้นอ้างอิง [ResearchGate 342205091](https://www.researchgate.net/publication/342205091_A_Study_on_the_Mechanical_Characteristics_of_String_Planes_of_Badminton_Racquets_by_Nonlinear_Finite_Element_Analysis) |
| **32 lbs** | 142.34 N | **~1.3 mm** | **~2.9 mm** | `estimated` | คำนวณจากโมเดลไม่เชิงเส้นอ้างอิง [ResearchGate 342205091](https://www.researchgate.net/publication/342205091_A_Study_on_the_Mechanical_Characteristics_of_String_Planes_of_Badminton_Racquets_by_Nonlinear_Finite_Element_Analysis) |

#### สูตรและแบบจำลองอย่างง่ายสำหรับคำนวณการยุบตัวของหน้าเอ็นแบบ Real-Time (Three.js)

ในการเรนเดอร์แบบ Real-Time บนหน้าเว็บ (60+ FPS) ไม่จำเป็นต้องรัน Finite Element เต็มรูปแบบ สามารถใช้ **แบบจำลองเมมเบรน/เส้นเอ็นไขว้ไม่เชิงเส้น (Coupled Nonlinear Stringbed Model)** ที่พิสูจน์แล้วในงานวิจัยกลศาสตร์ไม้แร็กเกต ([TWU String Stiffness](https://twu.tennis-warehouse.com/learning_center/spinandstiffness.php), [ResearchGate 342205091](https://www.researchgate.net/publication/342205091_A_Study_on_the_Mechanical_Characteristics_of_String_Planes_of_Badminton_Racquets_by_Nonlinear_Finite_Element_Analysis)):

1. **ความสัมพันธ์ระหว่างแรงกระแทก $F$ กับระยะยุบตัวสูงสุด $w_0$ ณ จุดกระทบ $(x_0, y_0)$:**
   $$F(w_0) = k_1(T, x_0, y_0)\,w_0 + k_3(E, A, x_0, y_0)\,w_0^3$$
   - **พจน์เชิงเส้น $k_1$ (แรงต้านจากความตึงเอ็นตั้งต้น):**
     $$k_1(T, x_0, y_0) = 2 N_m T_m \left(\frac{1}{y_0} + \frac{1}{L_y - y_0}\right) + 2 N_c T_c \left(\frac{1}{x_0} + \frac{1}{L_x - x_0}\right)$$
   - **พจน์กำลังสาม $k_3$ (แรงต้านจากการยืดตัวของเนื้อวัสดุเอ็นเมื่อยุบลึก):**
     $$k_3(E, A, x_0, y_0) \approx E A \left[ N_m \left(\frac{1}{y_0^3} + \frac{1}{(L_y - y_0)^3}\right) + N_c \left(\frac{1}{x_0^3} + \frac{1}{(L_x - x_0)^3}\right) \right]$$

2. **การกระจายตัวของการยุบตัว $w(x, y)$ บนจุด Vertex ใด ๆ ของหน้าเอ็น (สำหรับ Vertex Shader):**
   $$w(x, y) = w_0 \cdot \exp\left(-\frac{(x - x_0)^2}{2\sigma_x^2} - \frac{(y - y_0)^2}{2\sigma_y^2}\right) \cdot \cos\left(\frac{\pi (x - L_x/2)}{L_x}\right) \cos\left(\frac{\pi (y - L_y/2)}{L_y}\right)$$

3. **ความหมายของตัวแปรและหน่วย (SI Units):**
   - $T_m, T_c$: แรงดึงของเอ็นตั้งและเอ็นนอนในหน่วยนิวตัน ($\text{N}$), แปลงจากปอนด์ด้วย $T(\text{N}) = T(\text{lbs}) \times 4.44822$
   - $L_x, L_y$: ความกว้างและความยาวพื้นที่หน้าเอ็นด้านใน ($\text{mm}$ เช่น $187\text{ mm}$ และ $240\text{ mm}$)
   - $(x_0, y_0)$: พิกัดจุดที่ลูกขนไก่กระทบ วัดจากขอบซ้ายและขอบล่างของหน้าเอ็น ($\text{mm}$)
   - $N_m, N_c$: จำนวนเส้นเอ็นตั้งและเอ็นนอนที่รับหน้าสัมผัสหัวลูกขนไก่โดยตรง (ปกติ $N_m \approx 3\text{–}4$, $N_c \approx 3\text{–}4$ เส้น)
   - $E$: ยังส์มอดุลัส (Young's Modulus) ของวัสดุเอ็น ($\text{N/mm}^2$ หรือ $\text{MPa}$, ไนลอนมัลติฟิลาเมนต์ทั่วไปอยู่ที่ $\sim 2,000\text{–}4,500\text{ MPa}$)
   - $A$: พื้นที่หน้าตัดเส้นเอ็น $A = \pi (d/2)^2$ ($\text{mm}^2$, โดย $d$ คือเส้นผ่านศูนย์กลางเอ็น เช่น $0.65\text{ mm}$)
   - $w_0$: ระยะยุบตัวสูงสุดแนวแกน $Z$ ($\text{mm}$) แก้สมการกำลังสามด้วยวิธี Newton-Raphson เพียง 3–4 รอบต่อเฟรม

---

### 4. รายการข้อมูลที่หาไม่เจอหรือไม่น่าเชื่อถือ

1. **ความกว้างและความหนาของหน้าตัดกรอบ (Frame Cross-section Width & Thickness) ที่ตำแหน่ง 12, 3/9 และ 6 นาฬิกา:** ผู้ผลิตทั้ง 6 แบรนด์ไม่เปิดเผยตัวเลขหน้าตัดเป็นมิลลิเมตรในเอกสารสาธารณะ และไม่มีฐานข้อมูลวัดเวอร์เนียร์แยกตำแหน่งครบทั้ง 12 รุ่น จึงระบุเป็น `null` ทั้งหมด (สำหรับโมเดล 3D แนะนำให้กำหนดค่ามาตรฐานเฟรมแบดมินตัน ~9.5–11.0 mm และให้ผู้ใช้ปรับสเกลได้)
2. **ขนาดหัวไม้ภายนอกและพื้นที่เอ็นด้านใน (Outer & Inner Head Dimensions) และจุดกว้างสุดจากยอดหัวไม้แยกรายรุ่น:** มีเพียงค่ากลุ่มตัวแทนจาก [BadmintonHouse 2026](https://badmintonhouse.ca/blogs/news/isometric-vs-conventional-racket-head) (Standard Isometric ~187 × 240 mm, Compact Isometric ~185 × 234 mm) และค่าสูงสุดตามกฎ BWF (230 mm และ 220 × 280 mm) แต่ไม่มีค่าสเปกเฉพาะเจาะจงแยกรายรุ่นทั้ง 12 รุ่น จึงใส่ `null` ใน JSON รายรุ่น
3. **ความยาวก้าน (Shaft Length) และความยาวด้ามจับ (Handle Length) แยกรายรุ่น:** พบค่าวัดจริงเฉพาะ Li-Ning Halbertec 8000 (ด้าม 215 mm) และ Halbertec 7000 (ก้าน 212 mm, ด้าม 215 mm) ส่วนรุ่นอื่นผู้ผลิตระบุเฉพาะความยาวรวม 675 mm
4. **ความแข็งของกรอบแยกแกนตั้งและแกนนอน (In-plane Vertical & Horizontal Frame Stiffness ในหน่วย N/mm):** งานวิจัยแบดมินตันส่วนใหญ่รายงานค่า Bending Stiffness ของก้านหรือ Out-of-plane Stiffness ของหน้าเอ็น (10–20 N/mm) แต่ไม่มีตารางทดสอบบีบกรอบหัวไม้แยกแกน $X$ และ $Y$ ในหน่วย N/mm
5. **ความสับสนของชื่อรุ่น Venson HC 890 vs HC 890-II:** เว็บไซต์ทางการของ VS Sports Thailand ลงรายการในชื่อ `HC 890` (6U, Balance 312±3 mm, 22–28 lbs) ขณะที่ตัวแทนจำหน่ายในไทยบางแห่งระบุชื่อ `VENSON VS HC 890 II` ด้วยสเปกเดียวกัน จึงรวมข้อมูลทั้งสองไว้ใน Object เดียวกัน
6. **ข้อมูลที่คลาดเคลื่อน/ขัดแย้งในแหล่งรีวิว:**
   - บทความรีวิว Halbertec 8000 ของ ERR Badminton Restring ระบุลายเอ็นเป็น `18 x 20` (ซึ่งเป็นลายเอ็นของไม้เทนนิส ไม่ใช่ไม้แบดมินตัน 76 รูที่เป็น 22 × 21 หรือ 22 × 22) จึงตัดค่า `18 x 20` ออกและใส่ `null` ในช่อง `string_pattern` ของรุ่นดังกล่าว
   - รายการขาย ALP Cyberpunk บนแพลตฟอร์มอีคอมเมิร์ซบางร้านระบุรองรับความตึง `20–30 lbs` แต่บนตัวไม้และหน้าเว็บทางการ `alp-sport.com` ระบุ `22–28 lbs` จึงแสดงทั้งสองค่าใน `conflict_values`
   - งานวิจัย FEA ที่จำลองเฉพาะผืนเอ็นโดยยึดขอบเฟรมแข็งตายตัว ([ResearchGate 272634730](https://www.researchgate.net/publication/272634730_Finite-Element_Study_on_Effect_of_String_Tension_toward_Coefficient_of_Restitution_of_a_Badminton_Racket_String-Bed)) สรุปว่าความตึงสูงเพิ่มค่า COR ซึ่งขัดแย้งกับการทดลองยิงลูกขนไก่ใส่ไม้จริง ([PMC10346262](https://pmc.ncbi.nlm.nih.gov/articles/PMC10346262/), [ResearchGate 227727446](https://www.researchgate.net/publication/227727446_Flexible_beam_analysis_of_the_effects_of_string_tension_and_frame_stiffness_on_racket_performance)) ที่พบว่าความตึงต่ำให้ความเร็วลูกสะท้อนสูงกว่า จึงแสดงข้อแตกต่างของสมมติฐานทั้งสองแบบไว้ในตารางส่วนที่ 3 อย่างชัดเจน