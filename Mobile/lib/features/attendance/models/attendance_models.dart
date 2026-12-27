Map<String, dynamic> _asMap(Object? value) {
  if (value is Map) return Map<String, dynamic>.from(value);
  throw const FormatException('Objek respons tidak valid');
}

Map<String, dynamic>? _optionalMap(Object? value) {
  if (value == null) return null;
  return _asMap(value);
}

List<dynamic> _asList(Object? value) {
  if (value is List) return value;
  throw const FormatException('Daftar respons tidak valid');
}

String _requiredString(Object? value) {
  final text = value?.toString();
  if (text == null || text.isEmpty) {
    throw const FormatException('Teks wajib pada respons tidak tersedia');
  }
  return text;
}

String? _optionalString(Object? value) {
  final text = value?.toString();
  return text == null || text.isEmpty ? null : text;
}

int _requiredInt(Object? value) {
  if (value is int) return value;
  final parsed = int.tryParse(value?.toString() ?? '');
  if (parsed == null) {
    throw const FormatException('Angka wajib pada respons tidak valid');
  }
  return parsed;
}

double? _optionalDouble(Object? value) {
  if (value == null) return null;
  if (value is num) return value.toDouble();
  return double.tryParse(value.toString());
}

DateTime _requiredDateTime(Object? value) {
  final parsed = DateTime.tryParse(value?.toString() ?? '');
  if (parsed == null) {
    throw const FormatException('Waktu server tidak valid');
  }
  return parsed;
}

DateTime? _optionalDateTime(Object? value) {
  if (value == null) return null;
  final parsed = DateTime.tryParse(value.toString());
  if (parsed == null) {
    throw const FormatException('Waktu server tidak valid');
  }
  return parsed;
}

class AttendanceCapability {
  const AttendanceCapability({
    required this.allowed,
    required this.reasonCode,
    required this.reason,
  });

  final bool allowed;
  final String reasonCode;
  final String reason;

  factory AttendanceCapability.fromJson(Object? value) {
    final map = _asMap(value);
    return AttendanceCapability(
      allowed: map['allowed'] == true,
      reasonCode: _requiredString(map['reason_code']),
      reason: _requiredString(map['reason']),
    );
  }
}

enum EmployeeAttendanceAction { checkIn, checkOut }

class AttendanceWorkSchedule {
  const AttendanceWorkSchedule({
    required this.workTimeId,
    required this.workDayName,
    this.startCheckIn,
    this.endCheckIn,
    this.startCheckOut,
    this.endCheckOut,
    this.scheduledStartTime,
    this.lateToleranceMinutes,
    this.scheduleValid = true,
    this.scheduleInvalidReasonCode,
    this.scheduleInvalidReason,
  });

  final int workTimeId;
  final String? workDayName;
  final String? startCheckIn;
  final String? endCheckIn;
  final String? startCheckOut;
  final String? endCheckOut;
  final String? scheduledStartTime;
  final int? lateToleranceMinutes;
  final bool scheduleValid;
  final String? scheduleInvalidReasonCode;
  final String? scheduleInvalidReason;

  factory AttendanceWorkSchedule.fromJson(Object? value) {
    final map = _asMap(value);
    return AttendanceWorkSchedule(
      workTimeId: _requiredInt(map['work_time_id']),
      workDayName: _optionalString(map['work_day_name']),
      startCheckIn: _optionalString(map['start_check_in']),
      endCheckIn: _optionalString(map['end_check_in']),
      startCheckOut: _optionalString(map['start_check_out']),
      endCheckOut: _optionalString(map['end_check_out']),
      scheduledStartTime: _optionalString(map['scheduled_start_time']),
      lateToleranceMinutes: map['late_tolerance_minutes'] == null
          ? null
          : _requiredInt(map['late_tolerance_minutes']),
      scheduleValid: map['schedule_valid'] != false,
      scheduleInvalidReasonCode: _optionalString(
        map['schedule_invalid_reason_code'],
      ),
      scheduleInvalidReason: _optionalString(map['schedule_invalid_reason']),
    );
  }
}

class AttendanceHoliday {
  const AttendanceHoliday({required this.type, this.description});

  final String type;
  final String? description;

  factory AttendanceHoliday.fromJson(Object? value) {
    final map = _asMap(value);
    return AttendanceHoliday(
      type: _requiredString(map['type']),
      description: _optionalString(map['description']),
    );
  }
}

