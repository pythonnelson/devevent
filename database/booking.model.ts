import { Schema, model, models, Document, Types } from 'mongoose';
import { Event } from './event.model';

// TypeScript interface for Booking document
export interface IBooking extends Document {
  eventId: Types.ObjectId;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>({
  eventId: {
    type: Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'Event ID is required']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    validate: {
      validator: function(email: string) {
        // RFC 5322 compliant email regex pattern
        const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
        return emailRegex.test(email);
      },
      message: 'Please provide a valid email address'
    }
  }
}, {
  timestamps: true
});

// Create index on eventId for faster queries
BookingSchema.index({ eventId: 1 });

// Compound index for unique booking per event-email combination (optional but recommended)
BookingSchema.index({ eventId: 1, email: 1 }, { unique: true });

// Pre-save hook to validate that the referenced event exists
BookingSchema.pre('save', async function(next) {
  const booking = this as IBooking;
  
  // Only validate eventId if it's new or modified
  if (booking.isNew || booking.isModified('eventId')) {
    try {
      const eventExists = await Event.findById(booking.eventId);
      if (!eventExists) {
        return next(new Error('Referenced event does not exist'));
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      return next(new Error(`Failed to validate event reference: ${errorMessage}`));
    }
  }
  
  next();
});

// Export the model, using existing model if it exists (for Next.js hot reloading)
export const Booking = models.Booking || model<IBooking>('Booking', BookingSchema);