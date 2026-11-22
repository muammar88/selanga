import '../models/report_models.dart';

abstract class ReportsRepository {
  Future<ReportSummary> getSummary({int? classId, int? scheduleId});

  Future<ReportStudentDetails> getStudentDetails({
    required int classId,
    required int scheduleId,
    required String status,
    int page = 1,
    int limit = 20,
  });

  Future<ReportEmployeeDetails> getEmployeeDetails({
    required String status,
    int page = 1,
    int limit = 20,
  });
}
