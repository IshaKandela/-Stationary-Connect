import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true },
    availability: { type: Boolean, default: true },
    quantity: { type: Number, default: 1, min: 1 },
    quantityType: { type: String, enum: ['individual', 'pack'], default: 'individual' },
    packSize: { type: Number, min: 1 },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    images: [{ type: String }],
  },
  { timestamps: true }
);

productSchema.index({ sellerId: 1 });
productSchema.index({ category: 1 });
productSchema.index({ availability: 1, createdAt: -1 });
productSchema.index({ name: 'text', description: 'text' });

export const Product = mongoose.model('Product', productSchema);
