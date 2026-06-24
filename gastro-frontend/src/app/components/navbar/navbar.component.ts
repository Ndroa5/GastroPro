import { Component, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { map } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, MatToolbarModule, MatButtonModule, MatIconModule, MatBadgeModule, MatMenuModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  scrolled = false;
  cartCount$;

  constructor(
    public authService: AuthService,
    public cartService: CartService
  ) {
    this.cartCount$ = this.cartService.cart$.pipe(
      map(items => items.reduce((sum, item) => sum + item.quantity, 0) || null)
    );
  }

  get displayName(): string {
    const user = this.authService.getCurrentUser();
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return user?.role || '';
  }

  get initials(): string {
    const user = this.authService.getCurrentUser();
    if (user?.firstName && user?.lastName) {
      return user.firstName[0] + user.lastName[0];
    }
    return '?';
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled = window.scrollY > 20;
  }

  logout(): void {
    this.authService.logout();
  }
}
