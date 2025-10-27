import { Schema, model, models, Document } from 'mongoose';

// TypeScript interface for Event document
export interface IEvent extends Document {
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  mode: string;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const EventSchema = new Schema<IEvent>({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    minlength: [1, 'Title cannot be empty']
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    minlength: [1, 'Description cannot be empty']
  },
  overview: {
    type: String,
    required: [true, 'Overview is required'],
    trim: true,
    minlength: [1, 'Overview cannot be empty']
  },
  image: {
    type: String,
    required: [true, 'Image is required'],
    trim: true,
    minlength: [1, 'Image cannot be empty']
  },
  venue: {
    type: String,
    required: [true, 'Venue is required'],
    trim: true,
    minlength: [1, 'Venue cannot be empty']
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true,
    minlength: [1, 'Location cannot be empty']
  },
  date: {
    type: String,
    required: [true, 'Date is required'],
    trim: true
  },
  time: {
    type: String,
    required: [true, 'Time is required'],
    trim: true
  },
  mode: {
    type: String,
    required: [true, 'Mode is required'],
    trim: true,
    enum: ['online', 'offline', 'hybrid'],
    lowercase: true
  },
  audience: {
    type: String,
    required: [true, 'Audience is required'],
    trim: true,
    minlength: [1, 'Audience cannot be empty']
  },
  agenda: {
    type: [String],
    required: [true, 'Agenda is required'],
    validate: {
      validator: (agenda: string[]) => agenda.length > 0,
      message: 'Agenda must contain at least one item'
    }
  },
  organizer: {
    type: String,
    required: [true, 'Organizer is required'],
    trim: true,
    minlength: [1, 'Organizer cannot be empty']
  },
  tags: {
    type: [String],
    required: [true, 'Tags are required'],
    validate: {
      validator: (tags: string[]) => tags.length > 0,
      message: 'Tags must contain at least one item'
    }
  }
}, {
  timestamps: true
});

// Create unique index on slug
EventSchema.index({ slug: 1 }, { unique: true });

// Pre-save hook for slug generation and date/time normalization
EventSchema.pre('save', async function(next) {
  const event = this as IEvent;
  
  // Generate slug only if title is new or modified
  if (event.isNew || event.isModified('title')) {
    const baseSlug = event.title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
    
    try {
      // Find unique slug by checking for collisions
      let uniqueSlug = baseSlug;
      let counter = 0;
      
      while (true) {
        // Query for existing slugs that match the current candidate
        const query: any = { slug: uniqueSlug };
        // Exclude current document when updating
        if (!event.isNew) {
          query._id = { $ne: event._id };
        }
        
        const existingEvent = await event.constructor.findOne(query);
        
        if (!existingEvent) {
          // No collision found, use this slug
          event.slug = uniqueSlug;
          break;
        }
        
        // Collision found, increment counter and try again
        counter++;
        uniqueSlug = `${baseSlug}-${counter}`;
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      return next(new Error(`Failed to generate unique slug: ${errorMessage}`));
    }
  }
  
  // Normalize date to ISO format if modified
  if (event.isNew || event.isModified('date')) {
    try {
      const parsedDate = new Date(event.date);
      if (isNaN(parsedDate.getTime())) {
        return next(new Error('Invalid date format'));
      }
      event.date = parsedDate.toISOString().split('T')[0]; // Store as YYYY-MM-DD
    } catch {
      return next(new Error('Invalid date format'));
    }
  }
  
  // Normalize time format (24-hour format HH:MM)
  if (event.isNew || event.isModified('time')) {
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(event.time)) {
      return next(new Error('Time must be in HH:MM format (24-hour)'));
    }
  }
  
  next();
});

// Export the model, using existing model if it exists (for Next.js hot reloading)
export const Event = models.Event || model<IEvent>('Event', EventSchema);