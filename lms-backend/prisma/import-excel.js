const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function findExcel(filename) {
  const candidates = [
    path.join(process.env.HOME, 'Downloads', filename),
    path.join(process.env.HOME, 'Desktop', filename),
    path.join(process.env.HOME, filename),
    path.join(__dirname, '..', filename),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(`File ${filename} tidak ditemukan di ~/Downloads, ~/Desktop, atau ~`);
}

function mapSubjectToMajors(subjectName) {
  const s = subjectName.toLowerCase();
  if (s.includes('akuntansi') || s.includes('ekonomi bisnis')) return ['Akuntansi dan Keuangan Lembaga'];
  if (s.includes('kecantikan') || s.includes('spa') || s.includes('perawatan kulit')) return ['KDS'];
  if (s.includes('kuliner') || s.includes('pastry') || s.includes('makanan') || s.includes('tata hidang')) return ['KLN'];
  if (s.includes('perkantoran') || s.includes('korespondensi') || s.includes('administrasi umum')) return ['Manajemen Perkantoran dan Layanan Bisnis'];
  if (s.includes('pemasaran') || s.includes('digital marketing') || s.includes('ritel') || s.includes('penjualan')) return ['Pemasaran'];
  if (s.includes('pplg') || s.includes('pemrograman') || s.includes('basis data') || s.includes('informatika')) return ['Pengembangan Perangkat Lunak dan Gim'];
  if (s.includes('tjkt') || s.includes('jaringan')) return ['TJT'];
  return 'ALL'; // Mapel umum untuk semua jurusan
}

async function main() {
  const siswaPath = findExcel('Data-Siswa.xlsx');
  const guruPath = findExcel('Data-Guru.xlsx');
  console.log('Membaca:', siswaPath, 'dan', guruPath);

  const wbSiswa = XLSX.readFile(siswaPath);
  const rowsSiswa = XLSX.utils.sheet_to_json(wbSiswa.Sheets['Data Siswa']);

  const wbGuru = XLSX.readFile(guruPath);
  const rowsGuru = XLSX.utils.sheet_to_json(wbGuru.Sheets['Data Guru']);

  console.log('Membersihkan data demo lama...');
  await prisma.lmsSubmission.deleteMany();
  await prisma.lmsAssignment.deleteMany();
  await prisma.lmsMaterial.deleteMany();
  await prisma.lmsSubject.deleteMany();
  await prisma.lmsAttendance.deleteMany();
  await prisma.lmsActivityLog.deleteMany();
  await prisma.lmsUser.deleteMany();

  // 1. Insert Admin Default
  await prisma.lmsUser.create({
    data: {
      identifier: 'ADM-001',
      username: 'admin',
      password: '',
      name: 'Administrator Sistem',
      role: 'admin',
      className: 'ALL',
      major: 'Manajemen Sekolah',
    },
  });

  // 2. Insert 300 Siswa
  const majorClassesMap = {};
  for (const row of rowsSiswa) {
    const nis = String(row['NIS'] || '').trim();
    if (!nis) continue;
    const className = String(row['Kelas'] || '').trim();
    const major = String(row['Jurusan'] || '').trim();
    if (major && className) {
      if (!majorClassesMap[major]) majorClassesMap[major] = new Set();
      majorClassesMap[major].add(className);
    }
    await prisma.lmsUser.create({
      data: {
        identifier: nis,
        username: String(row['Username'] || nis).trim(),
        password: String(row['Kata Sandi'] || ''),
        name: String(row['Nama Lengkap'] || '').trim(),
        role: 'siswa',
        gender: String(row['Jenis Kelamin'] || '').trim() || null,
        className: className || null,
        major: major || null,
      },
    });
  }
  console.log(`Berhasil impor ${rowsSiswa.length} siswa.`);

  // 3. Insert 50 Guru & Generate Mata Pelajaran per Kelas sesuai Jurusan
  const allClasses = Object.values(majorClassesMap).flatMap((set) => Array.from(set)).sort();
  let subjectCount = 0;

  for (const row of rowsGuru) {
    const nip = String(row['NIP'] || '').trim();
    if (!nip) continue;
    const fungsi = String(row['Fungsi'] || '').toLowerCase();
    const role = fungsi.includes('admin') ? 'admin' : 'guru';
    const subjectsRaw = String(row['Mata Pelajaran'] || '').trim();

    await prisma.lmsUser.create({
      data: {
        identifier: nip,
        username: String(row['Username'] || nip).trim(),
        password: String(row['Kata Sandi'] || ''),
        name: String(row['Nama Lengkap'] || '').trim(),
        role,
        gender: String(row['Jenis Kelamin'] || '').trim() || null,
        subjects: subjectsRaw || null,
      },
    });

    if (subjectsRaw) {
      const subjectList = subjectsRaw.split(',').map((s) => s.trim()).filter(Boolean);
      for (const subjName of subjectList) {
        const targetMajors = mapSubjectToMajors(subjName);
        const targetClasses =
          targetMajors === 'ALL'
            ? allClasses
            : targetMajors.flatMap((m) => Array.from(majorClassesMap[m] || []));

        for (const cls of targetClasses) {
          const exists = await prisma.lmsSubject.findFirst({
            where: { name: subjName, className: cls },
          });
          if (!exists) {
            await prisma.lmsSubject.create({
              data: {
                name: subjName,
                className: cls,
                teacherId: nip,
              },
            });
            subjectCount++;
          }
        }
      }
    }
  }
  console.log(`Berhasil impor ${rowsGuru.length} guru dan ${subjectCount} jadwal mata pelajaran sesuai 7 jurusan!`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
