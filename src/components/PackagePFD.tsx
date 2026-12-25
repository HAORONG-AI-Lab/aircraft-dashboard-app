import { AircraftPFD, defaultFlightData, type FlightData } from 'a429-flight-display';
import type { FlightParameters } from '../schemas';

const PHASE_MAP: Record<FlightParameters['phase'], FlightData['flight_phase']> = {
  takeoff: 'TAKEOFF',
  climb: 'CLIMB',
  cruise: 'CRUISE',
  turn: 'CRUISE',
  descent: 'DESCENT',
  approach: 'APPROACH',
};

function toFlightData(flight: FlightParameters): FlightData {
  const now = new Date(flight.timestamp_ms || Date.now());
  return {
    ...defaultFlightData,
    airspeed: flight.airspeed,
    altitude: flight.altitude,
    groundspeed: flight.ground_speed,
    mach: flight.mach,
    pitch_angle: flight.pitch_angle,
    roll_angle: flight.roll_angle,
    true_heading: flight.true_heading,
    magnetic_heading: flight.true_heading,
    vertical_speed: flight.vertical_speed,
    true_track_angle: flight.true_heading,
    latitude: flight.latitude,
    longitude: flight.longitude,
    flight_phase: PHASE_MAP[flight.phase] ?? 'CRUISE',
    timestamp: now,
    date: now.toLocaleDateString('en-GB'),
    time: now.toLocaleTimeString('en-GB', { hour12: false }),
  };
}

export function PackagePFD({ flight }: { flight: FlightParameters }) {
  return (
    <div className="w-full overflow-x-auto rounded-[18px] bg-surface-subtle p-2">
      <div className="min-w-[600px]">
        <AircraftPFD flightData={toFlightData(flight)} />
      </div>
    </div>
  );
}
