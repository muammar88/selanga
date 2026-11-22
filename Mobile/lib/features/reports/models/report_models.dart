Map<String, dynamic> _map(Object? value, [String label = 'objek']) {
  if (value is Map) return Map<String, dynamic>.from(value);
  throw FormatException('Data $label tidak valid.');
}

Map<String, dynamic>? _optionalMap(Object? value) =>
    value is Map ? Map<String, dynamic>.from(value) : null;

List<dynamic> _list(Object? value, [String label = 'daftar']) {
  if (value is List) return value;
  throw FormatException('Data $label tidak valid.');
}

String _requiredString(Object? value, [String label = 'teks']) {
  final text = value?.toString().trim();
  if (text == null || text.isEmpty) {
    throw FormatException('Data $label wajib tidak tersedia.');
  }
  return text;
}

String? _optionalString(Object? value) {
  final text = value?.toString().trim();
  return text == null || text.isEmpty ? null : text;
}

int _requiredInt(Object? value, [String label = 'angka']) {
  if (value is int) return value;
  final parsed = int.tryParse(value?.toString() ?? '');
  if (parsed == null) {
    throw FormatException('Data $label wajib tidak valid.');
  }
  return parsed;
}

int? _optionalInt(Object? value) {
  if (value == null) return null;
  if (value is int) return value;
  return int.tryParse(value.toString());
}

DateTime _requiredDateTime(Object? value, [String label = 'waktu']) {
  final parsed = DateTime.tryParse(value?.toString() ?? '');
  if (parsed == null) {
    throw FormatException('Data $label tidak valid.');
  }
  return parsed.toUtc();
}

DateTime? _optionalDateTime(Object? value) {
  return DateTime.tryParse(value?.toString() ?? '')?.toUtc();
}

class ReportAcademicYear {
  const ReportAcademicYear({
    required this.id,
    required this.startDate,
    required this.endDate,
    this.name,
  });

  final int id;
  final String startDate;
  final String endDate;
  final String? name;

  factory ReportAcademicYear.fromJson(Object? value) {
    final map = _map(value, 'tahun ajaran');
    return ReportAcademicYear(
      id: _requiredInt(map['id'], 'ID tahun ajaran'),
      name: _optionalString(map['name']),
      startDate: _requiredString(map['start_date'], 'awal tahun ajaran'),
      endDate: _requiredString(map['end_date'], 'akhir tahun ajaran'),
    );
  }
}

class ReportSchoolClass {
  const ReportSchoolClass({required this.id, this.name, this.level});

  final int id;
  final String? name;
  final int? level;

  String get label => name?.trim().isNotEmpty == true ? name! : 'Kelas $id';

  factory ReportSchoolClass.fromJson(Object? value) {
    final map = _map(value, 'kelas');
    return ReportSchoolClass(
      id: _requiredInt(map['id'], 'ID kelas'),
      name: _optionalString(map['name']),
      level: _optionalInt(map['level']),
    );
  }
}

class ReportSchedule {
  const ReportSchedule({
    required this.id,
    required this.classId,
    required this.day,
    required this.startTime,
    required this.endTime,
    required this.label,
    this.subjectName,
    this.className,
    this.teacherName,
    this.roomName,
    this.academicYear,
  });

  final int id;
  final int classId;
  final String day;
  final String startTime;
  final String endTime;
  final String label;
  final String? subjectName;
  final String? className;
  final String? teacherName;
  final String? roomName;
  final ReportAcademicYear? academicYear;

  String get selectorLabel =>
      '${subjectName ?? 'Mata pelajaran'} • $startTime–$endTime';

