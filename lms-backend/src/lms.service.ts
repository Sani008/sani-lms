import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from './prisma.service';

const DEFAULT_CURRICULUM: Record<string, string[]> = {
  AKL: ['Akuntansi Keuangan Lembaga', 'Komputer Akuntansi', 'Ekonomi Bisnis', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'],
  KDS: ['Dasar-Dasar Kecantikan dan Spa', 'Perawatan Kulit dan Rambut', 'Spa dan Wellness', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'],
  KLN: ['Dasar-Dasar Kuliner', 'Pengolahan Makanan Indonesia', 'Produk Pastry dan Bakery', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'],
  MPLB: ['Otomatisasi Tata Kelola Perkantoran', 'Korespondensi', 'Teknologi Perkantoran', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'],
  PM: ['Dasar-Dasar Pemasaran', 'Digital Marketing', 'Pengelolaan Bisnis Ritel', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'],
  PPLG: ['Pemrograman Web', 'Basis Data', 'Pemrograman Berorientasi Objek', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'],
  TJT: ['Dasar-Dasar TJKT', 'Administrasi Infrastruktur Jaringan', 'Administrasi Sistem Jaringan', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'],
};

@Injectable()
export class LmsService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  async onModuleInit() {
    await this.ensureSubjectsPopulated();
  }

  async ensureSubjectsPopulated() {
    const count = await this.prisma.lmsSubject.count();
    if (count > 0) return;

    const teachers = await this.prisma.lmsUser.findMany({ where: { role: 'guru' } });
    const defaultTeacher = teachers[0]?.identifier || '80001';

    const grades = ['X', 'XI', 'XII'];
    const majors = Object.keys(DEFAULT_CURRICULUM);
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    for (const grade of grades) {
      for (const major of majors) {
        const className = `${grade} ${major} 1`;
        const mapelList = DEFAULT_CURRICULUM[major];
        for (let i = 0; i < mapelList.length; i++) {
          const subjName = mapelList[i];
          const matchedTeacher = teachers.find((t) =>
            (t.subjects || '').toLowerCase().includes(subjName.toLowerCase()),
          );
          const teacherId = matchedTeacher?.identifier || defaultTeacher;
          const createdSubj = await this.prisma.lmsSubject.create({
            data: { name: subjName, className, teacherId },
          });

          // Buat 1 tugas pengantar pada mapel kejuruan utama tiap kelas agar menu Tugas tidak kosong
          if (i === 0) {
            await this.prisma.lmsAssignment.create({
              data: {
                subjectId: createdSubj.id,
                title: `Tugas Analisis Dasar ${subjName}`,
                instruction: `Pelajari modul pengantar ${subjName} untuk kelas ${className}, lalu tuliskan rangkuman konsep utamanya.`,
                deadline: nextWeek,
                createdBy: teacherId,
              },
            });
          }
        }
      }
    }
  }

  async getSubjects(user?: any) {
    await this.ensureSubjectsPopulated();

    let where: any = {};
    if (user?.role === 'siswa' && user?.className) {
      where = { className: user.className };
    } else if (user?.role === 'guru' && user?.identifier) {
      where = { teacherId: user.identifier };
    }

    let subjects = await this.prisma.lmsSubject.findMany({
      where,
      orderBy: [{ className: 'asc' }, { name: 'asc' }],
    });

    // Fallback khusus guru: jika NIP guru belum terhubung ke mapel manapun, hubungkan/buatkan otomatis sesuai bidang ajarnya
    if (user?.role === 'guru' && user?.identifier && subjects.length === 0) {
      const teacherProfile = await this.prisma.lmsUser.findUnique({
        where: { identifier: user.identifier },
      });
      const rawMapel = (teacherProfile?.subjects || user.subjects || 'Mata Pelajaran Umum')
        .split(',')
        .map((m: string) => m.trim())
        .filter(Boolean);

      const sampleClasses = ['X PPLG 1', 'XI AKL 1', 'XII TJT 1'];
      for (const mapelName of rawMapel) {
        for (const cls of sampleClasses) {
          const exists = await this.prisma.lmsSubject.findFirst({
            where: { name: mapelName, className: cls, teacherId: user.identifier },
          });
          if (!exists) {
            const created = await this.prisma.lmsSubject.create({
              data: {
                name: mapelName,
                className: cls,
                teacherId: user.identifier,
              },
            });
            await this.prisma.lmsAssignment.create({
              data: {
                subjectId: created.id,
                title: `Evaluasi Kompetensi ${mapelName}`,
                instruction: `Kerjakan latihan soal ${mapelName} untuk kelas ${cls} sesuai modul pertemuan.`,
                deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                createdBy: user.identifier,
              },
            });
          }
        }
      }

      subjects = await this.prisma.lmsSubject.findMany({
        where: { teacherId: user.identifier },
        orderBy: [{ className: 'asc' }, { name: 'asc' }],
      });
    }

    const teachers = await this.prisma.lmsUser.findMany({
      where: { role: 'guru' },
      select: { identifier: true, name: true },
    });
    const teacherMap = new Map(teachers.map((t) => [t.identifier, t.name]));

    return subjects.map((s) => ({
      ...s,
      teacherName: teacherMap.get(s.teacherId) || s.teacherId,
    }));
  }

  async getClassmates(user?: any) {
    if (user?.role === 'siswa' && user?.className) {
      const students = await this.prisma.lmsUser.findMany({
        where: { role: 'siswa', className: user.className },
        orderBy: { name: 'asc' },
      });
      return students.map((s, idx) => ({
        id: s.id,
        nis: s.identifier,
        name: s.name,
        gender: s.gender,
        className: s.className,
        major: s.major,
        peran: idx === 0 ? 'Ketua Kelas' : idx === 1 ? 'Wakil Ketua' : 'Anggota',
        statusHadir: 'Hadir',
      }));
    }

    if (user?.role === 'guru' && user?.identifier) {
      await this.ensureSubjectsPopulated();
      const taughtSubjects = await this.prisma.lmsSubject.findMany({
        where: { teacherId: user.identifier },
        select: { className: true },
      });
      const classes = Array.from(new Set(taughtSubjects.map((s) => s.className)));
      const students = await this.prisma.lmsUser.findMany({
        where: { role: 'siswa', className: { in: classes } },
        orderBy: [{ className: 'asc' }, { name: 'asc' }],
      });
      return students.map((s) => ({
        id: s.id,
        nis: s.identifier,
        name: s.name,
        gender: s.gender,
        className: s.className,
        major: s.major,
        peran: s.className || 'Siswa',
        statusHadir: 'Hadir',
      }));
    }

    const allStudents = await this.prisma.lmsUser.findMany({
      where: { role: 'siswa' },
      orderBy: [{ className: 'asc' }, { name: 'asc' }],
    });
    return allStudents.map((s) => ({
      id: s.id,
      nis: s.identifier,
      name: s.name,
      gender: s.gender,
      className: s.className,
      major: s.major,
      peran: s.className || 'Siswa',
      statusHadir: 'Hadir',
    }));
  }

  async getMaterials(user?: any) {
    let where: any = {};
    if (user?.role === 'siswa' && user?.className) {
      where = { subject: { className: user.className } };
    } else if (user?.role === 'guru' && user?.identifier) {
      where = { subject: { teacherId: user.identifier } };
    }
    return this.prisma.lmsMaterial.findMany({
      where,
      include: { subject: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createMaterial(data: { subjectId: string; title: string; content: string; uploadedBy: string }) {
    const material = await this.prisma.lmsMaterial.create({ data });
    await this.prisma.lmsActivityLog.create({
      data: {
        userId: data.uploadedBy,
        action: 'UPLOAD_MATERIAL',
        detail: `Mengunggah materi: ${data.title}`,
      },
    });
    return { message: 'Materi berhasil diunggah', data: material };
  }

  async getAssignments(user?: any) {
    await this.ensureSubjectsPopulated();
    let where: any = {};
    if (user?.role === 'siswa' && user?.className) {
      where = { subject: { className: user.className } };
    } else if (user?.role === 'guru' && user?.identifier) {
      where = { subject: { teacherId: user.identifier } };
    }
    return this.prisma.lmsAssignment.findMany({
      where,
      include: { subject: true, submissions: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createAssignment(data: { subjectId: string; title: string; instruction: string; deadline: string; createdBy: string }) {
    const assignment = await this.prisma.lmsAssignment.create({
      data: { ...data, deadline: new Date(data.deadline) },
    });
    await this.prisma.lmsActivityLog.create({
      data: {
        userId: data.createdBy,
        action: 'CREATE_TASK',
        detail: `Membuat tugas baru: ${data.title}`,
      },
    });
    return { message: 'Tugas berhasil diterbitkan', data: assignment };
  }

  async submitAssignment(assignmentId: string, studentId: string, answerText: string) {
    const submission = await this.prisma.lmsSubmission.create({
      data: { assignmentId, studentId, answerText, status: 'SUBMITTED' },
    });
    await this.prisma.lmsActivityLog.create({
      data: {
        userId: studentId,
        action: 'SUBMIT_TASK',
        detail: `Mengumpulkan tugas ID: ${assignmentId}`,
      },
    });
    return { message: 'Tugas berhasil dikumpulkan', data: submission };
  }

  async gradeSubmission(submissionId: string, teacherId: string, score: number) {
    const updated = await this.prisma.lmsSubmission.update({
      where: { id: submissionId },
      data: { score, status: 'GRADED' },
    });
    await this.prisma.lmsActivityLog.create({
      data: {
        userId: teacherId,
        action: 'GRADE_TASK',
        detail: `Memberi nilai ${score} untuk pengumpulan ID: ${submissionId}`,
      },
    });
    return { message: 'Nilai berhasil disimpan', data: updated };
  }

  async getAttendances(user?: any) {
    let where: any = {};
    if (user?.role === 'siswa' && user?.identifier) {
      where = { studentId: user.identifier };
    }
    return this.prisma.lmsAttendance.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async recordAttendance(data: {
    studentId: string;
    studentName: string;
    sessionId: string;
    subject: string;
    dayName: string;
    dateStr: string;
    timeStr: string;
    status: string;
    lateMins: number;
    distanceM: number;
  }) {
    const saved = await this.prisma.lmsAttendance.create({ data });
    await this.prisma.lmsActivityLog.create({
      data: {
        userId: data.studentId,
        action: 'ATTENDANCE_RECORDED',
        detail: `${data.studentName} absen ${data.subject} (${data.status}) pukul ${data.timeStr} pada jarak ${data.distanceM}m`,
      },
    });
    return saved;
  }

  async getSchoolLocation() {
    let config = await this.prisma.lmsSetting.findUnique({ where: { id: 'school_config' } });
    if (!config) {
      config = await this.prisma.lmsSetting.create({
        data: {
          id: 'school_config',
          latitude: -7.3916,
          longitude: 109.3603,
          radiusM: 150,
          label: 'SMK Negeri 1 Purbalingga',
          updatedBy: 'ADM-001',
        },
      });
    }
    return config;
  }

  async updateSchoolLocation(data: {
    latitude: number;
    longitude: number;
    radiusM?: number;
    label?: string;
    updatedBy?: string;
  }) {
    const saved = await this.prisma.lmsSetting.upsert({
      where: { id: 'school_config' },
      update: {
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        radiusM: Number(data.radiusM || 150),
        label: data.label || 'SMK Negeri 1 Purbalingga',
        updatedBy: data.updatedBy || 'ADM-001',
      },
      create: {
        id: 'school_config',
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        radiusM: Number(data.radiusM || 150),
        label: data.label || 'SMK Negeri 1 Purbalingga',
        updatedBy: data.updatedBy || 'ADM-001',
      },
    });
    await this.prisma.lmsActivityLog.create({
      data: {
        userId: data.updatedBy || 'ADM-001',
        action: 'UPDATE_SCHOOL_COORDS',
        detail: `Memperbarui koordinat sekolah (${saved.label}): ${saved.latitude}, ${saved.longitude} (radius ${saved.radiusM}m)`,
      },
    });
    return saved;
  }

  async getActivityLogs() {
    return this.prisma.lmsActivityLog.findMany({ orderBy: { createdAt: 'desc' } });
  }
}
