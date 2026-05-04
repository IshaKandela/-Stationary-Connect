import mongoose from 'mongoose';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Rejected'];

const orderSchema = new mongoose.Schema(
  {
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'Pending' },
    agreedPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

orderSchema.index({ buyerId: 1 });
orderSchema.index({ sellerId: 1 });
orderSchema.index({ status: 1 });

export const Order = mongoose.model('Order', orderSchema);
export { ORDER_STATUSES };
