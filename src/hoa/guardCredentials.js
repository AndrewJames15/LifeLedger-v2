import { supabase } from '../lib/supabase';
import { callHoa } from './callHoa';

const TOKEN_TYPES = [
  [/^LLVISIT-[0-9a-f]{64}$/, 'visitor'],
  [/^LLSTICK-[0-9a-f]{64}$/, 'vehicle'],
  [/^LLTRUCK-[0-9a-f]{64}$/, 'truck'],
  [/^LLDEL-[0-9a-f]{64}$/, 'delivery'],
];
const MAP_BASE = 'https://www.google.com/maps/search/?api=1&query=';
const CLEARED_PAYMENTS = ['verified', 'waived', 'account_approved'];
const APPROVED_DELIVERY = ['paid', 'completed', 'approved'];

export const normalizePlate = value => String(value ?? '').trim().toUpperCase();

function pickupMap(value) {
  // Current tricycle QR codes encode an exact Maps URL with two coordinates.
  if (!value.startsWith(MAP_BASE)) return null;
  const coords = value.slice(MAP_BASE.length);
  if (!/^-?\d{1,3}\.\d{6},-?\d{1,3}\.\d{6}$/.test(coords)) return null;
  const [lat, lng] = coords.split(',').map(Number);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? value : null;
}

export function guardGateError(error, recording = false) {
  const message = String(error?.message ?? '');
  if (/qr not valid for this security account|unknown or incorrect sticker qr|revoked, unknown, or access denied|invalid pass for this security account|vehicle not registered|invalid or revoked visitor credential/i.test(message)) {
    return { status: 'notFound', reason: 'No active credential matched this guard account.' };
  }
  if (/authorized time window|outside the allowed visit time|outside approved delivery window|wrong delivery date\/time/i.test(message)) {
    return { status: 'outsideWindow', reason: 'The pass is outside its approved time window.' };
  }
  if (/unpaid|not paid\/approved/i.test(message)) {
    return { status: 'blocked', reason: 'Payment or pass approval is required.' };
  }
  if (/already inside|already marked inside|already been used|already checked out/i.test(message)) {
    return { status: 'blocked', reason: 'This gate movement has already been recorded.' };
  }
  if (/trips exhausted|no remaining trips/i.test(message)) {
    return { status: 'blocked', reason: 'No trips remain on this pass.' };
  }
  if (/plate mismatch|plate number does not match/i.test(message)) {
    return { status: 'blocked', reason: 'The plate at the gate must match.' };
  }
  if (/delivery hours|delivery date blocked|blocked date/i.test(message)) {
    return { status: 'blocked', reason: 'The HOA does not allow delivery at this time.' };
  }
  if (/not authorized|permission denied|gate role required|jwt expired/i.test(message)) {
    return { status: 'checkError', reason: 'Verify your guard account and try again.' };
  }
  if (/vehicle authorization is expired, revoked, or missing/i.test(message)) {
    return { status: 'blocked', reason: 'This vehicle sticker is no longer active.' };
  }
  return {
    status: 'checkError',
    reason: recording ? 'Check the Inside tab before trying again.' : 'Check your connection and try again.',
  };
}

function visitorResult(data, token) {
  return {
    type: 'visitor', id: data.id, data,
    ...(data.state === 'ready' ? {
      status: 'valid', action: 'visitorEntry', token,
    } : {
      status: 'blocked',
      reason: data.state === 'inside' ? 'Visitor already inside. Use Inside to record an exit.' : 'This visitor pass has already been used.',
    }),
  };
}

function vehicleResult(data) {
  const reason = {
    expired: 'This vehicle sticker has expired.',
    revoked: 'This vehicle sticker was revoked.',
    not_issued: 'No active sticker was issued for this vehicle.',
  }[data.sticker_status] || 'The vehicle or resident is awaiting approval.';
  return {
    type: 'vehicle', id: data.vehicle_id, data,
    ...(data.authorized === true && data.vehicle_id && data.sticker_id ? {
      status: 'valid', action: 'vehicleEntry',
    } : { status: data.sticker_status === 'expired' ? 'expired' : 'blocked', reason }),
  };
}

async function openTruckVisit(subdivisionId, truckId) {
  const { data, error } = await supabase.from('hoa_truck_visits').select('id,entered_at')
    .eq('subdivision_id', subdivisionId).eq('truck_id', truckId).is('exited_at', null).maybeSingle();
  if (error) throw error;
  return data;
}