class EmployeePermit {
  const EmployeePermit({
    required this.id,
    required this.type,
    required this.label,
    required this.startDate,
    required this.endDate,
  });

  final int id;
  final String type;
  final String label;
  final String startDate;
  final String endDate;

  factory EmployeePermit.fromJson(Object? value) {
    final map = _asMap(value);
    return EmployeePermit(
      id: _requiredInt(map['id']),
      type: _requiredString(map['type']),
      label: _requiredString(map['label']),
      startDate: _requiredString(map['start_date']),
      endDate: _requiredString(map['end_date']),
    );
  }
}

class EmployeeCheckIn {
  const EmployeeCheckIn({
    required this.at,
    required this.displayTime,
    required this.evaluation,
    required this.evaluationLabel,
    this.evaluationReason,
  });

  final DateTime at;
  final String displayTime;
  final String evaluation;
  final String evaluationLabel;
  final String? evaluationReason;

  factory EmployeeCheckIn.fromJson(Object? value) {
    final map = _asMap(value);
    return EmployeeCheckIn(
      at: _requiredDateTime(map['at']),
      displayTime: _requiredString(map['display_time']),
      evaluation: _requiredString(map['attendance_evaluation']),
      evaluationLabel: _requiredString(map['evaluation_label']),
      evaluationReason: _optionalString(map['evaluation_reason']),
    );
  }
}

class EmployeeCheckOut {
  const EmployeeCheckOut({required this.at, required this.displayTime});

  final DateTime at;
  final String displayTime;

  factory EmployeeCheckOut.fromJson(Object? value) {
    final map = _asMap(value);
    return EmployeeCheckOut(
      at: _requiredDateTime(map['at']),
      displayTime: _requiredString(map['display_time']),
    );
  }
}

class EmployeeAttendanceLocationPolicy {
  const EmployeeAttendanceLocationPolicy({
    required this.configured,
    required this.required,
    this.radiusMeters,
  });

  final bool configured;
  final bool required;
  final double? radiusMeters;

  factory EmployeeAttendanceLocationPolicy.fromJson(Object? value) {
    final map = _asMap(value);
    return EmployeeAttendanceLocationPolicy(
      configured: map['configured'] == true,
      required: map['required'] == true,
      radiusMeters: _optionalDouble(map['radius_meters']),
    );
  }
}

class EmployeeToday {
  const EmployeeToday({
    required this.serverTime,
    required this.serverTimeDisplay,
    required this.timezone,
    required this.date,
    required this.weekday,
    required this.location,
    required this.checkInCapability,
    required this.checkOutCapability,
    this.workSchedule,
    this.holiday,
    this.permit,
    this.checkIn,
    this.checkOut,
  });

  final DateTime serverTime;
  final String serverTimeDisplay;
  final String timezone;
  final String date;
  final String weekday;
  final EmployeeAttendanceLocationPolicy location;
  final AttendanceWorkSchedule? workSchedule;
  final AttendanceHoliday? holiday;
  final EmployeePermit? permit;
  final EmployeeCheckIn? checkIn;
  final EmployeeCheckOut? checkOut;
  final AttendanceCapability checkInCapability;
  final AttendanceCapability checkOutCapability;

  factory EmployeeToday.fromJson(Map<String, dynamic> json) {
    final capabilities = _asMap(json['capabilities']);
    return EmployeeToday(
      serverTime: _requiredDateTime(json['server_time']),
      serverTimeDisplay: _requiredString(json['server_time_display']),
      timezone: _requiredString(json['timezone']),
      date: _requiredString(json['date']),
      weekday: _requiredString(json['weekday']),
      location: EmployeeAttendanceLocationPolicy.fromJson(json['location']),
      workSchedule: json['work_schedule'] == null
          ? null
          : AttendanceWorkSchedule.fromJson(json['work_schedule']),
      holiday: json['holiday'] == null
          ? null
          : AttendanceHoliday.fromJson(json['holiday']),
      permit: json['permit'] == null
          ? null
          : EmployeePermit.fromJson(json['permit']),
      checkIn: json['check_in'] == null
          ? null
          : EmployeeCheckIn.fromJson(json['check_in']),
      checkOut: json['check_out'] == null
          ? null
          : EmployeeCheckOut.fromJson(json['check_out']),
      checkInCapability: AttendanceCapability.fromJson(
        capabilities['check_in'],
      ),
      checkOutCapability: AttendanceCapability.fromJson(
        capabilities['check_out'],
      ),
    );
  }
}

