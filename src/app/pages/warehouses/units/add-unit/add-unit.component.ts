import { Component, inject, Input, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { apiUrl, treasuriesApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-unit',
  standalone: true,
   imports: [
     TranslateModule,
     ReactiveFormsModule,
     EbtikarInputComponent,
     SubmitButtonComponent,
   ],
  templateUrl: './add-unit.component.html',
})
export class AddUnitComponent implements OnInit {
  @Input() unit: any;
  unitForm: FormGroup;
  initData: any;


  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  spinner = inject(NgxSpinnerService);

  ngOnInit(): void {
    this.initForm();
    if(!this.unit){
      this.getunitInfo();
    }
  }

  getunitInfo(): void {
    this.spinner.show()
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPos_ItemsGroupNew/GetUnites`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
             this.spinner.hide();
              this.unitForm.patchValue({
                no:+res.Obj.newUnitNo,
                code:res.Obj.newUnitNo,
              })
          }
        })
      )
    );
  }



  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let code;
    let no;
    if (this.unit) {
      id = this.unit.Id;
      nameAr = this.unit.NameAr;
      nameEn = this.unit.NameEn;
      code = this.unit.Code;
      no = this.unit.No;
    }
    this.unitForm = this.fb.group({
      id: [id],
      code: [code],
      no:[no],
      nameEn: [nameEn],
      nameAr: [nameAr, [Validators.required]],
    });
  }

 

  submit(): void {
    this.helpers.cleanNullValues(this.unitForm.value);
    this.unitForm.patchValue({
    code: String(this.unitForm.value.code)
  });
    this.spinner.show();
    if (this.unit) {
      firstValueFrom(
        this.dataService
          .put(`${apiUrl}/XtraAndPos_ItemsGroupNew/UpdateUnit`, this.unitForm.value)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.spinner.hide();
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
        .post(`${apiUrl}/XtraAndPos_ItemsGroupNew/AddUnit`, this.unitForm.value)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
               this.spinner.hide();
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
