import assert from "node:assert/strict";
import { getAgendaStatus } from "../../../Frontend/src/themes/default/agendaTimeline.ts";
import {
  getPpdbRegistrationState,
  ppdbDatabaseDate,
  wibCalendarDate,
} from "../../../Frontend/src/themes/default/ppdbCalendar.ts";

const utc = (value: string) => new Date(value);

assert.equal(ppdbDatabaseDate("2026-11-20T00:00:00.000Z"), "2026-11-20");
assert.equal(wibCalendarDate(utc("2026-11-20T16:59:59.000Z")), "2026-11-20");
assert.equal(wibCalendarDate(utc("2026-11-20T17:00:00.000Z")), "2026-11-21");

assert.equal(
  getPpdbRegistrationState(
    "2026-11-22T00:00:00.000Z",
    "2026-11-30T00:00:00.000Z",
    utc("2026-11-20T17:00:00.000Z"),
  ),
  "upcoming",
);
assert.equal(
  getPpdbRegistrationState(
    "2026-11-20T00:00:00.000Z",
    "2026-11-20T00:00:00.000Z",
    utc("2026-11-20T16:59:59.000Z"),
  ),
  "open",
);
assert.equal(
  getPpdbRegistrationState(
    "2026-11-20T00:00:00.000Z",
    "2026-11-20T00:00:00.000Z",
    utc("2026-11-20T17:00:00.000Z"),
  ),
  "closed",
);

assert.equal(
  getAgendaStatus(
    {
      start_date: "2026-11-20T08:00:00.000Z",
      end_date: "2026-11-20T11:00:00.000Z",
    },
    utc("2026-11-20T12:00:00.000Z"),
  ),
  "selesai",
);
assert.equal(
  getAgendaStatus(
    {
      start_date: "2026-11-20T08:00:00.000Z",
      end_date: "2026-11-20T13:00:00.000Z",
    },
    utc("2026-11-20T12:00:00.000Z"),
  ),
  "berlangsung",
);
assert.equal(
  getAgendaStatus(
    {
      start_date: "2026-11-20T08:00:00.000Z",
      end_date: null,
    },
    utc("2026-11-21T12:00:00.000Z"),
  ),
  "berlangsung",
);

console.log("PPDB WIB boundary and agenda end-time regressions passed.");