class EmployeeHistorySummary {
  const EmployeeHistorySummary({
    required this.totalRecords,
    required this.onTime,
    required this.late,
    required this.notEvaluated,
    required this.present,
    required this.lateIncludedInPresent,
    required this.checkOutRecorded,
    required this.izinDays,
    required this.sakitDays,
    required this.cutiHamilDays,
    required this.dinasLuarDays,
  });

  final int totalRecords;
  final int onTime;
  final int late;
  final int notEvaluated;
  final int present;
  final bool lateIncludedInPresent;
  final int checkOutRecorded;
  final int izinDays;
  final int sakitDays;
  final int cutiHamilDays;
  final int dinasLuarDays;

  factory EmployeeHistorySummary.fromJson(Object? value) {
    final map = _asMap(value);
    final permits = _asMap(map['permit_days']);
    return EmployeeHistorySummary(
      totalRecords: _requiredInt(map['total_records']),
      onTime: _requiredInt(map['on_time']),
      late: _requiredInt(map['late']),
      notEvaluated: _requiredInt(map['not_evaluated']),
      present: _requiredInt(map['present']),
      lateIncludedInPresent: map['late_included_in_present'] == true,
      checkOutRecorded: _requiredInt(map['check_out_recorded']),
      izinDays: _requiredInt(permits['izin']),
      sakitDays: _requiredInt(permits['sakit']),
      cutiHamilDays: _requiredInt(permits['cuti_hamil']),
      dinasLuarDays: _requiredInt(permits['dinas_luar']),
    );
  }
}

class EmployeeHistoryItem {
  const EmployeeHistoryItem({
    required this.id,
    required this.date,
    required this.evaluation,
    required this.evaluationLabel,
    this.checkIn,
    this.checkOut,
    this.evaluationReason,
  });

  final int id;
  final String date;
  final EmployeeCheckIn? checkIn;
  final EmployeeCheckOut? checkOut;
  final String evaluation;
  final String evaluationLabel;
  final String? evaluationReason;

  factory EmployeeHistoryItem.fromJson(Object? value) {
    final map = _asMap(value);
    return EmployeeHistoryItem(
      id: _requiredInt(map['id']),
      date: _requiredString(map['date']),
      checkIn: map['check_in'] == null
          ? null
          : EmployeeCheckIn.fromJson({
              ..._asMap(map['check_in']),
              'attendance_evaluation': map['attendance_evaluation'],
              'evaluation_label': map['evaluation_label'],
              'evaluation_reason': map['evaluation_reason'],
            }),
      checkOut: map['check_out'] == null
          ? null
          : EmployeeCheckOut.fromJson(map['check_out']),
      evaluation: _requiredString(map['attendance_evaluation']),
      evaluationLabel: _requiredString(map['evaluation_label']),
      evaluationReason: _optionalString(map['evaluation_reason']),
    );
  }
}

class EmployeeHistory {
  const EmployeeHistory({
    required this.serverTime,
    required this.timezone,
    required this.month,
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
    required this.summary,
  });

  final DateTime serverTime;
  final String timezone;
  final String month;
  final List<EmployeeHistoryItem> items;
  final int total;
  final int page;
  final int limit;
  final EmployeeHistorySummary summary;

  factory EmployeeHistory.fromJson(Map<String, dynamic> json) {
    return EmployeeHistory(
      serverTime: _requiredDateTime(json['server_time']),
      timezone: _requiredString(json['timezone']),
      month: _requiredString(json['month']),
      items: _asList(json['items'])
          .map(EmployeeHistoryItem.fromJson)
          .toList(growable: false),
      total: _requiredInt(json['total']),
      page: _requiredInt(json['page']),
      limit: _requiredInt(json['limit']),
      summary: EmployeeHistorySummary.fromJson(json['summary']),
    );
  }
}

class TeachingSchedule {
  const TeachingSchedule({
    required this.id,
    required this.day,
    required this.startTime,
    required this.endTime,
    required this.studentCount,
    required this.isScheduledToday,
    this.subjectName,
    this.roomName,
  });

  final int id;
  final String day;
  final String startTime;
  final String endTime;
  final int studentCount;
  final bool isScheduledToday;
  final String? subjectName;
  final String? roomName;

