import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { Component, inject, OnInit } from '@angular/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { apiUrl, branchesApi } from '@constants/api.constant';
import { CustomTableService } from '@services/custom-table.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    ButtonModule,
    CommonModule,
    InlineSVGModule,
    FormatValuePipe,
    TranslateModule,
    MultiSelectModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-examinations-reports',
  templateUrl: './examinations-reports.component.html',
})
export class ExaminationsReportsComponent implements OnInit {
  filters: any;
  branches: any;
  changedColumns: any;
  filterForm: FormGroup;
  showClearFilters: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  examinationsList: any[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'examinations-reports-table';
  defaultStorage = 'examinations-reports-default-selected';
  paymentTypes = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];
  defaultSelected: any[] = [
    { field: 'Client', header: 'ClientName' },
    { field: 'StartTime', header: 'startTime' },
    { field: 'EndTime', header: 'endTime' },
    { field: 'Price', header: 'Price' },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    this.getBranches();
    this.initForm();
    await this.InitTable();
  }

  async InitTable() {
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.examinationsList[0] ||
          this.defaultSelected.map((obj) => obj.field),
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = this.tableService.hideShowColumns(
      ev,
      this._selectedColumns,
      this.defaultStorage,
      this.tableStorage
    );
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
          this.branches.forEach((el: any) => {
            el['selectAllGroup'] = 'selectAllGroup';
            el['selected'] = false;
          });
        })
      )
    );
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let branches;
    let paymentMethod;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      branches: [branches, [Validators.required]],
      paymentMethod: [paymentMethod],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getExaminationsList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.examinationsList = [];
  }

  getExaminationsList(): void {
    this.helpers.cleanNullValues(this.filters);
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_MedicalReport/GetExaminationData`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.examinationsList = res.Obj;
              await this.InitTable();
              this.loadingService.stop();
            }
          })
        )
    );
  }

  printPdf(): void {
    this.helpers.cleanNullValues(this.filters);
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPOS_MedicalReport/GetExaminationReport`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }
}
