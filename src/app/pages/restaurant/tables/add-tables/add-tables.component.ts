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
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { tablesApi, sectionsApi } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
@Component({
  selector: 'app-add-tables',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
  ],
  templateUrl: './add-tables.component.html',
})
export class AddTablesComponent implements OnInit {
  sections: any[];
  @Input() table: any;
  tableForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
    this.getCountries();
  }

  initForm(): void {
    let NameAr;
    let NameEn;
    let sectionId;
    if (this.table) {
      NameAr = this.table.NameAr;
      NameEn = this.table.NameEn;
      sectionId = this.table.SectionId;
    }
    this.tableForm = this.fb.group({
      NameAr: [NameAr, [Validators.required]],
      NameEn: [NameEn],
      sectionId: [sectionId, [Validators.required]],
    });
  }

  getCountries(): void {
    firstValueFrom(
      this.dataService.get(`${sectionsApi}/GetSectionsService`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.sections = res.Obj.section;
          }
        })
      )
    );
  }

  submit(): void {
    this.loadingService.start();
    if (this.table) {
      firstValueFrom(
        this.dataService
          .put(
            `${tablesApi}/UpdateTablesService?id=${this.table.Id}`,
            this.tableForm.value
          )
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
        .post(`${tablesApi}/CreateTablesService`, this.tableForm.value)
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
