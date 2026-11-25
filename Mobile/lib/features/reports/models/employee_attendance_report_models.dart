enum EmployeeAttendanceReportType {
  recap('rekap', 'Rekap Absensi'),
  history('riwayat', 'Riwayat Absensi');

  const EmployeeAttendanceReportType(this.apiValue, this.label);

  final String apiValue;
  final String label;
}

enum EmployeeAttendanceStatusFilter {
  all('semua', 'Semua status'),
  present('hadir', 'Hadir'),
  permit('izin', 'Izin'),
  fieldDuty('dinas_luar', 'Dinas Luar'),
  sick('sakit', 'Sakit'),
  maternityLeave('cuti_hamil', 'Cuti Hamil'),
  unexcused('tk', 'TK');

  const EmployeeAttendanceStatusFilter(this.apiValue, this.label);

  final String apiValue;
  final String label;
}

class EmployeeAttendanceReportOption {
  const EmployeeAttendanceReportOption({
    required this.id,
    required this.name,
    required this.nip,
    required this.position,
    required this.employmentStatus,
  });

  final int id;
  final String? name;
  final String? nip;
  final String? position;
  final String employmentStatus;

  factory EmployeeAttendanceReportOption.fromJson(Map<String, dynamic> json) {
    return EmployeeAttendanceReportOption(
      id: _requiredInt(json['id'], 'ID pilihan pegawai'),
      name: _optionalString(json['name']),
      nip: _optionalString(json['nip']),
      position: _optionalString(json['jabatan']),
      employmentStatus: _requiredString(
        json['status_pegawai'],
        'status kepegawaian pilihan pegawai',
      ),
    );
  }
}

class EmployeeAttendanceReportOptions {
  const EmployeeAttendanceReportOptions({required this.employees});

  final List<EmployeeAttendanceReportOption> employees;

  factory EmployeeAttendanceReportOptions.fromJson(Map<String, dynamic> json) {
    final rawEmployees = json['employees'];
    if (rawEmployees is! List) {
      throw const FormatException('Daftar pilihan pegawai tidak valid.');
    }
    return EmployeeAttendanceReportOptions(
      employees: rawEmployees
          .map(
            (value) => EmployeeAttendanceReportOption.fromJson(
              _requiredMap(value, 'pilihan pegawai'),
            ),
          )
          .toList(growable: false),
    );
  }
}

class EmployeeAttendanceReport {
  const EmployeeAttendanceReport({
    required this.type,
    required this.periodStart,
    required this.periodEnd,
    required this.periodStartLabel,
    required this.periodEndLabel,
    required this.calendarDays,
    required this.timezone,
    required this.printDateLabel,
    required this.generatedAt,
    required this.school,
    required this.filterEmployee,
    required this.filterStatus,
    required this.filterStatusLabel,
    required this.employees,
    required this.items,
    required this.summary,
    required this.notes,
  });

  final String type;
  final String periodStart;
  final String periodEnd;
  final String periodStartLabel;
  final String periodEndLabel;
  final int calendarDays;
  final String timezone;
  final String printDateLabel;
  final DateTime? generatedAt;
  final EmployeeAttendanceReportSchool school;
  final EmployeeAttendanceReportEmployee? filterEmployee;
  final String filterStatus;
  final String filterStatusLabel;
  final List<EmployeeAttendanceRecap> employees;
  final List<EmployeeAttendanceHistoryItem> items;
  final EmployeeAttendanceRecap summary;
  final List<String> notes;

  bool get hasData => summary.totalRecords > 0;

