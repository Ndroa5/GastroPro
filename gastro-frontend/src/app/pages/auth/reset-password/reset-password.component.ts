import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss'
})
export class ResetPasswordComponent implements OnInit {
  form: FormGroup;
  token = '';
  error = '';
  hidePassword = true;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private authService: AuthService,
    private toastService: ToastService
  ) {
    this.form = this.fb.group({
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') || '';
    if (!this.token) {
      this.router.navigate(['/login']);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    const { newPassword, confirmPassword } = this.form.value;
    if (newPassword !== confirmPassword) {
      this.error = 'Passwords do not match';
      return;
    }

    this.error = '';
    this.http.post<{ message: string; email: string }>(`${environment.apiUrl}/auth/reset-password`, { token: this.token, newPassword }).subscribe({
      next: (response) => {
        const email = response.email || localStorage.getItem('reset_email');
        localStorage.removeItem('reset_email');

        if (email) {
          this.authService.login({ email, password: newPassword }).subscribe({
            next: () => {
              this.toastService.show('Password reset successful! Welcome back.');
              this.router.navigate(['/home']);
            },
            error: () => {
              this.toastService.show('Password reset successful!');
              this.router.navigate(['/login']);
            }
          });
        } else {
          this.toastService.show('Password reset successful!');
          this.router.navigate(['/login']);
        }
      },
      error: (err) => this.error = err.error?.message || 'Failed to reset password'
    });
  }
}
