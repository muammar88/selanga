Map<String, dynamic> _asMap(Object? value) {
  if (value is Map) return Map<String, dynamic>.from(value);
  throw const FormatException('Objek respons tidak valid');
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
  });

  final int workTimeId;
  final String? workDayName;
  final String? startCheckIn;
  final String? endCheckIn;
  final String? startCheckOut;
  final String? endCheckOut;
  final String? scheduledStartTime;
  final int? lateToleranceMinutes;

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

class EmployeeToday {
  const EmployeeToday({
    required this.serverTime,
    required this.serverTimeDisplay,
    required this.timezone,
    required this.date,
    required this.weekday,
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
  });

  final DateTime serverTime;
  final String timezone;
  final String date;
  final String weekday;
  final List<StudentClassOption> items;
  final int total;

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
