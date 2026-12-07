export type ThreadzProduct = {
  id: string; name: string; category: string; price: number; oldPrice?: number;
  badge?: string; description: string; image: string; sizes: string[];
  colors: string[]; featured?: boolean; stock?: number;
};
export type ThreadzUser = {
  uid: string; email?: string | null; displayName?: string | null;
  phoneNumber?: string | null; role: 'user' | 'admin';
};
export type ThreadzOrder = {
  id: string; userId: string; total: number;
  status: 'Placed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  paymentMethod?: string; paymentStatus?: string; createdAt: string;
};
