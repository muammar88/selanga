import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:selanga_mobile/core/config/api_config.dart';
import 'package:selanga_mobile/core/network/api_client.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/network/authenticated_client.dart';
import 'package:selanga_mobile/features/attendance/data/attendance_api.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_device_location.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_models.dart';

import 'test_helpers.dart';

void main() {
  AttendanceApi buildApi(MockClient httpClient) {
    final config = ApiConfig(testConfig());
    return AttendanceApi(
      client: AuthenticatedClient(
        apiClient: ApiClient(config: config, httpClient: httpClient),
        sessionProvider: () async => testSession(),
        refreshSession: () async => testSession(),
      ),
    );
  }

  test(
    'hari ini memakai path mobile, bearer token, dan nullable check-in',
    () async {
      late http.Request captured;
      final api = buildApi(
        MockClient((request) async {
          captured = request;
          return http.Response(
            jsonEncode({'data': employeeTodayPayload()}),
            200,
          );
        }),
      );

      final today = await api.getEmployeeToday();

      expect(
        captured.url.path,
        '/mobile/$testSchoolUuid/absensi-pegawai/hari-ini',
      );
      expect(captured.headers['Authorization'], 'Bearer access-old');
      expect(today.checkIn, isNull);
      expect(today.checkOut, isNull);
      expect(today.workSchedule?.scheduledStartTime, '08:00');
      expect(today.checkInCapability.allowed, isTrue);
    },
  );

  test('parser mempertahankan metadata jadwal lama yang tidak valid', () {
    final raw = employeeTodayPayload();
    final payload = <String, dynamic>{
      ...raw,
      'work_schedule': <String, dynamic>{
        ...Map<String, dynamic>.from(raw['work_schedule'] as Map),
        'schedule_valid': false,
        'schedule_invalid_reason_code': 'work_time_overlap',
        'schedule_invalid_reason':
            'Rentang absen masuk dan pulang bertumpang tindih.',
      },
    };

    final today = EmployeeToday.fromJson(payload);

    expect(today.workSchedule?.scheduleValid, isFalse);
    expect(today.workSchedule?.scheduleInvalidReasonCode, 'work_time_overlap');
    expect(
      today.workSchedule?.scheduleInvalidReason,
      contains('bertumpang tindih'),
    );
  });

  test('POST masuk membaca status pada envelope action', () async {
    late http.Request captured;
    final api = buildApi(
      MockClient((request) async {
        captured = request;
        return http.Response(
          jsonEncode({
            'data': {
              'action': {
                'type': 'check_in',
                'success': true,
                'already_recorded': false,
              },
              'status': employeeTodayPayload(
                checkIn: {
                  'at': '2026-11-21T01:05:00.000Z',
                  'display_time': '08:05',
                  'attendance_evaluation': 'ON_TIME',
                  'evaluation_label': 'Tepat waktu',
                  'evaluation_reason': null,
                },
              ),
            },
          }),
          200,
        );
      }),
    );

    final today = await api.checkIn(
      location: AttendanceDeviceLocation(
        latitude: 4.695135,
        longitude: 96.759255,
        accuracy: 12,
        capturedAt: DateTime.utc(2026, 11, 21, 1),
      ),
    );

    expect(captured.method, 'POST');
    expect(captured.url.path, '/mobile/$testSchoolUuid/absensi-pegawai/masuk');
    expect(jsonDecode(captured.body), {
      'latitude': 4.695135,
      'longitude': 96.759255,
      'accuracy': 12.0,
      'captured_at': '2026-11-21T01:00:00.000Z',
    });
    expect(today.checkIn?.displayTime, '08:05');
  });

  test('riwayat pegawai mengirim bulan dan pagination', () async {
    late Uri captured;
    final api = buildApi(
      MockClient((request) async {
        captured = request.url;
        return http.Response(
          jsonEncode({'data': employeeHistoryPayload()}),
          200,
        );
      }),
    );

    final history = await api.getEmployeeHistory(
      month: '2026-11',
      page: 2,
      limit: 10,
    );

    expect(captured.path, '/mobile/$testSchoolUuid/absensi-pegawai/riwayat');
    expect(captured.queryParameters, {
      'month': '2026-11',
      'page': '2',
      'limit': '10',
    });
    expect(history.summary.present, 12);
  });

  test('kelas, roster, dan simpan siswa memakai kontrak mobile', () async {
    final requests = <http.Request>[];
    final api = buildApi(
      MockClient((request) async {
        requests.add(request);
        if (request.url.path.endsWith('/kelas')) {
          return http.Response(
            jsonEncode({'data': studentClassesPayload()}),
            200,
            headers: {'content-type': 'application/json; charset=utf-8'},
          );
        }
        if (request.method == 'POST') {
          return http.Response(
            jsonEncode({
              'message': 'Absensi siswa berhasil disimpan',
              'data': {
                'created': 1,
                'unchanged': 0,
                'entry_count': 1,
                'date': '2026-11-21',
                'subject_schedule': schedulePayload(),
              },
            }),
            200,
            headers: {'content-type': 'application/json; charset=utf-8'},
          );
        }
        return http.Response(
          jsonEncode({'data': studentRosterPayload()}),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final classes = await api.getStudentClasses();
    final roster = await api.getStudentRoster(
      scheduleId: 12,
      date: '2026-11-21',
      page: 1,
      limit: 20,
    );
    final result = await api.saveStudentAttendance(
      scheduleId: 12,
      date: '2026-11-21',
      entries: const [
        StudentAttendanceEntryInput(
          studentId: 82,
          status: 'IZIN',
          note: 'Surat dokter',
        ),
      ],
    );

    expect(classes.items.single.schedules.single.isScheduledToday, isTrue);
    expect(roster.items.last.saved, isNull);
    expect(result.entryCount, 1);
    expect(requests[0].url.path, '/mobile/$testSchoolUuid/absensi-siswa/kelas');
    expect(requests[1].url.queryParameters, {
      'subject_schedule_id': '12',
      'date': '2026-11-21',
      'page': '1',
      'limit': '20',
    });
    expect(requests[2].method, 'POST');
    expect(jsonDecode(requests[2].body), {
      'subject_schedule_id': 12,
      'date': '2026-11-21',
      'entries': [
        {'siswa_id': 82, 'status': 'IZIN', 'note': 'Surat dokter'},
      ],
    });
  });

  test('konflik batch siswa dipertahankan sebagai error 409', () async {
    final api = buildApi(
      MockClient(
        (_) async => http.Response(
          jsonEncode({
            'message': 'Sebagian absensi sudah diubah. Muat ulang data sebelum menyimpan.',
            'error': 'Conflict',
          }),
          409,
        ),
      ),
    );

    await expectLater(
      api.saveStudentAttendance(
        scheduleId: 12,
        date: '2026-11-21',
        entries: const [
          StudentAttendanceEntryInput(studentId: 81, status: 'HADIR'),
        ],
      ),
      throwsA(
        isA<ApiException>()
            .having((error) => error.kind, 'kind', ApiErrorKind.conflict)
            .having(
              (error) => error.safeMessage,
              'message',
              contains('Muat ulang'),
            ),
      ),
    );
  });

  test('pilihan kelas riwayat memakai endpoint historis khusus', () async {
    late Uri captured;
    final api = buildApi(
      MockClient((request) async {
        captured = request.url;
        return http.Response(
          jsonEncode({
            'data': {
              'server_time': '2026-11-22T01:00:00.000Z',
              'timezone': 'Asia/Jakarta',
              'date': '2026-11-22',
              'weekday': 'Minggu',
              'items': [
                {
                  'id': 9,
                  'name': 'Kelas Tahun Lalu',
                  'level': 10,
                  'schedules': <Map<String, dynamic>>[],
                },
              ],
              'total': 1,
              'academic_years': [
                {
                  'id': 4,
                  'name': '2026/2027',
                  'start_date': '2026-07-01',
                  'end_date': '2027-06-30',
                  'active': true,
                },
              ],
            },
          }),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final classes = await api.getStudentHistoryClasses();

    expect(
      captured.path,
      '/mobile/$testSchoolUuid/absensi-siswa/kelas-riwayat',
    );
    expect(classes.items.single.label, 'Kelas Tahun Lalu');
    expect(classes.items.single.schedules, isEmpty);
    expect(classes.academicYears.single.name, '2026/2027');
  });

  test('opsi tahun riwayat umum tidak membutuhkan kelas mengajar', () async {
    late Uri captured;
    final api = buildApi(
      MockClient((request) async {
        captured = request.url;
        return http.Response(
          jsonEncode({
            'data': {
              'server_time': '2026-11-22T01:00:00.000Z',
              'timezone': 'Asia/Jakarta',
              'date': '2026-11-22',
              'weekday': 'Minggu',
              'academic_years': [
                {
                  'id': 3,
                  'name': '2025/2026',
                  'start_date': '2025-07-01',
                  'end_date': '2026-06-30',
                  'active': false,
                },
              ],
            },
          }),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final options = await api.getStudentHistoryOptions();

    expect(captured.path, '/mobile/$testSchoolUuid/absensi-siswa/opsi-riwayat');
    expect(options.academicYears.single.name, '2025/2026');
    expect(options.academicYears.single.id, 3);
  });

  test('opsi scan memakai tahun ajaran aktif dan jadwal hari ini', () async {
    late Uri captured;
    final api = buildApi(
      MockClient((request) async {
        captured = request.url;
        return http.Response(
          jsonEncode({
            'data': {
              'server_time': '2026-11-21T01:00:00.000Z',
              'timezone': 'Asia/Jakarta',
              'date': '2026-11-21',
              'weekday': 'Sabtu',
              'academic_year': {
                'id': 4,
                'name': '2026/2027',
                'start_date': '2026-07-01',
                'end_date': '2027-06-30',
              },
              'period_status': 'tersedia',
              'general_types': [
                {'id': 21, 'name': 'Apel Pagi', 'description': null},
              ],
              'subject_schedules': [
                {
                  'id': 12,
                  'day': 'sabtu',
                  'start_time': '08:00',
                  'end_time': '09:30',
                  'subject_name': 'Matematika',
                  'kelas': {'id': 3, 'name': 'XI IPA 1'},
                  'room_name': 'Ruang 4',
                  'label': 'Matematika • XI IPA 1 • 08:00–09:30',
                },
              ],
            },
          }),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final options = await api.getStudentScanOptions();

    expect(captured.path, '/mobile/$testSchoolUuid/absensi-siswa/opsi');
    expect(options.academicYear?.name, '2026/2027');
    expect(options.generalTypes.single.name, 'Apel Pagi');
    expect(options.schedules.single.label, contains('08:00–09:30'));
  });

  test('scan mengirim satu QR dengan konteks kategori yang dipilih', () async {
    late http.Request captured;
    final api = buildApi(
      MockClient((request) async {
        captured = request;
        return http.Response(
          jsonEncode({
            'message': 'Kehadiran siswa berhasil dicatat.',
            'data': {
              'outcome': 'tercatat',
              'category': 'umum',
              'date': '2026-11-21',
              'siswa': {
                'id': 81,
                'name': 'Siti Aminah',
                'nis': '081',
                'kelas': {'id': 3, 'name': 'XI IPA 1'},
              },
              'attendance_context': {
                'category': 'umum',
                'jenis_absensi_umum': {'id': 21, 'name': 'Apel Pagi'},
                'label': 'Apel Pagi',
              },
              'presensi_siswa_umum_id': 31,
              'status': 'HADIR',
              'status_label': 'Hadir',
              'recorded_at': '2026-11-21T01:05:00.000Z',
              'recorded_time': '08:05',
            },
          }),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final result = await api.scanStudentAttendance(
      category: StudentAttendanceCategory.umum,
      generalTypeId: 21,
      date: '2026-11-21',
      academicYearId: 4,
      qrPayload: 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
    );

    expect(captured.url.path, '/mobile/$testSchoolUuid/absensi-siswa/scan');
    expect(jsonDecode(captured.body), {
      'category': 'umum',
      'date': '2026-11-21',
      'academic_year_id': 4,
      'jenis_absensi_umum_id': 21,
      'qr_payload': 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
    });
    expect(result.outcome, 'tercatat');
    expect(result.studentName, 'Siti Aminah');
    expect(result.contextLabel, 'Apel Pagi');
  });

  test(
    'riwayat pelajaran mengirim filter tahun dan menerima metadata lama null',
    () async {
      late Uri captured;
      final api = buildApi(
        MockClient((request) async {
          captured = request.url;
          return http.Response(
            jsonEncode({
              'data': {
                'server_time': '2026-11-21T01:00:00.000Z',
                'timezone': 'Asia/Jakarta',
                'month': '2026-11',
                'kelas': {'id': 3, 'name': 'XI IPA 1', 'level': 11},
                'items': [
                  {
                    'id': 71,
                    'category': 'mata_pelajaran',
                    'date': '2026-11-21',
                    'siswa': {'id': 81, 'name': 'Siti Aminah', 'nis': '081'},
                    'subject_schedule': {
                      'id': 12,
                      'day': 'sabtu',
                      'start_time': '08:00',
                      'end_time': '09:30',
                      'subject_name': 'Matematika',
                      'kelas': {'id': 3, 'name': 'XI IPA 1'},
                      'room_name': 'Ruang 4',
                      'tahun_ajaran': {
                        'id': 4,
                        'name': '2026/2027',
                        'start_date': '2026-07-01',
                        'end_date': '2027-06-30',
                      },
                      'label': 'Matematika • XI IPA 1 • 08:00–09:30',
                    },
                    'status': 'HADIR',
                    'status_label': 'Hadir',
                    'note': null,
                    'recorded_at': null,
                    'recorded_time': null,
                    'recorded_time_available': false,
                    'recorded_by': null,
                  },
                ],
                'total': 1,
                'page': 2,
                'limit': 10,
                'summary': {
                  'total_records': 1,
                  'hadir': 1,
                  'izin': 0,
                  'sakit': 0,
                  'alpha': 0,
                  'present_percentage': 100,
                  'percentage_denominator': 'student_schedule_record',
                },
              },
            }),
            200,
            headers: {'content-type': 'application/json; charset=utf-8'},
          );
        }),
      );

      final history = await api.getStudentHistory(
        classId: 3,
        month: '2026-11',
        academicYearId: 4,
        page: 2,
        limit: 10,
      );

      expect(captured.queryParameters, {
        'kelas_id': '3',
        'month': '2026-11',
        'tahun_ajaran_id': '4',
        'page': '2',
        'limit': '10',
      });
      expect(history.items.single.schedule.academicYear?.name, '2026/2027');
      expect(history.items.single.recordedTime, isNull);
      expect(history.items.single.recordedBy, isNull);
    },
  );

  test('riwayat umum membaca label jenis, siswa, dan waktu scan', () async {
    late Uri captured;
    final api = buildApi(
      MockClient((request) async {
        captured = request.url;
        return http.Response(
          jsonEncode({
            'data': {
              'server_time': '2026-11-21T01:00:00.000Z',
              'timezone': 'Asia/Jakarta',
              'month': '2026-11',
              'category': 'umum',
              'items': [
                {
                  'id': 31,
                  'category': 'umum',
                  'date': '2026-11-21',
                  'siswa': {
                    'id': 81,
                    'name': 'Siti Aminah',
                    'nis': '081',
                    'kelas': {'id': 3, 'name': 'XI IPA 1'},
                  },
                  'jenis_absensi_umum': {'id': 21, 'name': 'Apel Pagi'},
                  'tahun_ajaran': {
                    'id': 4,
                    'name': '2026/2027',
                    'start_date': '2026-07-01',
                    'end_date': '2027-06-30',
                  },
                  'status': 'HADIR',
                  'status_label': 'Hadir',
                  'recorded_at': '2026-11-21T01:05:00.000Z',
                  'recorded_time': '08:05',
                  'recorded_by': {'id': 7, 'name': 'Guru A'},
                  'class_name_at_scan': 'XI IPA 1',
                  'class_snapshot_available': true,
                  'class_at_scan': {
                    'available': true,
                    'name': 'XI IPA 1',
                    'display_name': 'XI IPA 1',
                  },
                  'current_kelas': {'id': 4, 'name': 'XI IPA 2'},
                  'label': 'Apel Pagi • XI IPA 1',
                },
              ],
              'total': 1,
              'page': 2,
              'limit': 10,
              'summary': {
                'total_records': 1,
                'hadir': 1,
                'izin': 0,
                'sakit': 0,
                'alpha': 0,
                'present_percentage': 100,
                'percentage_denominator': 'student_general_record',
              },
            },
          }),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final history = await api.getStudentGeneralHistory(
      month: '2026-11',
      academicYearId: 3,
      page: 2,
      limit: 10,
    );

    expect(captured.path, '/mobile/$testSchoolUuid/absensi-siswa/riwayat-umum');
    expect(captured.queryParameters, {
      'month': '2026-11',
      'tahun_ajaran_id': '3',
      'page': '2',
      'limit': '10',
    });
    expect(history.items.single.typeName, 'Apel Pagi');
    expect(history.items.single.recordedTime, '08:05');
    expect(history.items.single.academicYear?.name, '2026/2027');
    expect(history.items.single.classAtScan.label, 'XI IPA 1');
    expect(history.items.single.currentClassName, 'XI IPA 2');
  });

  test('hasil scan historis menerima waktu scan yang tidak tersedia', () {
    final result = StudentScanResult.fromJson({
      'outcome': 'sudah_tercatat',
      'category': 'mata_pelajaran',
      'date': '2026-11-21',
      'siswa': {
        'id': 81,
        'name': 'Siti Aminah',
        'nis': '081',
        'kelas': {'id': 3, 'name': 'XI IPA 1'},
      },
      'attendance_context': {
        'category': 'mata_pelajaran',
        'label': 'Matematika • XI IPA 1 • 08:00–09:30',
      },
      'status': 'HADIR',
      'status_label': 'Hadir',
      'recorded_at': null,
      'recorded_time': null,
      'recorded_time_available': false,
    });

    expect(result.isNew, isFalse);
    expect(result.recordedAt, isNull);
    expect(result.recordedTime, isNull);
  });
}

Map<String, dynamic> employeeTodayPayload({Map<String, dynamic>? checkIn}) => {
  'server_time': '2026-11-21T01:00:00.000Z',
  'server_time_display': '08:00',
  'timezone': 'Asia/Jakarta',
  'date': '2026-11-21',
  'weekday': 'Sabtu',
  'location': {'configured': true, 'required': true, 'radius_meters': 100},
  'holiday': null,
  'permit': null,
  'work_schedule': {
    'work_time_id': 4,
    'work_day_name': 'Sabtu',
    'start_check_in': '07:00',
    'end_check_in': '09:00',
    'start_check_out': '15:00',
    'end_check_out': '17:00',
    'scheduled_start_time': '08:00',
    'late_tolerance_minutes': 15,
  },
  'check_in': checkIn,
  'check_out': null,
  'capabilities': {
    'check_in': {
      'allowed': checkIn == null,
      'reason_code': checkIn == null ? 'ready' : 'already_recorded',
      'reason': 'Status tindakan absensi.',
    },
    'check_out': {
      'allowed': false,
      'reason_code': 'check_out_not_open',
      'reason': 'Absensi pulang belum dibuka.',
    },
  },
};

Map<String, dynamic> employeeHistoryPayload() => {
  'server_time': '2026-11-21T01:00:00.000Z',
  'timezone': 'Asia/Jakarta',
  'month': '2026-11',
  'items': [
    {
      'id': 22,
      'date': '2026-11-20',
      'check_in': {'at': '2026-11-20T01:00:00.000Z', 'display_time': '08:00'},
      'check_out': {'at': '2026-11-20T09:00:00.000Z', 'display_time': '16:00'},
      'attendance_evaluation': 'ON_TIME',
      'evaluation_label': 'Tepat waktu',
      'evaluation_reason': null,
    },
  ],
  'total': 21,
  'page': 2,
  'limit': 10,
  'summary': {
    'total_records': 21,
    'on_time': 10,
    'late': 2,
    'not_evaluated': 0,
    'present': 12,
    'late_included_in_present': true,
    'check_out_recorded': 11,
    'permit_days': {'izin': 1, 'sakit': 0, 'cuti_hamil': 0, 'dinas_luar': 0},
  },
};

Map<String, dynamic> studentClassesPayload() => {
  'server_time': '2026-11-21T01:00:00.000Z',
  'timezone': 'Asia/Jakarta',
  'date': '2026-11-21',
  'weekday': 'Sabtu',
  'items': [
    {
      'id': 3,
      'name': 'XI IPA 1',
      'level': 11,
      'schedules': [
        {
          'id': 12,
          'day': 'sabtu',
          'start_time': '08:00',
          'end_time': '09:30',
          'subject_name': 'Matematika',
          'room_name': 'Ruang 4',
          'student_count': 2,
          'is_scheduled_today': true,
        },
      ],
    },
  ],
  'total': 1,
};

Map<String, dynamic> schedulePayload() => {
  'id': 12,
  'day': 'sabtu',
  'start_time': '08:00',
  'end_time': '09:30',
  'subject_name': 'Matematika',
  'kelas': {'id': 3, 'name': 'XI IPA 1'},
  'room_name': 'Ruang 4',
  'label': 'Matematika • XI IPA 1 • 08:00–09:30',
};

Map<String, dynamic> studentRosterPayload() => {
  'server_time': '2026-11-21T01:00:00.000Z',
  'timezone': 'Asia/Jakarta',
  'date': '2026-11-21',
  'subject_schedule': schedulePayload(),
  'items': [
    {
      'siswa_id': 81,
      'name': 'Siti Aminah',
      'nis': '081',
      'saved': {
        'presensi_siswa_id': 71,
        'status': 'HADIR',
        'status_label': 'Hadir',
        'note': null,
        'updated_at': '2026-11-21T01:00:00.000Z',
      },
    },
    {'siswa_id': 82, 'name': 'Rizky Pratama', 'nis': '082', 'saved': null},
  ],
  'total': 2,
  'saved_total': 1,
  'page': 1,
  'limit': 20,
};
