# fullstack_skills

ชุด skill สำหรับ Claude Code ที่ทำให้ Claude เขียนโปรเจกต์ **Next.js + FastAPI** ได้ดีตั้งแต่รอบแรก โดยไม่ต้องบรีฟซ้ำทุกครั้ง ภายในมีทั้งกฎที่อธิบายให้ Claude อ่าน (skill) และชุดเครื่องมือที่บังคับกฎนั้นด้วยเครื่อง (lint, type check, test, hook)

เอกสารนี้ลิสต์ทุกกฎที่เราทำไว้ เพื่อให้คนที่จะนำไปใช้อ่านแล้วรู้ว่าติดตั้งอะไรลงไปบ้าง

## แนวคิดหลัก: skill คือคำแนะนำ เครื่องมือคือการบังคับ

Skill เป็นแค่ข้อความให้ Claude อ่าน มันถูกโหลดก็ต่อเมื่อ `description` ตรงกับงานที่ทำ และในเซสชันยาว Claude อาจลืมกฎ ดังนั้นเราแบ่งงานเป็นสองชั้น

| ชั้น | ทำอะไร | ตัวอย่าง |
|---|---|---|
| **บังคับด้วยเครื่อง** | กฎที่เครื่องตรวจได้ ถูกตรวจทุกครั้ง ข้ามไม่ได้ | ห้าม `# type: ignore` ที่ไม่มีเหตุผล, ห้ามสีฮาร์ดโค้ดใน className |
| **ให้ Claude อ่าน (skill)** | วิธีคิดและโครงสร้างที่เครื่องตรวจไม่ได้ | การแบ่ง layer, การออกแบบ UI, เมื่อไรควรใช้ queue |

กฎที่เครื่องตรวจได้ไม่ควรอยู่ใน skill อย่างเดียว

## Skill ทั้ง 5 ตัว

อยู่ใน `.claude/skills/` แต่ละตัวมี `SKILL.md` สั้นๆ เป็นตัวแยกทาง และรายละเอียดอยู่ใน `references/`