async function latestTruckPhase(subdivisionId, visitId) {
  if (!visitId) return null;
  const { data } = await supabase.from('hoa_collection_alerts').select('hoa_phases(name)')
    .eq('subdivision_id', subdivisionId).eq('visit_id', visitId)
    .in('event_type', ['phase_started', 'phase_completed'])
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  return data?.hoa_phases?.name || null;
}

async function truckResult(subdivisionId, truck, token) {
  const visit = await openTruckVisit(subdivisionId, truck.id);
  const phase = await latestTruckPhase(subdivisionId, visit?.id);
  return {
    type: 'truck', id: truck.id,
    data: { ...truck, visit, phase },
    ...(visit || token ? {
      status: 'valid', action: visit ? 'truckExit' : 'truckEntry', token,
    } : { status: 'blocked', reason: 'Scan the truck QR to log arrival.' }),
  };
}

function deliveryResult(data, token, state) {
  const description = {
    inside: ['blocked', 'Vehicle already inside. Use Inside to record an exit.'],
    expired: ['expired', 'This delivery pass has expired.'],
    outside_window: ['outsideWindow', 'The pass is outside its approved time window.'],
    blocked_date: ['blocked', 'The HOA has blocked deliveries on this date.'],
    outside_hours: ['blocked', 'Outside HOA delivery hours.'],
    used_up: ['blocked', 'No trips remain on this pass.'],
    unpaid: ['unpaid', 'Payment must be cleared before entry.'],
    denied: ['blocked', 'This delivery pass is not approved for entry.'],
  }[state];
  return {
    type: 'delivery', id: data.pass_id, data, token,
    ...(state === 'allowed' ? {
      status: 'valid', action: 'deliveryEntry',
    } : state === 'review' ? {
      status: 'review', action: 'deliveryManualEntry',
    } : {
      status: description?.[0] || 'blocked',
      reason: description?.[1] || 'This delivery pass is not approved for entry.',
    }),
  };
}

function deliveryWindow(data) {
  if (Date.parse(data.window_end) < Date.now()) return 'expired';
  if (Date.parse(data.window_start) > Date.now()) return 'outside_window';
  return null;
}

function manualDeliveryState(data, open) {
  if (open.some(visit => visit.pass_no === data.pass_no)) return 'inside';
  const window = deliveryWindow(data);
  if (window) return window;
  if (Number(data.trips_used) >= Number(data.trips_allowed)) return 'used_up';
  if (!CLEARED_PAYMENTS.includes(data.payment_state)) return 'unpaid';
  return APPROVED_DELIVERY.includes(data.status) ? 'review' : 'denied';
}

async function lookupDelivery(subdivisionId, token) {
  const data = await callHoa('hoa_delivery_lookup', { p_token: token });
  // The signed QR lookup includes cargo and gate status. The existing search
  // returns payment information for display even when a gate rule blocks entry.
  const rows = await callHoa('hoa_delivery_guard_search', {
    p_subdivision: subdivisionId, p_query: data.pass_no,
  }).catch(() => []);
  const payment = rows?.find(row => row.pass_id === data.pass_id)?.payment_state;
  const state = data.state === 'outside_window' ? deliveryWindow(data) || data.state : data.state;
  return deliveryResult({
    ...data, plate_number: data.plate, driver_name: data.driver,
    payment_state: payment || (data.state === 'allowed' ? 'cleared' : data.state === 'unpaid' ? 'unpaid' : null),
  }, token, state);
}

