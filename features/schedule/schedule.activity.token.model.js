const mongoose = require('mongoose');

const scheduleActivityTokenSchema = new mongoose.Schema(
  {
    uniqueCode: { type: String, required: true },
    scheduleId: { type: String, default: null },
    token: { type: String, required: true },
    accentHex: { type: String, default: '' },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

scheduleActivityTokenSchema.index({ uniqueCode: 1, scheduleId: 1, token: 1 }, { unique: true });
scheduleActivityTokenSchema.index({ scheduleId: 1, uniqueCode: 1 });
scheduleActivityTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('ScheduleActivityToken', scheduleActivityTokenSchema);