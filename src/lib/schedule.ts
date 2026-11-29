/**
 * Weekly class timetable (from src/content/jadwal.yaml) and the rules the
 * dashboard uses: what is on today, what is running now, what comes next.
 * Pure functions, safe in the browser and in tests.
 */

export const DAYS = ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu", "minggu"] as const;
export type Day = (typeof DAYS)[number];

export const DAY_LABEL: Record<Day, string> = {
  senin: "Senin",
  selasa: "Selasa",
  rabu: "Rabu",
  kamis: "Kamis",
  jumat: "Jumat",
  sabtu: "Sabtu",
  minggu: "Minggu",
};

export type CourseKind = "wajib" | "pilihan" | "umum";

export type Course = {
  nama: string;
  terjemahan?: string;
  dosen?: string;
  ruang?: string;
  jenis?: CourseKind;
  jadwal: { hari: Day; jam: [number, number] }[];
  /** Related SemiLab chapter slugs. */
  bab?: string[];
};

export type Schedule = {
  judul: string;
  kampus: string;
  program: string;
  zona_waktu: string;
  /** Period number → [start, end] as "HH:MM". */
  sesi: Record<string, [string, string]>;
  kelas: Course[];
};

/** One contiguous block of a course on one day. */
export type Session = {
  course: Course;
  day: Day;
  periods: [number, number];
  /** Minutes since midnight. */
  start: number;
  end: number;
  startText: string;
  endText: string;
};

const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export function sessionsOn(schedule: Schedule, day: Day): Session[] {
  const sessions: Session[] = [];
  for (const course of schedule.kelas) {
    for (const slot of course.jadwal) {
      if (slot.hari !== day) continue;
      const [first, last] = slot.jam;
      const [startText] = schedule.sesi[first];
      const [, endText] = schedule.sesi[last];
      sessions.push({
        course,
        day,
        periods: [first, last],
        start: toMinutes(startText),
        end: toMinutes(endText),
        startText,
        endText,
      });
    }
  }
  return sessions.sort((a, b) => a.start - b.start);
}

/** Day of the week and minutes since midnight at `date` in the timetable's time zone. */
export function clockIn(timeZone: string, date: Date): { day: Day; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday"));
  return { day: DAYS[weekday], minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

export type ClassStatus =
  | { kind: "now"; session: Session; minutesLeft: number }
  | { kind: "next"; session: Session; daysAhead: number; minutesUntil: number }
  | { kind: "none" };

export type UpcomingSession = {
  session: Session;
  /** True for the class in progress at `date`. */
  running: boolean;
  /** 0 = today, 1 = tomorrow, … */
  daysAhead: number;
  /** Until the start; negative for the running class. */
  minutesUntil: number;
};

/**
 * The class in progress (if any) followed by every class starting in the
 * next seven days, in time order. Classes already over today are left out.
 */
export function upcomingSessions(schedule: Schedule, date: Date): UpcomingSession[] {
  const { day, minutes } = clockIn(schedule.zona_waktu, date);
  const start = DAYS.indexOf(day);
  const list: UpcomingSession[] = [];
  for (let ahead = 0; ahead < 7; ahead++) {
    for (const session of sessionsOn(schedule, DAYS[(start + ahead) % 7])) {
      if (ahead === 0 && session.end <= minutes) continue;
      list.push({
        session,
        running: ahead === 0 && session.start <= minutes,
        daysAhead: ahead,
        minutesUntil: ahead * 1440 + session.start - minutes,
      });
    }
  }
  return list;
}

/** The class running now, or else the next one within the coming week. */
export function classStatus(schedule: Schedule, date: Date): ClassStatus {
  const [first] = upcomingSessions(schedule, date);
  if (!first) return { kind: "none" };
  if (first.running) {
    const { minutes } = clockIn(schedule.zona_waktu, date);
    return { kind: "now", session: first.session, minutesLeft: first.session.end - minutes };
  }
  return { kind: "next", session: first.session, daysAhead: first.daysAhead, minutesUntil: first.minutesUntil };
}

export type Teacher = { name: string; courses: Course[]; rooms: string[] };

/** Every lecturer in the timetable with the courses they teach. */
export function teachers(schedule: Schedule): Teacher[] {
  const byName = new Map<string, Teacher>();
  for (const course of schedule.kelas) {
    if (!course.dosen) continue;
    const teacher = byName.get(course.dosen) ?? { name: course.dosen, courses: [], rooms: [] };
    teacher.courses.push(course);
    if (course.ruang && !teacher.rooms.includes(course.ruang)) teacher.rooms.push(course.ruang);
    byName.set(course.dosen, teacher);
  }
  return [...byName.values()];
}

/** Problems in a timetable: unknown periods, reversed ranges, overlapping classes. */
export function scheduleProblems(schedule: Schedule): string[] {
  const problems: string[] = [];
  for (const course of schedule.kelas) {
    for (const slot of course.jadwal) {
      const [first, last] = slot.jam;
      if (!DAYS.includes(slot.hari)) problems.push(`${course.nama}: hari "${slot.hari}" tidak dikenal`);
      if (!schedule.sesi[first] || !schedule.sesi[last]) problems.push(`${course.nama}: jam ${first}-${last} tidak ada di sesi`);
      if (first > last) problems.push(`${course.nama}: jam ${first}-${last} terbalik`);
    }
  }
  if (problems.length) return problems;
  for (const day of DAYS) {
    const sessions = sessionsOn(schedule, day);
    for (let i = 1; i < sessions.length; i++) {
      if (sessions[i].start < sessions[i - 1].end) {
        problems.push(`${DAY_LABEL[day]}: ${sessions[i - 1].course.nama} bertabrakan dengan ${sessions[i].course.nama}`);
      }
    }
  }
  return problems;
}