  factory ReportSchedule.fromJson(Object? value) {
    final map = _map(value, 'jadwal');
    final kelas = _optionalMap(map['kelas']);
    final pegawai = _optionalMap(map['pegawai']);
    return ReportSchedule(
      id: _requiredInt(map['id'], 'ID jadwal'),
      classId: _requiredInt(kelas?['id'], 'ID kelas jadwal'),
      day: _requiredString(map['day'], 'hari jadwal'),
      startTime: _requiredString(map['start_time'], 'jam mulai'),
      endTime: _requiredString(map['end_time'], 'jam selesai'),
      label: _requiredString(map['label'], 'label jadwal'),
      subjectName: _optionalString(map['subject_name']),
      className: _optionalString(kelas?['name']),
      teacherName: _optionalString(pegawai?['name']),
      roomName: _optionalString(map['room_name']),
      academicYear: map['tahun_ajaran'] == null
          ? null
          : ReportAcademicYear.fromJson(map['tahun_ajaran']),
    );
  }
}

class ReportClassOption {
  const ReportClassOption({required this.classInfo, required this.schedules});

  final ReportSchoolClass classInfo;
  final List<ReportSchedule> schedules;

  factory ReportClassOption.fromJson(Object? value) {
    final map = _map(value, 'pilihan kelas');
    return ReportClassOption(
      classInfo: ReportSchoolClass.fromJson(map),
      schedules: _list(
        map['schedules'],
        'jadwal kelas',
      ).map(ReportSchedule.fromJson).toList(growable: false),
    );
  }
}

class StudentAttendanceCounts {
  const StudentAttendanceCounts({
    required this.studentTotal,
    required this.hadir,
    required this.sakit,
    required this.izin,
    required this.alpha,
    required this.belumDiabsen,
  });

  final int studentTotal;
  final int hadir;
  final int sakit;
  final int izin;
  final int alpha;
  final int belumDiabsen;

  factory StudentAttendanceCounts.fromJson(Object? value) {
    final map = _map(value, 'kehadiran siswa');
    return StudentAttendanceCounts(
      studentTotal: _requiredInt(map['student_total'], 'total siswa'),
      hadir: _requiredInt(map['hadir'], 'hadir'),
      sakit: _requiredInt(map['sakit'], 'sakit'),
      izin: _requiredInt(map['izin'], 'izin'),
      alpha: _requiredInt(map['alpha'], 'alpa'),
      belumDiabsen: _requiredInt(map['belum_diabsen'], 'belum diabsen'),
    );
  }
}

class ReportAvailability {
  const ReportAvailability({
    required this.available,
    this.reasonCode,
    this.message,
  });

  final bool available;
  final String? reasonCode;
  final String? message;

  factory ReportAvailability.fromJson(Object? value) {
    final map = _map(value, 'ketersediaan laporan');
    return ReportAvailability(
      available: map['available'] == true,
      reasonCode: _optionalString(map['reason_code']),
      message: _optionalString(map['message']),
    );
  }
}

class ReportClassSummary {
  const ReportClassSummary({
    required this.classInfo,
    required this.studentsActive,
    this.schedule,
    this.counts,
    this.availability,
  });

  final ReportSchoolClass classInfo;
  final int studentsActive;
  final ReportSchedule? schedule;
  final StudentAttendanceCounts? counts;
  final ReportAvailability? availability;

  factory ReportClassSummary.fromJson(Object? value) {
    final map = _map(value, 'rekap kelas');
    return ReportClassSummary(
      classInfo: ReportSchoolClass.fromJson(map['kelas']),
      studentsActive: _requiredInt(map['students_active'], 'siswa aktif'),
      schedule: map['schedule'] == null
          ? null
          : ReportSchedule.fromJson(map['schedule']),
      counts: map['counts'] == null
          ? null
          : StudentAttendanceCounts.fromJson(map['counts']),
      availability: map['availability'] == null
          ? null
          : ReportAvailability.fromJson(map['availability']),
    );
  }
}

class ReportSubjectAttendance {
  const ReportSubjectAttendance({
    required this.available,
    required this.classes,
    required this.classSummaries,
    this.reasonCode,
    this.message,
    this.selectedClass,
    this.selectedSchedule,
    this.selectedCounts,
  });