async function manualLookup(subdivisionId, query) {
  const plate = normalizePlate(query);
  const [vehicle, delivery, truck] = await Promise.allSettled([
    callHoa('hoa_lookup_vehicle', { p_subdivision: subdivisionId, p_token: null, p_plate: plate }),
    callHoa('hoa_delivery_guard_search', { p_subdivision: subdivisionId, p_query: query }),
    supabase.from('hoa_trucks').select('id,plate_number,description')
      .eq('subdivision_id', subdivisionId).eq('plate_number', plate)
      .eq('active', true).is('revoked_at', null).maybeSingle().then(({ data, error }) => {
        if (error) throw error;
        return data;
      }),
  ]);
  // A failed lookup could hide a second record for the same plate.
  const failure = [vehicle, delivery, truck].find(outcome =>
    outcome.status === 'rejected' && guardGateError(outcome.reason).status !== 'notFound');
  if (failure) throw failure.reason;

  const matches = [];
  if (vehicle.value?.vehicle_id) matches.push(vehicleResult(vehicle.value));
  if (truck.value?.id) matches.push(await truckResult(subdivisionId, truck.value));
  const deliveries = delivery.value || [];
  const exact = deliveries.filter(row => normalizePlate(row.plate_number) === plate || normalizePlate(row.pass_no) === plate);
  const deliveryMatches = exact.length || matches.length ? exact : deliveries;
  const open = deliveryMatches.length ? await callHoa('hoa_delivery_inside', { p_subdivision: subdivisionId }) : [];
  for (const row of deliveryMatches) {
    const data = { ...row, window_start: row.valid_from, window_end: row.valid_until };
    // The manual entry RPC enforces schedule, blocked dates and remaining trips again at the gate.
    matches.push(deliveryResult(data, null, manualDeliveryState(data, open || [])));
  }
  return matches.length ? matches : [{ status: 'notFound', reason: 'No matching plate or pass was found.' }];
}

export async function resolveGuardCredentials(subdivisionId, value, manual = false) {
  const input = String(value ?? '').trim();
  const type = TOKEN_TYPES.find(([pattern]) => pattern.test(input))?.[1];
  const mapUrl = pickupMap(input);
  if (mapUrl) return [{ type: 'pickup', status: 'pickup', action: 'openMap', mapUrl }];

  try {
    switch (type) {
      case 'visitor':
        return [visitorResult(await callHoa('hoa_lookup_visitor_pass', { p_token: input }), input)];
      case 'vehicle':
        return [vehicleResult(await callHoa('hoa_lookup_vehicle', {
          p_subdivision: subdivisionId, p_token: input, p_plate: null,
        }))];
      case 'truck':
        return [await truckResult(subdivisionId, await callHoa('hoa_lookup_truck', { p_token: input }), input)];
      case 'delivery':
        return [await lookupDelivery(subdivisionId, input)];
      default:
        if (manual && /^[A-Z0-9][A-Z0-9 -]{2,23}$/i.test(input) && !/^LL(?:VISIT|STICK|TRUCK|DEL)-/i.test(input)) {
          return await manualLookup(subdivisionId, input);
        }
        return [{ status: 'unrecognized', reason: 'Use a LifeLedger QR code, plate or pass number.' }];
    }
  } catch (error) {
    return [{ type, ...guardGateError(error) }];
  }
}

export function guardActionBlock(result, observedPlate) {
  if (!result.action) return result.reason;
  const registered = normalizePlate(result.data?.plate_number);
  const observed = normalizePlate(observedPlate);
  if (['deliveryEntry', 'deliveryManualEntry'].includes(result.action) && !observed) {
    return 'Enter the plate at the gate.';
  }
  if (registered && observed && registered !== observed) return 'The plate at the gate must match.';
  return null;
}

export async function recordGuardMovement(result, observedPlate, notes) {
  if (guardActionBlock(result, observedPlate)) throw new Error('Gate verification is required.');
  const data = result.data;
  switch (result.action) {
    case 'visitorEntry':
      return callHoa('hoa_checkin_visitor', { p_token: result.token });
    case 'vehicleEntry':
      return callHoa('hoa_checkin_vehicle', { p_vehicle: data.vehicle_id, p_sticker: data.sticker_id });
    case 'truckEntry':
      return callHoa('hoa_checkin_truck', { p_token: result.token });
    case 'truckExit':
      return callHoa('hoa_checkout_truck', { p_visit: data.visit.id });
    case 'deliveryEntry':
    case 'deliveryManualEntry': {
      const manual = result.action === 'deliveryManualEntry';
      return callHoa(manual ? 'hoa_delivery_manual_checkin' : 'hoa_delivery_checkin', {
        ...(manual ? { p_pass: data.pass_id } : { p_token: result.token }),
        p_observed_plate: normalizePlate(observedPlate),
        p_notes: notes.trim() || (manual ? 'Manual ID and vehicle verification at security gate' : ''),
      });
    }
    default:
      throw new Error('Gate verification is required.');
  }
}
