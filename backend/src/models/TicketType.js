const mongoose = require('mongoose');

const ticketTypeSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    name: {
      type: String,
      enum: ['VIP', 'Gold', 'Silver', 'General'],
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    price: {
      type: Number,
      required: true,
      min: [0, 'Price cannot be negative'],
    },
    totalQuantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: [0, 'Available quantity cannot be negative'],
    },
    soldQuantity: {
      type: Number,
      default: 0,
    },
    perks: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

ticketTypeSchema.index({ event: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('TicketType', ticketTypeSchema);
