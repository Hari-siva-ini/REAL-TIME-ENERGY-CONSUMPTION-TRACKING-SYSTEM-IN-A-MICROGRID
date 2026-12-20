const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  role: { type: String, enum: ['admin', 'user'], default: 'user' },
  loads: [{
    loadId: { type: String, required: true },
    loadName: { type: String, required: true },
    isActive: { type: Boolean, default: false },
    power: { type: Number, default: 0 },
    scheduledTime: { type: Number, default: 1 }, // in minutes
    updatedAt: { type: Date, default: Date.now }
  }],
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

// Update the updatedAt field when loads are modified
userSchema.pre('save', function(next) {
  if (this.isModified('loads')) {
    this.loads.forEach(load => {
      if (load.isModified()) {
        load.updatedAt = new Date();
      }
    });
  }
  next();
});

module.exports = mongoose.model('User', userSchema);