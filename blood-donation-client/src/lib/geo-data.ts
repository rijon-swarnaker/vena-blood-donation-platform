import districtsJson from "@/data/districts.json";
import upazilasJson from "@/data/upazilas.json";

/**
 * The supplied JSON files are database-export envelopes:
 * `[header, database, { type: "table", data: [...] }]`.
 * These helpers unwrap them into typed, trimmed, sorted lists.
 */

export interface District {
  id: string;
  name: string;
}

export interface Upazila {
  id: string;
  districtId: string;
  name: string;
}

interface DistrictRow {
  id: string;
  name: string;
}

interface UpazilaRow {
  id: string;
  district_id: string;
  name: string;
}

function extractTableRows(json: unknown): unknown[] {
  if (!Array.isArray(json)) return [];
  const table = json.find(
    (entry): entry is { type: string; data: unknown[] } =>
      typeof entry === "object" &&
      entry !== null &&
      (entry as { type?: unknown }).type === "table" &&
      Array.isArray((entry as { data?: unknown }).data),
  );
  return table?.data ?? [];
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name);

export const DISTRICTS: District[] = (
  extractTableRows(districtsJson) as DistrictRow[]
)
  .map((row) => ({ id: String(row.id), name: row.name.trim() }))
  .sort(byName);

const UPAZILAS: Upazila[] = (
  extractTableRows(upazilasJson) as UpazilaRow[]
).map((row) => ({
  id: String(row.id),
  districtId: String(row.district_id),
  name: row.name.trim(),
}));

export function getDistrictById(districtId: string): District | undefined {
  return DISTRICTS.find((district) => district.id === districtId);
}

export function getUpazilasByDistrictId(districtId: string): Upazila[] {
  return UPAZILAS.filter((upazila) => upazila.districtId === districtId).sort(
    byName,
  );
}
