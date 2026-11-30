# TOEIC All-in-One (เว็บแอป / PWA) v1.3.0

เปิดใช้: https://bantita12345lol.github.io/toeic/

ระบบเรียนและฝึกสอบ TOEIC ส่วนตัว แปลงจาก Claude Artifact ให้เป็นเว็บแอปที่ใช้ได้เองโดยไม่ต้องเปิด Claude
ติดตั้งลงหน้าจอหลักของ iPhone / Android / คอมพิวเตอร์ได้ ใช้งานหลักแบบออฟไลน์ได้ ข้อมูลเก็บในเครื่อง ซิงก์ข้ามเครื่องผ่าน Supabase ของคุณเอง (ไม่บังคับ) และสำรองเป็นไฟล์ JSON

## ใช้อะไรได้บ้าง
| ทำงานออฟไลน์ในแอป | ต้องใช้ Claude (ทำใน Artifact แล้ว Import มา) |
|---|---|
| Dashboard คะแนน ความแม่นยำ จุดอ่อน streak นับถอยหลังวันสอบ | สร้างข้อสอบรายวัน / Mock ชุดใหม่ด้วย AI |
| ทำข้อสอบ (Practice / Timed / Mock) จากชุดที่มีอยู่, ชุดสำรองในตัว 49 ข้อ, ทำซ้ำชุดเก่า | คำอธิบาย 12 ขั้นแบบละเอียดที่ยังไม่เคยสร้าง |
| เฉลย คะแนน Mistake Bank (8 สาเหตุ) Flashcards + Spaced Repetition | บทเรียน AI หัวข้อใหม่ |
| บทเรียน IPA / Grammar / Reading / Listening ในตัว, Roadmap, Search |
| Oxford 3000 (A1–B2, คำแปลไทย IPA เรียนคำใหม่ทุกวัน แบบทดสอบ ทบทวน Spaced Repetition) และ TOEIC Part 1–7 Guide | | เสียง Claude (ในแอปใช้เสียงสังเคราะห์ของเครื่องแทน) |
| Learning Loop: กล่องปิดท้ายบท (Recall · Explain · Apply · Reflect) ทุกบทเรียนและหน้าผลสอบ, ทบทวนบทเรียนตามรอบ 1-3-7-14-30-60 วัน, หน้าแนะนำวิธีเรียนให้ติดตัว | | |
| Master Curriculum 0–900+: แผนที่หลักสูตรทั้งหมด 12 หมวด 356 หัวข้อ เรียงระดับ Absolute Beginner → Advanced ติ๊กหัวข้อที่เรียนแล้ว และดูแบบ Tree ข้อความ | | |
| Backup / Import / Merge / Replace / CSV / ตรวจความสมบูรณ์ | |

**ไม่มี AI ในแอป และไม่เก็บ API Key ใด ๆ** ถ้าในอนาคตจะต่อ AI ต้องทำผ่าน Backend ของตัวเอง (เช่น Cloudflare Worker ที่เก็บ Key ไว้ฝั่งเซิร์ฟเวอร์) ห้ามใส่ Key ลงในไฟล์ฝั่งหน้าเว็บ

## โครงสร้างไฟล์ (Deploy ได้ทันที ไม่ต้อง Build)
```
toeic-pwa/
├── index.html            จุดเริ่มของแอป
├── manifest.json         ชื่อแอป ไอคอน สี โหมด standalone
├── service-worker.js     เก็บไฟล์แอปไว้ใช้ออฟไลน์ + ระบบอัปเดต
├── offline.html          หน้าสำรองเมื่อออฟไลน์และยังไม่เคยเปิดแอป
├── css/style.css         หน้าตาทั้งหมด (รวมแถบเมนูล่างสำหรับมือถือ)
├── js/
│   ├── config.js         ค่า Supabase (Project URL + Publishable/anon key) ว่างไว้ = ไม่ซิงก์
│   ├── sync.js           เข้าสู่ระบบ + ซิงก์อัตโนมัติ (คิวออฟไลน์, รวมข้อมูล, การแก้ล่าสุดชนะ)
│   ├── sync-ui.js        ส่วนบัญชีและซิงก์ในหน้า Settings
│   ├── core.js           ที่เก็บข้อมูล (IndexedDB → localStorage), สถานะบันทึก, เสียง, เมนู
│   ├── cards.js          แสดงการ์ดบทเรียน
│   ├── test.js           ข้อสอบ เวลา คะแนน แผนวันถัดไป
│   ├── pages.js          หน้า Dashboard / บทเรียน / Vocabulary / Mistake Bank / History / Roadmap
│   ├── backup.js         Export / Import / Merge / Replace / ตรวจข้อมูล / กู้คืน
│   ├── ai.js             ส่วน AI ของเวอร์ชัน Claude (ปิดอยู่เองนอก Claude)
│   ├── extra.js          Search, Settings, Help, เมนูมือถือ, Export เฉพาะหมวด / CSV
│   ├── oxford.js         Oxford 3000 (เรียนคำใหม่ แบบทดสอบ ทบทวน) และหน้า TOEIC Part 1–7 Guide
│   ├── curriculum.js     Master Curriculum 0–900+ (แผนที่หัวข้อทั้งหมด เก็บการติ๊กใน profile.cur)
│   ├── loop.js           Learning Loop: สรุปท้ายบท ทบทวนตามรอบ และหน้าวิธีเรียน (เก็บใน profile.reflect)
│   └── script.js         ลงทะเบียน Service Worker, แจ้งเวอร์ชันใหม่, ปุ่มติดตั้ง, สถานะออนไลน์
├── assets/data/*.json    เนื้อหาบทเรียนในตัว (ไม่มีข้อมูลส่วนตัว)
├── icons/                ไอคอน 192, 512, maskable, apple-touch, favicon
├── supabase/setup.sql    คำสั่งสร้างตาราง + Row Level Security (รันครั้งเดียวใน Supabase)
├── docs/                 คู่มือ (ไม่ถูกเก็บในแคชแอป)
├── .nojekyll             ให้ GitHub Pages ส่งไฟล์ตรง ๆ
└── .gitignore            กันไม่ให้เผลอ commit ไฟล์สำรองข้อมูลส่วนตัว
```
ทุกลิงก์เป็น relative path จึงวางใน subfolder เช่น `https://ชื่อ.github.io/toeic/` ได้

