const mongoose = require('mongoose');

const partSchema = new mongoose.Schema(
  {
    partNumber: { type: Number, required: true },
    etag: { type: String, required: true },
    size: { type: Number },
  },
  { _id: false }
);

const liveActivitySchema = new mongoose.Schema(
  {
    pushToken: { type: String },
    displayName: { type: String },
    itemNumber: { type: Number },
    itemCount: { type: Number },
    bytesBeforeItem: { type: Number },
    batchTotalBytes: { type: Number },
    lastProgress: { type: Number, default: 0 },
    isEnded: { type: Boolean, default: false },
  },
  { _id: false }
);

const uploadSessionSchema = new mongoose.Schema({
  feature: { type: String, required: true, index: true },
  context: { type: String },
  entityId: { type: String, index: true },

  uploadedBy: { type: String, required: true, index: true },

  fileName: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  fileSize: { type: Number, required: true },

  s3Key: { type: String, required: true, index: true },
  s3UploadId: { type: String, required: true },
  partSize: { type: Number, required: true },
  totalParts: { type: Number, required: true },

  parts: [partSchema],

  liveActivity: { type: liveActivitySchema },

  thumbnailData: { type: Buffer, select: false },
  thumbnailContentType: { type: String },

  status: {
    type: String,
    enum: ['initiated', 'uploading', 'completed', 'aborted', 'failed'],
    default: 'initiated',
  },

  error: { type: String },
  completedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

uploadSessionSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

uploadSessionSchema.index({ feature: 1, context: 1, entityId: 1, uploadedBy: 1, originalName: 1, fileSize: 1 });

const UploadSession = mongoose.model('UploadSession', uploadSessionSchema);
module.exports = UploadSession;