  factory TeachingSchedule.fromJson(Object? value) {
    final map = _asMap(value);
    return TeachingSchedule(
      id: _requiredInt(map['id']),
      day: _requiredString(map['day']),
      startTime: _requiredString(map['start_time']),
      endTime: _requiredString(map['end_time']),
      studentCount: _requiredInt(map['student_count']),
      isScheduledToday: map['is_scheduled_today'] == true,
      subjectName: _optionalString(map['subject_name']),
      roomName: _optionalString(map['room_name']),
    );
  }
}

class StudentClassOption {
  const StudentClassOption({
    required this.id,
    required this.schedules,
    this.name,
    this.level,
  });

  final int id;
  final String? name;
  final int? level;
  final List<TeachingSchedule> schedules;

  String get label => name?.trim().isNotEmpty == true ? name! : 'Kelas $id';

  factory StudentClassOption.fromJson(Object? value) {
    final map = _asMap(value);
    return StudentClassOption(
      id: _requiredInt(map['id']),
      name: _optionalString(map['name']),
      level: map['level'] == null ? null : _requiredInt(map['level']),
      schedules: _asList(map['schedules'])
          .map(TeachingSchedule.fromJson)
          .toList(growable: false),
    );
  }
}

class StudentClasses {
  const StudentClasses({
    required this.serverTime,
    required this.timezone,
    required this.date,
    required this.weekday,
    required this.items,
    required this.total,
    this.academicYears = const [],
  });

  final DateTime serverTime;
  final String timezone;
  final String date;
  final String weekday;
  final List<StudentClassOption> items;
  final int total;
  final List<StudentAcademicYear> academicYears;

  factory StudentClasses.fromJson(Map<String, dynamic> json) {
    return StudentClasses(
      serverTime: _requiredDateTime(json['server_time']),
      timezone: _requiredString(json['timezone']),
      date: _requiredString(json['date']),
      weekday: _requiredString(json['weekday']),
      items: _asList(json['items'])
          .map(StudentClassOption.fromJson)
          .toList(growable: false),
      total: _requiredInt(json['total']),
      academicYears: _asList(json['academic_years'] ?? const [])
          .map(StudentAcademicYear.fromJson)
          .toList(growable: false),
    );
  }
}

class StudentHistoryOptions {
  const StudentHistoryOptions({
    required this.serverTime,
    required this.timezone,
    required this.date,
    required this.weekday,
    required this.academicYears,
  });

  final DateTime serverTime;
  final String timezone;
  final String date;
  final String weekday;
  final List<StudentAcademicYear> academicYears;

  factory StudentHistoryOptions.fromJson(Map<String, dynamic> json) {
    return StudentHistoryOptions(
      serverTime: _requiredDateTime(json['server_time']),
      timezone: _requiredString(json['timezone']),
      date: _requiredString(json['date']),
      weekday: _requiredString(json['weekday']),
      academicYears: _asList(json['academic_years'])
          .map(StudentAcademicYear.fromJson)
          .toList(growable: false),
    );
  }
}

class StudentScheduleIdentity {
  const StudentScheduleIdentity({
    required this.id,
    required this.day,
    required this.startTime,
    required this.endTime,
    required this.classId,
    required this.label,
    this.subjectName,
    this.className,
    this.roomName,
    this.academicYear,
  });

  final int id;
  final String day;
  final String startTime;
  final String endTime;
  final int classId;
  final String label;
  final String? subjectName;
  final String? className;
  final String? roomName;
  final StudentAcademicYear? academicYear;

  factory StudentScheduleIdentity.fromJson(Object? value) {
    final map = _asMap(value);
    final kelas = _asMap(map['kelas']);
    return StudentScheduleIdentity(
      id: _requiredInt(map['id']),
      day: _requiredString(map['day']),
      startTime: _requiredString(map['start_time']),
      endTime: _requiredString(map['end_time']),
      classId: _requiredInt(kelas['id']),
      className: _optionalString(kelas['name']),
      subjectName: _optionalString(map['subject_name']),
      roomName: _optionalString(map['room_name']),
      label: _requiredString(map['label']),
      academicYear: map['tahun_ajaran'] == null
          ? null
          : StudentAcademicYear.fromJson(map['tahun_ajaran']),
    );
  }
}

class SavedStudentAttendance {
  const SavedStudentAttendance({
    required this.id,
    required this.status,
    required this.statusLabel,
    this.note,
  });

  final int id;
  final String status;
  final String statusLabel;
  final String? note;

