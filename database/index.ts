// Export all database models from a single entry point
export { Event } from './event.model';
export { Booking } from './booking.model';

// Export types separately for isolatedModules compatibility
export type { IEvent } from './event.model';
export type { IBooking } from './booking.model';
