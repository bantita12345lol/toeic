# ขึ้นเว็บด้วย GitHub Pages (ฟรี)

ใช้เวลาประมาณ 10 นาที ไม่ต้องติดตั้งโปรแกรม

## 1. สร้าง Repository
1. เข้า https://github.com แล้วล็อกอิน (สมัครฟรีถ้ายังไม่มี)
2. มุมขวาบน กด **+** → **New repository**
3. Repository name เช่น `toeic` · เลือก **Public** (GitHub Pages ฟรีใช้กับ Public; ไฟล์ในนี้ไม่มีข้อมูลส่วนตัว) → **Create repository**

## 2. อัปโหลดไฟล์
1. ในหน้า repository กด **uploading an existing file** (หรือ Add file → Upload files)
2. แตกไฟล์ `toeic-pwa.zip` แล้วลาก **ไฟล์และโฟลเดอร์ข้างใน** (index.html, manifest.json, service-worker.js, css, js, assets, icons, docs …) มาวาง ไม่ใช่ลากโฟลเดอร์ `toeic-pwa` ทั้งก้อน
3. ไฟล์ที่ขึ้นต้นด้วยจุด (`.nojekyll`, `.gitignore`) อาจถูกซ่อนบน Mac/Windows: ไม่มีก็ใช้งานได้ แต่ถ้ามีให้ใส่ด้วย
4. กด **Commit changes**

## 3. เปิด GitHub Pages
1. **Settings** → **Pages**
2. Source: **Deploy from a branch** · Branch: **main** · Folder: **/ (root)** → **Save**
3. รอ 1–3 นาที ลิงก์จะขึ้นเป็น `https://<ชื่อผู้ใช้>.github.io/toeic/`

## 4. ตรวจหลังขึ้นเว็บ
- เปิดลิงก์บนมือถือ ต้องเห็น Dashboard และแถบเมนูด้านล่าง
- ไปที่ **Settings** ในแอป ต้องขึ้น “พร้อมใช้ออฟไลน์” (ถ้าขึ้นว่ากำลังติดตั้ง ให้ปิดแล้วเปิดใหม่หนึ่งครั้ง)
- ติดตั้งลงหน้าจอหลักตาม [iPhone_Installation.md](iPhone_Installation.md)

## อัปเดตเวอร์ชันในอนาคต
อัปโหลดไฟล์ใหม่ทับใน repository เดิม (ชื่อไฟล์เดิม) แล้ว Commit ผู้ใช้จะเห็นแถบ “มีเวอร์ชันใหม่” ครั้งถัดไปที่เปิดแอป ดูรายละเอียดฝั่งผู้ดูแลใน README.md หัวข้อ “ออกเวอร์ชันใหม่”

## ข้อควรระวัง
- **ห้ามอัปโหลดไฟล์สำรองข้อมูล** (`TOEIC_AllInOne_Backup_*.json`) หรือ CSV ขึ้น repository: Public repo ทุกคนเห็นได้
- ลิงก์ GitHub Pages ต้องเป็น https (ได้อัตโนมัติ) Service Worker และการติดตั้งแอปใช้ได้เฉพาะ https
- ข้อมูลผูกกับ “ที่อยู่เว็บ” ถ้าเปลี่ยนชื่อ repository หรือย้ายเว็บไปโดเมนอื่น ข้อมูลในเครื่องจะไม่ตามไป ให้ Export ก่อนย้าย แล้ว Import ที่ที่อยู่ใหม่
- เว็บโฮสต์อื่นที่ใช้ได้เหมือนกัน: Netlify, Cloudflare Pages, Vercel (ลากโฟลเดอร์ขึ้นได้เลย)
