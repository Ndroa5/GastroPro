import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { ProductService } from '../../../services/product.service';
import { ToastService } from '../../../services/toast.service';
import { Product } from '../../../models/product.model';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, FormsModule, MatTableModule, MatButtonModule, MatIconModule, MatPaginatorModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatSlideToggleModule, MatDialogModule],
  templateUrl: './admin-products.component.html',
  styleUrl: './admin-products.component.scss'
})
export class AdminProductsComponent implements OnInit {
  products: Product[] = [];
  totalElements = 0;
  page = 0;
  size = 10;
  searchQuery = '';
  displayedColumns = ['image', 'name', 'category', 'price', 'stock', 'status', 'actions'];

  showForm = false;
  editingProduct: Product | null = null;
  formData = { name: '', description: '', price: 0, stockQuantity: 0, imageUrl: '', categoryId: 1 };
  showDeleteConfirm: number | null = null;

  categories = [
    { id: 1, name: 'Professional Equipment' },
    { id: 2, name: 'Ingredients' },
    { id: 3, name: 'Kitchen Tools' }
  ];

  constructor(
    private productService: ProductService,
    private toastService: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    if (this.searchQuery.trim()) {
      this.productService.search(this.searchQuery, this.page, this.size).subscribe({
        next: (p) => { this.products = [...p.content]; this.totalElements = p.totalElements; this.cdr.detectChanges(); }
      });
    } else {
      this.productService.getAll(this.page, this.size).subscribe({
        next: (p) => { this.products = [...p.content]; this.totalElements = p.totalElements; this.cdr.detectChanges(); }
      });
    }
  }

  onSearch(): void { this.page = 0; this.loadProducts(); }

  onPageChange(event: PageEvent): void {
    this.page = event.pageIndex;
    this.size = event.pageSize;
    this.loadProducts();
  }

  openAdd(): void {
    this.editingProduct = null;
    this.formData = { name: '', description: '', price: 0, stockQuantity: 0, imageUrl: '', categoryId: 1 };
    this.showForm = true;
  }

  openEdit(product: Product): void {
    this.editingProduct = product;
    this.formData = {
      name: product.name, description: product.description, price: product.price,
      stockQuantity: product.stockQuantity, imageUrl: product.imageUrl, categoryId: product.categoryId
    };
    this.showForm = true;
  }

  saveProduct(): void {
    if (this.editingProduct) {
      this.productService.update(this.editingProduct.id, this.formData).subscribe({
        next: () => { this.showForm = false; this.loadProducts(); this.toastService.show('Product updated'); },
        error: () => this.toastService.show('Failed to update product')
      });
    } else {
      this.productService.create(this.formData).subscribe({
        next: () => { this.showForm = false; this.loadProducts(); this.toastService.show('Product created'); },
        error: () => this.toastService.show('Failed to create product')
      });
    }
  }

  confirmDelete(id: number): void { this.showDeleteConfirm = id; }

  cancelDelete(): void { this.showDeleteConfirm = null; }

  deleteProduct(id: number): void {
    this.productService.delete(id).subscribe({
      next: () => { this.showDeleteConfirm = null; this.loadProducts(); this.toastService.show('Product deleted'); },
      error: () => this.toastService.show('Failed to delete product')
    });
  }

  getStockClass(stock: number): string {
    if (stock < 5) return 'stock-danger';
    if (stock < 20) return 'stock-warning';
    return 'stock-good';
  }
}
