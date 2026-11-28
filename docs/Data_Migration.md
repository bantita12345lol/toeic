# ย้ายข้อมูลและอัปเดตเวอร์ชัน

## ย้ายจาก Claude Artifact / ไฟล์ Standalone มาเว็บแอป
1. ที่เดิม: **Backup & Restore** → **Export Full Backup** ได้ไฟล์ `TOEIC_AllInOne_Backup_YYYY-MM-DD.json`
2. เว็บแอป: **Backup & Restore** → เลือกไฟล์ → ตรวจตัวเลขที่ระบบแสดง → **Merge**
3. ตรวจที่ Dashboard / Score History ว่าครบ

ไฟล์จากเว็บแอปก็นำกลับไป Import ใน Claude Artifact ได้เช่นกัน (โครงสร้างเดียวกัน schema 1)

## ย้ายระหว่างอุปกรณ์ (iPhone ↔ iPad ↔ คอม)
**แบบอัตโนมัติ:** ตั้งค่า Supabase แล้วเข้าสู่ระบบด้วยอีเมลเดียวกันทุกเครื่อง ([Supabase_Setup.md](Supabase_Setup.md)) ข้อมูลเดิมในแต่ละเครื่องจะถูกรวมเข้าบัญชี

**แบบไฟล์ (ใช้ได้เสมอ แม้ไม่ใช้ Supabase):** เครื่องเดิม Export → ส่งไฟล์ (AirDrop, LINE, Google Drive, อีเมล) → เครื่องใหม่ Import → **Merge**
- **Merge** รวมข้อมูล ตรวจซ้ำด้วย id: ข้อสอบชุดเดียวกันไม่ซ้ำ ข้อผิดที่ “เข้าใจแล้ว” ในเครื่องใดเครื่องหนึ่งจะเป็นเข้าใจแล้ว เวลาเรียนต่อวันใช้ค่าที่มากกว่า
- **Replace All** แทนทั้งหมดด้วยไฟล์ (ต้องยืนยัน ระบบเก็บสำเนาก่อนแทนที่ให้กู้คืนได้)
- ถ้าใช้สองเครื่องสลับกัน ให้ Merge ไปมาเป็นประจำ ไม่มีการรวมแบบเรียลไทม์

## Export เฉพาะหมวด และ CSV (ใหม่ในเว็บแอป)
- JSON เฉพาะหมวด: ข้อสอบ, Mistake Bank, คำศัพท์+สถานะการ์ด, บทเรียน AI นำเข้าได้ด้วย **Merge เท่านั้น** (Replace All ถูกปิดเพื่อไม่ให้หมวดอื่นหาย)
- CSV: ประวัติคะแนน, ข้อผิด, คำศัพท์ เปิดใน Excel / Numbers / Google Sheets ได้ภาษาไทยไม่เพี้ยน **CSV ใช้ดูหรือวิเคราะห์เท่านั้น กู้คืนต้องใช้ JSON**

## อัปเดตแอปโดยข้อมูลไม่หาย
- ข้อมูลอยู่ใน IndexedDB ชื่อ `toeic-all-in-one` ซึ่งการอัปเดตไม่แตะ Service Worker เปลี่ยนเฉพาะไฟล์แอป
- เมื่อมีเวอร์ชันใหม่ แถบ “มีเวอร์ชันใหม่” จะขึ้น กด **อัปเดตเลย** หรือ **ภายหลัง** ได้ (ถ้ากำลังทำข้อสอบ แนะนำกดภายหลัง)
- ทดสอบแล้ว: อัปเดตจาก 1.2.0 → 1.2.1-test ข้อมูลข้อสอบและข้อผิดครบ
- แนะนำ Export ก่อนอัปเดตเวอร์ชันใหญ่ทุกครั้ง

## โครงสร้างไฟล์สำรอง (schema 1)
```
{
  "app": "TOEIC All-in-One",          // ต้องตรง ไม่งั้นระบบปฏิเสธ
  "appVersion": "1.2.0",
  "schemaVersion": 1,
  "backupDate": "ISO date",
  "settings": { rate, voice, accent },
  "data": {
    "profile":  { v, created, level:{L,R}, days:{"YYYY-MM-DD":{ms,q,tests[]}}, totalQ, settings, lessonsDone, plan, lastBackup },
    "meta":     { seen:{h[],stems[]}, srs:{m:{cardId:{box,due,last}}}, cards:{list:[word]} },
    "tests":    [ { id, kind, date, title, plan[], status, mode, result, ..., questions:{batchKey:{units[]}} } ],
    "mistakes": [ { id, testId, date, part, q:{s,o[],a}, my, cause, status, detail? } ],
    "lessons":  [ { id, ... } ]
  },
  "metadata": { source, counts, checksum, scope?, note }   // scope มีเฉพาะไฟล์เฉพาะหมวด
}
```
กฎ: ทุกรายการมี id ไม่ซ้ำ · ระบบตรวจไฟล์ก่อนนำเข้าเสมอ ไฟล์เสีย ไฟล์ของแอปอื่น หรือ schema ที่ใหม่กว่าแอปจะถูกปฏิเสธโดยไม่แตะข้อมูลเดิม · การอัปเกรด schema ในอนาคตต้องเพิ่มขั้นแปลงใน `migrate()` แบบไม่ลบช่องเดิม

## ถ้าข้อมูลหาย
1. Backup & Restore → ถ้ามีปุ่ม **กู้คืนสถานะก่อนนำเข้าล่าสุด** ให้กดก่อน
2. ไม่มี → Import ไฟล์สำรองล่าสุด → Replace All
3. ที่อยู่เว็บเปลี่ยน (เช่นเปลี่ยนชื่อ repository) ข้อมูลยังอยู่ที่ที่อยู่เดิม เปิดที่อยู่เดิมแล้ว Export
