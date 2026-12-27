import 'dart:async';

import 'package:selanga_mobile/core/config/app_config.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/session/auth_session.dart';
import 'package:selanga_mobile/core/session/session_refresher.dart';
import 'package:selanga_mobile/core/tenant/tenant_context.dart';
import 'package:selanga_mobile/core/theme/app_colors.dart';
import 'package:selanga_mobile/features/attendance/data/attendance_repository.dart';
import 'package:selanga_mobile/features/attendance/data/device_location_provider.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_device_location.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_models.dart';
import 'package:selanga_mobile/features/auth/models/auth_models.dart';
import 'package:selanga_mobile/features/profile/data/profile_repository.dart';
import 'package:selanga_mobile/features/profile/models/mobile_profile.dart';
import 'package:selanga_mobile/features/reports/data/reports_repository.dart';
import 'package:selanga_mobile/features/reports/models/employee_attendance_report_models.dart';
import 'package:selanga_mobile/features/reports/models/report_models.dart';

const testSchoolUuid = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const testUserUuid = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

AppConfig testConfig({
  String appName = 'Selanga Test',
  int primaryColorValue = AppColors.primaryValue,
  int secondaryColorValue = AppColors.secondaryValue,
}) => AppConfig.fromValues(
  appName: appName,
  apiUrl: 'http://localhost:3000',
  schoolUuid: testSchoolUuid,
  primaryColorValue: primaryColorValue,
  secondaryColorValue: secondaryColorValue,
  isRelease: true,
);

TenantContext testTenant({
  String appName = 'Selanga Test',
  int primaryColorValue = AppColors.primaryValue,
  int secondaryColorValue = AppColors.secondaryValue,
}) => TenantContext(
  testConfig(
    appName: appName,
    primaryColorValue: primaryColorValue,
    secondaryColorValue: secondaryColorValue,
  ),
);

AuthSession testSession({
  String accessToken = 'access-old',
  String refreshToken = 'refresh-old',
  DateTime? expiresAt,
  String userUuid = testUserUuid,
  String schoolUuid = testSchoolUuid,
  String userName = 'Pegawai Selanga',
}) => AuthSession(
  user: AuthUser(id: 7, uuid: userUuid, username: 'pegawai', name: userName),
  school: AuthSchool(
    id: 10,
    uuid: schoolUuid,
    name: 'Sekolah Selanga',
    primaryColor: '#0f2155',
    secondaryColor: '#ffffff',
  ),
  accessToken: accessToken,
  refreshToken: refreshToken,
  accessTokenExpiresAt:
      expiresAt ?? DateTime.now().toUtc().add(const Duration(hours: 1)),
);

Map<String, dynamic> authPayload({
  String accessToken = 'access-new',
  String refreshToken = 'refresh-new',
  String schoolUuid = testSchoolUuid,
}) => {
  'user': {
    'id': 7,
    'uuid': testUserUuid,
    'username': 'pegawai',
    'name': 'Pegawai Selanga',
  },
  'school': {
    'id': 10,
    'uuid': schoolUuid,
    'name': 'Sekolah Selanga',
    'logo': null,
    'primary_color': '#0f2155',
    'secondary_color': '#ffffff',
  },
  'access_token': accessToken,
  'refresh_token': refreshToken,
  'access_token_expires_at': DateTime.now()
      .toUtc()
      .add(const Duration(hours: 1))
      .toIso8601String(),
};

class FakeSessionController extends SessionController {
  FakeSessionController({this.fakeSession});

  AuthSession? fakeSession;
  int loginCalls = 0;
  int restoreCalls = 0;
  int logoutCalls = 0;
  AuthSession? restoredSession;
  Completer<void>? loginGate;
  Object? loginError;
  AuthSession? loginSession;
  String? lastUsername;
  String? lastPassword;

  @override
  AuthSession? get session => fakeSession;

  @override
  Future<void> restore() async {
    restoreCalls++;
    fakeSession = restoredSession;
    notifyListeners();
  }

  @override
  Future<void> login({
    required String username,
    required String password,
  }) async {
    loginCalls++;
    lastUsername = username;
    lastPassword = password;
    await loginGate?.future;
    if (loginError != null) throw loginError!;
    if (loginSession != null) {
      fakeSession = loginSession;
      notifyListeners();
    }
  }

  @override
  Future<AuthSession?> refresh() async => fakeSession;

  @override
  Future<void> logout() async {
    logoutCalls++;
    fakeSession = null;
    notifyListeners();
  }
}

class FakeProfileRepository implements ProfileRepository {
  FakeProfileRepository({MobileProfile? profile})
    : profile = profile ?? testMobileProfile();

