import '../../../core/network/api_exception.dart';
import '../../../core/network/authenticated_client.dart';
import '../models/employee_attendance_report_models.dart';
import '../models/report_models.dart';
import 'reports_repository.dart';

class ReportsApi implements ReportsRepository {
  ReportsApi({required this.client});

  final AuthenticatedClient client;

  @override
  Future<ReportSummary> getSummary({int? classId, int? scheduleId}) async {
    final response = await client.get(
      _withQuery('laporan/ringkasan', {
        if (classId != null) 'kelas_id': '$classId',
        if (scheduleId != null) 'subject_schedule_id': '$scheduleId',
      }),
    );
    return _parse(() => ReportSummary.fromJson(response.data));
  }

  @override
  Future<ReportStudentDetails> getStudentDetails({
    required int classId,
    required int scheduleId,
    required String status,
    int page = 1,
    int limit = 20,
  }) async {
    final response = await client.get(
      _withQuery('laporan/rincian', {
        'jenis': 'siswa',
        'status': status,
        'kelas_id': '$classId',
        'subject_schedule_id': '$scheduleId',
        'page': '$page',
        'limit': '$limit',
      }),
    );
    return _parse(() => ReportStudentDetails.fromJson(response.data));
  }

  @override
  Future<ReportEmployeeDetails> getEmployeeDetails({
    required String status,
    int page = 1,
    int limit = 20,
  }) async {
    final response = await client.get(
      _withQuery('laporan/rincian', {
        'jenis': 'pegawai',
        'status': status,
        'page': '$page',
        'limit': '$limit',
      }),
    );
    return _parse(() => ReportEmployeeDetails.fromJson(response.data));
  }

  @override
  Future<EmployeeAttendanceReportOptions>
  getEmployeeAttendanceReportOptions() async {
    final response = await client.get('laporan/absensi-pegawai/pegawai');
    return _parse(
      () => EmployeeAttendanceReportOptions.fromJson(response.data),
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
    final response = await client.get(
      _withQuery('laporan/absensi-pegawai', {
        'jenis': type.apiValue,
        'tanggal_mulai': startDate,
        'tanggal_selesai': endDate,
        if (type == EmployeeAttendanceReportType.history)
          'status': status.apiValue,
        if (employeeId != null) 'pegawai_id': '$employeeId',
      }),
    );
    return _parse(() => EmployeeAttendanceReport.fromJson(response.data));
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
