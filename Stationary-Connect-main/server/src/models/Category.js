import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    isPredefined: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Category = mongoose.model('Category', categorySchema);

export const PREDEFINED_CATEGORIES = [
  'Pens',
  'Notebooks',
  'Highlighters',
  'Staplers',
  'Paper',
  'Folders',
  'Erasers',
  'Rulers',
  'Other',
];

export async function ensurePredefinedCategories() {
  for (const name of PREDEFINED_CATEGORIES) {
    await Category.findOneAndUpdate(
      { name },
      { name, isPredefined: true },
      { upsert: true }
    );
  }
}
