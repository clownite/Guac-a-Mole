import { sql } from "./db";
import { isOwnerRequest } from "./owner";

export const DEFAULT_MAINTENANCE_MESSAGE = "Manutenzione in corso. Torna tra poco.";

export type MaintenanceState = {
  on: boolean;
  message: string;
};

function cleanMessage(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, 160);
}

export async function readMaintenance(): Promise<MaintenanceState> {
  const rows = await sql<{ maintenance: boolean; maintenance_message: string }>(
    "select maintenance, maintenance_message from league_settings where id = 1",
  );
  const row = rows[0];
  return {
    on: row?.maintenance === true,
    message: cleanMessage(row?.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE) || DEFAULT_MAINTENANCE_MESSAGE,
  };
}

export async function maintenanceBlocks(request: Request) {
  if (isOwnerRequest(request)) return null;
  const state = await readMaintenance();
  return state.on ? state : null;
}

export async function setMaintenance(on: boolean) {
  await sql("update league_settings set maintenance = $1 where id = 1", [on]);
  return readMaintenance();
}

export async function setMaintenanceMessage(message: string) {
  const clean = cleanMessage(message);
  if (clean.length < 2) return null;
  await sql("update league_settings set maintenance_message = $1 where id = 1", [clean]);
  return readMaintenance();
}