  factory SavedStudentAttendance.fromJson(Object? value) {
    final map = _asMap(value);
    return SavedStudentAttendance(
      id: _requiredInt(map['presensi_siswa_id']),
      status: _requiredString(map['status']),
      statusLabel: _requiredString(map['status_label']),
      note: _optionalString(map['note']),
    );
  }
}

class StudentRosterEntry {
  const StudentRosterEntry({
    required this.studentId,
    required this.name,
    this.nis,
    this.saved,
  });

  final int studentId;
  final String name;
  final String? nis;
  final SavedStudentAttendance? saved;

  factory StudentRosterEntry.fromJson(Object? value) {
    final map = _asMap(value);
    return StudentRosterEntry(
      studentId: _requiredInt(map['siswa_id']),
      name: _requiredString(map['name']),
      nis: _optionalString(map['nis']),
      saved: map['saved'] == null
          ? null
          : SavedStudentAttendance.fromJson(map['saved']),
    );
  }
}

class StudentRoster {
  const StudentRoster({
    required this.serverTime,
    required this.timezone,
    required this.date,
    required this.schedule,
    required this.items,
    required this.total,
    required this.savedTotal,
    required this.page,
    required this.limit,
  });

  final DateTime serverTime;
  final String timezone;
  final String date;
  final StudentScheduleIdentity schedule;
  final List<StudentRosterEntry> items;
  final int total;
  final int savedTotal;
  final int page;
  final int limit;

  factory StudentRoster.fromJson(Map<String, dynamic> json) {
    return StudentRoster(
      serverTime: _requiredDateTime(json['server_time']),
      timezone: _requiredString(json['timezone']),
      date: _requiredString(json['date']),
      schedule: StudentScheduleIdentity.fromJson(json['subject_schedule']),
      items: _asList(json['items'])
          .map(StudentRosterEntry.fromJson)
          .toList(growable: false),
      total: _requiredInt(json['total']),
      savedTotal: _requiredInt(json['saved_total']),
      page: _requiredInt(json['page']),
      limit: _requiredInt(json['limit']),
    );
  }
}

class StudentAttendanceEntryInput {
  const StudentAttendanceEntryInput({
    required this.studentId,
    required this.status,
    this.note,
  });

  final int studentId;
  final String status;
  final String? note;

  Map<String, dynamic> toJson() => {
    'siswa_id': studentId,
    'status': status,
    if (note != null) 'note': note,
  };
}

class StudentSaveResult {
  const StudentSaveResult({
    required this.created,
    required this.unchanged,
    required this.entryCount,
    required this.date,
    required this.schedule,
    this.message,
  });

  final int created;
  final int unchanged;
  final int entryCount;
  final String date;
  final StudentScheduleIdentity schedule;
  final String? message;

  factory StudentSaveResult.fromApiData(
    Map<String, dynamic> data,
    String? message,
  ) {
    return StudentSaveResult(
      created: _requiredInt(data['created']),
      unchanged: _requiredInt(data['unchanged']),
      entryCount: _requiredInt(data['entry_count']),
      date: _requiredString(data['date']),
      schedule: StudentScheduleIdentity.fromJson(data['subject_schedule']),
      message: message,
    );
  }
}

class StudentHistorySummary {
  const StudentHistorySummary({
    required this.totalRecords,
    required this.hadir,
    required this.izin,
    required this.sakit,
    required this.alpha,
    required this.presentPercentage,
    required this.percentageDenominator,
  });

  final int totalRecords;
  final int hadir;
  final int izin;
  final int sakit;
  final int alpha;
  final double? presentPercentage;
  final String percentageDenominator;

  factory StudentHistorySummary.fromJson(Object? value) {
    final map = _asMap(value);
    return StudentHistorySummary(
      totalRecords: _requiredInt(map['total_records']),
      hadir: _requiredInt(map['hadir']),
      izin: _requiredInt(map['izin']),
      sakit: _requiredInt(map['sakit']),
      alpha: _requiredInt(map['alpha']),
      presentPercentage: _optionalDouble(map['present_percentage']),
      percentageDenominator: _requiredString(map['percentage_denominator']),
    );
  }
}

class StudentHistoryItem {
  const StudentHistoryItem({
    required this.id,
    required this.date,
    required this.studentId,
    required this.studentName,
    required this.schedule,
    required this.status,
    required this.statusLabel,
    this.studentNis,
    this.note,
    this.recordedAt,
    this.recordedTime,
    this.recordedBy,
  });

