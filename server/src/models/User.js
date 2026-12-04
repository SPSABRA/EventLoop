import mongoose from 'mongoose'
import { ROLES, USER_STATUS, values } from '../utils/constants.js'

const { Schema } = mongoose

const addressSchema = new Schema(
  {
    addressLine: { type: String, trim: true, maxlength: 200 },
    city: { type: String, trim: true, maxlength: 80 },
    district: { type: String, trim: true, maxlength: 80 },
    postalCode: { type: String, trim: true, maxlength: 12 },
  },
  { _id: false }
)

/**
 * User = every account on the platform (customer, supplier or admin).
 * Role-specific business details for suppliers live in SupplierProfile.
 *
 * Agreed with M09: password hashing + login logic are M09's job.
 * `password` ALWAYS stores a bcrypt hash (never plain text) and is excluded
 * from query results by default (select: false). To read it, M09 uses
 *    User.findOne({ email }).select('+password')
 */
const userSchema = new Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: { type: String, required: [true, 'Password hash is required'], select: false },
    role: { type: String, enum: values(ROLES), default: ROLES.CUSTOMER, required: true },
    status: { type: String, enum: values(USER_STATUS), default: USER_STATUS.ACTIVE },
    phone: {
      type: String,
      trim: true,
      match: [/^\+?[0-9 ()-]{7,20}$/, 'Please provide a valid phone number'],
    },
    address: { type: addressSchema, default: () => ({}) },
    /** Incremented on logout or password change to revoke active JWTs. */
    tokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true }
)

userSchema.index({ role: 1, status: 1 })

/** Frontend shows "Member since" -> createdAt. */
userSchema.virtual('memberSince').get(function memberSince() {
  return this.createdAt
})

userSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    delete ret.password
    delete ret.tokenVersion
    return ret
  },
})

export const User = mongoose.models.User || mongoose.model('User', userSchema)