  MobileProfile profile;
  ApiException? error;
  ApiException? updateError;
  Completer<void>? gate;
  Completer<void>? updateGate;
  int calls = 0;
  int updateCalls = 0;
  MobileProfileUpdate? lastUpdate;

  @override
  Future<MobileProfile> getProfile() async {
    calls++;
    await gate?.future;
    if (error != null) throw error!;
    return profile;
  }

  @override
  Future<MobileProfile> updateProfile(MobileProfileUpdate update) async {
    updateCalls++;
    lastUpdate = update;
    await updateGate?.future;
    if (updateError != null) throw updateError!;
    profile = profile.withUpdates(
      name: update.name,
      gender: update.gender,
      updatedAt: DateTime.utc(2026, 11, 21, 1),
    );
    return profile;
  }
}

MobileProfile testMobileProfile({
  String? name = 'Pegawai dari Database',
  String? nip = '1987 0615 2010 01 2 005',
  String? photoUrl,
  String? position = 'Guru',
  String? gender = 'perempuan',
  String uuid = testUserUuid,
  String schoolUuid = testSchoolUuid,
  bool canViewReports = false,
}) {
  return MobileProfile(
    id: 7,
    uuid: uuid,
    username: 'pegawai_database',
    school: MobileProfileSchool(
      uuid: schoolUuid,
      name: 'Sekolah dari Database',
    ),
    name: name,
    nip: nip,
    photoUrl: photoUrl,
    position: position == null
        ? null
        : MobileProfilePosition(id: 3, name: position),
    gender: gender,
    employeeStatus: 'honorer',
    activeStatus: 'aktif',
    email: null,
    phone: null,
    updatedAt: DateTime.utc(2026, 11, 21),
    canViewReports: canViewReports,
  );
}

class FakeReportsRepository implements ReportsRepository {
  FakeReportsRepository({ReportSummary? summary})
    : summary = summary ?? testReportSummary();

  ReportSummary summary;
  ApiException? error;
  ApiException? studentDetailsError;
  ApiException? employeeDetailsError;
  Completer<void>? summaryGate;
  int summaryCalls = 0;
  int studentDetailsCalls = 0;
  int employeeDetailsCalls = 0;
  int employeeReportOptionsCalls = 0;
  int employeeReportCalls = 0;
  int? lastClassId;
  int? lastScheduleId;
  String? lastStatus;
  EmployeeAttendanceReport? attendanceReport;
  ApiException? employeeReportOptionsError;
  ApiException? employeeReportError;
  Completer<void>? employeeReportGate;
  EmployeeAttendanceReportType? lastEmployeeReportType;
  String? lastEmployeeReportStart;
  String? lastEmployeeReportEnd;
  int? lastEmployeeReportEmployeeId;
  EmployeeAttendanceStatusFilter? lastEmployeeReportFilter;

  @override
  Future<ReportSummary> getSummary({int? classId, int? scheduleId}) async {
    summaryCalls++;
    lastClassId = classId;
    lastScheduleId = scheduleId;
    await summaryGate?.future;
    if (error != null) throw error!;
    return summary;
  }

  @override
  Future<ReportStudentDetails> getStudentDetails({
    required int classId,
    required int scheduleId,
    required String status,
    int page = 1,
    int limit = 20,
  }) async {
    studentDetailsCalls++;
    lastClassId = classId;
    lastScheduleId = scheduleId;
    lastStatus = status;
    if (studentDetailsError != null) throw studentDetailsError!;
    return ReportStudentDetails(
      status: status,
      statusLabel: status == 'BELUM_DIABSEN' ? 'Belum diabsen' : 'Hadir',
      date: '2026-11-22',
      schedule: testReportSchedule(),
      items: const [
        ReportStudentDetailItem(
          id: 81,
          name: 'Siti Aminah',
          nis: '081',
          className: 'XI IPA 1',
          statusLabel: 'Hadir',
        ),
      ],
      total: 1,
      page: page,
      limit: limit,
    );
  }

  @override
  Future<ReportEmployeeDetails> getEmployeeDetails({
    required String status,
    int page = 1,
    int limit = 20,
  }) async {
    employeeDetailsCalls++;
    lastStatus = status;
    if (employeeDetailsError != null) throw employeeDetailsError!;
    return ReportEmployeeDetails(
      status: status,
      statusLabel: status == 'TERLAMBAT' ? 'Terlambat' : 'Belum presensi',
      date: '2026-11-22',
      items: const [
        ReportEmployeeDetailItem(
          id: 7,
          name: 'Ahmad Fauzi',
          position: 'Guru',
          statusLabel: 'Terlambat',
          checkInTimeDisplay: '08:10',
          evaluation: 'LATE',
        ),
      ],
      total: 1,
      page: page,
      limit: limit,
    );
  }

