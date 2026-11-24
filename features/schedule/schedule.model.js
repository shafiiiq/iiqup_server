const mongoose = require('mongoose');
const { SCHEDULE_KINDS, MEETING_TYPES, SCHEDULE_STATUS } = require('./schedule.constant');

const participantSchema = new mongoose.Schema(
  {
    uniqueCode: { type: String, required: true },
    name: { type: String, default: '' },
  },
  { _id: false }
);

const responseStampSchema = new mongoose.Schema(
  {
    uniqueCode: { type: String, required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const clientSchema = new mongoose.Schema(
  {
    company: { type: String, default: '' },
    names: { type: [String], default: [] },
    designation: { type: String, default: '' },
  },
  { _id: false }
);

const scheduleSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: Object.values(SCHEDULE_KINDS), default: SCHEDULE_KINDS.WORK },
    title: { type: String, required: true, trim: true },
    remarks: { type: String, default: '' },
    date: { type: String, required: true },
    time: { type: String, required: true },
    assigneeCode: { type: String, default: null },
    assigneeName: { type: String, default: '' },
    participants: { type: [participantSchema], default: [] },
    participantCodes: { type: [String], default: [] },
    meetingType: { type: String, enum: [...Object.values(MEETING_TYPES), null], default: null },
    client: { type: clientSchema, default: null },
    status: { type: String, enum: Object.values(SCHEDULE_STATUS), default: SCHEDULE_STATUS.SCHEDULED },
    confirmedBy: { type: [responseStampSchema], default: [] },
    acknowledgedBy: { type: [responseStampSchema], default: [] },
    completedByCode: { type: String, default: null },
    completedAt: { type: Date, default: null },
    notificationId: { type: mongoose.Schema.Types.ObjectId, default: null },
    createdByCode: { type: String, required: true },
    createdByName: { type: String, default: '' },
    createdByDesignation: { type: String, default: '' },
    lastReminderAt: { type: Date, default: null },
    reminderClosedAt: { type: Date, default: null },
    liveActivityStartedCodes: { type: [String], default: [] },
  },
  { timestamps: true }
);

scheduleSchema.index({ date: 1, createdByCode: 1, time: 1 });
scheduleSchema.index({ date: 1, assigneeCode: 1, time: 1 });
scheduleSchema.index({ date: 1, participantCodes: 1, time: 1 });
scheduleSchema.index({ date: 1, status: 1, reminderClosedAt: 1 });

module.exports = mongoose.model('Schedule', scheduleSchema);