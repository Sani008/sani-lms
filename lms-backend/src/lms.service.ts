import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class LmsService {
  constructor(private prisma: PrismaService) {}

  // --- MATA PELAJARAN (SESUAI JURUSAN / KELAS / GURU YANG LOGIN) ---
  async getSubjects(user?: any) {
    let where: any = {};
    if (user?.role === 'siswa' && user?.className) {
      where = { className: user.className };
    } else if (user?.role === 'guru' && user?.identifier) {
      where = { teacherId: user.identifier };
    }

    const subjects = await this.prisma.lmsSubject.findMany({
      where,
      orderBy: [{ className: 'asc' }, { name: 'asc' }],
    });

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

  // --- ANGGOTA KELAS (SESUAI KELAS SISWA ATAU KELAS YANG DIAMPU GURU) ---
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

  // --- MATERI ---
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

  // --- TUGAS & PENGUMPULAN ---
  async getAssignments(user?: any) {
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
      data: {
        ...data,
        deadline: new Date(data.deadline),
      },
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
      data: {
        assignmentId,
        studentId,
        answerText,
        status: 'SUBMITTED',
      },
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

  // --- ABSENSI ---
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

  // --- PENGATURAN KOORDINAT SEKOLAH ---
  async getSchoolLocation() {
    let config = await this.prisma.lmsSetting.findUnique({
      where: { id: 'school_config' },
    });
    if (!config) {
      config = await this.prisma.lmsSetting.create({
        data: {
          id: 'school_config',
          latitude: -7.4244,
          longitude: 109.2302,
          radiusM: 100,
          label: 'Area Utama Sekolah',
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
        radiusM: Number(data.radiusM || 100),
        label: data.label || 'Area Utama Sekolah',
        updatedBy: data.updatedBy || 'ADM-001',
      },
      create: {
        id: 'school_config',
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        radiusM: Number(data.radiusM || 100),
        label: data.label || 'Area Utama Sekolah',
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
    return this.prisma.lmsActivityLog.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }
}
