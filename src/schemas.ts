import { z } from 'zod';
import type { A429Frame as GenA429Frame } from './generated/A429Frame';
import type { Arinc429Word as GenArinc429Word } from './generated/Arinc429Word';
import type { FlightParameters as GenFlightParameters } from './generated/FlightParameters';
import type { FlightPhase as GenFlightPhase } from './generated/FlightPhase';
import type { LoginResponse as GenLoginResponse } from './generated/LoginResponse';
import type { MqttLogEntry as GenMqttLogEntry } from './generated/MqttLogEntry';
import type { SystemStats as GenSystemStats } from './generated/SystemStats';
import type { UciAck as GenUciAck } from './generated/UciAck';
import type { UciPackage as GenUciPackage } from './generated/UciPackage';
import type { UciSection as GenUciSection } from './generated/UciSection';
import type { UserInfo as GenUserInfo } from './generated/UserInfo';
import type { UserRole as GenUserRole } from './generated/UserRole';
import type { WsEvent as GenWsEvent } from './generated/WsEvent';

type JsonWire<T> = T extends bigint
  ? number
  : T extends Array<infer U>
    ? Array<JsonWire<U>>
    : T extends object
      ? { [K in keyof T]: JsonWire<T[K]> }
      : T;

export const UciSectionSchema = z.object({
  section_type: z.string(),
  name: z.string().nullable(),
  uuid: z.string(),
  options: z.record(z.string(), z.string()),
  lists: z.record(z.string(), z.array(z.string())),
}) satisfies z.ZodType<JsonWire<GenUciSection>>;

export const UciPackageSchema = z.object({
  name: z.string(),
  version: z.number().default(0),
  sections: z.array(UciSectionSchema),
}) satisfies z.ZodType<JsonWire<GenUciPackage>>;

export const FlightPhaseSchema = z.enum([
  'takeoff',
  'climb',
  'cruise',
  'turn',
  'descent',
  'approach',
]) satisfies z.ZodType<GenFlightPhase>;

export const FlightParametersSchema = z.object({
  altitude: z.number(),
  airspeed: z.number(),
  ground_speed: z.number(),
  vertical_speed: z.number(),
  true_heading: z.number(),
  pitch_angle: z.number(),
  roll_angle: z.number(),
  latitude: z.number(),
  longitude: z.number(),
  mach: z.number(),
  phase: FlightPhaseSchema,
  paused: z.boolean(),
  timestamp_ms: z.number(),
}) satisfies z.ZodType<JsonWire<GenFlightParameters>>;

export const Arinc429WordSchema = z.object({
  name: z.string(),
  label_octal: z.string(),
  label: z.number(),
  sdi: z.number(),
  ssm: z.number(),
  parity_ok: z.boolean(),
  raw_word: z.number(),
  hex: z.string(),
  binary: z.string(),
  value: z.number(),
  unit: z.string(),
}) satisfies z.ZodType<JsonWire<GenArinc429Word>>;

export const A429FrameSchema = z.object({
  flight: FlightParametersSchema,
  words: z.array(Arinc429WordSchema),
}) satisfies z.ZodType<JsonWire<GenA429Frame>>;

export const SystemStatsSchema = z.object({
  hostname: z.string(),
  platform: z.string(),
  openwrt_mode: z.boolean(),
  cpu_temp_c: z.number().nullable(),
  load_1m: z.number(),
  mem_total_mb: z.number(),
  mem_used_mb: z.number(),
  uptime_secs: z.number(),
  mqtt_connected: z.boolean(),
  services: z.record(z.string(), z.string()),
}) satisfies z.ZodType<JsonWire<GenSystemStats>>;

export const MqttLogEntrySchema = z.object({
  topic: z.string(),
  payload: z.string(),
  timestamp_ms: z.number(),
}) satisfies z.ZodType<JsonWire<GenMqttLogEntry>>;

export const UciAckSchema = z.object({
  req_id: z.string(),
  pkg: z.string(),
  ok: z.boolean(),
  error: z.string().nullable(),
  version: z.number().nullable(),
}) satisfies z.ZodType<JsonWire<GenUciAck>>;

export const WsEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('uci_updated'), data: UciPackageSchema }),
  z.object({ type: z.literal('uci_ack'), data: UciAckSchema }),
  z.object({ type: z.literal('a429_frame'), data: A429FrameSchema }),
  z.object({ type: z.literal('system_stats'), data: SystemStatsSchema }),
  z.object({ type: z.literal('mqtt_message'), data: MqttLogEntrySchema }),
]) satisfies z.ZodType<JsonWire<GenWsEvent>>;

export const UserRoleSchema = z.enum([
  'admin',
  'engineer',
  'maintainer',
  'user',
]) satisfies z.ZodType<GenUserRole>;

export const UserInfoSchema = z.object({
  id: z.number(),
  username: z.string(),
  role: UserRoleSchema,
  created_at: z.string(),
}) satisfies z.ZodType<JsonWire<GenUserInfo>>;

export const LoginResponseSchema = z.object({
  token: z.string(),
  user: UserInfoSchema,
}) satisfies z.ZodType<JsonWire<GenLoginResponse>>;

export const LogFileEntrySchema = z.object({
  filename: z.string(),
  size_bytes: z.number(),
  encrypted: z.boolean().default(false),
});

export const LogFilesResponseSchema = z.object({
  count: z.number(),
  files: z.array(LogFileEntrySchema),
});

export type UciSection = z.infer<typeof UciSectionSchema>;
export type UciPackage = z.infer<typeof UciPackageSchema>;
export type UciAck = z.infer<typeof UciAckSchema>;
export type FlightPhase = z.infer<typeof FlightPhaseSchema>;
export type FlightParameters = z.infer<typeof FlightParametersSchema>;
export type Arinc429Word = z.infer<typeof Arinc429WordSchema>;
export type A429Frame = z.infer<typeof A429FrameSchema>;
export type SystemStats = z.infer<typeof SystemStatsSchema>;
export type MqttLogEntry = z.infer<typeof MqttLogEntrySchema>;
export type UserRole = z.infer<typeof UserRoleSchema>;
export type UserInfo = z.infer<typeof UserInfoSchema>;
export type WsEvent = z.infer<typeof WsEventSchema>;
export type LogFileEntry = z.infer<typeof LogFileEntrySchema>;