| Skill | ถูกโหลดเมื่อ |
|---|---|
| [`no-shortcuts`](#1-no-shortcuts) | เขียนหรือแก้โค้ดทุกชนิด, เจอ lint/type/test ไม่ผ่าน |
| [`setup-guardrails`](#2-setup-guardrails) | เริ่มโปรเจกต์ใหม่ หรือเพิ่มตัวตรวจและ hook ให้โปรเจกต์เดิม |
| [`backend-fastapi`](#3-backend-fastapi) | แก้ endpoint, model, migration, worker, integration |
| [`frontend-nextjs`](#4-frontend-nextjs) | แก้หน้า, component, การเรียก API, state, test ฝั่งเว็บ |
| [`ui-design`](#5-ui-design) | งานที่เกี่ยวกับหน้าตา, สี, ตัวอักษร, animation, accessibility |

---

## 1. no-shortcuts

กฎข้ามทุกภาษา: แก้ที่ต้นเหตุ อย่าทำให้เครื่องมือเงียบ และอย่าเขียน comment แก้ตัว

### กฎเรื่อง comment

1. comment บอก **why** ไม่บอก **what** ห้ามเขียนซ้ำสิ่งที่โค้ดบอกอยู่แล้ว
2. ห้ามใช้ comment อธิบาย hack, workaround หรือการแก้บั๊ก ถ้าโค้ดต้องมีคำอธิบายแบบนั้น ให้แก้หรือเปลี่ยนชื่อโค้ดแทน
3. comment ที่อนุญาต: เหตุผลทางธุรกิจที่ไม่ชัดเจน, ข้อจำกัดจากภายนอก (spec, ADR, quirk ของ vendor), หรือ trade-off ที่คนอ่านคนต่อไปอาจแก้กลับ
4. comment ที่เครื่องมือบังคับให้มีได้รับการยกเว้น: `SAFETY:` ก่อน type assertion และเหตุผลหลัง lint disable
5. เมื่อแก้โค้ด ต้องลบ comment ที่ไม่จริงแล้ว ห้ามทิ้ง comment เก่าที่ล้าสมัย
6. ห้ามลบ comment ที่เครื่องมือต้องการ: `SAFETY:`, เหตุผลหลัง lint disable, id ของ TODO

### comment ขยะที่ต้องลบ ([comment-slop.md](.claude/skills/no-shortcuts/references/comment-slop.md))

| ลักษณะ | ตัวอย่าง |
|---|---|
| ตัวคั่นตกแต่ง, banner ตัวพิมพ์ใหญ่ | `// ===== Auth =====` |
| บอกซ้ำสิ่งที่บรรทัดถัดไปบอกอยู่แล้ว | `// Initialize count` เหนือ `let count = 0` |
| เล่าขั้นตอนทีละข้อ | `// Step 1: validate` |
| ป้ายว่างเปล่า | `// Main logic`, `// Helper function` |
| TODO ลอยๆ ที่ไม่ระบุงาน | `// TODO: improve this` |
| doc ที่ซ้ำกับ signature | `@param price The price.` |
| emoji ตกแต่ง | `// ✅ Validation` |
| ตัวปิดบล็อก | `} // end if` |
| comment ทุกบรรทัด | `// Loop items` `// Get item` |
| ภาษาแข็งหรือตะโกน | "This function is responsible for..." |

กฎความยาว: หนึ่งบรรทัด สองบรรทัดเฉพาะเมื่อบรรทัดที่สองมีข้อเท็จจริงใหม่ ห้ามสามบรรทัด

ตอนถูกสั่งให้ล้าง comment อย่างเดียว ห้ามแตะโค้ด ส่วนตอนเขียนโค้ดใหม่ ให้ใช้กฎข้อ 2 (แก้โค้ด ไม่ใช่เขียน comment)

### ห้ามทำให้เครื่องมือเงียบ

ห้ามเพิ่มหรือขยายสิ่งเหล่านี้เพื่อให้ check ผ่าน

- Python: `# noqa`, `# type: ignore`, `# pyright: ignore`, `Any`, `cast(...)` เพื่อหลบ mypy
- TypeScript: `eslint-disable`, `oxlint-disable`, `@ts-ignore`, `@ts-expect-error`, `as any`, `as unknown as T`, non-null `!` เพื่อข้ามการตรวจ
- Config: ลดระดับ rule, เพิ่ม rule ใน ignore list, ผ่อน `strict`

### ห้ามทิ้งความรก

- ห้ามมีโค้ดที่ถูก comment ทิ้งไว้
- ห้าม `TODO`/`FIXME` ที่ไม่มี task id
- ห้าม `except`/`catch` ว่าง และห้าม `except Exception: pass`
- ห้ามมีพารามิเตอร์, import, helper ที่ไม่ได้ใช้ "ไว้ก่อน"
- ห้ามขยาย type เพื่อให้ error หาย ให้ narrow ค่าหรือแก้ type ที่ต้นทาง

### เมื่อ lint ไม่ผ่าน ([when-lint-fails.md](.claude/skills/no-shortcuts/references/when-lint-fails.md))

ทำตามลำดับ และหยุดที่ขั้นแรกที่แก้ได้

1. อ่านข้อความ เข้าใจว่า rule ไหนทำงานและทำไมมันมีอยู่
2. แก้โค้ดให้ผ่าน rule (เปลี่ยนชื่อ, แยกฟังก์ชัน, narrow type, validate ที่ขอบระบบ, จัดการ error)
3. ถ้าแก้ไม่ได้ มักแปลว่า design ผิด ให้แก้ design
4. ถ้า rule ผิดจริงสำหรับกรณีนี้ **หยุดและถามผู้ใช้** บอก rule, ไฟล์, บรรทัด, เหตุผล และสิ่งที่จะเปลี่ยน ห้ามปิดก่อนแล้วค่อยถาม
5. ปิดได้เฉพาะเมื่อผู้ใช้อนุมัติ และต้องมีรหัส rule กับเหตุผลเสมอ เช่น `# noqa: B008 -- FastAPI Depends idiom` ห้ามปิดแบบ bare หรือปิดทั้งไฟล์

สิ่งที่ไม่นับเป็นการแก้: ใส่ rule ใน ignore list, ลดระดับ, ผ่อน `strict`, cast ผ่าน `any`/`unknown`, ลบหรือข้าม test ที่ fail, จับ exception แล้วทำต่อ

---

## 2. setup-guardrails

ติดตั้งตัวบังคับกฎลงโปรเจกต์ ใช้ `node .claude/skills/setup-guardrails/scripts/install.mjs [โฟลเดอร์โปรเจกต์]`

ตัวติดตั้ง

- **ไม่เขียนทับ**: ปลายทางที่มีอยู่แล้วจะถูกข้ามและรายงาน จึงรันซ้ำได้ (เช่น เพิ่ม frontend ทีหลัง)
- วาง hook ในโฟลเดอร์ของตัวเอง `.claude/hooks/guardrails/` จึงไม่ชนกับ hook เดิมของโปรเจกต์
- ติดตั้งฝั่ง Python เมื่อพบ `pyproject.toml` (ลึกไม่เกิน 2 ระดับ) และฝั่ง frontend เมื่อพบ `package.json`
- บอกว่าข้ามอะไรไปบ้าง

### 2.1 ฝั่ง Python (`tools/guardrails/python/`)

**กฎ ruff** (`ruff-additions.toml`)

| ชุด rule | ตรวจอะไร |
|---|---|
| `E F I UP B` | พื้นฐาน (error, pyflakes, import, pyupgrade, bugbear) |
| `PGH` | `# noqa` และ `# type: ignore` แบบไม่ระบุรหัส |
| `ERA` | โค้ดที่ถูก comment ทิ้ง |
| `S` | ปัญหาความปลอดภัย รวมถึง `assert` ที่ใช้ลัดเรื่อง type |
| `C90` | ความซับซ้อนของฟังก์ชัน (เพดาน 12) |
| `SIM`, `RUF` | โค้ดที่ทำให้ง่ายลงได้ และกฎเฉพาะของ ruff |
| `PLR0911` `PLR0912` `PLR0915` | return, branch, statement มากเกินไป |

ที่ปิดโดยตั้งใจ: `B008` (FastAPI ใช้ `Depends()` ใน default), `RUF001-003` (เตือนผิดกับอักษรไทย/จีน) ใน `tests/` อนุญาต `S101 S105 S106` ที่ทิ้งไว้ไม่ใช้: `PLR2004` (ตัวเลขมายากล เสียงดังเกิน), `PLR0913/0917` (จำนวนอาร์กิวเมนต์ ถูกดันโดยพารามิเตอร์ของ FastAPI), `PLC0415`

**mypy** (`mypy-additions.toml`): `strict = true`, `warn_unreachable = true` โปรเจกต์ใหม่เริ่ม strict โปรเจกต์เดิมค่อยๆ เปิดทีละ package ด้วย `[[tool.mypy.overrides]]` อย่าลดค่า global

**ตัวตรวจ suppression ฝั่ง Python** (`check_suppressions.py`): `# noqa`, `# type: ignore`, `# pyright: ignore` ต้องมีทั้งรหัสเฉพาะและเหตุผลหลัง ` -- ` เช่น `# type: ignore[assignment] -- vendor stub ผิด` อ่าน comment ด้วย `tokenize` จึงไม่โดนข้อความในสตริง

**Structure test** (`test_structure.py.template`): ทดสอบด้วยการสแกน import
- `routes.py` ห้าม import ตัวสร้าง query ของ SQLAlchemy (`select`, `insert`, `update`, `delete`)
- SDK ของ vendor นำเข้าได้เฉพาะใน package integration ของมันเอง
- มีการ assert ว่าสแกนเจอโค้ดจริง (ไม่ใช่ผ่านเพราะหาโฟลเดอร์ไม่เจอ)
- กรณียอมรับได้ใส่ใน `ROUTE_EXCEPTIONS` เพื่อให้เห็นรายการเดียวชัดเจน

### 2.2 ฝั่ง frontend

**ตัวตรวจ suppression ฝั่ง TypeScript** (`tools/guardrails/typescript/check-suppressions.mjs`)

- ห้าม `@ts-ignore`, `@ts-nocheck`
- `@ts-expect-error` ต้องมีเหตุผลหลัง `--`
- `eslint-disable` / `oxlint-disable` ต้องระบุชื่อ rule และเหตุผลหลัง `--` (ห้าม disable แบบกว้าง)
- ห้าม `as any` และ `<any>`
- ห้าม `as unknown as T`

**anti-slop** (`tools/oxlint/anti-slop/`) 18 rule ทั่วไป บวก `oxc/no-accumulating-spread` ซึ่งมากับ Oxlint

| Rule | ห้ามอะไร |
|---|---|
| `no-array-filter-map` | `filter` ต่อด้วย `map` ติดกัน ให้ใช้ iterator helper แบบ lazy หรือการแปลงรอบเดียว |
| `no-reduce-accumulator-copy` | คัดลอก accumulator ของ reduce ซ้ำ (`Object.assign`, `Array.from`, `concat`/`slice`) |
| `no-chained-type-assertions` | type assertion ต่อกันหลายชั้น |
| `no-conditional-empty-object-spread` | spread `{}` แบบมีเงื่อนไขเพื่อละฟิลด์ |
| `no-known-value-widening` | ส่งค่าที่รู้ชนิดแน่ชัดเข้า type ที่กว้างหรือนิรนามจนข้อมูลหาย |
| `no-module-mocking` | mock module ด้วย Vitest/Jest ให้แทน dependency ผ่าน interface จริง (ปิดได้ในไฟล์ `*.test.ts(x)`) |
| `no-object-parameters` | พารามิเตอร์แบบ object ให้ใช้ type ที่เจ้าของกำหนดและ parse ที่ขอบระบบ |
| `no-reflect-apply` | `Reflect.apply` |
| `no-reflect-get` | `Reflect.get` |
| `no-runtime-typeof` | เช็ก `typeof` ตอนรัน ให้ decode ข้อมูลภายนอกเป็น type ที่มีความหมายที่ขอบระบบ |
| `no-shape-in-symbol-names` | คำว่า "shape" ในชื่อตัวแปร/ฟังก์ชัน/type |
| `no-unknown-parameters` | พารามิเตอร์ที่ประกาศเป็น `unknown` (ยกเว้น `cause` และ type guard) |
| `no-unknown-returns` | ฟังก์ชันที่ประกาศคืน `unknown` หรือ `Promise<unknown>` |
| `no-unknown-type-aliases` | type alias ที่ resolve เป็น `unknown` |
| `no-unsafe-dictionary-type` | dictionary ที่ค่าเป็น `unknown`, `any`, `object`, `{}` |
| `no-widen-then-assert` | ขยาย type ของค่าที่รู้แล้ว แล้วค่อย assert ลงมาแคบ |
| `require-readable-spacing` | บังคับเว้นบรรทัดอย่างอ่านง่ายระหว่างกลุ่ม statement |
| `require-safety-comment-for-type-assertion` | ทุก type assertion (ยกเว้น `as const`) ต้องมี comment `SAFETY:` |

ชุด Effect (เปิดเฉพาะเมื่อโปรเจกต์ใช้ `effect` หรือผู้ใช้ขอ): `no-manual-effect-error-tag`, `no-manual-tag-comparison`, `no-manual-tagged-construction`, `no-service-constructor-imports`, `prefer-effect-match`

**anti-slop-react** (`tools/oxlint/anti-slop-react/`) เขียนเพิ่มเอง ไม่แก้ rule ต้นทาง

| Rule | ระดับ | ห้ามอะไร |
|---|---|---|
| `no-hardcoded-colour-in-classname` | error | สีหรือ radius แบบ arbitrary ใน className (`bg-[#fff]`, `text-[rgb(...)]`, `rounded-[4px]`) ใช้ token แทน ค่าที่อ่านจาก `var(--x)`, `rounded-[50%]`, `rounded-[999px]` ผ่านได้ |
| `no-fetch-in-effect` | error | เรียก `fetch` ตรงๆ ใน `useEffect`/`useLayoutEffect` |
| `no-unneeded-use-client` | warn | ใส่ `"use client"` ในไฟล์ที่ไม่มี hook, handler `on*`, browser global, `createContext` หรือ `<lib.Component>` |

**ตัวเสริมแบบเลือกเอง:** `@cloudflare/oxlint-config` (rule แบบ type-aware เช่น floating promise, `no-unsafe-*`) ไม่ติดตั้งให้เป็นค่าเริ่มต้น เพราะต้องมีตัวรัน type-aware และ preset ยังใหม่ รายละเอียดเทียบใน [frontend-base.md](.claude/skills/setup-guardrails/references/frontend-base.md)

ตั้งค่า Oxlint ใน [frontend-oxlint-config.md](.claude/skills/setup-guardrails/references/frontend-oxlint-config.md) วิธีอัปเดต anti-slop จาก upstream ใน [anti-slop-update.md](.claude/skills/setup-guardrails/references/anti-slop-update.md) (ต้นทางของ anti-slop ไม่ทราบ ดู `assets/anti-slop/UPSTREAM.md`)

### 2.3 Hook ของ Claude Code (`.claude/hooks/guardrails/`)

- **`PostToolUse`** (หลัง `Edit`/`Write`): ตรวจไฟล์ที่เพิ่งแก้ตามนามสกุลที่ตั้งใน `.claude/guardrails.json` ถ้าไม่ผ่านจะ block (exit 2) และส่งข้อความกลับให้ Claude แก้
- **`Stop`**: รัน `fullCheck` ก่อนปล่อยให้ Claude หยุด ถ้า fail จะ block
- กันวนลูป: Stop hook ที่ block ไปแล้วหนึ่งรอบ รอบถัดไปจะแค่รายงานผลและไม่ block ซ้ำ
- ถ้าเครื่องมือหาย (ไม่มี `.venv` หรือ `node_modules`) จะบอกให้ติดตั้ง ไม่ค้างเงียบๆ
- ถ้าไม่มี `guardrails.json` จะบอกว่าต้องสร้างอะไร
- คำสั่งรันผ่าน shell ของระบบ (cmd.exe บน Windows) ให้เขียนคำสั่งให้ใช้ได้ที่นั่น

---

## 3. backend-fastapi

กฎ 5 ข้อหลัก

1. **Route บาง** parse request แล้วเรียก service หนึ่งฟังก์ชัน แล้วคืน `response_model` ไม่มี query ไม่มีกฎธุรกิจใน route
2. **มีโมดูลเดียวที่ตัดสินสิทธิ์** ทุก endpoint ที่แตะทรัพยากรที่มีเจ้าของต้องผ่านโมดูลนี้ ไม่มีสิทธิ์ = 404 (ไม่ใช่ 403) เพื่อไม่ให้เดา id ได้
3. **error รูปแบบเดียว** `ApiProblem(status, code)` ตัวเดียว และ handler เดียวแปลงเป็น `{"error": {"code": ...}}` ห้ามรั่วรายละเอียดภายในใน 500
4. **งานช้าหรือไม่เสถียรไปคิว** request ไม่รอ OCR, LLM, การสแกน, การเรียกบุคคลที่สาม งานถูกส่งอย่างน้อยหนึ่งครั้ง ทุกขั้นต้องรันซ้ำได้อย่างปลอดภัย
5. **เปลี่ยน schema ผ่าน Alembic เท่านั้น**

**ขอบเขต**
- เฉพาะ `integrations/<vendor>/` ที่เรียก API หรือ import SDK ของ vendor นั้น ที่อื่นพึ่ง interface เล็กๆ (Protocol) และรับ implementation ที่ฉีดเข้ามา พร้อม fake สำหรับ test
- ตรวจค่าที่ได้จาก LLM หรือระบบภายนอกก่อนบันทึกเสมอ
- ค่าตั้งผ่านตัวแปรสภาพแวดล้อมและ settings class เดียวที่มีขอบเขตของค่า ความลับไม่อยู่ในโค้ด log หรือ error
- ทุก request และ job log correlation id

**Checklist เพิ่ม endpoint:** schema (ห้ามฟิลด์เกิน, จำกัดความยาว) → service → ตรวจสิทธิ์ก่อน → route (`response_model`, status code ชัด, CSRF/auth) → test (สำเร็จ, validation ผิด, ผู้ใช้อื่นได้ 404) → เพิ่มแถวในตารางทดสอบสิทธิ์ → อัปเดต API contract และ `.env.example`

รายละเอียดใน `references/`: [layers](.claude/skills/backend-fastapi/references/layers.md), [access-control](.claude/skills/backend-fastapi/references/access-control.md), [errors](.claude/skills/backend-fastapi/references/errors.md), [jobs](.claude/skills/backend-fastapi/references/jobs.md), [migrations](.claude/skills/backend-fastapi/references/migrations.md), [testing](.claude/skills/backend-fastapi/references/testing.md)

กฎที่ลงลึก เช่น
- **Layers:** โค้ดเรียกจากบนลงล่าง ชั้นล่างไม่ import ชั้นบน `service.py` ไม่ import ชนิด request/response ของ FastAPI
- **Access:** ระดับสิทธิ์นิยามครั้งเดียว (`view < edit < owner`) เทียบด้วยลำดับ admin ไม่ข้ามความเป็นเจ้าของข้อมูลส่วนตัวถ้า requirement ไม่ได้บอก ห้ามรับ id เจ้าของจาก body รายการต้องกรองผ่าน helper ของโมดูลสิทธิ์
- **Jobs:** worker เป็นโปรเซสแยกใช้โค้ดเดียวกัน คิวต้องไม่ทำงานหายเมื่อ worker ตาย retry มีดีเลย์และจำนวนจำกัด แล้วเข้า dead-letter พร้อมเหตุผล ใช้ state machine ชื่อชัดที่เดียว ส่งผ่านคิวเป็น id ไม่ใช่สำเนาข้อมูล จัดการ SIGTERM
- **Migrations:** หนึ่งการเปลี่ยนต่อหนึ่ง migration ห้ามแก้ migration ที่ใช้ไปแล้ว autogenerate แล้วต้องอ่านตรวจ เพิ่มคอลัมน์แบบ nullable → backfill → ค่อยเข้มงวด เวลาเก็บเป็น UTC ห้าม `create_all()` ใน production และห้ามแก้ schema ด้วย SQL มือกับ DB จริง
- **Testing:** test service โดยตรง, test API ไม่กี่ตัวต่อ endpoint, ตารางทดสอบสิทธิ์ที่รันทุก route, test worker ด้วย fake รวมกรณีส่งซ้ำ ตั้งชื่อ test ตามพฤติกรรม ห้าม `time.sleep` bug fix เริ่มด้วย test ที่ fail

---

## 4. frontend-nextjs

กฎ 5 ข้อหลัก

1. **API client ตัวเดียว** ทุกการเรียก backend อยู่ในโมดูลเดียวที่ดูแล base URL, cookie, CSRF, การแปลง error และ type component ห้ามเรียก `fetch` เอง
2. **Server ก่อน** component เป็น server component จนกว่าจะต้องใช้ state, effect, event handler หรือ browser API ใส่ `"use client"` ที่ component เล็กที่สุดที่ต้องใช้ ไม่ใส่ที่ page
3. **เบราว์เซอร์คุยกับ API ของเราเท่านั้น** ห้ามเรียกบริการภายนอกหรือภายในตรงจากเบราว์เซอร์
4. **type มาจากที่เดียว** ชนิดของ request/response นิยามครั้งเดียวข้าง client ข้อมูลที่ไม่รู้ชนิด decode ที่ขอบระบบครั้งเดียว ห้ามเช็ก `typeof` กระจายหรือ cast
5. **ทดสอบพฤติกรรมผ่าน role และ label**

**Checklist เพิ่มหน้า:** route ใน `app/` (page เป็น server component) → component ใน `components/<feature>/` (หนึ่ง component ต่อไฟล์) → ข้อมูลผ่าน API client → loading เป็น skeleton รูปร่างเดียวกับเนื้อหา และ error เป็น `role="alert"` → ใช้ token และชุดปุ่มกลาง ไม่เพิ่มไฟล์ CSS → test ข้างไฟล์ → รัน check ทั้งโปรเจกต์

**ห้ามเด็ดขาด:** `fetch` ใน `useEffect` เพื่อโหลดข้อมูล, `any` / `as unknown as T` / `@ts-ignore` / ปิด rule เพื่อให้ type ผ่าน, คัดลอก props เข้า `useState` แล้วซิงก์ด้วย effect (ให้คำนวณจาก props), ทำกฎธุรกิจซ้ำกับ backend

รายละเอียดใน `references/`: [structure](.claude/skills/frontend-nextjs/references/structure.md), [data-and-state](.claude/skills/frontend-nextjs/references/data-and-state.md), [testing](.claude/skills/frontend-nextjs/references/testing.md)

- **Structure:** `app/` (route, route group เช่น `(app)` กับ `(auth)`), `components/<feature>/`, `lib/api-client`, `lib/auth` ผลักขอบเขต client ลงล่าง ส่ง props ที่ serialize ได้จาก server ไป client ไม่ import โมดูล server-only เข้าไฟล์ client props เป็น type ที่มีชื่อ เลือก composition แทน prop boolean จำนวนมาก
- **Data และ state:** error เป็น `ApiError` มี `code` ที่คงที่ UI แปลง code เป็นข้อความ ห้ามโชว์ข้อความดิบจากเซิร์ฟเวอร์ โหลดข้อมูลเริ่มต้นด้วย server component ฝั่ง client โหลดผ่าน API client จาก event หรือ hook ที่มีสถานะ loading/error/empty ชัด state อยู่ใกล้ที่สุดเท่าที่ทำได้ ค่าที่แชร์ได้ (filter, panel) เก็บใน URL มี session provider ตัวเดียว ฟอร์ม validate ฝั่ง client ด้วยกฎเดียวกับ backend แต่ backend ตัดสินเสมอ ปุ่ม submit ปิดตอนรอ แสดงข้อผิดพลาดข้างช่อง `role="alert"` และไม่ล้างสิ่งที่ผู้ใช้พิมพ์
- **Testing:** ใช้ Vitest + Testing Library ค้นหา element ด้วย role และชื่อ ไม่ใช้ class หรือ test id ยืนยันผลที่เห็นและ focus ไม่ใช่ state ภายใน fake เฉพาะขอบเครือข่าย ห้าม mock module ของตัวเอง test คีย์บอร์ด (Escape ปิด, focus กลับ, Tab ไม่หลุด modal) ครอบคลุม loading/empty/error/success

---

## 5. ui-design

ตัดสินหน้าตาจาก token และกฎงานฝีมือ ไม่เดาทีละ component

**กฎหลัก**
- สี, radius, เงา, ระยะเวลา motion มาจาก token ห้ามเขียนค่าสีหรือ radius ตรงๆ ใน component (`color-mix(... var(--x) ...)` ได้)
- ใช้ Tailwind utility ใน component ไม่เพิ่มไฟล์ CSS หรือ class rule
- ใช้ชุดปุ่มกลางชุดเดียว ไม่คิดหน้าตาปุ่มใหม่
- ก่อนแต่งอะไร อ่านไฟล์ token ของโปรเจกต์และดูสองหน้าที่มีอยู่
- สี text ต้อง contrast อย่างน้อย 4.5:1 ทั้งโหมดสว่างและมืด พื้นที่กดบนจอสัมผัสอย่างน้อย 40px มี focus ring ที่มองเห็นเสมอ เคารพ reduced motion
- ออกแบบแบบ phone ก่อน แล้วค่อยขยาย
- ห้ามบอกสถานะด้วยสีอย่างเดียว ต้องมีไอคอนหรือข้อความ
- ข้อความไทย: ตั้ง `lang="th"`, ใช้ฟอนต์ที่รองรับไทย (เช่น Noto Sans Thai) คู่กับฟอนต์ละติน โหลดผ่าน `next/font` ให้ line-height มากกว่าละติน และตรวจว่าวรรณยุกต์ไม่ถูกตัด

รายละเอียดใน `references/`: [tokens](.claude/skills/ui-design/references/tokens.md), [responsive](.claude/skills/ui-design/references/responsive.md), [accessibility](.claude/skills/ui-design/references/accessibility.md)

- **Tokens:** token อยู่ที่เดียวและเปิดให้ Tailwind ใช้ ต้องมีค่าทั้งโหมดสว่างและมืด สีกลางมีโทนเล็กน้อย (ไม่ใช้ `#808080` ล้วน) สีสถานะผ่าน contrast และมีไอคอนหรือข้อความ ระยะห่างตามตาราง 4px ต้องการสีใหม่ให้เพิ่ม token ก่อน ไม่แต่งเฉพาะที่ ปุ่มมาจากโมดูลเดียว (ปกติสูง 44px, เล็ก 40px, ไอคอน 40px)
- **Responsive:** ตั้งชื่อ variant ของขนาดจอครั้งเดียว (phone/tablet/wide) และ `touch:` สำหรับ pointer หยาบ ช่อง input ขนาดอย่างน้อย 16px บนจอสัมผัสกัน iOS ซูม ไม่มีความกว้างคงที่ที่ล้น 360px ตารางกลายเป็นการ์ดหรือเลื่อนภายในกล่อง กันเลย์เอาต์กระโดด dialog พอดีหน้าจอ
- **Accessibility:** ใช้ element ที่ถูกต้องก่อน `role`/`aria-*` เท่าที่จำเป็น ปุ่มไอคอนมี `aria-label` ปุ่มสลับใช้ `aria-pressed` dialog ใช้ `<dialog>` + `showModal()` ข้อผิดพลาดใช้ `role="alert"` สถานะทั่วไปใช้ `role="status"` ปิด animation เมื่อ `prefers-reduced-motion`

### กฎงานฝีมือ 30 ข้อ ([craft-guidelines.md](.claude/skills/ui-design/references/craft-guidelines.md))

อ่านเฉพาะส่วนที่ตรงกับงาน

| งาน | ส่วน |
|---|---|
| Animation, transition, gesture, ฟีดแบ็กตอนกด | ส่วนที่ 1: Motion และ Interaction (กฎ 1-10) |
| ฟอนต์, line-height, การตัดบรรทัด, ตัวเลข | ส่วนที่ 2: Typography และ Text Layout (กฎ 11-20) |
| radius, เส้นขอบ, การจัดแนว, ระยะห่าง | ส่วนที่ 3: Spatial และ Geometry (กฎ 21-23) |
| สี, เงา, dark mode | ส่วนที่ 4: Color และ Elevation (กฎ 24-26) |
| พื้นที่กด, loading, skeleton, layout shift | ส่วนที่ 5: States, Resilience และ Polish (กฎ 27-30) |

รายชื่อกฎทั้ง 30: 1 Entrances · 2 Buttons (Tactile Feedback) · 3 Wrong Passwords / Error States · 4 Steppers & Wizards · 5 Accordions · 6 GPU-Accelerated Movement · 7 Theme Switches · 8 Tooltips · 9 Flicks & Drags (Physics) · 10 Carousels & Overscroll · 11 Comfortable Line Heights · 12 Box Padding Balance · 13 Element Alignment · 14 Text Alignment Defaults · 15 Optimal Line Length (Measure) · 16 Font Weight Contrast · 17 Vertical Text Spacing · 18 Proximity & Grouping · 19 Button & Input Proportions · 20 Marketing & Landing Page Scale · 21 Concentric Border Radius · 22 Hairline Translucent Borders · 23 Optical Alignment · 24 Tinted Neutrals · 25 Layered Shadows · 26 Dark Mode Elevation & Desaturation · 27 Tabular Numbers · 28 Generous Hit Areas · 29 Optimistic UI & Content-Matched Skeletons · 30 Zero Layout Shift (CLS Prevention)

---

## กฎที่ยังไม่ถูกบังคับด้วยเครื่อง

กฎเหล่านี้อยู่ใน skill เท่านั้น เครื่องยังตรวจไม่ได้ จึงต้องพึ่งการรีวิว

- วิธีแบ่ง layer และการวางโค้ดว่าอะไรเป็น "กฎธุรกิจ"
- การออกแบบโมเดลสิทธิ์
- งานช้าควรไปคิวหรือไม่
- ครบถ้วนของตารางทดสอบสิทธิ์
- `TODO` ที่ไม่มี task id, `Any` ที่ไม่ได้ปิด, พารามิเตอร์ที่ไม่ได้ใช้, `except` กว้าง, non-null `!` (ตรวจได้ด้วย ruff หรือ Oxlint แต่ยังไม่ได้เปิด)
- ข้อจำกัดของ rule ที่มี: structure test ไม่เห็นการ import SQLAlchemy ด้วยชื่ออื่นหรือ `session.get`; rule เรื่องสีไม่เห็น class ที่เก็บในตัวแปร, `style` แบบ inline หรือ palette class; `no-unneeded-use-client` เป็นการเดาจากรูปแบบโค้ด

## สิ่งที่ยังไม่ได้พิสูจน์

ยังไม่ได้ทดลองกับเซสชัน Claude ใหม่ว่า skill ถูกโหลดเองจาก `description` หรือไม่ มีขั้นตอนทดลองด้วยมือใน [trial-results.md](docs/superpowers/trials/2026-12-03-trial-results.md)

## โครงสร้างโฟลเดอร์

```
.claude/skills/
  no-shortcuts/       SKILL.md, references/{comments,comment-slop,when-lint-fails}.md
  setup-guardrails/   SKILL.md, scripts/, references/, assets/{python,typescript,anti-slop,oxlint-react,hooks}
  backend-fastapi/    SKILL.md, references/
  frontend-nextjs/    SKILL.md, references/
  ui-design/          SKILL.md, references/
scripts/validate-skills.mjs   ตรวจ frontmatter, ความยาว, ลิงก์ของทุก skill
docs/superpowers/             design, plan, ผลทดลอง
```

## การทดสอบ

```
node scripts/validate-skills.mjs .claude/skills
node --test scripts/validate-skills.test.mjs .claude/skills/setup-guardrails/scripts/install.test.mjs .claude/skills/setup-guardrails/scripts/run-checks.test.mjs .claude/skills/setup-guardrails/scripts/check-suppressions-ts.test.mjs
python -m pytest .claude/skills/setup-guardrails/assets/python/test_check_suppressions.py
```

test ของ rule ใน `anti-slop-react` ต้องตั้ง `OXLINT_DIR` ให้ชี้โฟลเดอร์ที่มี `node_modules` ของ `oxlint` และ `@oxlint/plugins` เวอร์ชันเดียวกัน (ดู `assets/oxlint-react/README.md`) แล้วรัน `node --test .claude/skills/setup-guardrails/scripts/oxlint-react.test.mjs`
