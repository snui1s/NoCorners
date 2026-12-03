# Design: ชุด skill สำหรับ fullstack (Next.js + FastAPI)

วันที่: 2026-12-03 · สถานะ: รอผู้ใช้อนุมัติ

## เจตนาและเหตุผล

ผู้ใช้ต้องบรีฟ Claude ซ้ำทุกรอบเรื่อง design และโครงสร้างโค้ด และพบว่า AI มีนิสัยเลือกทางลัด: เขียน comment แก้ตัวให้โค้ดที่ไม่ดี, ใช้ `as any` / `# type: ignore` / `eslint-disable` แทนการแก้ที่ต้นเหตุ, และทิ้งโค้ดที่คนอ่านแล้วงง เป้าหมายคือให้ Claude ผลิตโค้ด fullstack ที่ maintain ง่ายตั้งแต่รอบแรกโดยไม่ต้องบรีฟ ผู้ใช้ให้น้ำหนักโครงสร้างหลังบ้านและหน้าบ้านมากกว่าหน้าตา

## Stack และต้นแบบ

- Frontend: Next.js (App Router), TypeScript, Tailwind
- Backend: FastAPI, SQLAlchemy 2, Alembic, Pydantic
- ต้นแบบที่กลั่นแนวปฏิบัติ: `C:\AITprojects\smart_inbox` (Pyxis): `AGENTS.md`, `docs/adr/0001, 0005, 0006`, `docs/backend-overview.md`, `apps/web/.oxlintrc.json`, `apps/api/pyproject.toml`

## เป้าหมาย / ไม่ใช่เป้าหมาย / สิ่งที่ถือว่าล้มเหลว

เป้าหมาย
- Claude ทำตามโครงสร้างที่ดีโดยไม่ต้องบรีฟ
- ทางลัดที่เครื่องตรวจได้ถูกจับโดย lint/type check ไม่พึ่งความจำของ Claude
- ใช้ซ้ำได้กับโปรเจกต์ Next.js + FastAPI ใหม่

ไม่ใช่เป้าหมาย
- ไม่ผูกกับโดเมนของ Pyxis (Paperless, ClamAV, Valkey ไม่อยู่ใน skill ยกเว้นเป็นตัวอย่างที่ระบุชัดว่าเป็นตัวอย่าง)
- ไม่ครอบคลุม stack อื่น (Django, Express ฯลฯ)
- ไม่ทำ CI pipeline เต็ม มีแค่ config และ hook ตัวอย่าง

สิ่งที่ถือว่าล้มเหลว แม้ technically ทำงานได้
- skill ยาวจนกิน context หรือซ้ำซ้อนกันจน Claude ได้คำสั่งขัดกัน
- กฎที่ฟังดูดีแต่ตรวจไม่ได้และไม่มี lint/test รองรับ
- config ที่ติดตั้งแล้วทำให้โปรเจกต์เดิมพังทันทีโดยไม่เตือน

## ข้อจำกัดสำคัญ

Skill เป็นคำแนะนำ ไม่ใช่การบังคับ มันถูกโหลดก็ต่อเมื่อ `description` ตรงกับงาน และเซสชันยาวอาจทำให้ Claude ลืมกฎ ดังนั้นกฎที่เครื่องตรวจได้ต้องถูกบังคับด้วย lint, type check, hook หรือ test ส่วน skill เก็บเฉพาะวิธีคิดที่เครื่องตรวจไม่ได้

## ทางเลือกที่พิจารณา

1. Skill ล้วน: ทำเร็ว แต่ไม่มีอะไรบังคับ ตัดทิ้ง
2. Skill + ชุด enforcement ที่ติดตั้งได้ (เลือก): skill เก็บวิธีคิด ส่วน config ruff/mypy/Oxlint, hook และ structure test บังคับกฎที่ตรวจได้
3. ก๊อป `AGENTS.md` ของ Pyxis เป็น skill เดียว: เร็วสุดแต่ผูกกับโปรเจกต์เดียว ตัดทิ้ง

