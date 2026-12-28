const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    originalId: { type: Number, required: true, unique: true },
    pin: { type: String, required: true },
    empName: { type: String, required: true },
    punchTime: { type: String, required: true },
    punchDateTime: { type: Date, required: true },
    punchType: {
      type: String,
      enum: ['IN', 'OUT', 'UNKNOWN'],
      default: 'UNKNOWN',
    },
    state: { type: String, default: '255' },
    workCode: { type: String, default: '0' },
    photo: { type: String, default: '' },
    location: { type: String, default: 'Auto add' },
    dateOnly: { type: String, required: true },
    timeOnly: { type: String, required: true },
    weekNumber: { type: Number, required: true },
    monthYear: { type: String, required: true },
    year: { type: Number, required: true },
    isProcessed: { type: Boolean, default: false },
    notificationSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

attendanceSchema.index({ punchDateTime: -1 });
attendanceSchema.index({ dateOnly: 1 });
attendanceSchema.index({ monthYear: 1 });
attendanceSchema.index({ year: 1 });
attendanceSchema.index({ pin: 1, dateOnly: 1 });
attendanceSchema.index({ weekNumber: 1, year: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);