  @override
  Future<EmployeeAttendanceReportOptions>
  getEmployeeAttendanceReportOptions() async {
    employeeReportOptionsCalls++;
    if (employeeReportOptionsError != null) {
      throw employeeReportOptionsError!;
    }
    return const EmployeeAttendanceReportOptions(
      employees: [
        EmployeeAttendanceReportOption(
          id: 7,
          name: 'Ahmad Fauzi',
          nip: '19800101',
          position: 'Guru',
          employmentStatus: 'PNS',
        ),
        EmployeeAttendanceReportOption(
          id: 8,
          name: 'Dewi Lestari',
          nip: '19900202',
          position: 'Guru',
          employmentStatus: 'PPPK',
        ),
      ],
    );
  }

  @override
  Future<EmployeeAttendanceReport> getEmployeeAttendanceReport({
    required EmployeeAttendanceReportType type,
    required String startDate,
    required String endDate,
    int? employeeId,
    EmployeeAttendanceStatusFilter status = EmployeeAttendanceStatusFilter.all,
  }) async {
    employeeReportCalls++;
    lastEmployeeReportType = type;
    lastEmployeeReportStart = startDate;
    lastEmployeeReportEnd = endDate;
    lastEmployeeReportEmployeeId = employeeId;
    lastEmployeeReportFilter = status;
    await employeeReportGate?.future;
    if (employeeReportError != null) throw employeeReportError!;
    return attendanceReport ??
        testEmployeeAttendanceReport(
          type: type,
          startDate: startDate,
          endDate: endDate,
          status: status,
        );
  }
}

EmployeeAttendanceReport testEmployeeAttendanceReport({
  EmployeeAttendanceReportType type = EmployeeAttendanceReportType.recap,
  String startDate = '2026-11-01',
  String endDate = '2026-11-22',
  EmployeeAttendanceStatusFilter status = EmployeeAttendanceStatusFilter.all,
  EmployeeAttendanceRecap? summary,
  List<EmployeeAttendanceHistoryItem>? items,
  List<EmployeeAttendanceRecap>? employees,
}) {
  final resolvedSummary =
      summary ??
      const EmployeeAttendanceRecap(
        present: 2,
        permit: 1,
        fieldDuty: 0,
        sick: 0,
        maternityLeave: 0,
        unexcused: 1,
        totalDays: 4,
        undeterminedDays: 0,
        totalRecords: 4,
      );
  return EmployeeAttendanceReport(
    type: type.apiValue,
    periodStart: startDate,
    periodEnd: endDate,
    periodStartLabel: '1 November 2026',
    periodEndLabel: '22 November 2026',
    calendarDays: 22,
    timezone: 'Asia/Jakarta',
    printDateLabel: '25 November 2026',
    generatedAt: DateTime.utc(2026, 11, 22, 1),
    school: const EmployeeAttendanceReportSchool(
      name: 'Sekolah Selanga',
      address: 'Jalan Sekolah',
      regency: 'Aceh Barat Daya',
      email: 'sekolah@example.test',
      website: 'https://sekolah.example.test',
      principal: EmployeeAttendanceReportPrincipal(
        name: 'Kepala Sekolah',
        nip: '19800101',
        position: 'Kepala Sekolah',
      ),
    ),
    filterEmployee: null,
    filterStatus: status.apiValue,
    filterStatusLabel: status.label,
    employees:
        employees ??
        const [
          EmployeeAttendanceRecap(
            id: 7,
            name: 'Ahmad Fauzi',
            nip: '19800101',
            position: 'Guru',
            employmentStatus: 'PNS',
            present: 2,
            permit: 1,
            fieldDuty: 0,
            sick: 0,
            maternityLeave: 0,
            unexcused: 1,
            totalDays: 4,
            undeterminedDays: 0,
            totalRecords: 4,
          ),
        ],
    items:
        items ??
        [
          const EmployeeAttendanceHistoryItem(
            employeeId: 7,
            name: 'Ahmad Fauzi',
            nip: '19800101',
            position: 'Guru',
            employmentStatus: 'PNS',
            date: '2026-11-20',
            dateLabel: '20 November 2026',
            weekday: 'Jumat',
            status: 'hadir',
            statusLabel: 'Hadir',
            checkIn: '07:15',
            checkOut: '15:05',
            note: 'Tepat waktu',
          ),
          const EmployeeAttendanceHistoryItem(
            employeeId: 7,
            name: 'Ahmad Fauzi',
            nip: '19800101',
            position: 'Guru',
            employmentStatus: 'PNS',
            date: '2026-11-21',
            dateLabel: '21 November 2026',
            weekday: 'Sabtu',
            status: 'tk',
            statusLabel: 'Tanpa Keterangan',
            checkIn: null,
            checkOut: null,
            note: 'Tanpa keterangan',
          ),
        ],
    summary: resolvedSummary,
    notes: const ['Satu pegawai pada satu tanggal hanya dihitung sekali.'],
  );
}

