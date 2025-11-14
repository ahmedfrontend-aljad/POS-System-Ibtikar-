import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { firstValueFrom, tap } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { Toast } from '@enums/toast.enum';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { TableModule } from 'primeng/table';
import { RadioButtonModule } from 'primeng/radiobutton';
import { apiUrl, branchesApi } from '@constants/api.constant';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    TableModule,
    RadioButtonModule,
  ],
  selector: 'app-printer-settings',
  templateUrl: './printer-settings.component.html',
})
export class PrinterSettingsComponent implements OnInit {
  branches: any[] = [];
  itemGroups: any[] = [];
  printers: any[] = [];
  printUrls: any[] = [];
  printerAssignments: any[] = [];

  printUrlForm: FormGroup;
  printerAssignmentForm: FormGroup;

  printUrlColumns = [
    { field: 'BranchId', header: 'branch' },
    { field: 'BranchUrl', header: 'printUrl' },
    { field: 'PrintType', header: 'printType' },
    { field: 'MainPrinterName', header: 'mainPrinterName' },
  ];

  printerAssignmentColumns = [
    { field: 'BranchId', header: 'branch' },
    { field: 'ItemGroupId', header: 'itemGroup' },
    { field: 'PrinterName', header: 'printerName' },
  ];

  printTypeOptions = [
    { label: 'طباعة الأقسام', value: 1 },
    { label: 'طباعة طابعة رئيسية', value: 2 },
  ];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForms();
    this.getBranches();
    this.getItemGroups();
    this.getPrintUrls();
    this.getPrinterAssignments();
  }

  initForms(): void {
    this.printUrlForm = this.fb.group({
      id: [null],
      branchId: ['', [Validators.required]],
      branchUrl: ['', [Validators.required]],
      printType: [1, [Validators.required]], // Default to Print by Sections
      mainPrinterName: [''],
    });

    this.printerAssignmentForm = this.fb.group({
      id: [null],
      branchId: ['', [Validators.required]],
      itemGroupId: ['', [Validators.required]],
      printerName: ['', [Validators.required]],
    });
  }

  getItemGroupName(itemGroupId: number): string {
    const itemGroup = this.itemGroups.find(ig => ig.Id === itemGroupId);
    return itemGroup ? `${itemGroup.NameAr} (${itemGroup.Id})` : itemGroupId.toString();
  }

  getBranchName(branchId: number): string {
    const branch = this.branches.find(b => b.Id === branchId);
    return branch ? `${branch.NameAr} (${branch.Id})` : branchId.toString();
  }

  getPrintTypeName(printType: number): string {
    const option = this.printTypeOptions.find(opt => opt.value === printType);
    return option ? option.label : printType.toString();
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
  }

  getItemGroups(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_ItemsGroupNew/GetItemGroupForDropDown`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.itemGroups = res.Obj;
            }
          })
        )
    );
  }

  getPrintUrls(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_PrintersUrls/GetPrintUrls`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.printUrls = res.Obj.printUrls;
            this.loadingService.stop();
          }
        })
      )
    );
  }

  getPrinterAssignments(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_PrintersSettings/GetPrinterAssignments`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.printerAssignments = res.Obj.printersSettings;
            this.loadingService.stop();
          }
        })
      )
    );
  }

  async submitPrintUrl(): Promise<void> {
    this.loadingService.start();
    const formValue = this.printUrlForm.value;
    const apiCall = formValue.id != null
      ? this.dataService.put(`${apiUrl}/XtraAndPOS_PrintersUrls/UpdatePrintUrl?id=${formValue.id}`, formValue)
      : this.dataService.post(`${apiUrl}/XtraAndPOS_PrintersUrls/SavePrintUrl`, formValue);

    try {
      const res = await firstValueFrom(
        apiCall.pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.toast.show(formValue.id ? Toast.updated : Toast.added, { classname: Toast.success });
              this.printUrlForm.reset();
              this.getPrintUrls();
            }
          })
        )
      );
    } catch (error) {
      console.error("API Error:", error);
      this.toast.show(Toast.error, { classname: Toast.error });
    } finally {
      this.loadingService.stop();
    }
  }

  submitPrinterAssignment(): void {
    this.loadingService.start();
    const formValue = this.printerAssignmentForm.value;
    const apiCall = formValue.id
      ? this.dataService.put(`${apiUrl}/XtraAndPOS_PrintersSettings/UpdatePrinterAssignment?id=${formValue.id}`, formValue)
      : this.dataService.post(`${apiUrl}/XtraAndPOS_PrintersSettings/AssignPrinter`, formValue);

    firstValueFrom(
      apiCall.pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.toast.show(formValue.id ? Toast.updated : Toast.added, { classname: Toast.success });
            this.printerAssignmentForm.reset();
            this.getPrinterAssignments();
          }
        })
      )
    );
  }

  editPrintUrl(rowData: any): void {
    this.printUrlForm.patchValue({
      id: rowData.Id,
      branchId: rowData.BranchId,
      branchUrl: rowData.BranchUrl,
      printType: rowData.PrintType,
      mainPrinterName: rowData.MainPrinterName,
    });
  }

  editPrinterAssignment(rowData: any): void {
    this.printerAssignmentForm.patchValue({
      id: rowData.Id,
      branchId: rowData.BranchId,
      itemGroupId: rowData.ItemGroupId,
      printerName: rowData.PrinterName,
    });
  }

  deletePrintUrl(rowData: any): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .delete(`${apiUrl}/XtraAndPOS_PrintersUrls/DeletePrintUrl?id=${rowData.Id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.deleted, { classname: Toast.success });
              this.getPrintUrls();
            }
          })
        )
    );
  }

  deletePrinterAssignment(rowData: any): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .delete(`${apiUrl}/XtraAndPOS_PrintersSettings/DeletePrinterAssignment?id=${rowData.Id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.deleted, { classname: Toast.success });
              this.getPrinterAssignments();
            }
          })
        )
    );
  }
}