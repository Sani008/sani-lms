import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class LmsService {
  constructor(private prisma: PrismaService) {}

  // --- MATA PELAJARAN ---
  async getSubjects() {
    return this.prisma.lmsSubject.findMany({
      orderBy: { createdAt: 'asc' },
    });
  }

  // --- MATERI ---
  async getMaterials() {
    return this.prisma.lmsMaterial.findMany({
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
  async getAssignments() {
    return this.prisma.lmsAssignment.findMany({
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

  // --- LOG AKTIVITAS ---
  async getAttendances() {
    return this.prisma.lmsAttendance.findMany({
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