ReportSchedule testReportSchedule() {
  return const ReportSchedule(
    id: 12,
    classId: 3,
    day: 'minggu',
    startTime: '08:00',
    endTime: '09:30',
    label: 'Matematika • XI IPA 1 • 08:00–09:30',
    subjectName: 'Matematika',
    className: 'XI IPA 1',
    teacherName: 'Ahmad Fauzi',
    roomName: 'Ruang 4',
  );
}

ReportSummary testReportSummary({
  String date = '2026-11-22',
  String dateLabel = '22 November 2026',
  String weekday = 'Minggu',
  String schoolName = 'Sekolah Selanga',
  String updatedAtDisplay = '2026-11-22 08:00 Asia/Jakarta',
  ReportAcademicYear? academicYear = const ReportAcademicYear(
    id: 2,
    name: '2026/2027',
    startDate: '2026-07-01',
    endDate: '2027-06-30',
  ),
}) {
  final schedule = testReportSchedule();
  const classInfo = ReportSchoolClass(id: 3, name: 'XI IPA 1', level: 11);
  return ReportSummary(
    serverTime: DateTime.utc(2026, 11, 22, 1),
    timezone: 'Asia/Jakarta',
    date: date,
    dateLabel: dateLabel,
    weekday: weekday,
    updatedAt: DateTime.utc(2026, 11, 22, 1),
    updatedAtDisplay: updatedAtDisplay,
    schoolUuid: testSchoolUuid,
    schoolName: schoolName,
    academicYear: academicYear,
    totals: const ReportTotals(
      studentsActive: 30,
      employeesActive: 12,
      classes: 4,
      classesLabel: 'Kelas',
    ),
    studentAttendance: ReportStudentAttendance(
      generalDaily: const ReportAvailability(
        available: false,
        reasonCode: 'general_transaction_unavailable',
        message: 'Kehadiran harian dari absensi umum belum tersedia.',
      ),
      subjects: ReportSubjectAttendance(
        available: true,
        classes: [
          ReportClassOption(classInfo: classInfo, schedules: [schedule]),
        ],
        selectedClass: classInfo,
        selectedSchedule: schedule,
        selectedCounts: const StudentAttendanceCounts(
          studentTotal: 30,
          hadir: 25,
          sakit: 1,
          izin: 1,
          alpha: 1,
          belumDiabsen: 2,
        ),
        classSummaries: [
          ReportClassSummary(
            classInfo: classInfo,
            studentsActive: 30,
            schedule: schedule,
            counts: const StudentAttendanceCounts(
              studentTotal: 30,
              hadir: 25,
              sakit: 1,
              izin: 1,
              alpha: 1,
              belumDiabsen: 2,
            ),
          ),
        ],
      ),
    ),
    employeeAttendance: ReportEmployeeAttendance(
      availability: const ReportAvailability(
        available: true,
        message: 'Batas pengisian presensi belum berakhir.',
      ),
      obligationAvailable: true,
      attentionLabel: 'Belum diisi',
      counts: const EmployeeAttendanceCounts(
        employeeTotal: 12,
        present: 7,
        onTime: 6,
        late: 1,
        notEvaluated: 0,
        sick: 1,
        permit: 1,
        notCheckedIn: 3,
      ),
      missingEmployees: const [
        ReportEmployeeBrief(id: 12, name: 'Dewi Lestari', position: 'Guru'),
      ],
    ),
    attention: ReportAttention(
      classes: [
        ReportClassAttention(
          classInfo: classInfo,
          schedule: schedule,
          notRecorded: 2,
        ),
      ],
      classesTotal: 1,
      employees: const [
        ReportEmployeeBrief(id: 12, name: 'Dewi Lestari', position: 'Guru'),
      ],
      employeesTotal: 1,
    ),
  );
}

class FakeAttendanceRepository implements AttendanceRepository {
  FakeAttendanceRepository({
    EmployeeToday? employeeToday,
    EmployeeHistory? employeeHistory,
    StudentClasses? studentClasses,
    StudentRoster? studentRoster,
    StudentHistory? studentHistory,
    StudentScanOptions? studentScanOptions,
    StudentScanResult? studentScanResult,
    StudentGeneralHistory? studentGeneralHistory,
  }) : employeeToday = employeeToday ?? testEmployeeToday(),
       employeeHistory = employeeHistory ?? testEmployeeHistory(),
       studentClasses = studentClasses ?? testStudentClasses(),
       studentRoster = studentRoster ?? testStudentRoster(),
       studentHistory = studentHistory ?? testStudentHistory(),
       studentScanOptions = studentScanOptions ?? testStudentScanOptions(),
       studentScanResult = studentScanResult ?? testStudentScanResult(),
       studentGeneralHistory =
           studentGeneralHistory ?? testStudentGeneralHistory();

