import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { ProductService } from '../../../services/product.service';
import { CartService } from '../../../services/cart.service';
import { ToastService } from '../../../services/toast.service';
import { Product } from '../../../models/product.model';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatCardModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatPaginatorModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss'
})
export class ProductsComponent implements OnInit {
  products: Product[] = [];
  totalElements = 0;
  page = 0;
  size = 12;
  searchQuery = '';
  selectedCategory: number | null = null;
  sortOption = '';

  categories = [
    { id: 1, name: 'Professional Equipment' },
    { id: 2, name: 'Ingredients' },
    { id: 3, name: 'Kitchen Tools' }
  ];

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private toastService: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    if (this.searchQuery.trim()) {
      this.productService.search(this.searchQuery, this.page, this.size).subscribe({
        next: (page) => {
          this.products = [...page.content];
          this.totalElements = page.totalElements;
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Search error:', err)
      });
    } else {
      this.productService.getAll(this.page, this.size, this.sortOption || undefined, this.selectedCategory ?? undefined).subscribe({
        next: (page) => {
          this.products = [...page.content];
          this.totalElements = page.totalElements;
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Products load error:', err)
      });
    }
  }

  onSearch(): void {
    this.page = 0;
    this.loadProducts();
  }

  onCategoryChange(value: number | null): void {
    this.selectedCategory = value;
    this.page = 0;
    this.searchQuery = '';
    this.loadProducts();
  }

  onSortChange(value: string): void {
    this.sortOption = value;
    this.page = 0;
    this.loadProducts();
  }

  onPageChange(event: PageEvent): void {
    this.page = event.pageIndex;
    this.size = event.pageSize;
    this.loadProducts();
  }

  addToCart(product: Product): void {
    this.cartService.addToCart(product);
    this.toastService.show('Added to cart', product.name);
  }

  onImageError(event: any): void {
    event.target.src = 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop';
  }
}
