import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../services/toast.service';
import { User } from '../../../models/user.model';
import { PageResponse } from '../../../models/product.model';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, MatTableModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatPaginatorModule],
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.scss'
})
export class AdminUsersComponent implements OnInit {
  users: User[] = [];
  allUsers: User[] = [];
  totalElements = 0;
  page = 0;
  size = 10;
  searchQuery = '';
  roleFilter = '';
  displayedColumns = ['id', 'name', 'email', 'phone', 'address', 'role', 'createdAt', 'status', 'actions'];
  showDeleteConfirm: number | null = null;

  constructor(private http: HttpClient, private toastService: ToastService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void { this.loadUsers(); }

  loadUsers(): void {
    this.http.get<PageResponse<User>>(`${environment.apiUrl}/users?page=${this.page}&size=${this.size}`).subscribe({
      next: (page) => {
        this.allUsers = [...page.content];
        this.applyFilters();
        this.totalElements = page.totalElements;
        this.cdr.detectChanges();
      }
    });
  }

  applyFilters(): void {
    let filtered = this.allUsers;
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      filtered = filtered.filter(u => u.email.toLowerCase().includes(q) || u.firstName.toLowerCase().includes(q) || u.lastName.toLowerCase().includes(q));
    }
    if (this.roleFilter) {
      filtered = filtered.filter(u => u.role === this.roleFilter);
    }
    this.users = filtered;
  }

  onSearch(): void { this.applyFilters(); }
  onRoleFilter(): void { this.applyFilters(); }
  onPageChange(event: PageEvent): void { this.page = event.pageIndex; this.size = event.pageSize; this.loadUsers(); }

  toggleActive(user: User): void {
    this.http.patch<User>(`${environment.apiUrl}/users/${user.id}/toggle-active`, {}).subscribe({
      next: (updated) => {
        user.isActive = updated.isActive;
        this.toastService.show(`${user.firstName} ${updated.isActive ? 'activated' : 'deactivated'}`);
        this.cdr.detectChanges();
      }
    });
  }

  confirmDelete(id: number): void { this.showDeleteConfirm = id; }
  cancelDelete(): void { this.showDeleteConfirm = null; }

  deleteUser(id: number): void {
    this.http.delete(`${environment.apiUrl}/users/${id}`).subscribe({
      next: () => { this.showDeleteConfirm = null; this.loadUsers(); this.toastService.show('User deleted'); }
    });
  }
}
