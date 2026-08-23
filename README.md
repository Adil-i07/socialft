# Remix of Social Hub Connect

คุณคือระบบ Web Application Fā Taek Social 

โปรดช่วยฉัน refactor และพัฒนาโค้ดจากไฟล์ HTML ( index.html ) และไฟล์สเปก/ฐานข้อมูล ( FaTaek Social Database.xlsx ) ที่ฉันแนบให้นี้ โดยปรับปรุงระบบเดิมและสร้างฟีเจอร์ใหม่ตามข้อกำหนดด้านล่างนี้:

1. ระบบการจัดเก็บข้อมูลและการเข้าสู่ระบบ (Gmail & Identity Storage)

- ยกเลิกการใช้งานโครงสร้าง .xlsx เดิม เปลี่ยนเป็นการเก็บข้อมูลผู้ใช้และโพสต์ลงในระบบ Database หลักของแอป

- ผู้ใช้เดิมสามารถล็อกอิน/กู้คืนบัญชีกลับมาได้โดยใช้ Email เดิมที่เคยลงทะเบียนไว้ (ส่งรหัส OTP หรือ Magic Link ยืนยันทาง Gmail)

2. ระบบอัปโหลดไฟล์สื่อ (Direct File Upload)

- รองรับการอัปโหลดไฟล์ภาพและวิดีโอจากเครื่องคอมพิวเตอร์/มือถือเข้าสู่ระบบโดยตรง (ใช้ Base64 หรือ Direct Blob Storage) 

- ไม่จำเป็นต้องใช้การกรอก Link URL ภาพเหมือนเวอร์ชันเดิม

3. การแสดงผลที่มาของโพสต์ (Source Attribution)

- ทุกโพสต์ที่ถูกแชร์ ต้องแสดงป้ายกำกับ (Badge/Tag) ชัดเจนที่หัวโพสต์ว่าโพสต์นี้มาจาก "Group" ใด หรือ "Page" ใด

4. รองรับการใช้งาน HTML ในโพสต์ (HTML Embedding)

- ตัวจัดการโพสต์และระบบแสดงผลโพสต์ ต้องรองรับการแทรก HTML Code หรือ Embedded Widget ได้อย่างปลอดภัย (เช่น Embed Youtube, Map, Iframe)

5. Rich Text Editor สำหรับการเขียนข้อความ

- เพิ่มแถบเครื่องมือปรับแต่งข้อความก่อนโพสต์ รองรับ:

  * ตัวหนา (Bold), ตัวเอียง (Italic)

  * การใส่ลิงก์บนตัวอักษร (Hyperlink)

  * ขนาดตัวอักษร (Normal Text, H1, H2, H3)

  * รายการลำดับ (Numbered List, Bulleted List)

  * ส่วนเสริมอื่นๆ เช่น Blockquote, Code Block

6. ระบบสารานุกรมเสรี (Free Encyclopedia Module)

- เพิ่มตัวเลือกการโพสต์ประเภท "จัดเก็บข้อมูลเข้าสารานุกรมเสรี"

- สร้างหน้าใหม่ (New View/Page) สำหรับแสดงผลสารานุกรมเสรีโดยเฉพาะ

- ในหน้าสารานุกรม: สามารถเข้าถึงผ่าน Unique Link (แชร์ข้อความทั้งหมดได้) และมีปุ่มสำหรับ "ดาวน์โหลดเป็นไฟล์" (PDF / TXT / Markdown)

7. ระบบการแจ้งเตือนแบบเรียลไทม์ (Real Notification System)

- ปรับปรุงจากระบบ Mockup Badge ให้เป็นระบบ Real-time Notifications แจ้งเตือนเมื่อมี Like, Comment, หรือการอัปเดตระบบแบบทันที

8. การปรับปรุง UI/UX Modernization

- เปลี่ยนสัญลักษณ์และภาพไอคอนทั้งหมดในระบบให้เป็น "Emoji Icons" ทั้งหมด เพื่อความสะอาด สดใส และทันสมัย

- คงโทนสีหลักและ Mood & Tone เดิมเอาไว้ (โทนเขียว-ครีม มินิมอล ตามสี CSS variables เดิม: --g, --gd, --paper)

- ปรับปรุงเค้าโครง (Layout), ระยะห่าง (Padding/Margin), และ Card Design ให้เรียบหรู ดูน่าใช้งานยิ่งขึ้น

โปรดเริ่มวิเคราะห์ไฟล์ที่แนบมา แล้วสร้างโค้ดชุดใหม่ให้ตรงตามฟังก์ชันเหล่านี้ทั้งหมด

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://socialft.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2b6fc756-25f3-4338-85d6-7ea30fc4aafd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