  factory EmployeeAttendanceReport.fromJson(Map<String, dynamic> json) {
    final period = _requiredMap(json['periode'], 'periode laporan');
    final filter = _requiredMap(json['filter'], 'filter laporan');
    final rawEmployees = json['employees'];
    final rawItems = json['items'];
    final rawNotes = json['catatan'];
    if (rawEmployees is! List || rawItems is! List) {
      throw const FormatException(
        'Data pegawai atau riwayat laporan tidak valid.',
      );
    }

    final generatedAtValue = _optionalString(json['dibuat_pada']);
    return EmployeeAttendanceReport(
      type: _requiredString(json['jenis'], 'jenis laporan'),
      periodStart: _requiredString(
        period['tanggal_mulai'],
        'tanggal mulai laporan',
      ),
      periodEnd: _requiredString(
        period['tanggal_selesai'],
        'tanggal selesai laporan',
      ),
      periodStartLabel: _requiredString(
        period['tanggal_mulai_label'],
        'label tanggal mulai',
      ),
      periodEndLabel: _requiredString(
        period['tanggal_selesai_label'],
        'label tanggal selesai',
      ),
      calendarDays: _requiredInt(
        period['hari_kalender'],
        'jumlah hari kalender',
      ),
      timezone: _requiredString(json['timezone'], 'zona waktu laporan'),
      printDateLabel: _requiredString(
        json['tanggal_cetak_label'],
        'label tanggal cetak',
      ),
      generatedAt: generatedAtValue == null
          ? null
          : DateTime.tryParse(generatedAtValue),
      school: EmployeeAttendanceReportSchool.fromJson(
        _requiredMap(json['sekolah'], 'sekolah laporan'),
      ),
      filterEmployee: filter['pegawai'] == null
          ? null
          : EmployeeAttendanceReportEmployee.fromJson(
              _requiredMap(filter['pegawai'], 'filter pegawai'),
            ),
      filterStatus: _requiredString(filter['status'], 'filter status laporan'),
      filterStatusLabel: _requiredString(
        filter['status_label'],
        'label filter status laporan',
      ),
      employees: rawEmployees
          .map(
            (value) => EmployeeAttendanceRecap.fromJson(
              _requiredMap(value, 'rekap pegawai'),
            ),
          )
          .toList(growable: false),
      items: rawItems
          .map(
            (value) => EmployeeAttendanceHistoryItem.fromJson(
              _requiredMap(value, 'riwayat absensi'),
            ),
          )
          .toList(growable: false),
      summary: EmployeeAttendanceRecap.fromJson(
        _requiredMap(json['summary'], 'ringkasan absensi'),
      ),
      notes: rawNotes is List
          ? rawNotes
                .whereType<String>()
                .where((value) => value.trim().isNotEmpty)
                .toList(growable: false)
          : const [],
    );
  }
}

class EmployeeAttendanceReportSchool {
  const EmployeeAttendanceReportSchool({
    required this.name,
    required this.address,
    required this.regency,
    required this.email,
    required this.website,
    required this.principal,
  });

  final String? name;
  final String? address;
  final String? regency;
  final String? email;
  final String? website;
  final EmployeeAttendanceReportPrincipal? principal;

  factory EmployeeAttendanceReportSchool.fromJson(Map<String, dynamic> json) {
    final principal = json['kepala_sekolah'];
    return EmployeeAttendanceReportSchool(
      name: _optionalString(json['nama']),
      address: _optionalString(json['alamat']),
      regency: _optionalString(json['kabupaten_kota']),
      email: _optionalString(json['email']),
      website: _optionalString(json['website']),
      principal: principal == null
          ? null
          : EmployeeAttendanceReportPrincipal.fromJson(
              _requiredMap(principal, 'kepala sekolah'),
            ),
    );
  }
}

class EmployeeAttendanceReportPrincipal {
  const EmployeeAttendanceReportPrincipal({
    required this.name,
    required this.nip,
    required this.position,
  });

  final String? name;
  final String? nip;
  final String position;

  factory EmployeeAttendanceReportPrincipal.fromJson(
    Map<String, dynamic> json,
  ) {
    return EmployeeAttendanceReportPrincipal(
      name: _optionalString(json['nama']),
      nip: _optionalString(json['nip']),
      position: _optionalString(json['jabatan']) ?? 'Kepala Sekolah',
    );
  }
}

class EmployeeAttendanceReportEmployee {
  const EmployeeAttendanceReportEmployee({
    required this.id,
    required this.name,
    required this.nip,
  });

  final int id;
  final String? name;
  final String? nip;

  factory EmployeeAttendanceReportEmployee.fromJson(Map<String, dynamic> json) {
    return EmployeeAttendanceReportEmployee(
      id: _requiredInt(json['id'], 'ID pegawai laporan'),
      name: _optionalString(json['nama']),
      nip: _optionalString(json['nip']),
    );
  }
}

class EmployeeAttendanceRecap {
  const EmployeeAttendanceRecap({
    this.id,
    this.name,
    this.nip,
    this.position,
    this.employmentStatus,
    required this.present,
    required this.permit,
    required this.fieldDuty,
    required this.sick,
    required this.maternityLeave,
    required this.unexcused,
    required this.totalDays,
    required this.undeterminedDays,
    required this.totalRecords,
  });

