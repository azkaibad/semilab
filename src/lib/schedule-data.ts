/** Reads src/content/jadwal.yaml at build time. Server only. */
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import type { Schedule } from "./schedule";

export function loadSchedule(): Schedule {
  const file = path.join(process.cwd(), "src", "content", "jadwal.yaml");
  return parse(fs.readFileSync(file, "utf8")) as Schedule;
}
