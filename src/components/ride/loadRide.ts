/** Sends for the ride and its engine. Asked for again, both are already here. */
export const loadRide = () => {
  void import('./rideSound').then((m) => m.fetchNotes())
  return import('./NightRide').then((m) => ({ default: m.NightRide }))
}
