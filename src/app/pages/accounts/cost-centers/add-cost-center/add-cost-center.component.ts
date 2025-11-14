import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { costCentersApi } from '@constants/api.constant';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-cost-center',
  templateUrl: './add-cost-center.component.html',
})
export class AddCostCenterComponent implements OnInit {
  @Input() costCenter: any;
  costCenterForm: FormGroup;
  costCentersList: any[];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);
  spinner = inject(NgxSpinnerService);

  ngOnInit(): void {
    this.initForm();
    this.getPageInit();
  }

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${costCentersApi}/CostCenterInite`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.costCentersList = res.Obj.list;
            this.spinner.hide();
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let cardCode;
    let nameAr;
    let nameEn;
    let notes;
    let parentId;
    let parentName;
    if (this.costCenter) {
      id = this.costCenter.Id;
      nameAr = this.costCenter.NameAr;
      nameEn = this.costCenter.NameEn;
      notes = this.costCenter.Notes;
      cardCode = this.costCenter.CardCode;
      parentId = this.costCenter.ParentId;
      parentName = this.costCenter.ParentName;
    }
    this.costCenterForm = this.fb.group({
      id: [id],
      parentId: [parentId],
      parentName: [parentName],
      nameAr: [nameAr, [Validators.required]],
      cardCode: [cardCode],
      nameEn: [nameEn],
      notes: [notes],
    });
  }

  selectParent(ev: any): void {
    this.costCenterForm.patchValue({
      parentName: ev?.NameAr || null,
    });
  }

  submit(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.costCenterForm.value);
    if (this.costCenter) {
      firstValueFrom(
        this.dataService
          .put(`${costCentersApi}/UpdateCostCenter`, this.costCenterForm.value)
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
        .post(`${costCentersApi}/CreateCostCenter`, this.costCenterForm.value)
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