ผู้ใช้เลือกข้อ 2

## การตัดสินใจ: โครงสร้าง skill

แยกเป็น 5 skill ใน `.claude/skills/` เพราะ `description` ที่แคบถูกโหลดตรงงานกว่า และไม่กิน context เมื่อ task แตะแค่ฝั่งเดียว

| Skill | หน้าที่ | ถูกโหลดเมื่อ |
|---|---|---|
| `no-shortcuts` | กฎข้ามชั้น: comment บอก why ไม่บอก what, ห้ามใช้ comment แก้ตัว, ห้าม suppress lint/type, วิธีทำเมื่อ lint ไม่ผ่าน (แก้โค้ด ไม่ใช่แก้กฎ) | เขียนหรือแก้โค้ดทุกชนิด (description กว้างโดยตั้งใจ ตัว skill ต้องสั้น) |
| `backend-fastapi` | layer `routes → service → models`, จุดตัดสินสิทธิ์จุดเดียว, รูปแบบ error เดียว, งานหนักผ่านคิว, migration ผ่าน Alembic เท่านั้น, integration แยกโมดูลต่อ vendor, test | เพิ่ม/แก้ endpoint, model, migration, worker |
| `frontend-nextjs` | โครง `app/` กับ `components/` กับ `lib/`, API client ชั้นเดียว, server vs client component, state, test ด้วย role/label | เพิ่ม/แก้หน้าและ component |
| `ui-design` | design token ที่เดียว, ห้ามค่าสี/รัศมี hardcode, typography (รวมฟอนต์ไทย), responsive, accessibility ขั้นต่ำ, ชุดปุ่มเดียว | งานที่แตะหน้าตา/style |
| `setup-guardrails` | ติดตั้ง enforcement ลงโปรเจกต์: สคริปต์ copy config แล้วอธิบายขั้นตอน (รูปแบบเดียวกับ `install-anti-slop`) | ตั้งโปรเจกต์ใหม่ หรือเพิ่ม guardrail ให้โปรเจกต์เดิม |

แหล่งเนื้อหาของ `ui-design`: ไฟล์ `.claude/ui_typography_craft_guidelines.md` (111 บรรทัด, 30 กฎ แบ่ง 5 ส่วน: Motion & Interaction, Typography, Spatial & Geometry, Color & Elevation, States & Polish) จะถูกย้ายเข้า `ui-design/references/craft-guidelines.md` โดยคงเนื้อหาเดิมทุกกฎ แล้วลบไฟล์เดิมออกจาก `.claude/` เพื่อไม่ให้มีสองสำเนา `SKILL.md` ของ `ui-design` ชี้ไปที่ไฟล์นี้ตามส่วนที่เกี่ยวกับงาน (เช่น แตะ animation ให้อ่านส่วน Motion) แทนการโหลดทั้งไฟล์ทุกครั้ง ส่วน token, responsive และ a11y เขียนแยกใน `references/` ของ skill เดียวกัน

โครงไฟล์ของแต่ละ skill: `SKILL.md` สั้นและเป็นตัวแยกทาง, รายละเอียดยาวอยู่ใน `references/`, สคริปต์ใน `scripts/`, ไฟล์ที่จะ copy ลงโปรเจกต์อยู่ใน `assets/`

## การตัดสินใจ: ชุด enforcement (`setup-guardrails/assets/`)