  final bool available;
  final String? reasonCode;
  final String? message;
  final List<ReportClassOption> classes;
  final ReportSchoolClass? selectedClass;
  final ReportSchedule? selectedSchedule;
  final StudentAttendanceCounts? selectedCounts;
  final List<ReportClassSummary> classSummaries;

  factory ReportSubjectAttendance.fromJson(Object? value) {
    final map = _map(value, 'absensi mata pelajaran');
    return ReportSubjectAttendance(
      available: map['available'] == true,
      reasonCode: _optionalString(map['reason_code']),
      message: _optionalString(map['message']),
      classes: _list(
        map['classes'],
        'pilihan kelas laporan',
      ).map(ReportClassOption.fromJson).toList(growable: false),
      selectedClass: map['selected_class'] == null
          ? null
          : ReportSchoolClass.fromJson(map['selected_class']),
      selectedSchedule: map['selected_schedule'] == null
          ? null
          : ReportSchedule.fromJson(map['selected_schedule']),
      selectedCounts: map['selected_counts'] == null
          ? null
          : StudentAttendanceCounts.fromJson(map['selected_counts']),
      classSummaries: _list(
        map['class_summaries'],
        'rekap kelas laporan',
      ).map(ReportClassSummary.fromJson).toList(growable: false),
    );
  }
}

class ReportStudentAttendance {
  const ReportStudentAttendance({
    required this.generalDaily,
    required this.subjects,
  });

  final ReportAvailability generalDaily;
  final ReportSubjectAttendance subjects;

  factory ReportStudentAttendance.fromJson(Object? value) {
    final map = _map(value, 'kehadiran siswa laporan');
    return ReportStudentAttendance(
      generalDaily: ReportAvailability.fromJson(map['general_daily']),
      subjects: ReportSubjectAttendance.fromJson(map['subjects']),
    );
  }
}

class ReportWorkSchedule {
  const ReportWorkSchedule({
    required this.workTimeId,
    required this.lateToleranceMinutes,
    this.startCheckIn,
    this.endCheckIn,
    this.startCheckOut,
    this.endCheckOut,
    this.scheduledStartTime,
  });

  final int workTimeId;
  final int lateToleranceMinutes;
  final String? startCheckIn;
  final String? endCheckIn;
  final String? startCheckOut;
  final String? endCheckOut;
  final String? scheduledStartTime;

  factory ReportWorkSchedule.fromJson(Object? value) {
    final map = _map(value, 'jadwal kerja');
    return ReportWorkSchedule(
      workTimeId: _requiredInt(map['work_time_id'], 'ID jadwal kerja'),
      startCheckIn: _optionalString(map['start_check_in']),
      endCheckIn: _optionalString(map['end_check_in']),
      startCheckOut: _optionalString(map['start_check_out']),
      endCheckOut: _optionalString(map['end_check_out']),
      scheduledStartTime: _optionalString(map['scheduled_start_time']),
      lateToleranceMinutes: _requiredInt(
        map['late_tolerance_minutes'],
        'toleransi keterlambatan',
      ),
    );
  }
}

class ReportHoliday {
  const ReportHoliday({required this.type, this.description});

  final String type;
  final String? description;

  factory ReportHoliday.fromJson(Object? value) {
    final map = _map(value, 'hari libur');
    return ReportHoliday(
      type: _requiredString(map['type'], 'jenis hari libur'),
      description: _optionalString(map['description']),
    );
  }
}

class EmployeeAttendanceCounts {
  const EmployeeAttendanceCounts({
    required this.employeeTotal,
    required this.present,
    required this.onTime,
    required this.late,
    required this.notEvaluated,
    required this.sick,
    required this.permit,
    required this.notCheckedIn,
  });

  final int employeeTotal;
  final int present;
  final int onTime;
  final int late;
  final int notEvaluated;
  final int sick;
  final int permit;
  final int notCheckedIn;