  final int id;
  final String date;
  final int studentId;
  final String studentName;
  final String? studentNis;
  final StudentScheduleIdentity schedule;
  final String status;
  final String statusLabel;
  final String? note;
  final DateTime? recordedAt;
  final String? recordedTime;
  final StudentRecordedBy? recordedBy;

  factory StudentHistoryItem.fromJson(Object? value) {
    final map = _asMap(value);
    final student = _asMap(map['siswa']);
    return StudentHistoryItem(
      id: _requiredInt(map['id']),
      date: _requiredString(map['date']),
      studentId: _requiredInt(student['id']),
      studentName: _requiredString(student['name']),
      studentNis: _optionalString(student['nis']),
      schedule: StudentScheduleIdentity.fromJson(map['subject_schedule']),
      status: _requiredString(map['status']),
      statusLabel: _requiredString(map['status_label']),
      note: _optionalString(map['note']),
      recordedAt: _optionalDateTime(map['recorded_at']),
      recordedTime: _optionalString(map['recorded_time']),
      recordedBy: map['recorded_by'] == null
          ? null
          : StudentRecordedBy.fromJson(map['recorded_by']),
    );
  }
}

class StudentHistory {
  const StudentHistory({
    required this.serverTime,
    required this.timezone,
    required this.month,
    required this.classId,
    required this.className,
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
    required this.summary,
  });

  final DateTime serverTime;
  final String timezone;
  final String month;
  final int classId;
  final String? className;
  final List<StudentHistoryItem> items;
  final int total;
  final int page;
  final int limit;
  final StudentHistorySummary summary;

  factory StudentHistory.fromJson(Map<String, dynamic> json) {
    final kelas = _asMap(json['kelas']);
    return StudentHistory(
      serverTime: _requiredDateTime(json['server_time']),
      timezone: _requiredString(json['timezone']),
      month: _requiredString(json['month']),
      classId: _requiredInt(kelas['id']),
      className: _optionalString(kelas['name']),
      items: _asList(json['items'])
          .map(StudentHistoryItem.fromJson)
          .toList(growable: false),
      total: _requiredInt(json['total']),
      page: _requiredInt(json['page']),
      limit: _requiredInt(json['limit']),
      summary: StudentHistorySummary.fromJson(json['summary']),
    );
  }
}

enum StudentAttendanceCategory {
  umum('umum', 'Absensi Umum'),
  mataPelajaran('mata_pelajaran', 'Absensi Mata Pelajaran');

  const StudentAttendanceCategory(this.apiValue, this.label);

  final String apiValue;
  final String label;

  static StudentAttendanceCategory? fromApi(String? value) {
    for (final category in values) {
      if (category.apiValue == value) return category;
    }
    return null;
  }
}

class StudentAcademicYear {
  const StudentAcademicYear({
    required this.id,
    required this.startDate,
    required this.endDate,
    this.name,
  });

  final int id;
  final String? name;
  final String startDate;
  final String endDate;

  String get label {
    final value = name?.trim();
    if (value != null && value.isNotEmpty) return value;
    return '$startDate - $endDate';
  }

  factory StudentAcademicYear.fromJson(Object? value) {
    final map = _asMap(value);
    return StudentAcademicYear(
      id: _requiredInt(map['id']),
      name: _optionalString(map['name']),
      startDate: _optionalString(map['start_date']) ?? '',
      endDate: _optionalString(map['end_date']) ?? '',
    );
  }
}

class StudentRecordedBy {
  const StudentRecordedBy({required this.id, this.name});

  final int id;
  final String? name;

  String get label {
    final value = name?.trim();
    return value == null || value.isEmpty ? 'Pencatat tidak tersedia' : value;
  }

  factory StudentRecordedBy.fromJson(Object? value) {
    final map = _asMap(value);
    return StudentRecordedBy(
      id: _requiredInt(map['id']),
      name: _optionalString(map['name']),
    );
  }
}

class StudentClassAtScan {
  const StudentClassAtScan({
    required this.available,
    this.name,
    this.displayName,
  });

  final bool available;
  final String? name;
  final String? displayName;

  String get label {
    final explicit = displayName?.trim();
    if (explicit != null && explicit.isNotEmpty) return explicit;
    if (!available) return 'Kelas saat scan tidak tersedia';
    final value = name?.trim();
    return value == null || value.isEmpty ? 'Tanpa kelas saat scan' : value;
  }

