export const SCHOOL = {
  name: "SMA Negeri 2 Harapan Bangsa",
  year: "2026/2027",
  sem: "Ganjil",
};

export const STUDENTS_LIST = [
  { id: "s1", name: "Noffarizy Nabil Sani", nis: "2024.0401", peran: "Ketua Kelas", statusHadir: "Hadir" },
  { id: "s2", name: "Alya Safitri", nis: "2024.0402", peran: "Wakil Ketua", statusHadir: "Hadir" },
  { id: "s3", name: "Dion Nugroho", nis: "2024.0403", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s4", name: "Siti Rahma", nis: "2024.0404", peran: "Anggota", statusHadir: "Izin" },
  { id: "s5", name: "Budi Santoso", nis: "2024.0405", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s6", name: "Dewi Lestari", nis: "2024.0406", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s7", name: "Fajar Ramadhan", nis: "2024.0407", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s8", name: "Gita Cahyani", nis: "2024.0408", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s9", name: "Hendra Wijaya", nis: "2024.0409", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s10", name: "Indah Permata", nis: "2024.0410", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s11", name: "Joko Anwar", nis: "2024.0411", peran: "Anggota", statusHadir: "Alpa" },
  { id: "s12", name: "Kartika Putri", nis: "2024.0412", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s13", name: "Lukman Hakim", nis: "2024.0413", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s14", name: "Maya Anggraini", nis: "2024.0414", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s15", name: "Naufal Alfarisi", nis: "2024.0415", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s16", name: "Olivia Natania", nis: "2024.0416", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s17", name: "Pandu Wicaksono", nis: "2024.0417", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s18", name: "Qanita Zahra", nis: "2024.0418", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s19", name: "Rehan Pratama", nis: "2024.0419", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s20", name: "Salma Salsabila", nis: "2024.0420", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s21", name: "Tegar Saputra", nis: "2024.0421", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s22", name: "Utami Dewi", nis: "2024.0422", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s23", name: "Vino G. Bastian", nis: "2024.0423", peran: "Anggota", statusHadir: "Izin" },
  { id: "s24", name: "Wulan Guritno", nis: "2024.0424", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s25", name: "Yoga Pratama", nis: "2024.0425", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s26", name: "Zaskia Gotix", nis: "2024.0426", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s27", name: "Ahmad Dhani", nis: "2024.0427", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s28", name: "Bella Saphira", nis: "2024.0428", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s29", name: "Chandra Li", nis: "2024.0429", peran: "Anggota", statusHadir: "Hadir" },
  { id: "s30", name: "Dian Sastro", nis: "2024.0430", peran: "Anggota", statusHadir: "Hadir" },
];

export const USERS_MAP = {
  siswa: { name: "Noffarizy Nabil Sani", role: "Siswa (XI RPL)", nis: "2024.0401", email: "nabil.sani@sekolah.edu" },
  guru: { name: "Sari Wulandari, S.Pd", role: "Guru Mata Pelajaran", nis: "NIP. 19850722", email: "sari.wulandari@sekolah.edu" },
  admin: { name: "Administrator Sistem", role: "Admin Utama IT", nis: "ADM.001", email: "admin@sekolah.edu" },
};

export const SUBJECTS = [
  { id: "m1", name: "Bahasa Indonesia", color: "bg-[#345BA8]", materi: "Modul 1: Struktur dan Kaidah Kebahasaan Teks Prosedur & Eksplanasi." },
  { id: "m4", name: "Matematika", color: "bg-[#345BA8]", materi: "Modul 2: Matriks, Transformasi Geometri, dan Barisan Aritmatika." },
  { id: "k1", name: "Pemrograman Web & Perangkat Bergerak", color: "bg-[#FFD93D] text-slate-900", materi: "Modul 3: Pengembangan REST API & Integrasi Frontend React." },
];

export const ATTENDANCE_HISTORY = [
  { date: "20 November 2026", subject: "Produk Kreatif & Kewirausahaan (PKK)", status: "Hadir", time: "06:51 WIB", ket: "Radius 14m (Valid GPS)" },
  { date: "19 November 2026", subject: "Pemodelan Perangkat Lunak", status: "Hadir", time: "06:55 WIB", ket: "Radius 19m (Valid GPS)" },
  { date: "18 November 2026", subject: "Pemrograman Berorientasi Objek (PBO)", status: "Terlambat (6 mnt)", time: "07:06 WIB", ket: "Radius 22m (Valid GPS)" },
  { date: "17 November 2026", subject: "Basis Data (Database)", status: "Hadir", time: "06:48 WIB", ket: "Radius 16m (Valid GPS)" },
  { date: "16 November 2026", subject: "Pemrograman Web & Perangkat Bergerak", status: "Hadir", time: "06:53 WIB", ket: "Radius 21m (Valid GPS)" },
  { date: "13 November 2026", subject: "Produk Kreatif & Kewirausahaan (PKK)", status: "Hadir", time: "06:57 WIB", ket: "Radius 18m (Valid GPS)" },
  { date: "12 November 2026", subject: "Pemodelan Perangkat Lunak", status: "Hadir", time: "06:49 WIB", ket: "Radius 12m (Valid GPS)" },
  { date: "11 November 2026", subject: "Pemrograman Berorientasi Objek (PBO)", status: "Hadir", time: "06:54 WIB", ket: "Radius 25m (Valid GPS)" },
  { date: "10 November 2026", subject: "Basis Data (Database)", status: "Terlambat (4 mnt)", time: "07:04 WIB", ket: "Radius 20m (Valid GPS)" },
  { date: "09 November 2026", subject: "Pemrograman Web & Perangkat Bergerak", status: "Hadir", time: "06:50 WIB", ket: "Radius 15m (Valid GPS)" },
];

export const ASSIGNMENTS = [
  { id: "a1", subj: "k1", title: "Membuat REST API & Integrasi Frontend React", instr: "Bangun fitur CRUD sederhana menggunakan NestJS dan tampilkan datanya di React. Unggah proyek dalam format .zip.", deadline: "28 November 2026", status: "Belum Dikerjakan", score: null },
  { id: "a2", subj: "m1", title: "Analisis Struktur & Kaidah Kebahasaan Teks Eksplanasi", instr: "Jelaskan struktur utama teks eksplanasi beserta contoh masing-masing bagian dalam 3 paragraf singkat.", deadline: "26 November 2026", status: "Belum Dikerjakan", score: null },
  { id: "a3", subj: "k2", title: "Perancangan ERD & Query SQL Sistem Perpustakaan", instr: "Buat diagram ERD beserta file .sql untuk tabel buku, anggota, dan peminjaman. Upload file laporan dan SQL-nya.", deadline: "30 November 2026", status: "Belum Dikerjakan", score: null },
  { id: "a4", subj: "m4", title: "Penyelesaian Soal Matriks & Determinan Ordo 2x2", instr: "Hitung nilai determinan dan invers dari matriks A = [[4, 2], [3, 2]], tuliskan langkah perhitungannya.", deadline: "27 November 2026", status: "Belum Dikerjakan", score: null },
  { id: "a5", subj: "k5", title: "Proposal Bisnis & Desain Kemasan Produk Digital", instr: "Susun proposal rencana usaha dan unggah file presentasi (.pdf atau .pptx) maksimal 10 slide.", deadline: "02 Desember 2026", status: "Belum Dikerjakan", score: null },
];

export const WEEKLY_SCHEDULE = {
  Senin: [
    { id: "sen1", subject: "Upacara & Pembinaan Wali Kelas", time: "07:00 - 07:45", teacher: "Wali Kelas XI RPL", status: "Wajib", myAttendance: null },
    { id: "sen2", subject: "Pemrograman Web & Perangkat Bergerak", time: "07:45 - 10:00", teacher: "Bu Sari, S.Kom", status: "Kejuruan", myAttendance: null },
    { id: "sen3", subject: "Bahasa Indonesia", time: "10:15 - 11:45", teacher: "Bu Lestari, S.Pd", status: "Umum", myAttendance: null },
    { id: "sen4", subject: "Pendidikan Pancasila (PPKn)", time: "12:30 - 14:00", teacher: "Pak Dimas, S.Pd", status: "Umum", myAttendance: null },
  ],
  Selasa: [
    { id: "sel1", subject: "Basis Data (Database)", time: "07:00 - 09:15", teacher: "Pak Hendra, S.Kom", status: "Kejuruan", myAttendance: null },
    { id: "sel2", subject: "Matematika", time: "09:30 - 11:45", teacher: "Bu Rina, S.Pd", status: "Umum", myAttendance: null },
    { id: "sel3", subject: "Bahasa Jawa", time: "12:30 - 14:00", teacher: "Pak Bambang, S.Pd", status: "Umum", myAttendance: null },
  ],
  Rabu: [
    { id: "rab1", subject: "Pemrograman Berorientasi Objek (PBO)", time: "07:00 - 10:00", teacher: "Bu Sari, S.Kom", status: "Kejuruan", myAttendance: null },
    { id: "rab2", subject: "Bahasa Inggris", time: "10:15 - 11:45", teacher: "Miss Anita, S.Pd", status: "Umum", myAttendance: null },
    { id: "rab3", subject: "Sejarah", time: "12:30 - 14:00", teacher: "Pak Agus, S.Pd", status: "Umum", myAttendance: null },
  ],
  Kamis: [
    { id: "kam1", subject: "Pemodelan Perangkat Lunak", time: "07:00 - 09:15", teacher: "Pak Hendra, S.Kom", status: "Kejuruan", myAttendance: null },
    { id: "kam2", subject: "Pendidikan Agama & Budi Pekerti", time: "09:30 - 11:45", teacher: "Pak Ustadz Fauzi", status: "Umum", myAttendance: null },
    { id: "kam3", subject: "PJOK / Seni Budaya", time: "12:30 - 14:00", teacher: "Pak Rizal, S.Or", status: "Umum", myAttendance: null },
  ],
  Jumat: [
    { id: "jum1", subject: "Produk Kreatif & Kewirausahaan (PKK)", time: "07:00 - 09:30", teacher: "Bu Maya, S.E", status: "Kejuruan", myAttendance: null },
    { id: "jum2", subject: "Praktikum Proyek Kelas & Evaluasi Mingguan", time: "09:45 - 11:15", teacher: "Tim Guru Produktif", status: "Kejuruan", myAttendance: null },
  ],
};

export const SESSIONS = WEEKLY_SCHEDULE.Senin;