  factory EmployeeAttendanceCounts.fromJson(Object? value) {
    final map = _map(value, 'kehadiran pegawai');
    return EmployeeAttendanceCounts(
      employeeTotal: _requiredInt(map['employee_total'], 'total pegawai'),
      present: _requiredInt(map['present'], 'sudah masuk'),
      onTime: _requiredInt(map['on_time'], 'tepat waktu'),
      late: _requiredInt(map['late'], 'terlambat'),
      notEvaluated: _requiredInt(map['not_evaluated'], 'belum dievaluasi'),
      sick: _requiredInt(map['sick'], 'sakit'),
      permit: _requiredInt(map['permit'], 'izin'),
      notCheckedIn: _requiredInt(map['not_checked_in'], 'belum presensi'),
    );
  }
}

class ReportEmployeeBrief {
  const ReportEmployeeBrief({
    required this.id,
    required this.name,
    this.position,
  });

  final int id;
  final String name;
  final String? position;

  factory ReportEmployeeBrief.fromJson(Object? value) {
    final map = _map(value, 'pegawai perhatian');
    return ReportEmployeeBrief(
      id: _requiredInt(map['id'], 'ID pegawai'),
      name: _requiredString(map['name'], 'nama pegawai'),
      position: _optionalString(map['jabatan']),
    );
  }
}

class ReportEmployeeAttendance {
  const ReportEmployeeAttendance({
    required this.availability,
    required this.obligationAvailable,
    required this.attentionLabel,
    required this.counts,
    required this.missingEmployees,
    this.holiday,
    this.workSchedule,
  });

  final ReportAvailability availability;
  final ReportHoliday? holiday;
  final ReportWorkSchedule? workSchedule;
  final bool obligationAvailable;
  final String attentionLabel;
  final EmployeeAttendanceCounts counts;
  final List<ReportEmployeeBrief> missingEmployees;

  factory ReportEmployeeAttendance.fromJson(Object? value) {
    final map = _map(value, 'absensi pegawai laporan');
    return ReportEmployeeAttendance(
      availability: ReportAvailability.fromJson(map),
      holiday: map['holiday'] == null
          ? null
          : ReportHoliday.fromJson(map['holiday']),
      workSchedule: map['work_schedule'] == null
          ? null
          : ReportWorkSchedule.fromJson(map['work_schedule']),
      obligationAvailable: map['obligation_available'] == true,
      attentionLabel:
          _optionalString(map['attention_label']) ?? 'Belum presensi',
      counts: EmployeeAttendanceCounts.fromJson(map['counts']),
      missingEmployees: _list(
        map['missing_employees'],
        'pegawai belum presensi',
      ).map(ReportEmployeeBrief.fromJson).toList(growable: false),
    );
  }
}

class ReportClassAttention {
  const ReportClassAttention({
    required this.classInfo,
    required this.schedule,
    required this.notRecorded,
  });

  final ReportSchoolClass classInfo;
  final ReportSchedule schedule;
  final int notRecorded;

  factory ReportClassAttention.fromJson(Object? value) {
    final map = _map(value, 'perhatian kelas');
    return ReportClassAttention(
      classInfo: ReportSchoolClass.fromJson(map['kelas']),
      schedule: ReportSchedule.fromJson(map['schedule']),
      notRecorded: _requiredInt(map['belum_diabsen'], 'belum diabsen'),
    );
  }
}

class ReportAttention {
  const ReportAttention({
    required this.classes,
    required this.classesTotal,
    required this.employees,
    required this.employeesTotal,
  });

  final List<ReportClassAttention> classes;
  final int classesTotal;
  final List<ReportEmployeeBrief> employees;
  final int employeesTotal;

  factory ReportAttention.fromJson(Object? value) {
    final map = _map(value, 'perhatian laporan');
    return ReportAttention(
      classes: _list(
        map['classes'],
        'kelas perhatian',
      ).map(ReportClassAttention.fromJson).toList(growable: false),
      classesTotal: _requiredInt(map['classes_total'], 'total kelas perhatian'),
      employees: _list(
        map['employees'],
        'pegawai perhatian',
      ).map(ReportEmployeeBrief.fromJson).toList(growable: false),
      employeesTotal: _requiredInt(
        map['employees_total'],
        'total pegawai perhatian',
      ),
    );
  }
}

