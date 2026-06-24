import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { OrderService } from '../../../services/order.service';
import { ToastService } from '../../../services/toast.service';
import { Order, OrderStatus } from '../../../models/order.model';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule, MatTableModule, MatSelectModule, MatFormFieldModule, MatButtonModule, MatIconModule, MatPaginatorModule],
  templateUrl: './admin-orders.component.html',
  styleUrl: './admin-orders.component.scss'
})
export class AdminOrdersComponent implements OnInit {
  orders: Order[] = [];
  totalElements = 0;
  page = 0;
  size = 10;
  statusFilter = '';
  expandedOrderId: number | null = null;
  displayedColumns = ['id', 'userEmail', 'items', 'totalAmount', 'payment', 'status', 'createdAt', 'actions'];
  statuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

  statusColors: Record<string, string> = {
    PENDING: '#E67E22', CONFIRMED: '#2980B9', SHIPPED: '#8E44AD', DELIVERED: '#2D6A4F', CANCELLED: '#C0392B'
  };

  constructor(private orderService: OrderService, private toastService: ToastService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void { this.loadOrders(); }

  loadOrders(): void {
    this.orderService.getAllOrders(this.page, this.size).subscribe({
      next: (page) => {
        let orders = [...page.content];
        if (this.statusFilter) orders = orders.filter(o => o.status === this.statusFilter);
        this.orders = orders;
        this.totalElements = this.statusFilter ? orders.length : page.totalElements;
        this.cdr.detectChanges();
      }
    });
  }

  onPageChange(event: PageEvent): void { this.page = event.pageIndex; this.size = event.pageSize; this.loadOrders(); }
  onStatusFilter(): void { this.page = 0; this.loadOrders(); }

  toggleExpand(orderId: number): void {
    this.expandedOrderId = this.expandedOrderId === orderId ? null : orderId;
  }

  updateStatus(order: Order, status: OrderStatus): void {
    this.orderService.updateStatus(order.id, status).subscribe({
      next: (updated) => {
        order.status = updated.status;
        this.toastService.show(`Order #GP-${order.id} → ${status}`);
        this.cdr.detectChanges();
      },
      error: () => this.toastService.show('Failed to update status')
    });
  }

  getStatusColor(status: string): string { return this.statusColors[status] || '#666'; }
}
