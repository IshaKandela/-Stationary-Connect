import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const ROLES = ['Buyer', 'Seller', 'Admin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    roles: {
      type: [String],
      enum: ROLES,
      default: [],
    },
    isBlocked: { type: Boolean, default: false },
    ordersLastReadAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model('User', userSchema);
export { ROLES };

const ADMIN_EMAIL = 'admin@stationaryconnect.com';
const ADMIN_PASSWORD = 'Administrator@StationaryconnectRA';

export async function ensureAdmin() {
  const existing = await User.findOne({ email: ADMIN_EMAIL });
  if (existing) {
    if (!existing.roles.includes('Admin')) {
      existing.roles.push('Admin');
      await existing.save();
    }
    return;
  }
  await User.create({
    name: 'Admin',
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    roles: ['Admin'],
  });
}
