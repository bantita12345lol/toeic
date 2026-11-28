# TOEIC All-in-One (เว็บแอป / PWA) v1.2.0

ระบบเรียนและฝึกสอบ TOEIC ส่วนตัว แปลงจาก Claude Artifact ให้เป็นเว็บแอปที่ใช้ได้เองโดยไม่ต้องเปิด Claude
ติดตั้งลงหน้าจอหลักของ iPhone / Android / คอมพิวเตอร์ได้ ใช้งานหลักแบบออฟไลน์ได้ ข้อมูลเก็บในเครื่องและสำรองเป็นไฟล์ JSON

## ใช้อะไรได้บ้าง
| ทำงานออฟไลน์ในแอป | ต้องใช้ Claude (ทำใน Artifact แล้ว Import มา) |
|---|---|
| Dashboard คะแนน ความแม่นยำ จุดอ่อน streak นับถอยหลังวันสอบ | สร้างข้อสอบรายวัน / Mock ชุดใหม่ด้วย AI |
| ทำข้อสอบ (Practice / Timed / Mock) จากชุดที่มีอยู่, ชุดสำรองในตัว 49 ข้อ, ทำซ้ำชุดเก่า | คำอธิบาย 12 ขั้นแบบละเอียดที่ยังไม่เคยสร้าง |
| เฉลย คะแนน Mistake Bank (8 สาเหตุ) Flashcards + Spaced Repetition | บทเรียน AI หัวข้อใหม่ |
| บทเรียน IPA / Grammar / Reading / Listening ในตัว, Roadmap, Search | เสียง Claude (ในแอปใช้เสียงสังเคราะห์ของเครื่องแทน) |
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
│   ├── core.js           ที่เก็บข้อมูล (IndexedDB → localStorage), สถานะบันทึก, เสียง, เมนู
│   ├── cards.js          แสดงการ์ดบทเรียน
│   ├── test.js           ข้อสอบ เวลา คะแนน แผนวันถัดไป
│   ├── pages.js          หน้า Dashboard / บทเรียน / Vocabulary / Mistake Bank / History / Roadmap
│   ├── backup.js         Export / Import / Merge / Replace / ตรวจข้อมูล / กู้คืน
│   ├── ai.js             ส่วน AI ของเวอร์ชัน Claude (ปิดอยู่เองนอก Claude)
│   ├── extra.js          Search, Settings, Help, เมนูมือถือ, Export เฉพาะหมวด / CSV
│   └── script.js         ลงทะเบียน Service Worker, แจ้งเวอร์ชันใหม่, ปุ่มติดตั้ง, สถานะออนไลน์
├── assets/data/*.json    เนื้อหาบทเรียนในตัว (ไม่มีข้อมูลส่วนตัว)
├── icons/                ไอคอน 192, 512, maskable, apple-touch, favicon
├── docs/                 คู่มือ (ไม่ถูกเก็บในแคชแอป)
├── .nojekyll             ให้ GitHub Pages ส่งไฟล์ตรง ๆ
└── .gitignore            กันไม่ให้เผลอ commit ไฟล์สำรองข้อมูลส่วนตัว
```
ทุกลิงก์เป็น relative path จึงวางใน subfolder เช่น `https://ชื่อ.github.io/toeic/` ได้

## ข้อมูลผู้ใช้
- เก็บใน **IndexedDB** (`toeic-all-in-one`) ของเบราว์เซอร์ ถ้าใช้ไม่ได้จะใช้ localStorage การตั้งค่าเล็ก ๆ อยู่ใน localStorage (`toeic1-settings`, `toeic1-theme`)
- บันทึกอัตโนมัติ แสดง Saving… / Saved / Save failed / Last saved โดย Saved ขึ้นหลังเขียนสำเร็จจริงเท่านั้น
- **ไม่ Sync ข้ามอุปกรณ์อัตโนมัติ** ใช้ Export → Import (Merge) ดู [docs/Data_Migration.md](docs/Data_Migration.md)
- Service Worker เก็บเฉพาะไฟล์แอปและฟอนต์ ไม่แตะข้อมูลการเรียน
- ไฟล์สำรองจาก Claude Artifact (v1.1.0) และไฟล์ Standalone ใช้กับแอปนี้ได้ (schema 1 เหมือนกัน)

## Cloud Sync
ยังไม่มี เพราะต้องมีบัญชีและฐานข้อมูลของคุณเอง (เช่น Supabase หรือ Firebase) พร้อมระบบเข้าสู่ระบบ ถ้าต้องการ สร้างโปรเจกต์ Supabase แล้วแจ้ง จะต่อให้ได้โดยใช้เฉพาะ anon key + Row Level Security (ไม่ใช้ service role key ในหน้าเว็บ) ระหว่างนี้ใช้ Export / Import

## เอกสาร
- [docs/GitHub_Pages_Deployment.md](docs/GitHub_Pages_Deployment.md) วิธีขึ้นเว็บฟรีด้วย GitHub Pages
- [docs/iPhone_Installation.md](docs/iPhone_Installation.md) ติดตั้งบน iPhone / iPad / Android
- [docs/Data_Migration.md](docs/Data_Migration.md) ย้ายข้อมูล อัปเดตเวอร์ชัน และโครงสร้างไฟล์สำรอง
- [docs/Test_Report.md](docs/Test_Report.md) ผลทดสอบจริง

## ออกเวอร์ชันใหม่ (สำหรับผู้ดูแล)
1. แก้ไฟล์ แล้วเปลี่ยน `APP.version` ใน `js/backup.js` และค่า `VERSION` ใน `service-worker.js` (เปลี่ยนไฟล์ใดก็ต้องเปลี่ยน `VERSION` เพื่อให้เครื่องผู้ใช้รู้ว่ามีของใหม่)
2. ถ้าแก้ชื่อไฟล์หรือเพิ่มไฟล์ ให้แก้รายการ `ASSETS` ใน `service-worker.js` ด้วย
3. Push ขึ้น GitHub ผู้ใช้จะเห็นแถบ “มีเวอร์ชันใหม่” และเลือกอัปเดตเองได้ ข้อมูลไม่หาย
4. ห้ามลบหรือเปลี่ยนชื่อฐานข้อมูล `toeic-all-in-one` และห้ามลดค่า schema; ถ้าต้องเปลี่ยนโครงข้อมูลให้เพิ่มขั้นแปลงใน `migrate()` แบบไม่ลบช่องเดิม
