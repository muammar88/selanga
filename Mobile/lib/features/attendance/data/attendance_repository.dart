import '../models/attendance_models.dart';

abstract class AttendanceRepository {
  Future<EmployeeToday> getEmployeeToday();

  Future<EmployeeToday> checkIn();

  Future<EmployeeToday> checkOut();

  Future<EmployeeHistory> getEmployeeHistory({
    String? month,
    int page = 1,
    int limit = 20,
  });

  Future<StudentClasses> getStudentClasses();

  Future<StudentClasses> getStudentHistoryClasses();

  Future<StudentHistoryOptions> getStudentHistoryOptions();

  Future<StudentScanOptions> getStudentScanOptions();

  Future<StudentScanResult> scanStudentAttendance({
    required StudentAttendanceCategory category,
    required String qrPayload,
    required String date,
    required int academicYearId,
    int? generalTypeId,
    int? scheduleId,
  });

  Future<StudentGeneralHistory> getStudentGeneralHistory({
    String? month,
    int? academicYearId,
    int page = 1,
    int limit = 20,
  });

  Future<StudentRoster> getStudentRoster({
    required int scheduleId,
    required String date,
    int page = 1,
    int limit = 20,
  });

  Future<StudentSaveResult> saveStudentAttendance({
    required int scheduleId,
    required String date,
    required List<StudentAttendanceEntryInput> entries,
  });

  Future<StudentHistory> getStudentHistory({
    required int classId,
    String? month,
    int? academicYearId,
    int page = 1,
    int limit = 20,
  });
}