- Python: `ruff` เพิ่มชุด rule (เช่น `PGH` ห้าม `type: ignore` เปล่า, `ERA` ห้ามโค้ดที่ถูก comment ทิ้ง, `S`, `C90`, `PL` ที่เลือกแล้ว) และห้าม `noqa` เปล่า, `mypy --strict`, ห้าม `Any` โดยไม่มีเหตุผล
- TypeScript: Oxlint + anti-slop ตามที่ `install-anti-slop` ติดตั้งอยู่แล้ว (ไม่เขียนซ้ำ ให้ `setup-guardrails` เรียกใช้ skill นั้น) และ `tsc --strict`
- Frontend base = anti-slop (ผู้ใช้ตัดสินใจ): `frontend-nextjs` และ `setup-guardrails` ใช้ `install-anti-slop` เป็นฐาน 19 rule เดิมไม่ถูกเขียนใหม่ การขัดเกลาทำเป็นชั้นเสริม ไม่แก้ rule ต้นทาง เพื่อให้รับ update จาก upstream ได้:
  - ทำ rule เพิ่มเฉพาะ React/Next.js ซึ่ง anti-slop ไม่ครอบคลุม ผู้สร้างต้องประเมินก่อนว่าตัวไหนคุ้ม เช่น fetch ข้อมูลใน `useEffect` แทนชั้น API client, `"use client"` เกินจำเป็น, ค่าสี/รัศมี hardcode ใน className (บังคับกฎของ `ui-design`)
  - ปรับค่าตั้งต้นของ config ให้เหมาะกับ Next.js (ignore pattern, override ของไฟล์ test)
  - ถ้า rule ต้นทางตัวใดเสียงดังหรือผิดกับโค้ดจริง ให้ปิดเป็นรายตัวพร้อมบันทึกเหตุผลใน `UPSTREAM.md` ไม่ fork แก้
  - ข้อควรรู้: `SKILL.md` ของ `install-anti-slop` เองแนะนำ `cloudflare/oxlint-config` ซึ่งรับ rule ส่วนใหญ่ไปแล้วและมีผู้ดูแลต่อเนื่อง ผู้สร้างควรเทียบสองตัวก่อนล็อกฐาน ถ้า cloudflare ครอบคลุมเท่ากัน ให้ถามผู้ใช้อีกรอบ
- Structure test: ตัวอย่าง test ที่ตรวจโครงสร้าง เช่น `routes.py` ห้าม import `models` ตรง, module นอก `integrations/<vendor>/` ห้ามเรียก vendor นั้น
- Hook: ตัวอย่าง `settings.json` ที่รัน lint หลังแก้ไฟล์ (`PostToolUse`) และรัน check เต็มก่อนจบงาน (`Stop`) เพื่อให้ Claude ต้องแก้จนผ่าน
- ต้นแบบของค่าทั้งหมดมาจาก config จริงของ Pyxis แล้วปรับให้เป็นกลาง

## ส่วนที่ปล่อยให้ผู้สร้างตัดสินใจ

- รายการ rule ruff ที่แน่นอน ให้ลองกับโค้ด Pyxis จริงแล้วเก็บเฉพาะชุดที่ผ่านโดยไม่ต้องแก้ code ส่วนใหญ่ rule ที่เสียงดังเกินไปให้ทิ้ง
- ความยาวและการแบ่ง `references/` ในแต่ละ skill
- ภาษาเอกสารใน skill: เสนอเป็นภาษาอังกฤษสำหรับ SKILL.md เพราะ Claude อ่านได้แม่นกว่า และใส่ตัวอย่างไทยเฉพาะเรื่องฟอนต์/typography

## วิธีตรวจว่าใช้ได้จริง

- ลองสั่ง Claude ในเซสชันใหม่ให้เพิ่ม endpoint และหน้าใน repo ทดสอบ แล้วดูว่า skill ถูกโหลดและกฎถูกทำตามไหม
- ใส่ทางลัดจงใจ (`# type: ignore`, `as any`, comment แก้ตัว) แล้วดูว่า lint/hook จับได้
- รัน `setup-guardrails` กับโปรเจกต์ว่าง และกับสำเนา Pyxis เพื่อดูว่าไม่ทำของเดิมพัง

## ลำดับการสร้างที่เสนอ

1. `no-shortcuts` และ `setup-guardrails` (ส่วน Python) เพราะแก้ปัญหาหลักของผู้ใช้
2. `backend-fastapi`
3. `frontend-nextjs`
4. `ui-design`
