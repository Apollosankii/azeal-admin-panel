type RatedRide = {
  status: string;
  rider_rating?: number | null;
  driver_rating?: number | null;
};

export function countDriverRiderRatings(rides: RatedRide[]): number {
  return rides.filter(
    (ride) => ride.status === "completed" && ride.rider_rating != null
  ).length;
}

export function countRiderDriverRatings(rides: RatedRide[]): number {
  return rides.filter(
    (ride) => ride.status === "completed" && ride.driver_rating != null
  ).length;
}

/** Rider-facing label (e.g. "4.8" or "New"). */
export function formatDriverRatingLabel(rating: number | null | undefined): string {
  if (rating == null) return "New";
  return Number(rating).toFixed(1);
}

/** Driver account metric (e.g. "4.80" or "—"). */
export function formatDriverRatingMetric(
  rating: number | null | undefined,
  ratedTripCount: number
): string {
  if (ratedTripCount <= 0 || rating == null) return "—";
  return Number(rating).toFixed(2);
}

export function averageRiderRatings(
  rides: Array<{ rider_rating: number | null }>
): number | null {
  const values = rides
    .map((ride) => ride.rider_rating)
    .filter((rating): rating is number => rating != null);
  if (values.length === 0) return null;
  return values.reduce((sum, rating) => sum + rating, 0) / values.length;
}
