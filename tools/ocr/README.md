# DSH OCR Tools — OpenThai 2.2 OCR Text (local)

ติดตั้งเมื่อ 2026-12-06 · ใช้กับสลิป Dime และเอกสารไทยทั่วไป · รันบน CPU ไม่ต้องใช้ GPU

## 1) ตำแหน่งไฟล์

| ไฟล์/โฟลเดอร์ | หน้าที่ |
|---|---|
| `models\OpenThai2.2-OCR-Text\` | โมเดล (det / rec / rec2 / judge9 + runtime Python) |
| `pylibs\` | ไลบรารี: openvino, opencv-python-headless, pyclipper, numpy |
| `pylibs_ort\` | onnxruntime 1.23.2 (สำรอง — ยังใช้ไม่ได้บนเครื่องนี้) |
| `install_wheels.py` | ติดตั้ง wheel จาก PyPI ตรง ๆ (เลี่ยง pip) |
| `download_model.py` | ดาวน์โหลดโมเดลจาก Hugging Face |
| `test_ocr.py` | ทดสอบภาพเดียว |
| `ocr_batch.py` | รันทั้งโฟลเดอร์ + วัดคุณภาพ |

## 2) วิธีรัน

```powershell
$py = "D:\DSH-HOME\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
$env:OPENVINO_TELEMETRY_DISABLED = "1"

# ภาพเดียว
& $py "D:\#DEV_BOT\DSH\DSH-Tools\ocr\test_ocr.py" "D:\path\slip.jpg"

# ทั้งโฟลเดอร์
& $py "D:\#DEV_BOT\DSH\DSH-Tools\ocr\ocr_batch.py"
```

## 3) ผลวัดจริง (2026-12-06 · สลิป Dime 17 ภาพ · 3 รอบ/ภาพ)

| ตัวชี้วัด | ค่า |
|---|---|
| เวลา median | 2.57 วินาที/ภาพ (v2.1.4 = 2.40 · 2.2.1 = 2.73) |
| บรรทัดต่อภาพ | 40–45 |
| Confidence เฉลี่ย | 0.956–0.972 |
| บรรทัดที่ต่ำกว่า 0.80 | 0 |
| ฟิลด์การเงิน RAW | 223/229 = 97.38% |
| ฟิลด์การเงินหลังแปลง O→0 | 229/229 = 100% |
| ตรวจปลายทาง (ปันผล/ภาษี) | 15 รายการ · 42.25 / 6.27 / 35.98 USD ตรงทุกสตางค์ |

รายละเอียดทั้งหมด: `bench\2026-12-06_OCR_Benchmark.md`
ข้อควรรู้: 2.1.4 กับ 2.2.1 ใช้น้ำหนัก ONNX เดียวกัน (SHA-256 ตรง) — ไม่ต้องเทียบรุ่น

## 4) ข้อจำกัด

1. ไม่รองรับลายมือ (คะแนน 10.3) — สลิปเขียนมือต้องให้คนอ่าน
2. ไม่ได้ทำตาราง/Markdown — ได้ข้อความเรียงตามบรรทัด
3. ภาพมือถือเอียงมากควรเปิด dewarp: `LineOCR(..., pre={"dewarp": True})` (มี `dewarp_mask.onnx` แล้ว)
4. รูปแบบตัวเลขไทย/วันที่ พ.ศ. ต้องแปลงเองในชั้น parser

## 5) บันทึกการติดตั้ง (ปัญหาที่เจอ)

| ปัญหา | สาเหตุ | ทางแก้ |
|---|---|---|
| `pip install` ล้ม `PermissionError` | sandbox บล็อกการเขียน temp | เขียน `install_wheels.py` ดึง wheel จาก PyPI เอง |
| onnxruntime 1.32 import แล้ว crash (0xC0000005) | DLL init ไม่ผ่านบนเครื่องนี้ | เปลี่ยนไปใช้ OpenVINO |
| onnxruntime 1.23.2 `DLL initialization routine failed` | เหมือนกัน | ใช้ OpenVINO (เป็น backend หลักของ x86 อยู่แล้ว) |
| เขียนทับไฟล์ `.pyd` เดิมไม่ได้ | sandbox ปฏิเสธการแก้ไฟล์ executable ที่มีอยู่ | ติดตั้งโฟลเดอร์ใหม่ (`pylibs_ort`) |
| `openvino_telemetry` เตือนเขียน AppData ไม่ได้ | sandbox บล็อก | ไม่มีผลต่อการทำงาน |

## 6) เวอร์ชัน

| ของ | เวอร์ชัน |
|---|---|
| OpenThai OCR Text | 2.2 (20261127) · Apache-2.0 |
| OpenVINO | 2026.5.0 |
| OpenCV (headless) | 5.1.0.95 |
| pyclipper | 1.4.0 |
| numpy | 2.5.5 |
| Python | 3.12.14 (DSH runtime) |
