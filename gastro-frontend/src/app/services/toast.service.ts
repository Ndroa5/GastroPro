import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private timeout: any;

  show(message: string, productName?: string): void {
    const existing = document.querySelector('.toast-notification');
    if (existing) existing.remove();
    if (this.timeout) clearTimeout(this.timeout);

    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.innerHTML = `
      <span class="toast-icon material-icons">check_circle</span>
      <span>${productName ? `<span class="toast-product">${productName}</span> — ` : ''}${message}</span>
    `;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => toast.classList.add('show'));
    });

    this.timeout = setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 3000);
  }
}