  EmployeeToday employeeToday;
  EmployeeHistory employeeHistory;
  StudentClasses studentClasses;
  StudentRoster studentRoster;
  StudentHistory studentHistory;
  StudentScanOptions studentScanOptions;
  StudentScanResult studentScanResult;
  StudentGeneralHistory studentGeneralHistory;
  ApiException? error;
  ApiException? employeeHistoryError;
  ApiException? historyClassesError;
  ApiException? historyOptionsError;
  Completer<void>? employeeGate;
  Completer<void>? employeeHistoryGate;
  Completer<void>? scanOptionsGate;
  int todayCalls = 0;
  int checkInCalls = 0;
  int checkOutCalls = 0;
  int employeeHistoryCalls = 0;
  int classesCalls = 0;
  int rosterCalls = 0;
  int saveCalls = 0;
  int historyCalls = 0;
  int historyClassesCalls = 0;
  int historyOptionsCalls = 0;
  int scanOptionsCalls = 0;
  int scanCalls = 0;
  int generalHistoryCalls = 0;
  String? lastMonth;
  String? lastDate;
  int? lastScheduleId;
  int? lastHistoryAcademicYearId;
  List<StudentAttendanceEntryInput> lastEntries = const [];
  StudentAttendanceCategory? lastScanCategory;
  String? lastQrPayload;
  String? lastScanDate;
  int? lastAcademicYearId;
  AttendanceDeviceLocation? lastEmployeeLocation;

  @override
  Future<EmployeeToday> getEmployeeToday() async {
    todayCalls++;
    await employeeGate?.future;
    if (error != null) throw error!;
    return employeeToday;
  }

  @override
  Future<EmployeeHistory> getEmployeeHistory({
    String? month,
    int page = 1,
    int limit = 20,
  }) async {
    employeeHistoryCalls++;
    lastMonth = month;
    await employeeHistoryGate?.future;
    if (employeeHistoryError != null) throw employeeHistoryError!;
    if (error != null) throw error!;
    return employeeHistory;
  }

  @override
  Future<EmployeeToday> checkIn({
    required AttendanceDeviceLocation location,
  }) async {
    checkInCalls++;
    lastEmployeeLocation = location;
    if (error != null) throw error!;
    employeeToday = testEmployeeToday(
      serverTimeDisplay: '08:05',
      checkIn: EmployeeCheckIn(
        at: DateTime.utc(2026, 11, 21, 1, 5),
        displayTime: '08:05',
        evaluation: 'ON_TIME',
        evaluationLabel: 'Tepat waktu',
      ),
      checkOut: employeeToday.checkOut,
      checkInCapability: const AttendanceCapability(
        allowed: false,
        reasonCode: 'already_recorded',
        reason: 'Absensi masuk hari ini sudah tercatat.',
      ),
      checkOutCapability: employeeToday.checkOutCapability,
    );
    return employeeToday;
  }

  @override
  Future<EmployeeToday> checkOut({
    required AttendanceDeviceLocation location,
  }) async {
    checkOutCalls++;
    lastEmployeeLocation = location;
    if (error != null) throw error!;
    final hadCheckIn = employeeToday.checkIn != null;
    employeeToday = testEmployeeToday(
      serverTimeDisplay: '16:00',
      checkIn: employeeToday.checkIn,
      checkOut: EmployeeCheckOut(
        at: DateTime.utc(2026, 11, 21, 9),
        displayTime: '16:00',
      ),
      checkInCapability: AttendanceCapability(
        allowed: false,
        reasonCode: hadCheckIn
            ? 'already_recorded'
            : 'check_in_unavailable_after_check_out',
        reason: hadCheckIn ? 'Absensi masuk hari ini sudah tercatat.' : 'Absensi pulang sudah tercatat, tetapi absensi masuk belum tercatat.',
      ),
      checkOutCapability: AttendanceCapability(
        allowed: false,
        reasonCode: hadCheckIn ? 'completed' : 'already_recorded',
        reason: hadCheckIn
            ? 'Absensi masuk dan pulang hari ini sudah lengkap.'
            : 'Absensi pulang hari ini sudah tercatat.',
      ),
    );
    return employeeToday;
  }

  @override
  Future<StudentClasses> getStudentClasses() async {
    classesCalls++;
    if (error != null) throw error!;
    return studentClasses;
  }

  @override
  Future<StudentClasses> getStudentHistoryClasses() async {
    historyClassesCalls++;
    if (historyClassesError != null) throw historyClassesError!;
    if (error != null) throw error!;
    return studentClasses;
  }

