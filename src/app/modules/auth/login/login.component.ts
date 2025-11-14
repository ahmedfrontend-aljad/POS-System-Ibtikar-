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
  E_USER_RoleSCREENS,
} from '@constants/general.constant';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Component, OnInit, inject } from '@angular/core';
import { apiUrl, loginApi } from '@constants/api.constant';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { SubmitButtonComponent } from 'src/app/shared/components/submit-button/submit-button.component';
import { EbtikarInputComponent } from 'src/app/shared/components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from 'src/app/shared/components/ebtikar-select/ebtikar-select.component';
import { SignalRService } from '@services/signalR.service';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-login',
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
  loginInfo: any;
  userBranches: any;
  loginForm: FormGroup;
  returnUrl: string;

  router = inject(Router);
  fb = inject(FormBuilder);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  signalRService = inject(SignalRService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  storeCompany = false;
  ngOnInit(): void {
    this.getPageInit();
    this.initForm();
    this.returnUrl =
      this.route.snapshot.queryParams['returnUrl'.toString()] || '/';
  }

  getPageInit(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/LoginDataInfo`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.loginInfo = res.Obj;
            if (this.loginInfo) {
              this.storeCompany = this.loginInfo.company?.StoreCompany;
              this.helpers.setItemToLocalStorage(
                'StoreCompany',
                this.storeCompany
              );
            }
          }
        })
      )
    );
  }

  initForm(): void {
    let userName;
    let password;
    let branchId;
    let companyId = 1;
    let rememberMe = false;
    this.loginForm = this.fb.group({
      companyId: [companyId],
      rememberMe: [rememberMe],
      userName: [userName, [Validators.required]],
      password: [password, [Validators.required]],
      branchId: [branchId, [Validators.required]],
    });
  }

  getUserBranches(user: any): void {
    if (!user) return;
    this.userBranches = user?.Branches;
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
    // this.helpers.setItemToLocalStorage(
    //   E_USER_RoleSCREENS,
    //   res.Obj?.Role?.RoleScreens
    // );
  }

  scheduleLogout(): void {
    // token is expire after 12 hours in milliseconds then will login again
    setTimeout(() => {
      this.helpers.removeItemFromLocalStorage(USER_PROFILE);
      this.helpers.removeItemFromLocalStorage(ACCESS_TOKEN);
      this.helpers.removeItemFromLocalStorage(TOKEN_EXPIRE_DATE);
      this.router.navigateByUrl('/auth');
    }, 43200_000); // 12 hours in milliseconds
  }

  handleSidebarLayout(res: any): void {
    if (
      res?.BranchSettings?.WbPos ||
      res?.BranchSettings?.WorkWithRestaurants
    ) {
      let layoutConfig: any = this.helpers.getItemFromLocalStorage(
        'dark-sidebar-v8.1.7-layoutConfig'
      );
      layoutConfig.app.sidebar.default.minimize.desktop.default = true;
      this.helpers.setItemToLocalStorage(
        'dark-sidebar-v8.1.7-layoutConfig',
        layoutConfig
      );
    }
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
            this.router.navigateByUrl('/');
            this.handleSidebarLayout(res.Obj);
          }
        })
      )
    );
  }
}
