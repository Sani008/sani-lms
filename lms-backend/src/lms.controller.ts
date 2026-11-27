import { BadRequestException, Controller, Get, Post, Patch, Body, Param, Req } from '@nestjs/common';
import { LmsService } from './lms.service';
import { Roles } from './auth/auth.decorators';

@Controller('lms')
export class LmsController {
  constructor(private readonly lmsService: LmsService) {}

  @Get('subjects')
  getSubjects(@Req() req: any) {
    return this.lmsService.getSubjects(req.user);
  }

  @Get('classmates')
  getClassmates(@Req() req: any) {
    return this.lmsService.getClassmates(req.user);
  }

  @Get('materials')
  getMaterials(@Req() req: any) {
    return this.lmsService.getMaterials(req.user);
  }

  @Roles('guru', 'admin')
  @Post('materials')
  createMaterial(@Body() body: any, @Req() req: any) {
    return this.lmsService.createMaterial({ ...body, uploadedBy: req.user.identifier });
  }

  @Get('assignments')
  getAssignments(@Req() req: any) {
    return this.lmsService.getAssignments(req.user);
  }

  @Roles('guru', 'admin')
  @Post('assignments')
  createAssignment(@Body() body: any, @Req() req: any) {
    return this.lmsService.createAssignment({ ...body, createdBy: req.user.identifier });
  }

  @Roles('siswa')
  @Post('assignments/:id/submit')
  submitAssignment(@Param('id') id: string, @Body() body: { answerText: string }, @Req() req: any) {
    return this.lmsService.submitAssignment(id, req.user.identifier, body.answerText);
  }

  @Roles('guru', 'admin')
  @Patch('submissions/:id/grade')
  gradeSubmission(@Param('id') id: string, @Body() body: { score: number }, @Req() req: any) {
    const score = Number(body.score);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      throw new BadRequestException('Nilai harus berupa angka 0-100');
    }
    return this.lmsService.gradeSubmission(id, req.user.identifier, score);
  }

  @Get('attendances')
  getAttendances(@Req() req: any) {
    return this.lmsService.getAttendances(req.user);
  }

  @Roles('siswa')
  @Post('attendances')
  recordAttendance(@Body() body: any, @Req() req: any) {
    return this.lmsService.recordAttendance({
      ...body,
      studentId: req.user.identifier,
      studentName: req.user.name,
    });
  }

  @Get('activity-logs')
  getActivityLogs() {
    return this.lmsService.getActivityLogs();
  }

  @Get('school-location')
  getSchoolLocation() {
    return this.lmsService.getSchoolLocation();
  }

  @Roles('admin')
  @Patch('school-location')
  updateSchoolLocation(
    @Body() body: { latitude: number; longitude: number; radiusM?: number; label?: string },
    @Req() req: any,
  ) {
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new BadRequestException('Latitude/Longitude tidak valid');
    }
    return this.lmsService.updateSchoolLocation({ ...body, latitude, longitude, updatedBy: req.user.identifier });
  }
}
