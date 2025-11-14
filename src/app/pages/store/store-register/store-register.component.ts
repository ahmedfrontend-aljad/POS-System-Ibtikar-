import {
  FormGroup,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { Router } from '@angular/router';
import { Component, OnInit, inject } from '@angular/core';
import { apiUrl } from '@constants/api.constant';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { SubmitButtonComponent } from 'src/app/shared/components/submit-button/submit-button.component';
import { EbtikarInputComponent } from 'src/app/shared/components/ebtikar-input/ebtikar-input.component';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    CommonModule,
  ],
  selector: 'app-store-register',
  templateUrl: './store-register.component.html',
})
export class StoreRegisterComponent implements OnInit {
  registerForm: FormGroup;

  router = inject(Router);
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let userName = '';
    let password = '';
    let confirmPassword = '';
    this.registerForm = this.fb.group({
      userName: [userName, [Validators.required]],
      password: [password, [Validators.required, Validators.minLength(6)]],
      confirmPassword: [confirmPassword, [Validators.required]],
    }, {
      validator: this.passwordMatchValidator
    });
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { mismatch: true };
  }

  submit(): void {
    this.loadingService.start();
    const payload = {
      userName: this.registerForm.value.userName,
      password: this.registerForm.value.password,
    };
    firstValueFrom(
      this.dataService.post(`${apiUrl}/CreateUserForStore`, payload).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.router.navigateByUrl('/auth/signin');
          }
        })
      )
    );
  }

  navigateToLogin(): void {
    this.router.navigateByUrl('/auth/signin');
  }
}