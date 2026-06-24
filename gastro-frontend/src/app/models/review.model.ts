export interface Review {
  id: number;
  userId: number;
  userFullName: string;
  productId: number;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface ReviewCreate {
  rating: number;
  comment?: string;
}
