import { Schema, model, Document, Model } from 'mongoose';

// ─── TypeScript Interfaces ────────────────────────────────────────────────────

export interface IUserPreferences {
  cuisines: string[];
  diet: string[];
}

export interface IUserProfile extends Document {
  betterAuthUserId: string;        // Better Auth user id — plain string, NOT ObjectId ref
  preferences: IUserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

// Static model helpers interface (for future static methods e.g. findByBetterAuthId)
export interface IUserProfileModel extends Model<IUserProfile> {
  findByBetterAuthId(id: string): Promise<IUserProfile | null>;
}

// ─── Sub-Schema ───────────────────────────────────────────────────────────────

const UserPreferencesSchema = new Schema<IUserPreferences>(
  {
    cuisines: {
      type: [String],
      default: [],
    },
    diet: {
      type: [String],
      default: [],
    },
  },
  { _id: false }, // Embedded sub-doc — no separate _id needed
);

// ─── Main Schema ──────────────────────────────────────────────────────────────

const UserProfileSchema = new Schema<IUserProfile, IUserProfileModel>(
  {
    betterAuthUserId: {
      type: String,
      required: [true, 'betterAuthUserId is required'],
      unique: true,
      trim: true,
    },
    preferences: {
      type: UserPreferencesSchema,
      default: () => ({ cuisines: [], diet: [] }),
    },
  },
  {
    timestamps: true,         // Adds createdAt + updatedAt automatically
    collection: 'user_profiles',
  },
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Primary lookup — find profile by Better Auth user id
UserProfileSchema.index({ betterAuthUserId: 1 }, { unique: true });

// ─── Static Methods ───────────────────────────────────────────────────────────

UserProfileSchema.statics.findByBetterAuthId = function (
  id: string,
): Promise<IUserProfile | null> {
  return this.findOne({ betterAuthUserId: id }).exec();
};

// ─── Export ───────────────────────────────────────────────────────────────────

export const UserProfile = model<IUserProfile, IUserProfileModel>(
  'UserProfile',
  UserProfileSchema,
);
