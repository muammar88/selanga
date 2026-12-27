import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:selanga_mobile/core/config/api_config.dart';
import 'package:selanga_mobile/core/network/api_client.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/network/authenticated_client.dart';
import 'package:selanga_mobile/features/reports/data/reports_api.dart';
import 'package:selanga_mobile/features/reports/models/employee_attendance_report_models.dart';

import 'test_helpers.dart';

void main() {
  ReportsApi buildApi(MockClient httpClient) {
    return ReportsApi(
      client: AuthenticatedClient(
        apiClient: ApiClient(
          config: ApiConfig(testConfig()),
          httpClient: httpClient,
        ),
        sessionProvider: () async => testSession(),
        refreshSession: () async => testSession(),
      ),
    );
  }

  test('ringkasan memakai tenant sesi, bearer, dan filter konteks', () async {
    late http.Request captured;
    final api = buildApi(
      MockClient((request) async {
        captured = request;
        return http.Response(
          jsonEncode({'data': reportSummaryPayload()}),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final report = await api.getSummary(classId: 3, scheduleId: 12);

    expect(captured.url.path, '/mobile/$testSchoolUuid/laporan/ringkasan');
    expect(captured.headers['Authorization'], 'Bearer access-old');
    expect(captured.url.queryParameters, {
      'kelas_id': '3',
      'subject_schedule_id': '12',
    });
    expect(report.studentAttendance.generalDaily.available, isFalse);
    expect(report.studentAttendance.subjects.selectedCounts?.belumDiabsen, 2);
    expect(report.employeeAttendance.counts.present, 7);
  });

  test('rincian siswa dan pegawai memakai status serta pagination', () async {
    final requests = <http.Request>[];
    final api = buildApi(
      MockClient((request) async {
        requests.add(request);
        if (request.url.queryParameters['jenis'] == 'siswa') {
          return http.Response(
            jsonEncode({
              'data': {
                'jenis': 'siswa',
                'status': 'BELUM_DIABSEN',
                'status_label': 'Belum diabsen',
                'date': '2026-11-22',
                'timezone': 'Asia/Jakarta',
                'kelas': {'id': 3, 'name': 'XI IPA 1', 'level': 11},
                'subject_schedule': schedulePayload(),
                'items': [
                  {
                    'id': 81,
                    'name': 'Siti Aminah',
                    'nis': '081',
                    'kelas': {'id': 3, 'name': 'XI IPA 1'},
                    'status': null,
                    'status_label': 'Belum diabsen',
                    'note': null,
                    'updated_at': null,
                  },
                ],
                'total': 1,
                'page': 2,
                'limit': 10,
              },
            }),
            200,
            headers: {'content-type': 'application/json; charset=utf-8'},
          );
        }
        return http.Response(
          jsonEncode({
            'data': {
              'jenis': 'pegawai',
              'status': 'TERLAMBAT',
              'status_label': 'Terlambat',
              'date': '2026-11-22',
              'timezone': 'Asia/Jakarta',
              'work_schedule': {
                'work_time_id': 4,
                'start_check_in': '07:00',
                'end_check_in': '09:00',
                'scheduled_start_time': '08:00',
                'late_tolerance_minutes': 15,
              },
              'items': [
                {
                  'id': 7,
                  'name': 'Ahmad Fauzi',
                  'nip': '1987',
                  'jabatan': 'Guru',
                  'status': 'TERLAMBAT',
                  'status_label': 'Terlambat',
                  'check_in_time': '2026-11-22T01:10:00.000Z',
                  'check_in_time_display': '08:10',
                  'attendance_evaluation': 'LATE',
                  'permit': null,
                },
              ],
              'total': 1,
              'page': 1,
              'limit': 20,
            },
          }),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final students = await api.getStudentDetails(
      classId: 3,
      scheduleId: 12,
      status: 'BELUM_DIABSEN',
      page: 2,
      limit: 10,
    );
    final employees = await api.getEmployeeDetails(
      status: 'TERLAMBAT',
      page: 1,
      limit: 20,
    );

    expect(requests[0].url.path, '/mobile/$testSchoolUuid/laporan/rincian');
    expect(requests[0].url.queryParameters, {
      'jenis': 'siswa',
      'status': 'BELUM_DIABSEN',
      'kelas_id': '3',
      'subject_schedule_id': '12',
      'page': '2',
      'limit': '10',
    });
    expect(students.items.single.statusLabel, 'Belum diabsen');
    expect(employees.items.single.checkInTimeDisplay, '08:10');
  });

  test('payload laporan rusak tidak dianggap laporan kosong', () async {
    final api = buildApi(
      MockClient(
        (_) async => http.Response(
          jsonEncode({
            'data': {
              'server_time': '2026-11-22T01:00:00.000Z',
              'summary': {'students_active': 0},
            },
          }),
          200,
        ),
      ),
    );

    await expectLater(
      api.getSummary(),
      throwsA(
        isA<ApiException>().having(
          (error) => error.kind,
          'kind',
          ApiErrorKind.malformed,
        ),
      ),
    );
  });

  test(
    'laporan absensi pegawai mengirim filter lengkap dan mem-parse hasil',
    () async {
      final requests = <http.Request>[];
      final api = buildApi(
        MockClient((request) async {
          requests.add(request);
          if (request.url.path.endsWith('/absensi-pegawai/pegawai')) {
            return http.Response(
              jsonEncode({
                'data': {
                  'school': {
                    'uuid': testSchoolUuid,
                    'name': 'Sekolah Selanga',
                    'timezone': 'Asia/Jakarta',
                  },
                  'employees': [
                    {
                      'id': 7,
                      'name': 'Ahmad Fauzi',
                      'nip': '19800101',
                      'jabatan': 'Guru',
                      'status_pegawai': 'PNS',
                    },
                  ],
                },
              }),
              200,
            );
          }
          return http.Response(
            jsonEncode({'data': employeeAttendanceReportPayload()}),
            200,
          );
        }),
      );

      final options = await api.getEmployeeAttendanceReportOptions();
      final report = await api.getEmployeeAttendanceReport(
        type: EmployeeAttendanceReportType.history,
        startDate: '2026-11-01',
        endDate: '2026-11-22',
        employeeId: 7,
        status: EmployeeAttendanceStatusFilter.fieldDuty,
      );

      expect(options.employees.single.employmentStatus, 'PNS');
      expect(
        requests[0].url.path,
        '/mobile/$testSchoolUuid/laporan/absensi-pegawai/pegawai',
      );
      expect(requests[1].url.queryParameters, {
        'jenis': 'riwayat',
        'tanggal_mulai': '2026-11-01',
        'tanggal_selesai': '2026-11-22',
        'status': 'dinas_luar',
        'pegawai_id': '7',
      });
      expect(report.items.single.checkIn, '07:15');
      expect(report.summary.fieldDuty, 1);
      expect(report.printDateLabel, '25 November 2026');
    },
  );

  test('laporan absensi mem-parse pulang saja tanpa jam masuk buatan', () {
    final payload = Map<String, dynamic>.from(
      employeeAttendanceReportPayload(),
    );
    final sourceItems = payload['items'] as List<dynamic>;
    payload['items'] = <dynamic>[
      <String, dynamic>{
        ...Map<String, dynamic>.from(sourceItems.first as Map),
        'status': 'tk',
        'status_label': 'Tanpa Keterangan',
        'check_in': null,
        'check_out': '16:05',
        'attendance_evaluation': 'NOT_EVALUATED',
        'keterangan': 'Tanpa keterangan - belum/tidak absen masuk; hanya waktu keluar tercatat',
        'permit': null,
      },
    ];
    payload['summary'] = {
      'hadir': 0,
      'izin': 0,
      'dinas_luar': 0,
      'sakit': 0,
      'cuti_hamil': 0,
      'tk': 1,
      'total_hari': 1,
      'hari_wajib_belum_dapat_ditentukan': 0,
      'total_records': 1,
    };

    final report = EmployeeAttendanceReport.fromJson(payload);

    expect(report.items.single.status, 'tk');
    expect(report.items.single.checkIn, isNull);
    expect(report.items.single.checkOut, '16:05');
    expect(report.items.single.note, contains('belum/tidak absen masuk'));
    expect(report.summary.present, 0);
    expect(report.summary.unexcused, 1);
    expect(report.summary.totalRecords, 1);
  });
}

Map<String, dynamic> schedulePayload() => {
  'id': 12,
  'kelas_id': 3,
  'day': 'minggu',
  'start_time': '08:00',
  'end_time': '09:30',
  'subject_name': 'Matematika',
  'kelas': {'id': 3, 'name': 'XI IPA 1', 'level': 11},
  'pegawai': {'id': 7, 'name': 'Ahmad Fauzi'},
  'room_name': 'Ruang 4',
  'tahun_ajaran': {
    'id': 2,
    'name': '2026/2027',
    'start_date': '2026-07-01',
    'end_date': '2027-06-30',
  },
  'label': 'Matematika • XI IPA 1 • 08:00–09:30',
};

Map<String, dynamic> reportSummaryPayload() => {
  'server_time': '2026-11-22T01:00:00.000Z',
  'timezone': 'Asia/Jakarta',
  'date': '2026-11-22',
  'date_label': '22 November 2026',
  'weekday': 'Minggu',
  'updated_at': '2026-11-22T01:00:00.000Z',
  'updated_at_display': '2026-11-22 08:00 Asia/Jakarta',
  'school': {'uuid': testSchoolUuid, 'name': 'Sekolah Selanga'},
  'academic_year': {
    'id': 2,
    'name': '2026/2027',
    'start_date': '2026-07-01',
    'end_date': '2027-06-30',
  },
  'summary': {
    'students_active': 30,
    'employees_active': 12,
    'classes': 4,
    'classes_label': 'Kelas',
  },
  'student_attendance': {
    'general_daily': {
      'available': false,
      'reason_code': 'general_transaction_unavailable',
      'message': 'Kehadiran harian dari absensi umum belum tersedia.',
    },
    'subjects': {
      'available': true,
      'reason_code': null,
      'message': null,
      'classes': [
        {
          'id': 3,
          'name': 'XI IPA 1',
          'level': 11,
          'schedules': [schedulePayload()],
        },
      ],
      'selected_class': {'id': 3, 'name': 'XI IPA 1', 'level': 11},
      'selected_schedule': schedulePayload(),
      'selected_counts': {
        'student_total': 30,
        'hadir': 25,
        'sakit': 1,
        'izin': 1,
        'alpha': 1,
        'belum_diabsen': 2,
      },
      'class_summaries': [
        {
          'kelas': {'id': 3, 'name': 'XI IPA 1', 'level': 11},
          'students_active': 30,
          'schedule': schedulePayload(),
          'counts': {
            'student_total': 30,
            'hadir': 25,
            'sakit': 1,
            'izin': 1,
            'alpha': 1,
            'belum_diabsen': 2,
          },
          'availability': null,
        },
      ],
    },
  },
  'employee_attendance': {
    'availability': {
      'available': true,
      'reason_code': null,
      'message': 'Batas pengisian presensi belum berakhir.',
    },
    'holiday': null,
    'work_schedule': {
      'work_time_id': 4,
      'start_check_in': '07:00',
      'end_check_in': '09:00',
      'start_check_out': '15:00',
      'end_check_out': '17:00',
      'scheduled_start_time': '08:00',
      'late_tolerance_minutes': 15,
    },
    'obligation_available': true,
    'attention_label': 'Belum diisi',
    'counts': {
      'employee_total': 12,
      'present': 7,
      'on_time': 6,
      'late': 1,
      'not_evaluated': 0,
      'sick': 1,
      'permit': 1,
      'not_checked_in': 3,
    },
    'missing_employees': [
      {'id': 12, 'name': 'Dewi Lestari', 'jabatan': 'Guru'},
    ],
  },
  'attention': {
    'classes': [
      {
        'kelas': {'id': 3, 'name': 'XI IPA 1', 'level': 11},
        'schedule': schedulePayload(),
        'belum_diabsen': 2,
      },
    ],
    'classes_total': 1,
    'employees': [
      {'id': 12, 'name': 'Dewi Lestari', 'jabatan': 'Guru'},
    ],
    'employees_total': 1,
  },
};

Map<String, dynamic> employeeAttendanceReportPayload() => {
  'jenis': 'riwayat',
  'periode': {
    'tanggal_mulai': '2026-11-01',
    'tanggal_selesai': '2026-11-22',
    'tanggal_mulai_label': '1 November 2026',
    'tanggal_selesai_label': '22 November 2026',
    'hari_kalender': 22,
  },
  'timezone': 'Asia/Jakarta',
  'tanggal_cetak_label': '25 November 2026',
  'dibuat_pada': '2026-11-22T01:00:00.000Z',
  'sekolah': {
    'nama': 'Sekolah Selanga',
    'alamat': 'Jalan Sekolah',
    'kabupaten_kota': 'Aceh Barat Daya',
    'email': 'sekolah@example.test',
    'website': 'https://sekolah.example.test',
    'kepala_sekolah': {
      'nama': 'Kepala Sekolah',
      'nip': '19800101',
      'jabatan': 'Kepala Sekolah',
    },
  },
  'filter': {
    'pegawai': {'id': 7, 'nama': 'Ahmad Fauzi', 'nip': '19800101'},
    'status': 'dinas_luar',
    'status_label': 'Dinas Luar',
  },
  'employees': [
    {
      'id': 7,
      'nama': 'Ahmad Fauzi',
      'nip': '19800101',
      'jabatan': 'Guru',
      'status_pegawai': 'PNS',
      'hadir': 1,
      'izin': 0,
      'dinas_luar': 1,
      'sakit': 0,
      'cuti_hamil': 0,
      'tk': 0,
      'total_hari': 2,
      'hari_wajib_belum_dapat_ditentukan': 0,
    },
  ],
  'items': [
    {
      'employee_id': 7,
      'nama': 'Ahmad Fauzi',
      'nip': '19800101',
      'jabatan': 'Guru',
      'status_pegawai': 'PNS',
      'tanggal': '2026-11-20',
      'tanggal_label': '20 November 2026',
      'hari': 'Jumat',
      'status': 'dinas_luar',
      'status_label': 'Dinas Luar',
      'check_in': '07:15',
      'check_out': '15:05',
      'attendance_evaluation': 'ON_TIME',
      'keterangan': 'Dinas Luar',
      'permit': {
        'type': 'dinas_luar',
        'start_date': '2026-11-20',
        'end_date': '2026-11-20',
      },
    },
  ],
  'summary': {
    'hadir': 0,
    'izin': 0,
    'dinas_luar': 1,
    'sakit': 0,
    'cuti_hamil': 0,
    'tk': 0,
    'total_hari': 1,
    'hari_wajib_belum_dapat_ditentukan': 0,
    'total_records': 1,
  },
  'catatan': ['Satu pegawai pada satu tanggal hanya dihitung sekali.'],
};