class ReportTotals {
  const ReportTotals({
    required this.studentsActive,
    required this.employeesActive,
    required this.classes,
    required this.classesLabel,
  });

  final int studentsActive;
  final int employeesActive;
  final int classes;
  final String classesLabel;

  factory ReportTotals.fromJson(Object? value) {
    final map = _map(value, 'ringkasan laporan');
    return ReportTotals(
      studentsActive: _requiredInt(map['students_active'], 'siswa aktif'),
      employeesActive: _requiredInt(map['employees_active'], 'pegawai aktif'),
      classes: _requiredInt(map['classes'], 'kelas'),
      classesLabel: _requiredString(map['classes_label'], 'label kelas'),
    );
  }
}

class ReportSummary {
  const ReportSummary({
    required this.serverTime,
    required this.timezone,
    required this.date,
    required this.dateLabel,
    required this.weekday,
    required this.updatedAt,
    required this.updatedAtDisplay,
    required this.schoolUuid,
    required this.schoolName,
    required this.totals,
    required this.studentAttendance,
    required this.employeeAttendance,
    required this.attention,
    this.academicYear,
  });

  final DateTime serverTime;
  final String timezone;
  final String date;
  final String dateLabel;
  final String weekday;
  final DateTime updatedAt;
  final String updatedAtDisplay;
  final String schoolUuid;
  final String schoolName;
  final ReportAcademicYear? academicYear;
  final ReportTotals totals;
  final ReportStudentAttendance studentAttendance;
  final ReportEmployeeAttendance employeeAttendance;
  final ReportAttention attention;

  factory ReportSummary.fromJson(Map<String, dynamic> json) {
    final school = _map(json['school'], 'sekolah laporan');
    return ReportSummary(
      serverTime: _requiredDateTime(json['server_time'], 'waktu server'),
      timezone: _requiredString(json['timezone'], 'zona waktu'),
      date: _requiredString(json['date'], 'tanggal sekolah'),
      dateLabel: _requiredString(json['date_label'], 'label tanggal'),
      weekday: _requiredString(json['weekday'], 'hari'),
      updatedAt: _requiredDateTime(json['updated_at'], 'waktu pembaruan'),
      updatedAtDisplay: _requiredString(
        json['updated_at_display'],
        'tampilan waktu pembaruan',
      ),
      schoolUuid: _requiredString(school['uuid'], 'UUID sekolah'),
      schoolName: _requiredString(school['name'], 'nama sekolah'),
      academicYear: json['academic_year'] == null
          ? null
          : ReportAcademicYear.fromJson(json['academic_year']),
      totals: ReportTotals.fromJson(json['summary']),
      studentAttendance: ReportStudentAttendance.fromJson(
        json['student_attendance'],
      ),
      employeeAttendance: ReportEmployeeAttendance.fromJson(
        json['employee_attendance'],
      ),
      attention: ReportAttention.fromJson(json['attention']),
    );
  }
}

class ReportStudentDetailItem {
  const ReportStudentDetailItem({
    required this.id,
    required this.name,
    required this.statusLabel,
    this.nis,
    this.className,
    this.note,
    this.updatedAt,
    this.updatedAtDisplay,
  });

  final int id;
  final String name;
  final String statusLabel;
  final String? nis;
  final String? className;
  final String? note;
  final DateTime? updatedAt;
  final String? updatedAtDisplay;

  factory ReportStudentDetailItem.fromJson(Object? value) {
    final map = _map(value, 'siswa rincian');
    final kelas = _optionalMap(map['kelas']);
    return ReportStudentDetailItem(
      id: _requiredInt(map['id'], 'ID siswa'),
      name: _requiredString(map['name'], 'nama siswa'),
      nis: _optionalString(map['nis']),
      className: _optionalString(kelas?['name']),
      statusLabel: _requiredString(map['status_label'], 'status siswa'),
      note: _optionalString(map['note']),
      updatedAt: _optionalDateTime(map['updated_at']),
      updatedAtDisplay: _optionalString(map['updated_at_display']),
    );
  }
}

