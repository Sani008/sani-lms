# Dokumentasi API & Rancangan Tabel Modul LMS (`lms-web` / `backend/src/lms`)

Dokumen ini berisi kontrak API (Request & Response JSON) serta rancangan skema database untuk modul LMS sebagai acuan integrasi dengan backend terpusat (NestJS + Prisma).

---

## 1. Rancangan Tabel Database (`prisma/schema.prisma`)

Seluruh tabel menggunakan awalan `lms_` dan merujuk ke `User.id` pada tabel inti.

```prisma
model LmsSubject {
  id          String   @id @default(uuid())
  name        String
  className   String   @map("class_name")
  teacherId   String   @map("teacher_id")
  createdAt   DateTime @default(now()) @map("created_at")

  materials   LmsMaterial[]
  assignments LmsAssignment[]

  @@map("lms_subjects")
}

model LmsMaterial {
  id          String   @id @default(uuid())
  subjectId   String   @map("subject_id")
  title       String
  content     String   @db.Text
  uploadedBy  String   @map("uploaded_by")
  createdAt   DateTime @default(now()) @map("created_at")

  subject     LmsSubject @relation(fields: [subjectId], references: [id], onDelete: Cascade)

  @@map("lms_materials")
}

model LmsAssignment {
  id          String   @id @default(uuid())
  subjectId   String   @map("subject_id")
  title       String
  instruction String   @db.Text
  deadline    DateTime
  createdBy   String   @map("created_by")
  createdAt   DateTime @default(now()) @map("created_at")

  subject     LmsSubject      @relation(fields: [subjectId], references: [id], onDelete: Cascade)
  submissions LmsSubmission[]

  @@map("lms_assignments")
}

model LmsSubmission {
  id           String   @id @default(uuid())
  assignmentId String   @map("assignment_id")
  studentId    String   @map("student_id")
  answerText   String?  @db.Text @map("answer_text")
  status       String   @default("SUBMITTED") // SUBMITTED | GRADED
  score        Int?
  submittedAt  DateTime @default(now()) @map("submitted_at")

  assignment   LmsAssignment @relation(fields: [assignmentId], references: [id], onDelete: Cascade)

  @@map("lms_submissions")
}

model LmsActivityLog {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  action    String   // UPLOAD_MATERIAL | CREATE_TASK | SUBMIT_TASK | GRADE_TASK
  detail    String
  createdAt DateTime @default(now()) @map("created_at")

  @@map("lms_activity_logs")
}
```

---

## 2. Daftar Endpoint API LMS

Semua endpoint wajib menyertakan cookie autentikasi (`credentials: 'include'`) dan dicek melalui Guard NestJS.

### A. Materi Pembelajaran

#### 1. Ambil Daftar Materi
* **Endpoint:** `GET /lms/materials`
* **Akses:** Semua role (`siswa`, `guru`, `admin`)
* **Response (200 OK):**
```json
[
  {
    "id": "mat-001",
    "subjectId": "sub-001",
    "subjectName": "Pemrograman Web",
    "title": "Pengenalan React & Vite",
    "content": "Ringkasan materi tentang komponen, state, dan props pada React.",
    "uploadedBy": "Bu Sari",
    "createdAt": "2026-10-20T08:00:00.000Z"
  }
]
```

#### 2. Unggah Materi Baru
* **Endpoint:** `POST /lms/materials`
* **Akses:** Khusus `guru` dan `admin`
* **Request Body:**
```json
{
  "subjectId": "sub-001",
  "title": "Dasar REST API dengan NestJS",
  "content": "Penjelasan tentang controller, service, dan DTO di NestJS."
}
```
* **Response (201 Created):**
```json
{
  "message": "Materi berhasil diunggah",
  "data": {
    "id": "mat-002",
    "subjectId": "sub-001",
    "title": "Dasar REST API dengan NestJS",
    "createdAt": "2026-10-21T09:30:00.000Z"
  }
}
```

---

### B. Tugas & Pengumpulan

#### 3. Ambil Daftar Tugas
* **Endpoint:** `GET /lms/assignments`
* **Akses:** Semua role (`siswa` melihat status miliknya; `guru` melihat daftar tugas kelasnya)
* **Response (200 OK):**
```json
[
  {
    "id": "asg-001",
    "subjectId": "sub-001",
    "subjectName": "Pemrograman Web",
    "title": "Membuat Halaman Dashboard",
    "instruction": "Buat tampilan dashboard responsif menggunakan Tailwind CSS.",
    "deadline": "2026-10-25T23:59:00.000Z",
    "mySubmission": {
      "status": "GRADED",
      "score": 95
    }
  }
]
```

#### 4. Buat Tugas Baru
* **Endpoint:** `POST /lms/assignments`
* **Akses:** Khusus `guru` dan `admin`
* **Request Body:**
```json
{
  "subjectId": "sub-001",
  "title": "Latihan Integrasi API",
  "instruction": "Hubungkan komponen frontend dengan endpoint GET /me.",
  "deadline": "2026-10-28T23:59:00.000Z"
}
```
* **Response (201 Created):**
```json
{
  "message": "Tugas berhasil diterbitkan",
  "data": {
    "id": "asg-002",
    "title": "Latihan Integrasi API"
  }
}
```

#### 5. Kumpulkan Tugas (Siswa)
* **Endpoint:** `POST /lms/assignments/:id/submit`
* **Akses:** Khusus `siswa`
* **Request Body:**
```json
{
  "answerText": "[https://github.com/sani/tugas-api-lms](https://github.com/sani/tugas-api-lms)"
}
```
* **Response (201 Created):**
```json
{
  "message": "Tugas berhasil dikumpulkan",
  "status": "SUBMITTED"
}
```

#### 6. Beri Nilai Tugas (Guru)
* **Endpoint:** `PATCH /lms/submissions/:id/grade`
* **Akses:** Khusus `guru` dan `admin`
* **Request Body:**
```json
{
  "score": 92
}
```
* **Response (200 OK):**
```json
{
  "message": "Nilai berhasil disimpan",
  "status": "GRADED",
  "score": 92
}
```

---

### C. Log Aktivitas

#### 7. Ambil Log Aktivitas LMS
* **Endpoint:** `GET /lms/activity-logs`
* **Akses:** Khusus `guru` dan `admin`
* **Response (200 OK):**
```json
[
  {
    "id": "log-001",
    "userId": "usr-12345",
    "userName": "Noffarizy Nabil Sani",
    "action": "SUBMIT_TASK",
    "detail": "Mengumpulkan tugas: Membuat Halaman Dashboard",
    "createdAt": "2026-10-21T10:15:00.000Z"
  }
]
```