## ข้อมูลผู้ใช้
- เก็บใน **IndexedDB** (`toeic-all-in-one`) ของเบราว์เซอร์ ถ้าใช้ไม่ได้จะใช้ localStorage การตั้งค่าเล็ก ๆ อยู่ใน localStorage (`toeic1-settings`, `toeic1-theme`)
- บันทึกอัตโนมัติ แสดง Saving… / Saved / Save failed / Last saved โดย Saved ขึ้นหลังเขียนสำเร็จจริงเท่านั้น
- ถ้าตั้งค่า Supabase และเข้าสู่ระบบ: ซิงก์ข้ามอุปกรณ์อัตโนมัติ ([docs/Supabase_Setup.md](docs/Supabase_Setup.md)) · ถ้าไม่ตั้งค่า: ข้อมูลอยู่เครื่องเดียว ย้ายด้วย Export → Import (Merge) ดู [docs/Data_Migration.md](docs/Data_Migration.md)
- Service Worker เก็บเฉพาะไฟล์แอปและฟอนต์ ไม่แตะข้อมูลการเรียน
- ไฟล์สำรองจาก Claude Artifact (v1.1.0) และไฟล์ Standalone ใช้กับแอปนี้ได้ (schema 1 เหมือนกัน)

## Cloud Sync (Supabase)
- เข้าสู่ระบบด้วยอีเมล/รหัสผ่าน ข้อมูลของแต่ละบัญชีอยู่ในตาราง `kv` ที่ล็อกด้วย Row Level Security (`user_id = auth.uid()`)
- หน้าเว็บใช้เฉพาะ Publishable/anon key ไม่มี service_role หรือ secret key ในโค้ด แอปปฏิเสธถ้าใส่ key ประเภทนั้น
- Local-first: บันทึกลง IndexedDB ก่อน แล้วส่งผ่านคิว (outbox) เมื่อออนไลน์ · ดึงข้อมูลใหม่ด้วยเลขลำดับ `seq`
- ชนกัน: เอกสารเดียวกันใช้การแก้ล่าสุด (`client_ts`) ฝั่งเซิร์ฟเวอร์ไม่ยอมให้ของเก่าทับของใหม่ · โปรไฟล์/คำศัพท์/สถานะการ์ด/โจทย์ที่เคยทำ รวมจากทุกเครื่อง
- แสดงสถานะ: Synced · Last synced, รอซิงก์ N รายการ, ออฟไลน์ · รอส่ง N, ซิงก์ไม่สำเร็จ

## เอกสาร
- [docs/Supabase_Setup.md](docs/Supabase_Setup.md) ตั้งค่าซิงก์ทีละขั้น
- [docs/GitHub_Pages_Deployment.md](docs/GitHub_Pages_Deployment.md) วิธีขึ้นเว็บฟรีด้วย GitHub Pages
- [docs/iPhone_Installation.md](docs/iPhone_Installation.md) ติดตั้งบน iPhone / iPad / Android
- [docs/Data_Migration.md](docs/Data_Migration.md) ย้ายข้อมูล อัปเดตเวอร์ชัน และโครงสร้างไฟล์สำรอง
- [docs/Test_Report.md](docs/Test_Report.md) ผลทดสอบจริง

## ออกเวอร์ชันใหม่ (สำหรับผู้ดูแล)
1. แก้ไฟล์ แล้วเปลี่ยน `APP.version` ใน `js/backup.js` และค่า `VERSION` ใน `service-worker.js` (รวมถึงตอนแก้ `js/config.js`) (เปลี่ยนไฟล์ใดก็ต้องเปลี่ยน `VERSION` เพื่อให้เครื่องผู้ใช้รู้ว่ามีของใหม่)
2. ถ้าแก้ชื่อไฟล์หรือเพิ่มไฟล์ ให้แก้รายการ `ASSETS` ใน `service-worker.js` ด้วย
3. Push ขึ้น GitHub ผู้ใช้จะเห็นแถบ “มีเวอร์ชันใหม่” และเลือกอัปเดตเองได้ ข้อมูลไม่หาย
4. ห้ามลบหรือเปลี่ยนชื่อฐานข้อมูล `toeic-all-in-one` และห้ามลดค่า schema; ถ้าต้องเปลี่ยนโครงข้อมูลให้เพิ่มขั้นแปลงใน `migrate()` แบบไม่ลบช่องเดิม
