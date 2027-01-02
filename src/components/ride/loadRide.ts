/** Sends for the ride, and for whatever its picture is made of. Asked for again, it is already here. */
export const loadRide = () => {
  void import('./drive').then((m) => m.prepareDrive())
  return import('./NightRide').then((m) => ({ default: m.NightRide }))
}
