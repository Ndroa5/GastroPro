import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { environment } from '../../../../environments/environment';
import { Order } from '../../../models/order.model';
import { PageResponse } from '../../../models/product.model';

interface Stats {
  totalProducts: number;
  totalOrders: number;
  totalUsers: number;
  revenue: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatIconModule, MatTableModule, MatChipsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  totalProducts = 0;
  totalOrders = 0;
  totalUsers = 0;
  revenue = 0;
  recentOrders: Order[] = [];
  displayedColumns = ['id', 'userEmail', 'status', 'totalAmount', 'createdAt'];

  statusColors: Record<string, string> = {
    PENDING: '#E67E22',
    CONFIRMED: '#2980B9',
    SHIPPED: '#8E44AD',
    DELIVERED: '#2D6A4F',
    CANCELLED: '#C0392B'
  };

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.http.get<Stats>(`${environment.apiUrl}/admin/stats`).subscribe({
      next: (stats) => {
        this.totalProducts = stats.totalProducts;
        this.totalOrders = stats.totalOrders;
        this.totalUsers = stats.totalUsers;
        this.revenue = stats.revenue;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Stats error:', err)
    });

    this.http.get<PageResponse<Order>>(`${environment.apiUrl}/orders?page=0&size=5&sort=createdAt,desc`).subscribe({
      next: (page) => {
        this.recentOrders = [...page.content];
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Orders error:', err)
    });
  }

  getStatusColor(status: string): string {
    return this.statusColors[status] || '#666';
  }
}