  @override
  Future<StudentHistoryOptions> getStudentHistoryOptions() async {
    historyOptionsCalls++;
    if (historyOptionsError != null) throw historyOptionsError!;
    if (error != null) throw error!;
    return StudentHistoryOptions(
      serverTime: studentClasses.serverTime,
      timezone: studentClasses.timezone,
      date: studentClasses.date,
      weekday: studentClasses.weekday,
      academicYears: studentClasses.academicYears,
    );
  }

  @override
  Future<StudentScanOptions> getStudentScanOptions() async {
    scanOptionsCalls++;
    await scanOptionsGate?.future;
    if (error != null) throw error!;
    return studentScanOptions;
  }

  @override
  Future<StudentScanResult> scanStudentAttendance({
    required StudentAttendanceCategory category,
    required String qrPayload,
    required String date,
    required int academicYearId,
    int? generalTypeId,
    int? scheduleId,
  }) async {
    scanCalls++;
    lastScanCategory = category;
    lastQrPayload = qrPayload;
    lastScanDate = date;
    lastAcademicYearId = academicYearId;
    if (error != null) throw error!;
    return studentScanResult;
  }

  @override
  Future<StudentGeneralHistory> getStudentGeneralHistory({
    String? month,
    int? academicYearId,
    int page = 1,
    int limit = 20,
  }) async {
    generalHistoryCalls++;
    lastMonth = month;
    lastHistoryAcademicYearId = academicYearId;
    if (error != null) throw error!;
    return studentGeneralHistory;
  }

  @override
  Future<StudentRoster> getStudentRoster({
    required int scheduleId,
    required String date,
    int page = 1,
    int limit = 20,
  }) async {
    rosterCalls++;
    lastScheduleId = scheduleId;
    lastDate = date;
    if (error != null) throw error!;
    return studentRoster;
  }

  @override
  Future<StudentSaveResult> saveStudentAttendance({
    required int scheduleId,
    required String date,
    required List<StudentAttendanceEntryInput> entries,
  }) async {
    saveCalls++;
    lastScheduleId = scheduleId;
    lastDate = date;
    lastEntries = entries;
    if (error != null) throw error!;
    return StudentSaveResult(
      created: entries.length,
      unchanged: 0,
      entryCount: entries.length,
      date: date,
      schedule: studentRoster.schedule,
      message: 'Absensi siswa berhasil disimpan',
    );
  }

  @override
  Future<StudentHistory> getStudentHistory({
    required int classId,
    String? month,
    int? academicYearId,
    int page = 1,
    int limit = 20,
  }) async {
    historyCalls++;
    lastMonth = month;
    lastHistoryAcademicYearId = academicYearId;
    if (error != null) throw error!;
    return studentHistory;
  }
}

class FakeDeviceLocationProvider implements DeviceLocationProvider {
  FakeDeviceLocationProvider({AttendanceDeviceLocation? location, this.error})
    : location =
          location ??
          AttendanceDeviceLocation(
            latitude: 4.695135,
            longitude: 96.759255,
            accuracy: 12,
            capturedAt: DateTime.utc(2026, 11, 21, 1),
          );

  AttendanceDeviceLocation location;
  DeviceLocationException? error;
  int calls = 0;
  int settingsCalls = 0;
  double? lastRadiusMeters;

  @override
  Future<AttendanceDeviceLocation> getCurrentLocation({
    double? radiusMeters,
  }) async {
    calls++;
    lastRadiusMeters = radiusMeters;
    if (error != null) throw error!;
    return location;
  }

  @override
  Future<bool> openLocationSettings() async {
    settingsCalls++;
    return true;
  }
}

