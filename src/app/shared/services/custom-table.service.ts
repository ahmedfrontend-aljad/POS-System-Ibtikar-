import { Injectable, inject } from '@angular/core';
import { HelpersService } from './helpers.service';
import { MultiSelect } from 'primeng/multiselect';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom, Subscription } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class CustomTableService {
  objectKeys: any = [];
  allColumns: any[] = [];
  changedColumns: any;
  subs: Subscription[] = [];

  helpers = inject(HelpersService);
  translate = inject(TranslateService);

  openMultiselect(multiSelect: MultiSelect): void {
    let currentOverlayState = this.helpers.showOverlay();
    this.helpers.showOverlay.set(!currentOverlayState);
    multiSelect.show();
  }

  gekKeys(element: any, previousPath: string = ''): string[] {
    let keys: string[] = [];
    if (Array.isArray(element)) {
      return element;
    }
    for (const key of Object.keys(element || {})) {
      const currentPath = previousPath ? `${previousPath}.${key}` : key;
      const value = element[key];
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        keys.push(...this.gekKeys(value, currentPath));
      } else {
        keys.push(currentPath);
      }
    }
    return keys;
  }

  tableColumns(element: any, defaultSelected: any[]): any[] {
    const objectKeys = this.gekKeys(element).filter(
      (key) => !/Guid/gi.test(key)
    );
    this.allColumns = [];
    objectKeys.forEach((key) => {
      const defaultItem = defaultSelected.find((item) => item.field === key);
      const header = defaultItem?.header || key;
      const field = defaultItem?.field || key;
      this.subs.push(
        this.translate.get(header).subscribe((translatedValue) => {
          const existingColumn = this.allColumns.find(
            (column) => column.field === field
          );
          if (existingColumn) {
            existingColumn.translatedName = translatedValue;
            existingColumn.header = header;
          } else {
            this.allColumns.push({
              field,
              translatedName: translatedValue,
              header,
            });
          }
        })
      );
    });
    return this.allColumns;
  }

  async storageFn(
    defaultSelected: any[],
    defaultStorage: string,
    selectedColumns: any[],
    type?: string
  ): Promise<any> {
    let storedItems: any[] = [];
    if (this.helpers.checkItemFromLocalStorage(defaultStorage)) {
      storedItems = this.helpers.getItemFromLocalStorage(defaultStorage);
      const itemIndex = storedItems.findIndex(
        (item: any) => item?.type === type
      );
      if (type && itemIndex >= 0) {
        selectedColumns = storedItems[itemIndex].selected;
      } else {
        selectedColumns = storedItems;
      }
    } else {
      selectedColumns = defaultSelected;
    }
    this.changedColumns = selectedColumns;
    const translatedColumns: any[] = await Promise.all(
      this.changedColumns.map(async (item: any) => {
        const translatedName = await this.translate
          .get(item.header)
          .toPromise();
        return {
          ...item,
          translatedName,
        };
      })
    );
    this.changedColumns = translatedColumns;
    return [this.changedColumns, selectedColumns];
  }

  async initTableColumns(
    obj: any,
    defaultSelected: any,
    defaultStorage: any,
    selectedColumns: any
  ) {
    this.allColumns = this.tableColumns(obj, defaultSelected);
    [this.changedColumns, selectedColumns] = await this.storageFn(
      defaultSelected,
      defaultStorage,
      selectedColumns
    );
    return [this.allColumns, this.changedColumns, selectedColumns];
  }

  hideShowColumns(
    ev: any,
    selectedColumns: any,
    defaultStorage: any,
    tableStorage: any
  ): any {
    selectedColumns = ev.value;
    this.helpers.setItemToLocalStorage(defaultStorage, selectedColumns);
    if (this.helpers.checkItemFromLocalStorage(tableStorage)) {
      let ts = this.helpers.getItemFromLocalStorage(tableStorage);
      let tsIndex: any = ts?.columnOrder.findIndex(
        (el: any) => el === ev.itemValue.field
      );
      if (tsIndex >= 0) {
        ts.columnOrder.splice(tsIndex, 1);
      } else {
        ts.columnOrder.push(ev.itemValue.field);
      }
      this.helpers.setItemToLocalStorage(tableStorage, ts);
    }
    return selectedColumns;
  }
}