  factory StudentClassAtScan.fromJson(Object? value) {
    if (value == null) {
      return const StudentClassAtScan(available: false);
    }
    final map = _asMap(value);
    return StudentClassAtScan(
      available: map['available'] == true,
      name: _optionalString(map['name']),
      displayName: _optionalString(map['display_name']),
    );
  }
}

class StudentGeneralType {
  const StudentGeneralType({
    required this.id,
    required this.name,
    this.description,
  });

  final int id;
  final String name;
  final String? description;

  factory StudentGeneralType.fromJson(Object? value) {
    final map = _asMap(value);
    return StudentGeneralType(
      id: _requiredInt(map['id']),
      name: _requiredString(map['name']),
      description: _optionalString(map['description']),
    );
  }
}

class StudentScanSchedule {
  const StudentScanSchedule({
    required this.id,
    required this.day,
    required this.startTime,
    required this.endTime,
    required this.classId,
    required this.label,
    this.subjectName,
    this.className,
    this.roomName,
  });

  final int id;
  final String day;
  final String startTime;
  final String endTime;
  final int classId;
  final String label;
  final String? subjectName;
  final String? className;
  final String? roomName;

  String get contextLabel => '$subjectName • $className • $startTime–$endTime';

  factory StudentScanSchedule.fromJson(Object? value) {
    final map = _asMap(value);
    final kelas = _asMap(map['kelas']);
    return StudentScanSchedule(
      id: _requiredInt(map['id']),
      day: _requiredString(map['day']),
      startTime: _requiredString(map['start_time']),
      endTime: _requiredString(map['end_time']),
      classId: _requiredInt(kelas['id']),
      className: _optionalString(kelas['name']),
      subjectName: _optionalString(map['subject_name']),
      roomName: _optionalString(map['room_name']),
      label: _requiredString(map['label']),
    );
  }
}

class StudentScanOptions {
  const StudentScanOptions({
    required this.serverTime,
    required this.timezone,
    required this.date,
    required this.weekday,
    required this.periodStatus,
    required this.generalTypes,
    required this.schedules,
    this.academicYear,
  });

  final DateTime serverTime;
  final String timezone;
  final String date;
  final String weekday;
  final StudentAcademicYear? academicYear;
  final String periodStatus;
  final List<StudentGeneralType> generalTypes;
  final List<StudentScanSchedule> schedules;

  bool get canScan => periodStatus == 'tersedia' && academicYear != null;

  factory StudentScanOptions.fromJson(Map<String, dynamic> json) {
    return StudentScanOptions(
      serverTime: _requiredDateTime(json['server_time']),
      timezone: _requiredString(json['timezone']),
      date: _requiredString(json['date']),
      weekday: _requiredString(json['weekday']),
      academicYear: json['academic_year'] == null
          ? null
          : StudentAcademicYear.fromJson(json['academic_year']),
      periodStatus: _requiredString(json['period_status']),
      generalTypes: _asList(json['general_types'])
          .map(StudentGeneralType.fromJson)
          .toList(growable: false),
      schedules: _asList(json['subject_schedules'])
          .map(StudentScanSchedule.fromJson)
          .toList(growable: false),
    );
  }
}

class StudentScanResult {
  const StudentScanResult({
    required this.outcome,
    required this.category,
    required this.date,
    required this.studentId,
    required this.studentName,
    required this.contextLabel,
    required this.status,
    required this.statusLabel,
    this.recordedAt,
    this.recordedTime,
    this.studentNis,
    this.className,
  });

  final String outcome;
  final StudentAttendanceCategory category;
  final String date;
  final int studentId;
  final String studentName;
  final String? studentNis;
  final String? className;
  final String contextLabel;
  final String status;
  final String statusLabel;
  final DateTime? recordedAt;
  final String? recordedTime;

  bool get isNew => outcome == 'tercatat';

  factory StudentScanResult.fromJson(Map<String, dynamic> json) {
    final student = _asMap(json['siswa']);
    final kelas = _optionalMap(student['kelas']);
    final category =
        StudentAttendanceCategory.fromApi(json['category']?.toString()) ??
        (throw const FormatException('Kategori hasil scan tidak valid'));
    final context = _asMap(json['attendance_context']);
    final hasRecordedTime = json['recorded_time_available'] != false;
    return StudentScanResult(
      outcome: _requiredString(json['outcome']),
      category: category,
      date: _requiredString(json['date']),
      studentId: _requiredInt(student['id']),
      studentName: _requiredString(student['name']),
      studentNis: _optionalString(student['nis']),
      className: _optionalString(kelas?['name']),
      contextLabel: _requiredString(context['label']),
      status: _requiredString(json['status']),
      statusLabel: _requiredString(json['status_label']),
      recordedAt: hasRecordedTime
          ? _optionalDateTime(json['recorded_at'])
          : null,
      recordedTime: hasRecordedTime
          ? _optionalString(json['recorded_time'])
          : null,
    );
  }
}