EmployeeToday testEmployeeToday({
  EmployeeCheckIn? checkIn,
  EmployeeCheckOut? checkOut,
  AttendanceWorkSchedule? workSchedule = const AttendanceWorkSchedule(
    workTimeId: 4,
    workDayName: 'Sabtu',
    startCheckIn: '07:00',
    endCheckIn: '09:00',
    startCheckOut: '15:00',
    endCheckOut: '17:00',
    scheduledStartTime: '08:00',
    lateToleranceMinutes: 15,
  ),
  AttendanceHoliday? holiday,
  AttendanceCapability? checkInCapability,
  AttendanceCapability? checkOutCapability,
  String serverTimeDisplay = '08:00',
  String date = '2026-11-21',
  String weekday = 'Sabtu',
  DateTime? serverTime,
}) {
  final clockParts = serverTimeDisplay.split(':');
  final clockHour = clockParts.length >= 2 ? int.tryParse(clockParts[0]) : null;
  final clockMinute = clockParts.length >= 2
      ? int.tryParse(clockParts[1])
      : null;
  final resolvedServerTime =
      clockHour != null &&
          clockMinute != null &&
          clockHour >= 0 &&
          clockHour <= 23 &&
          clockMinute >= 0 &&
          clockMinute <= 59
      ? DateTime.utc(2026, 11, 21, clockHour - 7, clockMinute)
      : DateTime.utc(2026, 11, 21, 1);
  return EmployeeToday(
    serverTime: serverTime ?? resolvedServerTime,
    serverTimeDisplay: serverTimeDisplay,
    timezone: 'Asia/Jakarta',
    date: date,
    weekday: weekday,
    location: const EmployeeAttendanceLocationPolicy(
      configured: true,
      required: true,
      radiusMeters: 100,
    ),
    workSchedule: workSchedule,
    holiday: holiday,
    checkIn: checkIn,
    checkOut: checkOut,
    checkInCapability:
        checkInCapability ??
        const AttendanceCapability(
          allowed: true,
          reasonCode: 'ready',
          reason: 'Absensi dapat dicatat sekarang.',
        ),
    checkOutCapability:
        checkOutCapability ??
        const AttendanceCapability(
          allowed: false,
          reasonCode: 'check_out_not_open',
          reason: 'Absensi pulang belum dibuka.',
        ),
  );
}

EmployeeHistory testEmployeeHistory() {
  return EmployeeHistory(
    serverTime: DateTime.utc(2026, 11, 21, 1),
    timezone: 'Asia/Jakarta',
    month: '2026-11',
    items: const [
      EmployeeHistoryItem(
        id: 14,
        date: '2026-11-20',
        evaluation: 'ON_TIME',
        evaluationLabel: 'Tepat waktu',
      ),
    ],
    total: 1,
    page: 1,
    limit: 20,
    summary: const EmployeeHistorySummary(
      totalRecords: 12,
      onTime: 10,
      late: 2,
      notEvaluated: 0,
      present: 12,
      lateIncludedInPresent: true,
      checkOutRecorded: 11,
      izinDays: 1,
      sakitDays: 0,
      cutiHamilDays: 0,
      dinasLuarDays: 0,
    ),
  );
}

StudentClasses testStudentClasses() {
  return StudentClasses(
    serverTime: DateTime.utc(2026, 11, 21, 1),
    timezone: 'Asia/Jakarta',
    date: '2026-11-21',
    weekday: 'Sabtu',
    items: const [
      StudentClassOption(
        id: 3,
        name: 'XI IPA 1',
        level: 11,
        schedules: [
          TeachingSchedule(
            id: 12,
            day: 'sabtu',
            startTime: '08:00',
            endTime: '09:30',
            subjectName: 'Matematika',
            roomName: 'Ruang 4',
            studentCount: 2,
            isScheduledToday: true,
          ),
        ],
      ),
    ],
    total: 1,
    academicYears: const [
      StudentAcademicYear(
        id: 4,
        name: '2026/2027',
        startDate: '2026-07-01',
        endDate: '2027-06-30',
      ),
      StudentAcademicYear(
        id: 3,
        name: '2025/2026',
        startDate: '2025-07-01',
        endDate: '2026-06-30',
      ),
    ],
  );
}

StudentRoster testStudentRoster({bool seeded = true, String? savedNote}) {
  return StudentRoster(
    serverTime: DateTime.utc(2026, 11, 21, 1),
    timezone: 'Asia/Jakarta',
    date: '2026-11-21',
    schedule: testScheduleIdentity(),
    items: [
      StudentRosterEntry(
        studentId: 81,
        name: 'Siti Aminah',
        nis: '081',
        saved: seeded
            ? SavedStudentAttendance(
                id: 71,
                status: 'HADIR',
                statusLabel: 'Hadir',
                note: savedNote,
              )
            : null,
      ),
      const StudentRosterEntry(
        studentId: 82,
        name: 'Rizky Pratama',
        nis: '082',
      ),
    ],
    total: 2,
    savedTotal: seeded ? 1 : 0,
    page: 1,
    limit: 20,
  );
}

