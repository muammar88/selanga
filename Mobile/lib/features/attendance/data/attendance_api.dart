import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/authenticated_client.dart';
import '../models/attendance_models.dart';
import '../models/attendance_device_location.dart';
import 'attendance_repository.dart';

class AttendanceApi implements AttendanceRepository {
  AttendanceApi({required this.client});

  final AuthenticatedClient client;

  @override
  Future<EmployeeToday> getEmployeeToday() =>
      _runEmployee(() => client.get('absensi-pegawai/hari-ini'));

  @override
  Future<EmployeeToday> checkIn({required AttendanceDeviceLocation location}) =>
      _runEmployee(
        () => client.post('absensi-pegawai/masuk', body: location.toJson()),
      );

  @override
  Future<EmployeeToday> checkOut({
    required AttendanceDeviceLocation location,
  }) => _runEmployee(
    () => client.post('absensi-pegawai/pulang', body: location.toJson()),
  );

  Future<EmployeeToday> _runEmployee(
    Future<ApiResponse> Function() request,
  ) async {
    try {
      final response = await request();
      final data = response.data['status'] is Map
          ? Map<String, dynamic>.from(response.data['status'] as Map)
          : response.data;
      return EmployeeToday.fromJson(data);
    } on ApiException {
      rethrow;
    } on FormatException catch (error) {
      throw ApiException(
        kind: ApiErrorKind.malformed,
        safeMessage: error.message.toString(),
      );
    }
  }

  @override
  Future<EmployeeHistory> getEmployeeHistory({
    String? month,
    int page = 1,
    int limit = 20,
  }) async {
    final response = await client.get(
      _withQuery('absensi-pegawai/riwayat', {
        'month': ?month,
        'page': '$page',
        'limit': '$limit',
      }),
    );
    return _parse(() => EmployeeHistory.fromJson(response.data));
  }

  @override
  Future<StudentClasses> getStudentClasses() async {
    final response = await client.get('absensi-siswa/kelas');
    return _parse(() => StudentClasses.fromJson(response.data));
  }

  @override
  Future<StudentClasses> getStudentHistoryClasses() async {
    final response = await client.get('absensi-siswa/kelas-riwayat');
    return _parse(() => StudentClasses.fromJson(response.data));
  }

  @override
  Future<StudentHistoryOptions> getStudentHistoryOptions() async {
    final response = await client.get('absensi-siswa/opsi-riwayat');
    return _parse(() => StudentHistoryOptions.fromJson(response.data));
  }

  @override
  Future<StudentScanOptions> getStudentScanOptions() async {
    final response = await client.get('absensi-siswa/opsi');
    return _parse(() => StudentScanOptions.fromJson(response.data));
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
    final response = await client.post(
      'absensi-siswa/scan',
      body: {
        'category': category.apiValue,
        'date': date,
        'academic_year_id': academicYearId,
        'jenis_absensi_umum_id': ?generalTypeId,
        'subject_schedule_id': ?scheduleId,
        'qr_payload': qrPayload,
      },
    );
    return _parse(() => StudentScanResult.fromJson(response.data));
  }

  @override
  Future<StudentGeneralHistory> getStudentGeneralHistory({
    String? month,
    int? academicYearId,
    int page = 1,
    int limit = 20,
  }) async {
    final response = await client.get(
      _withQuery('absensi-siswa/riwayat-umum', {
        'month': ?month,
        'tahun_ajaran_id': ?academicYearId?.toString(),
        'page': '$page',
        'limit': '$limit',
      }),
    );
    return _parse(() => StudentGeneralHistory.fromJson(response.data));
  }

  @override
  Future<StudentRoster> getStudentRoster({
    required int scheduleId,
    required String date,
    int page = 1,
    int limit = 20,
  }) async {
    final response = await client.get(
      _withQuery('absensi-siswa', {
        'subject_schedule_id': '$scheduleId',
        'date': date,
        'page': '$page',
        'limit': '$limit',
      }),
    );
    return _parse(() => StudentRoster.fromJson(response.data));
  }

  @override
  Future<StudentSaveResult> saveStudentAttendance({
    required int scheduleId,
    required String date,
    required List<StudentAttendanceEntryInput> entries,
  }) async {
    final response = await client.post(
      'absensi-siswa',
      body: {
        'subject_schedule_id': scheduleId,
        'date': date,
        'entries': entries.map((entry) => entry.toJson()).toList(),
      },
    );
    return _parse(
      () => StudentSaveResult.fromApiData(response.data, response.message),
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
    final response = await client.get(
      _withQuery('absensi-siswa/riwayat', {
        'kelas_id': '$classId',
        'month': ?month,
        'tahun_ajaran_id': ?academicYearId?.toString(),
        'page': '$page',
        'limit': '$limit',
      }),
    );
    return _parse(() => StudentHistory.fromJson(response.data));
  }

  T _parse<T>(T Function() parser) {
    try {
      return parser();
    } on FormatException catch (error) {
      throw ApiException(
        kind: ApiErrorKind.malformed,
        safeMessage: error.message.toString(),
      );
    }
  }

  String _withQuery(String path, Map<String, String> query) {
    final encoded = Uri(queryParameters: query).query;
    return encoded.isEmpty ? path : '$path?$encoded';
  }
}