class StudentGeneralHistoryItem {
  const StudentGeneralHistoryItem({
    required this.id,
    required this.date,
    required this.studentId,
    required this.studentName,
    required this.typeName,
    required this.label,
    required this.status,
    required this.statusLabel,
    required this.recordedTime,
    this.studentNis,
    this.className,
    this.currentClassName,
    this.academicYear,
    this.recordedAt,
    this.recordedBy,
    this.classAtScan = const StudentClassAtScan(available: false),
  });

  final int id;
  final String date;
  final int studentId;
  final String studentName;
  final String? studentNis;
  final String? className;
  final String? currentClassName;
  final String typeName;
  final String label;
  final String status;
  final String statusLabel;
  final String recordedTime;
  final StudentAcademicYear? academicYear;
  final DateTime? recordedAt;
  final StudentRecordedBy? recordedBy;
  final StudentClassAtScan classAtScan;

  factory StudentGeneralHistoryItem.fromJson(Object? value) {
    final map = _asMap(value);
    final student = _asMap(map['siswa']);
    final kelas = _optionalMap(student['kelas']);
    final type = _asMap(map['jenis_absensi_umum']);
    final snapshotAvailable = map['class_snapshot_available'] == true;
    final snapshotName = _optionalString(map['class_name_at_scan']);
    return StudentGeneralHistoryItem(
      id: _requiredInt(map['id']),
      date: _requiredString(map['date']),
      studentId: _requiredInt(student['id']),
      studentName: _requiredString(student['name']),
      studentNis: _optionalString(student['nis']),
      className: _optionalString(kelas?['name']),
      currentClassName: _optionalString(
        _optionalMap(map['current_kelas'])?['name'],
      ),
      typeName: _requiredString(type['name']),
      label: _requiredString(map['label']),
      status: _requiredString(map['status']),
      statusLabel: _requiredString(map['status_label']),
      recordedTime: _requiredString(map['recorded_time']),
      academicYear: map['tahun_ajaran'] == null
          ? null
          : StudentAcademicYear.fromJson(map['tahun_ajaran']),
      recordedAt: _optionalDateTime(map['recorded_at']),
      recordedBy: map['recorded_by'] == null
          ? null
          : StudentRecordedBy.fromJson(map['recorded_by']),
      classAtScan: map['class_at_scan'] == null
          ? StudentClassAtScan(available: snapshotAvailable, name: snapshotName)
          : StudentClassAtScan.fromJson(map['class_at_scan']),
    );
  }
}

class StudentGeneralHistory {
  const StudentGeneralHistory({
    required this.serverTime,
    required this.timezone,
    required this.month,
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
    required this.summary,
  });

  final DateTime serverTime;
  final String timezone;
  final String month;
  final List<StudentGeneralHistoryItem> items;
  final int total;
  final int page;
  final int limit;
  final StudentHistorySummary summary;

  factory StudentGeneralHistory.fromJson(Map<String, dynamic> json) {
    return StudentGeneralHistory(
      serverTime: _requiredDateTime(json['server_time']),
      timezone: _requiredString(json['timezone']),
      month: _requiredString(json['month']),
      items: _asList(json['items'])
          .map(StudentGeneralHistoryItem.fromJson)
          .toList(growable: false),
      total: _requiredInt(json['total']),
      page: _requiredInt(json['page']),
      limit: _requiredInt(json['limit']),
      summary: StudentHistorySummary.fromJson(json['summary']),
    );
  }
}

enum StudentAttendanceStatus {
  hadir('HADIR', 'Hadir', 'H'),
  izin('IZIN', 'Izin', 'I'),
  sakit('SAKIT', 'Sakit', 'S'),
  alpha('ALPHA', 'Alpa', 'A');

  const StudentAttendanceStatus(this.apiValue, this.label, this.code);

  final String apiValue;
  final String label;
  final String code;

  static StudentAttendanceStatus? fromApi(String? value) {
    for (final status in values) {
      if (status.apiValue == value) return status;
    }
    return null;
  }
}
