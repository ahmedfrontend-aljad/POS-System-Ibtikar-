import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  standalone: true,
  name: 'columnValue',
})
export class ColumnValuePipe implements PipeTransform {
  // Attempt to find the field in rowData or lineFromApi and get value if found else return undefined
  value: any;

  transform(field: string, rowData: any, lineFromApi: any): any {
    let key = field?.toLocaleLowerCase();

    if (!key) return this.value;
    if (this.keyExistsInObject(rowData, key)) {
      return rowData[this.keyExistsInObject(rowData, key)];
    }
    if (lineFromApi && this.keyExistsInObject(lineFromApi, key)) {
      this.value = lineFromApi[this.keyExistsInObject(lineFromApi, key)];
    }
    return this.value;
  }

  private keyExistsInObject(obj: any, key: string): any {
    return obj && Object.keys(obj).find((k) => k.toLowerCase() === key);
  }
}