StudentHistory testStudentHistory() {
  return StudentHistory(
    serverTime: DateTime.utc(2026, 11, 21, 1),
    timezone: 'Asia/Jakarta',
    month: '2026-11',
    classId: 3,
    className: 'XI IPA 1',
    items: const [
      StudentHistoryItem(
        id: 91,
        date: '2026-11-20',
        studentId: 81,
        studentName: 'Siti Aminah',
        studentNis: '081',
        schedule: StudentScheduleIdentity(
          id: 12,
          day: 'jumat',
          startTime: '08:00',
          endTime: '09:30',
          classId: 3,
          className: 'XI IPA 1',
          subjectName: 'Matematika',
          roomName: 'Ruang 4',
          academicYear: StudentAcademicYear(
            id: 4,
            name: '2026/2027',
            startDate: '2026-07-01',
            endDate: '2027-06-30',
          ),
          label: 'Matematika • XI IPA 1 • 08:00–09:30',
        ),
        status: 'HADIR',
        statusLabel: 'Hadir',
        recordedTime: '08:05',
        recordedBy: StudentRecordedBy(id: 7, name: 'Guru A'),
      ),
    ],
    total: 1,
    page: 1,
    limit: 20,
    summary: const StudentHistorySummary(
      totalRecords: 12,
      hadir: 10,
      izin: 1,
      sakit: 1,
      alpha: 0,
      presentPercentage: 83.33,
      percentageDenominator: 'student_schedule_record',
    ),
  );
}

StudentScanOptions testStudentScanOptions({
  bool active = true,
  DateTime? serverTime,
  String date = '2026-11-21',
  String weekday = 'Sabtu',
  List<StudentGeneralType> generalTypes = const [
    StudentGeneralType(id: 21, name: 'Apel Pagi'),
  ],
  List<StudentScanSchedule> schedules = const [
    StudentScanSchedule(
      id: 12,
      day: 'sabtu',
      startTime: '08:00',
      endTime: '09:30',
      classId: 3,
      className: 'XI IPA 1',
      subjectName: 'Matematika',
      roomName: 'Ruang 4',
      label: 'Matematika • XI IPA 1 • 08:00–09:30',
    ),
  ],
}) {
  return StudentScanOptions(
    serverTime: serverTime ?? DateTime.utc(2026, 11, 21, 1),
    timezone: 'Asia/Jakarta',
    date: date,
    weekday: weekday,
    academicYear: active
        ? const StudentAcademicYear(
            id: 4,
            name: '2026/2027',
            startDate: '2026-07-01',
            endDate: '2027-06-30',
          )
        : null,
    periodStatus: active ? 'tersedia' : 'tidak_ada_tahun_ajaran',
    generalTypes: generalTypes,
    schedules: schedules,
  );
}

StudentScanResult testStudentScanResult({
  String outcome = 'tercatat',
  String studentName = 'Siti Aminah',
  String? recordedTime = '08:05',
}) {
  return StudentScanResult(
    outcome: outcome,
    category: StudentAttendanceCategory.umum,
    date: '2026-11-21',
    studentId: 81,
    studentName: studentName,
    studentNis: '081',
    className: 'XI IPA 1',
    contextLabel: 'Apel Pagi',
    status: 'HADIR',
    statusLabel: 'Hadir',
    recordedAt: recordedTime == null ? null : DateTime.utc(2026, 11, 21, 1, 5),
    recordedTime: recordedTime,
  );
}

StudentGeneralHistory testStudentGeneralHistory() {
  return StudentGeneralHistory(
    serverTime: DateTime.utc(2026, 11, 21, 1),
    timezone: 'Asia/Jakarta',
    month: '2026-11',
    items: const [
      StudentGeneralHistoryItem(
        id: 31,
        date: '2026-11-21',
        studentId: 81,
        studentName: 'Siti Aminah',
        studentNis: '081',
        className: 'XI IPA 1',
        typeName: 'Apel Pagi',
        label: 'Apel Pagi • XI IPA 1',
        status: 'HADIR',
        statusLabel: 'Hadir',
        recordedTime: '08:05',
        currentClassName: 'XI IPA 1',
        academicYear: StudentAcademicYear(
          id: 4,
          name: '2026/2027',
          startDate: '2026-07-01',
          endDate: '2027-06-30',
        ),
        recordedBy: StudentRecordedBy(id: 7, name: 'Guru A'),
        classAtScan: StudentClassAtScan(
          available: true,
          name: 'XI IPA 1',
          displayName: 'XI IPA 1',
        ),
      ),
    ],
    total: 1,
    page: 1,
    limit: 20,
    summary: const StudentHistorySummary(
      totalRecords: 1,
      hadir: 1,
      izin: 0,
      sakit: 0,
      alpha: 0,
      presentPercentage: 100,
      percentageDenominator: 'student_general_record',
    ),
  );
}

StudentScheduleIdentity testScheduleIdentity() {
  return const StudentScheduleIdentity(
    id: 12,
    day: 'sabtu',
    startTime: '08:00',
    endTime: '09:30',
    classId: 3,
    className: 'XI IPA 1',
    subjectName: 'Matematika',
    roomName: 'Ruang 4',
    label: 'Matematika • XI IPA 1 • 08:00–09:30',
  );
}

const unauthorizedApiException = ApiException(
  kind: ApiErrorKind.unauthorized,
  safeMessage: 'Username atau password salah',
);
