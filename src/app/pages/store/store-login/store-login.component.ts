import {
  FormGroup,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  REMEMBER_ME,
  ACCESS_TOKEN,
  USER_PROFILE,
  TOKEN_EXPIRE_DATE,
} from '@constants/general.constant';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Component, OnInit, inject } from '@angular/core';
import { loginApi } from '@constants/api.constant';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { SubmitButtonComponent } from 'src/app/shared/components/submit-button/submit-button.component';
import { EbtikarInputComponent } from 'src/app/shared/components/ebtikar-input/ebtikar-input.component';
import { SignalRService } from '@services/signalR.service';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  selector: 'app-store-login',
  templateUrl: './store-login.component.html',
})
export class StoreLoginComponent implements OnInit {
  loginForm: FormGroup;
  returnUrl: string;

  router = inject(Router);
  fb = inject(FormBuilder);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  signalRService = inject(SignalRService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
    this.returnUrl =
      this.route.snapshot.queryParams['returnUrl'.toString()] || '/store';
  }

  initForm(): void {
    let userName = '';
    let password = '';
    let rememberMe = false;
    let companyId = 1;
    let branchId=1;
    this.loginForm = this.fb.group({
      companyId: [companyId],
      rememberMe: [rememberMe],
      userName: [userName, [Validators.required]],
      password: [password, [Validators.required]],
      branchId: [branchId, [Validators.required]],
    });
  }

  saveUserData(res: any): void {
    this.helpers.setItemToLocalStorage(USER_PROFILE, res);
    this.helpers.setItemToLocalStorage(ACCESS_TOKEN, res.AccessToken);
    this.helpers.setItemToLocalStorage(
      TOKEN_EXPIRE_DATE,
      Date.now() + 43200_000
    );
    this.helpers.setItemToLocalStorage(
      REMEMBER_ME,
      this.loginForm.value.rememberMe
    );
  }

  scheduleLogout(): void {
    setTimeout(() => {
      this.helpers.removeItemFromLocalStorage(USER_PROFILE);
      this.helpers.removeItemFromLocalStorage(ACCESS_TOKEN);
      this.helpers.removeItemFromLocalStorage(TOKEN_EXPIRE_DATE);
      this.router.navigateByUrl('/auth/siginin');
    }, 43200_000); // 12 hours in milliseconds
  }

  submit(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.post(loginApi, this.loginForm.value).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.saveUserData(res.Obj);
            this.signalRService.startConnection();
            this.scheduleLogout();
            this.router.navigateByUrl('/store');
          }
        })
      )
    );
  }

  navigateToRegister(): void {
    this.router.navigateByUrl('/auth/register');
  }

  continueAsGuest(): void {
    const guestCredentials = {
      companyId: 1,
      branchId: 1,
      userName: 'Admin',
      password: 'Admin123',
      rememberMe: false,
    };

    this.loadingService.start();

    firstValueFrom(
      this.dataService.post(loginApi, guestCredentials).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.saveUserData(res.Obj);
            this.signalRService.startConnection();
            this.scheduleLogout();
            this.router.navigateByUrl('/store');
          } else {
            this.loadingService.stop();
          }
        })
      )
    );
  }
}