class ReportStudentDetails {
  const ReportStudentDetails({
    required this.status,
    required this.statusLabel,
    required this.date,
    required this.schedule,
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
  });

  final String status;
  final String statusLabel;
  final String date;
  final ReportSchedule schedule;
  final List<ReportStudentDetailItem> items;
  final int total;
  final int page;
  final int limit;

  factory ReportStudentDetails.fromJson(Map<String, dynamic> json) {
    return ReportStudentDetails(
      status: _requiredString(json['status'], 'status rincian siswa'),
      statusLabel: _requiredString(json['status_label'], 'label status siswa'),
      date: _requiredString(json['date'], 'tanggal rincian'),
      schedule: ReportSchedule.fromJson(json['subject_schedule']),
      items: _list(
        json['items'],
        'siswa rincian',
      ).map(ReportStudentDetailItem.fromJson).toList(growable: false),
      total: _requiredInt(json['total'], 'total siswa rincian'),
      page: _requiredInt(json['page'], 'halaman rincian'),
      limit: _requiredInt(json['limit'], 'batas halaman'),
    );
  }
}

class ReportEmployeeDetailItem {
  const ReportEmployeeDetailItem({
    required this.id,
    required this.name,
    required this.statusLabel,
    this.nip,
    this.position,
    this.checkInTime,
    this.checkInTimeDisplay,
    this.evaluation,
    this.permitLabel,
  });

  final int id;
  final String name;
  final String statusLabel;
  final String? nip;
  final String? position;
  final DateTime? checkInTime;
  final String? checkInTimeDisplay;
  final String? evaluation;
  final String? permitLabel;

  factory ReportEmployeeDetailItem.fromJson(Object? value) {
    final map = _map(value, 'pegawai rincian');
    final permit = _optionalMap(map['permit']);
    return ReportEmployeeDetailItem(
      id: _requiredInt(map['id'], 'ID pegawai'),
      name: _requiredString(map['name'], 'nama pegawai'),
      nip: _optionalString(map['nip']),
      position: _optionalString(map['jabatan']),
      statusLabel: _requiredString(map['status_label'], 'status pegawai'),
      checkInTime: _optionalDateTime(map['check_in_time']),
      checkInTimeDisplay: _optionalString(map['check_in_time_display']),
      evaluation: _optionalString(map['attendance_evaluation']),
      permitLabel: _optionalString(permit?['type']),
    );
  }
}

class ReportEmployeeDetails {
  const ReportEmployeeDetails({
    required this.status,
    required this.statusLabel,
    required this.date,
    required this.items,
    required this.total,
    required this.page,
    required this.limit,
    this.workSchedule,
  });

  final String status;
  final String statusLabel;
  final String date;
  final ReportWorkSchedule? workSchedule;
  final List<ReportEmployeeDetailItem> items;
  final int total;
  final int page;
  final int limit;

  factory ReportEmployeeDetails.fromJson(Map<String, dynamic> json) {
    return ReportEmployeeDetails(
      status: _requiredString(json['status'], 'status rincian pegawai'),
      statusLabel: _requiredString(
        json['status_label'],
        'label status pegawai',
      ),
      date: _requiredString(json['date'], 'tanggal rincian pegawai'),
      workSchedule: json['work_schedule'] == null
          ? null
          : ReportWorkSchedule.fromJson(json['work_schedule']),
      items: _list(
        json['items'],
        'pegawai rincian',
      ).map(ReportEmployeeDetailItem.fromJson).toList(growable: false),
      total: _requiredInt(json['total'], 'total pegawai rincian'),
      page: _requiredInt(json['page'], 'halaman rincian pegawai'),
      limit: _requiredInt(json['limit'], 'batas halaman pegawai'),
    );
  }
}