  final int? id;
  final String? name;
  final String? nip;
  final String? position;
  final String? employmentStatus;
  final int present;
  final int permit;
  final int fieldDuty;
  final int sick;
  final int maternityLeave;
  final int unexcused;
  final int totalDays;
  final int undeterminedDays;
  final int totalRecords;

  factory EmployeeAttendanceRecap.fromJson(Map<String, dynamic> json) {
    return EmployeeAttendanceRecap(
      id: json['id'] == null ? null : _requiredInt(json['id'], 'ID rekap'),
      name: _optionalString(json['nama']),
      nip: _optionalString(json['nip']),
      position: _optionalString(json['jabatan']),
      employmentStatus: _optionalString(json['status_pegawai']),
      present: _requiredInt(json['hadir'], 'jumlah hadir'),
      permit: _requiredInt(json['izin'], 'jumlah izin'),
      fieldDuty: _requiredInt(json['dinas_luar'], 'jumlah dinas luar'),
      sick: _requiredInt(json['sakit'], 'jumlah sakit'),
      maternityLeave: _requiredInt(json['cuti_hamil'], 'jumlah cuti hamil'),
      unexcused: _requiredInt(json['tk'], 'jumlah TK'),
      totalDays: _requiredInt(json['total_hari'], 'total hari'),
      undeterminedDays: _requiredInt(
        json['hari_wajib_belum_dapat_ditentukan'],
        'hari belum dapat ditentukan',
      ),
      totalRecords: json['total_records'] == null
          ? 0
          : _requiredInt(json['total_records'], 'jumlah catatan'),
    );
  }
}

class EmployeeAttendanceHistoryItem {
  const EmployeeAttendanceHistoryItem({
    required this.employeeId,
    required this.name,
    required this.nip,
    required this.position,
    required this.employmentStatus,
    required this.date,
    required this.dateLabel,
    required this.weekday,
    required this.status,
    required this.statusLabel,
    required this.checkIn,
    required this.checkOut,
    required this.note,
  });

  final int employeeId;
  final String? name;
  final String? nip;
  final String? position;
  final String employmentStatus;
  final String date;
  final String dateLabel;
  final String weekday;
  final String status;
  final String statusLabel;
  final String? checkIn;
  final String? checkOut;
  final String note;

  factory EmployeeAttendanceHistoryItem.fromJson(Map<String, dynamic> json) {
    return EmployeeAttendanceHistoryItem(
      employeeId: _requiredInt(json['employee_id'], 'ID pegawai riwayat'),
      name: _optionalString(json['nama']),
      nip: _optionalString(json['nip']),
      position: _optionalString(json['jabatan']),
      employmentStatus: _requiredString(
        json['status_pegawai'],
        'status kepegawaian riwayat',
      ),
      date: _requiredString(json['tanggal'], 'tanggal riwayat'),
      dateLabel: _requiredString(
        json['tanggal_label'],
        'label tanggal riwayat',
      ),
      weekday: _requiredString(json['hari'], 'hari riwayat'),
      status: _requiredString(json['status'], 'status riwayat'),
      statusLabel: _requiredString(
        json['status_label'],
        'label status riwayat',
      ),
      checkIn: _optionalString(json['check_in']),
      checkOut: _optionalString(json['check_out']),
      note: _requiredString(json['keterangan'], 'keterangan riwayat'),
    );
  }
}

Map<String, dynamic> _requiredMap(Object? value, String label) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) {
    return value.map((key, item) => MapEntry(key.toString(), item));
  }
  throw FormatException('$label tidak valid.');
}

String _requiredString(Object? value, String label) {
  final parsed = _optionalString(value);
  if (parsed == null) throw FormatException('$label tidak tersedia.');
  return parsed;
}

String? _optionalString(Object? value) {
  if (value == null) return null;
  final parsed = value.toString().trim();
  return parsed.isEmpty ? null : parsed;
}

int _requiredInt(Object? value, String label) {
  if (value is int) return value;
  if (value is num && value.isFinite && value == value.roundToDouble()) {
    return value.toInt();
  }
  if (value is String) {
    final parsed = int.tryParse(value);
    if (parsed != null) return parsed;
  }
  throw FormatException('$label tidak valid.');
}
