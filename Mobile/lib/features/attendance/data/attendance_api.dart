import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/authenticated_client.dart';
import '../models/attendance_models.dart';
import 'attendance_repository.dart';

class AttendanceApi implements AttendanceRepository {
  AttendanceApi({required this.client});

  final AuthenticatedClient client;

  @override
  Future<EmployeeToday> getEmployeeToday() =>
      _runEmployee(() => client.get('absensi-pegawai/hari-ini'));

  @override
  Future<EmployeeToday> checkIn() =>
      _runEmployee(() => client.post('absensi-pegawai/masuk'));

  @override
  Future<EmployeeToday> checkOut() =>
      _runEmployee(() => client.post('absensi-pegawai/pulang'));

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
    int page = 1,
    int limit = 20,
  }) async {
    final response = await client.get(
      _withQuery('absensi-siswa/riwayat', {
        'kelas_id': '$classId',
        'month': ?month,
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
