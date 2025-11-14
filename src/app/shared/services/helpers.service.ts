import {
  ElementRef,
  Inject,
  Injectable,
  Renderer2,
  RendererFactory2,
  signal,
} from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { DOCUMENT } from '@angular/common';
import { DataService } from './data.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { TranslateService } from '@ngx-translate/core';
import { NgxPermissionsService } from 'ngx-permissions';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { EBTIKARLANG, USER_PROFILE } from '@constants/general.constant';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { ToastService } from './toast-service';

@Injectable({
  providedIn: 'root',
})
export class HelpersService {
  showOverlay = signal(false);
  salesSettings: any = signal(null);
  subs: Subscription[] = [];
  private renderer: Renderer2;

  constructor(
    @Inject(DOCUMENT) private document: Document,
    private translate: TranslateService,
    private permissionsService: NgxPermissionsService,
    private dataService: DataService,
    private rendererFactory: RendererFactory2,
    private spinner: NgxSpinnerService,
    private toast: ToastService
  ) {
    this.renderer = rendererFactory.createRenderer(null, null);
  }

  setItemToLocalStorage(name: string, value: any): void {
    localStorage.setItem(name, JSON.stringify(value));
  }

  getItemFromLocalStorage(name: string): any {
    return JSON.parse(localStorage.getItem(name)!);
  }

  removeItemFromLocalStorage(name: string): any {
    localStorage.removeItem(name);
  }

  checkItemFromLocalStorage(name: string): boolean {
    return !!localStorage.getItem(name);
  }

  fillField(form: FormGroup, field: string, value: any): void {
    form.controls[field].patchValue(value);
  }

  getPaginatedList(pageNo: number, list: any): any[] {
    const startIndex = (pageNo - 1) * 10;
    return list.slice(startIndex, startIndex + 10);
  }

  // convert base64 to PDF file
  getPdfFromBase64(base64String: string, fileName: string): void {
    const byteCharacters = window.atob(base64String);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(blob);
    const a = this.document.createElement('a');
    a.href = blobUrl;
    a.target = '_blank';
    a.style.display = 'none';
    this.document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(blobUrl);
    this.document.body.removeChild(a);
  }

