import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true }, // bcrypt(jti)
  userAgent: { type: String, default: '' },
  expiresAt: { type: Date, required: true },
});
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // muddati o'tganda avtomatik o'chadi

export default mongoose.model('RefreshToken', refreshTokenSchema);
