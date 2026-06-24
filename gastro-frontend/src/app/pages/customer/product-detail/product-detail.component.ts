import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { ProductService } from '../../../services/product.service';
import { ReviewService } from '../../../services/review.service';
import { CartService } from '../../../services/cart.service';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { Product } from '../../../models/product.model';
import { Review } from '../../../models/review.model';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, MatCardModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatChipsModule],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss'
})
export class ProductDetailComponent implements OnInit {
  product: Product | null = null;
  reviews: Review[] = [];
  quantity = 1;
  newRating = 5;
  newComment = '';

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private reviewService: ReviewService,
    private cartService: CartService,
    public authService: AuthService,
    private toastService: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.productService.getById(id).subscribe({
      next: (p) => { this.product = p; this.cdr.detectChanges(); },
      error: (err) => console.error('Product load error:', err)
    });
    this.reviewService.getByProduct(id).subscribe({
      next: (r) => { this.reviews = [...r]; this.cdr.detectChanges(); },
      error: (err) => console.error('Reviews load error:', err)
    });
  }

  addToCart(): void {
    if (this.product) {
      this.cartService.addToCart(this.product, this.quantity);
      this.toastService.show('Added to cart', this.product.name);
    }
  }

  submitReview(): void {
    if (!this.product) return;
    this.reviewService.create(this.product.id, { rating: this.newRating, comment: this.newComment }).subscribe({
      next: (review) => {
        this.reviews = [review, ...this.reviews];
        this.newComment = '';
        this.newRating = 5;
        this.cdr.detectChanges();
        this.toastService.show('Review submitted!');
      },
      error: () => this.toastService.show('Failed to submit review')
    });
  }

  getStars(rating: number): number[] {
    return Array(rating).fill(0);
  }

  onImageError(event: any): void {
    event.target.src = 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop';
  }
}