  printPdf(endpoint: string, id: any, options?: any): void {
    this.spinner.show();
    let params;
    if (options) {
      params = { ...options };
    }
    firstValueFrom(
      this.dataService.get(`${endpoint}?id=${id}`, { params }).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.getPdfFromBase64(res.Obj.LayoutData, res.Obj.DisplayName);
            this.spinner.hide();
          }
        })
      )
    );
  }

  //deal with excel
  exportToExcel(data: any, fileName: any, showHeaders: boolean = true): void {
    const workbook = XLSX.utils.book_new();
    let worksheet;

    if (showHeaders) {
      worksheet = XLSX.utils.json_to_sheet(data);
    } else {
      const rows = data.map((row: any) => Object.values(row));
      worksheet = XLSX.utils.aoa_to_sheet(rows);
    }

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const excelBuffer: any = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    });
    const exportedFile: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(exportedFile, `${fileName}.xlsx`);
  }

  async importFromExcel(
    file: File
  ): Promise<{ headers: string[]; rows: any[] }> {
    return new Promise((resolve, _) => {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const binaryString = e.target.result;
        const workbook = XLSX.read(binaryString, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        const headers: any = rawData[0];
        const rows = XLSX.utils.sheet_to_json(worksheet, {
          defval: '',
          raw: true,
        });
        if (headers && rows) {
          resolve({ headers, rows });
        }
      };
      reader.readAsArrayBuffer(file);
    });
  }

  validateExcelColumns(headers: any[], requiredCols: any[]): boolean {
    const isValid = requiredCols.every((col) => headers.includes(col));
    if (!isValid) {
      this.toast.show('invalidFile', {
        classname: Toast.error,
      });
    }
    return isValid;
  }

  // start test new way in import from excel

  // end test new way in import from excel

  cleanNullValues(formValue: any): any {
    Object.keys(formValue).forEach((key) => {
      let value = formValue[key];
      if (Array.isArray(value)) {
        value.forEach((obj: any) => this.cleanNullValues(obj));
      }
      if (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value)
      ) {
        this.cleanNullValues(value);
      }
      if (value == null) {
        delete formValue[key];
      }
    });
  }

  setFormControlValidator(form: FormGroup, formControlName: string): void {
    form.get(formControlName)!.setValidators([Validators.required]);
    form.get(formControlName)!.updateValueAndValidity();
  }

  //  refactor  helpers service //////////////////////////////////////////////////////////

  getTranslatedName(item: any): any {
    const currLang = this.translate.currentLang;
    if (item?.NameEn) {
      return currLang === 'ar' ? item?.NameAr : item?.NameEn;
    }
    return item?.NameAr ? item?.NameAr : null;
  }
  // calculations
  // roundToDecimal(isRoundToTwoNumbers: boolean, value: number): number {
  //   return isRoundToTwoNumbers
  //     ? Math.round(value * 100) / 100
  //     : Math.round(value);
  // }
  roundToDecimal(isRoundToTwoNumbers: boolean, value: number): number {
    // value = isRoundToTwoNumbers ? value * 100 : value * 10000;
    // let roundedValue = Math.round(value);
    // return isRoundToTwoNumbers ? roundedValue / 100 : roundedValue / 10000;

    let decimals = isRoundToTwoNumbers ? 2 : 4;
    if (!Number.isFinite(value)) return NaN;
    const formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: false,
    });
    const formatted = formatter.format(value);
    return parseFloat(formatted);
  }

  formArrayTotals(linesArray: FormArray, key: string): number {
    return linesArray.controls
      .map((line: any) => +line.value?.[key] || 0)
      .reduce((acc, curr) => acc + curr, 0);
  }

  formatDate(date: any, sendTime = false): string | null {
    if (
      !date ||
      !(date instanceof Date) ||
      isNaN(date.getTime()) ||
      date.getTime() <= 0
    ) {
      return null;
    }
    const year = date.getFullYear();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    return sendTime
      ? `${year}-${month}-${day}T${this.formatTime(date)}Z`
      : `${year}-${month}-${day}T00:00:00Z`;
  }

  formatTime(date: any): string | null {
    if (!date) return null;
    if (!(date instanceof Date)) return date;
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  getTimeDifference(date1: Date, date2: Date): string {
    const diffInMs = Math.abs(date2.getTime() - date1.getTime());
    const totalSeconds = Math.floor(diffInMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  translateObjectKeys(obj: any) {
    const translatedObj: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        this.subs.push(
          this.translate.get(key).subscribe((translatedKey) => {
            translatedObj[translatedKey] = obj[key];
          })
        );
      }
    }
    return translatedObj;
  }

  excelSerialNoToDateString(serialDate: any): any {
    const date = new Date(Math.round((serialDate - 25569) * 86400 * 1000));
    serialDate = date.toLocaleDateString('en-US');
    return serialDate;
  }

  convertDateStringToDate(serialDate: any): Date {
    let day = 1,
      month = 1,
      year = 1;
    if (typeof serialDate == 'number') {
      serialDate = this.excelSerialNoToDateString(serialDate);
    }
    let splitDate: number[] = serialDate.split('/').map(Number);
    if (splitDate?.length == 3) {
      [day, month, year] = splitDate;
    }
    if (splitDate?.length == 2) {
      [month, year] = splitDate;
    }
    return new Date(year, month - 1, day);
  }

  // focus on select field in next row
  focusOnNextRow(i: any, selector: any, elementRef: ElementRef): void {
    const ngSelectElements = this.renderer
      .selectRootElement(elementRef.nativeElement, true)
      .querySelectorAll(`#${selector}`);
    const lastNgSelect = ngSelectElements[i];
    if (lastNgSelect) {
      const inputElement = lastNgSelect.querySelector('input');
      if (inputElement) {
        inputElement.focus();
      }
    }
  }

  columnsHeaderUpdates(columns: any[], headerUpdates: any): any {
    for (const field in headerUpdates) {
      const index = columns.findIndex((obj) => obj.field === field);
      if (index !== -1) {
        columns[index].header = headerUpdates[field];
      }
    }
    return columns;
  }

  hasPermission(pageName: string): boolean {
    const permissions: any = this.permissionsService.getPermissions();
    return Object.keys(permissions).some((key: any) =>
      key.startsWith(pageName)
    );
  }

  checkCashierOrSalesMan(): boolean {
    const userProfile = this.getItemFromLocalStorage(USER_PROFILE);
    return (
      userProfile.RoleId != 2 &&
      (userProfile.IsCashier || userProfile.IsSalesRepresentative)
    );
  }

  checkIfWorkWithRestaurant(): boolean {
    const userProfile = this.getItemFromLocalStorage(USER_PROFILE);
    return (
      userProfile.IsCashier && userProfile?.BranchSettings.WorkWithRestaurants
    );
  }

  checkIfPurchasesOrSupplier(): boolean {
    const userProfile = this.getItemFromLocalStorage(USER_PROFILE);
    return (
      userProfile.RoleId != 2 &&
      !userProfile.IsSalesRepresentative &&
      !userProfile?.BranchSettings.WorkWithRestaurants
    );
  }

  checkIfAdmin(): boolean {
    return this.getItemFromLocalStorage(USER_PROFILE).RoleId == 2;
  }

  isValidDate(dateString: string): boolean {
    const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/;
    if (!regex.test(dateString)) return false;
    const date = new Date(dateString);
    return !isNaN(date.getTime()) && date.getUTCFullYear() > 0;
  }

  getDaysFromTwoDates(start: Date, end: Date): number {
    const differenceInTime = end.getTime() - start.getTime();
    return Math.ceil(differenceInTime / (1000 * 3600 * 24));
  }

  getStockReportName(): string {
    return this.getItemFromLocalStorage(USER_PROFILE)?.BranchSettings?.IsGold
      ? 'calibersStockInventory'
      : 'unitsStockInventory';
  }

  getTreasuryTypeValue(value: number): any {
    switch (value) {
      case 1:
        return 'accountsTree';
      case 2:
        return 'clients';
      case 3:
        return 'bank';
      case 4:
        return 'anotherSafe';
      case 5:
        return 'suppliers';
    }
  }

  getPaymentTypeValue(value: number): any {
    switch (value) {
      case 1:
        return 'cash';
      case 2:
        return 'debt';
    }
  }

  checkSettingsOptions(
    pageInitObj: any,
    defaultStorage: string,
    defaultSelected: any[]
  ): void {
    if (pageInitObj?.BuyForceExpirationDate) {
      defaultSelected.push({
        field: 'ExpirationDate',
        header: 'ExpirationDate',
      });
    }
    if (pageInitObj?.PatchCode) {
      defaultSelected.push({
        field: 'PatchCode',
        header: 'PatchCode',
      });
    }
    if (pageInitObj?.IntegrateWithRsd) {
      defaultSelected.push({
        field: 'ProductGtin',
        header: 'ProductGtin',
      });
    }
    if (pageInitObj?.IsGold) {
      defaultSelected.push({
        field: 'Count',
        header: 'Count',
      });
      defaultSelected = this.columnsHeaderUpdates(defaultSelected, {
        Quantity: 'weight',
        UniteId: 'caliber',
      });
    }
    //
    if (pageInitObj?.WbLaundary) {
      defaultSelected = this.columnsHeaderUpdates(defaultSelected, {
        UniteId: 'service',
      });
    }

    if (this.checkItemFromLocalStorage(defaultStorage)) {
      let storedColumns: any[] = this.getItemFromLocalStorage(defaultStorage);
      if (!pageInitObj?.BuyForceExpirationDate) {
        storedColumns = storedColumns.filter(
          (el) => el.field !== 'ExpirationDate'
        );
      }
      if (!pageInitObj?.PatchCode) {
        storedColumns = storedColumns.filter((el) => el.field !== 'PatchCode');
      }
      if (!pageInitObj?.IntegrateWithRsd) {
        storedColumns = storedColumns.filter(
          (el) => el.field !== 'ProductGtin'
        );
      }
      if (!pageInitObj?.IsGold) {
        storedColumns = storedColumns.filter((el) => el.field !== 'Count');
        storedColumns = this.columnsHeaderUpdates(storedColumns, {
          Quantity: 'quantity',
          UniteId: 'unit',
        });
      }
      this.setItemToLocalStorage(defaultStorage, storedColumns);
    }
  }

  // keyboard navigation using arrows
  handleKeyDown(
    event: KeyboardEvent,
    selectComponents: any[],
    calendarComponents: any[]
  ) {
    const tableElement = (event.target as HTMLElement).closest(
      'table'
    ) as HTMLElement;
    if (!event.ctrlKey) return;
    const arrowKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    if (!arrowKeys.includes(event.key)) return;
    event.preventDefault();
    selectComponents.forEach((comp) => comp.closeDropdown?.());
    calendarComponents.forEach((comp) => comp.closeCalendar?.());
    const active = document.activeElement as HTMLElement;
    if (!active) return;
    const currentCell = active.closest('td');
    if (!currentCell) return;
    const currentRow = currentCell.parentElement;
    if (!currentRow) return;
    const rows = Array.from(
      tableElement.querySelectorAll('tr')
    ) as HTMLElement[];
    const cols = Array.from(currentRow.querySelectorAll('td'));
    const rowIndex = rows.indexOf(currentRow as HTMLElement);
    const colIndex = cols.indexOf(currentCell);
    let newRow = rowIndex;
    let newCol = colIndex;
    const isRtl = this.getItemFromLocalStorage(EBTIKARLANG) === 'ar';
    switch (event.key) {
      case 'ArrowLeft':
        if (isRtl) {
          newCol =
            colIndex < currentRow.children.length - 1 ? colIndex + 1 : colIndex;
        } else {
          newCol = colIndex > 0 ? colIndex - 1 : colIndex;
        }
        break;
      case 'ArrowRight':
        if (isRtl) {
          newCol = colIndex > 0 ? colIndex - 1 : colIndex;
        } else {
          newCol =
            colIndex < currentRow.children.length - 1 ? colIndex + 1 : colIndex;
        }
        break;
      case 'ArrowUp':
        newRow = rowIndex > 0 ? rowIndex - 1 : rowIndex;
        break;
      case 'ArrowDown':
        newRow = rowIndex < rows.length - 1 ? rowIndex + 1 : rowIndex;
        break;
    }
    const nextRow = rows[newRow];
    if (!nextRow) return;
    const nextCells = Array.from(nextRow.querySelectorAll('td'));
    const nextCell = nextCells[newCol];
    if (!nextCell) return;
    const focusable = nextCell.querySelector(
      'input, textarea, select, ng-select input, p-calendar input'
    ) as HTMLElement | null;
    if (focusable) {
      focusable.focus();
    } else {
      if (!nextCell.hasAttribute('tabindex')) {
        nextCell.setAttribute('tabindex', '0');
      }
      nextCell.focus();
    }
  }

  focusCellInTable(columnIndex: number, tableId?: string): void {
    const table = tableId
      ? document.querySelector(`#${tableId}`)
      : document.querySelector('table');
    const rows = table?.querySelectorAll('tbody tr');
    const rowCount = rows?.length ?? 0;

    const firstRow = table?.querySelector(
      'tbody tr:first-child'
    ) as HTMLElement;
    const lastRow = table?.querySelector('tbody tr:last-child') as HTMLElement;
    if (rowCount === 1 && firstRow) {
      this.focusCellNew(firstRow, columnIndex);
    } else if (lastRow) {
      this.focusCellNew(lastRow, columnIndex);
    }
  }

  focusCellNew(row: HTMLElement, columnIndex: number): void {
    const cell = row.querySelectorAll('td')[columnIndex] as HTMLElement;
    if (!cell) return;
    const standardEl = cell.querySelector<HTMLElement>('input, textarea');
    const ngSelectEl = cell.querySelector('ng-select');
    const calendarEl = cell.querySelector('p-calendar');
    if (standardEl) {
      standardEl.focus();
      return;
    }
    if (ngSelectEl) {
      const inputEl: HTMLElement | null = ngSelectEl.querySelector('input');
      inputEl?.focus?.();
      return;
    }
    if (calendarEl) {
      const calendarComp = (window as any).ng?.getComponent?.(calendarEl);
      const inputField = calendarComp?.inputfieldViewChild?.nativeElement;
      inputField?.focus();
      return;
    }
    if (!cell.hasAttribute('tabindex')) {
      cell.setAttribute('tabindex', '-1');
    }
    cell.focus();
  }

  convertToArabicNumbers(input: string, numberType = true): string {
    const englishToArabicMap: any = {
      '0': '٠',
      '1': '١',
      '2': '٢',
      '3': '٣',
      '4': '٤',
      '5': '٥',
      '6': '٦',
      '7': '٧',
      '8': '٨',
      '9': '٩',
    };
    if (numberType == false) {
      return input.replace(
        /[0-9]+/g,
        (match) =>
          '\u200F' +
          match
            .split('')
            .map((d) => englishToArabicMap[d])
            .join('')
      );
    }
    return input;
  }

  // Contract Save Service ( Estates Module)

  private contracts: any[] = [];

  getContracts() {
    return this.contracts;
  }

  saveContracts(contract: any) {
    this.contracts.push(contract);
  }
}
