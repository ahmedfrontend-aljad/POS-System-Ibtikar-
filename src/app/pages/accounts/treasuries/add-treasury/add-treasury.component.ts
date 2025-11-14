import {
  FormGroup,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { generalLookupsApi, treasuriesApi } from '@constants/api.constant';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-treasury',
  templateUrl: './add-treasury.component.html',
})
export class AddTreasuryComponent implements OnInit {
  @Input() treasury: any;
  treasuryForm: FormGroup;
  initData: any;
  accTreeAccountsData: any[];
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
    this.getTreasuryInfo();
    if (this.treasury?.TreasuryAccountID) {
      this.accTreeAccountsData = [
        {
          Id: this.treasury?.TreasuryAccountID,
          NameAr: this.treasury?.TreasuryAccountName,
        },
      ];
    }
  }

  getTreasuryInfo(): void {
    firstValueFrom(
      this.dataService.get(`${treasuriesApi}/TreauryInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.initData = res.Obj;
          }
        })
      )
    );
  }

  selectedBranch(ev: any): void {
    if (!ev) return;
    this.treasuryForm.patchValue({ branchName: ev.NameAr });
  }

  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let branchName;
    let notes;
    let treasuryAccountCode;
    let treasuryAccount;
    let treasuryAccountID;
    let treasuryAccountName;

    if (this.treasury) {
      id = this.treasury.Id;
      nameAr = this.treasury.NameAr;
      nameEn = this.treasury.NameEn;
      branchId = this.treasury.BranchId;
      branchName = this.treasury.BranchName;
      notes = this.treasury.Notes;
      treasuryAccount = this.treasury?.TreasuryAccount;
      treasuryAccountCode = this.treasury?.TreasuryAccountCode;
      treasuryAccountName = this.treasury?.TreasuryAccountName;
      treasuryAccountID = this.treasury?.TreasuryAccountID || null;
    }
    this.treasuryForm = this.fb.group({
      id: [id],
      notes: [notes],
      nameEn: [nameEn],
      branchId: [branchId],
      branchName: [branchName],
      treasuryAccountCode: [treasuryAccountCode],
      treasuryAccountID: [treasuryAccountID],
      treasuryAccount: [treasuryAccount],
      treasuryAccountName: [treasuryAccountName],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  selectAccount(ev: any): void {
    if (!ev) {
      this.treasuryForm.patchValue({
        treasuryAccount: null,
        treasuryAccountName: null,
        treasuryAccountCode: null,
      });
      return;
    }
    this.treasuryForm.patchValue({
      treasuryAccount: ev?.Guid,
      treasuryAccountName: ev?.NameAr,
      treasuryAccountCode: ev?.AccCode,
    });
  }

  submit(): void {
    this.helpers.cleanNullValues(this.treasuryForm.value);
    this.loadingService.start();
    if (this.treasury) {
      firstValueFrom(
        this.dataService
          .put(`${treasuriesApi}/UpdateTreasury`, this.treasuryForm.value)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.activeDrawer.close(true);
                this.toast.show(Toast.updated, {
                  classname: Toast.success,
                });
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${treasuriesApi}/CreateTreasury`, this.treasuryForm.value)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.activeDrawer.close(true);
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
            }
          })
        )
    );
  }
}
