/** KES amounts stored as integer cents: 100 = 1 KES */
export type KES = number & { readonly __brand: unique symbol };

export function kes(amount: number): KES {
  return amount as KES;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export type UserRole = "rider" | "driver" | "admin";

export interface User {
  id: string;
  firebase_uid: string;
  role: UserRole;
  phone: string | null;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  is_suspended?: boolean;
  push_enabled?: boolean;
  sms_enabled?: boolean;
  promo_enabled?: boolean;
  created_at: string;
}

/** Driver approval status (DB: driver_profiles.status) */
export type DriverApprovalStatus = "pending" | "approved" | "suspended" | "needs_info";

export type VehicleType = "sedan" | "suv" | "van" | "motorcycle";

export interface DriverProfile {
  user_id: string;
  vehicle_reg: string | null;
  vehicle_type: VehicleType | null;
  vehicle_year: number | null;
  vehicle_color: string | null;
  license_url: string | null;
  profile_photo_url: string | null;
  national_id_url: string | null;
  insurance_url: string | null;
  vehicle_front_url: string | null;
  vehicle_back_url: string | null;
  payout_phone: string | null;
  service_city: string | null;
  rejection_reason: string | null;
  license_expires_at: string | null;
  insurance_expires_at: string | null;
  onboarding_step: number;
  status: DriverApprovalStatus;
  is_online: boolean;
  rating: number | null;
}

export interface DriverAccount extends User {
  driver_profile: DriverProfile | null;
}

export interface RiderProfile {
  user_id: string;
  rating: number | null;
  total_rides: number;
  profile_completed_at: string | null;
}

export type SavedPlaceType = "home" | "work";

export interface SavedPlace {
  id: string;
  user_id: string;
  place_type: SavedPlaceType;
  label: string;
  address: string;
  lat: number;
  lng: number;
  updated_at: string;
}

export interface RiderAccount extends User {
  rider_profile: RiderProfile | null;
}

export interface TrustedContact {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  relationship: string | null;
  notify_on_sos: boolean;
  created_at: string;
}

export type SafetyIncidentType = "sos" | "report" | "share_trip";

export interface SafetyIncident {
  id: string;
  ride_id: string;
  user_id: string;
  incident_type: SafetyIncidentType;
  lat: number | null;
  lng: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SafetySosResponse {
  incident_id: string;
  message: string;
  contacts: Array<{ name: string; phone: string }>;
}

export interface RideRiderPublic {
  rider_id: string;
  name: string | null;
  phone: string | null;
  avatar_url: string | null;
}

export type RideStatus =
  | "requested"
  | "matched"
  | "accepted"
  | "arriving"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_driver_found";

export interface Ride {
  id: string;
  rider_id: string;
  driver_id: string | null;
  status: RideStatus;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_lat: number;
  dropoff_lng: number;
  pickup_address: string | null;
  dropoff_address: string | null;
  fare_kes: KES;
  base_fare_kes?: KES | null;
  distance_m: number | null;
  created_at: string;
  accepted_at: string | null;
  arrived_at: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  cancellation_reason: string | null;
  completed_at: string | null;
  rider_rating: number | null;
  driver_rating: number | null;
  platform_fee_kes?: KES | null;
  driver_share_kes?: KES | null;
  driver_share_pct?: number | null;
  tip_kes?: KES;
  bonus_kes?: KES;
  surge_multiplier?: number;
  service_tier?: string | null;
  surge_zone_id?: string | null;
  matched_at?: string | null;
  offer_expires_at?: string | null;
  idempotency_key?: string | null;
  waypoints?: Waypoint[] | null;
}

export type TransactionType = "topup" | "ride_payment" | "payout" | "driver_earning";

export type TransactionStatus = "pending" | "success" | "failed";

export interface Transaction {
  id: string;
  ride_id: string | null;
  user_id: string;
  type: TransactionType;
  amount_kes: KES;
  mpesa_ref: string | null;
  status: TransactionStatus;
  created_at: string;
  category?: string | null;
}

export interface Wallet {
  user_id: string;
  balance_kes: KES;
}

export interface FareConfig {
  id: number;
  base_fare_kes: KES;
  per_km_kes: KES;
  min_fare_kes: KES;
  driver_share_pct: number;
  updated_at: string;
}

export interface DriverAchievement {
  code: string;
  label: string;
  icon: string;
  earned_at: string;
}

export interface DriverQuest {
  id: string;
  title: string;
  trip_goal: number;
  bonus_kes: number;
  trips_completed: number;
  ends_at: string;
}

export interface SurgeZoneInfo {
  zone_id: string;
  name: string;
  multiplier: number;
  distance_m?: number;
}

export interface SurgeZone {
  id: string;
  name: string;
  multiplier: number;
  center_lat: number;
  center_lng: number;
  radius_m: number;
  is_active: boolean;
  active_from: string | null;
  active_until: string | null;
}

export interface RideMessage {
  id: string;
  ride_id: string;
  sender_id: string;
  sender_role: "rider" | "driver";
  body: string;
  created_at: string;
}

export interface SendMessageInput {
  rideId: string;
  senderId: string;
  senderRole: "rider" | "driver";
  body: string;
}


export interface DriverLocation {
  driver_id: string;
  lat: number;
  lng: number;
  heading?: number | null;
  updated_at: string;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user_id?: string;
  is_new_user?: boolean;
}

export interface PromoDiscount {
  code: string;
  discountKes: number;
  promoId: string;
}

export interface Waypoint {
  lat: number;
  lng: number;
  address: string | null;
  order: number;
}

export interface ScheduledRide {
  id: string;
  rider_id: string;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_lat: number;
  dropoff_lng: number;
  pickup_address: string | null;
  dropoff_address: string | null;
  scheduled_at: string;
  service_tier: string;
  status: "pending" | "dispatched" | "cancelled" | "completed";
  fare_kes: number | null;
  distance_m: number | null;
  ride_id: string | null;
  created_at: string;
  updated_at: string;
}
