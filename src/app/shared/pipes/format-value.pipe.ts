import { DatePipe } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  standalone: true,
  name: 'formatValue',
})
export class FormatValuePipe implements PipeTransform {
  private readonly ISOregex =
    /^(?:\d{4})-(?:\d{2})-(?:\d{2})T(?:\d{2}):(?:\d{2}):(?:\d{2}(?:\.\d*)?)(?:(?:-(?:\d{2}):(?:\d{2})|Z)?)$/;
  transform(value: any): any {
    if (
      typeof value === 'string' &&
      this.ISOregex.test(value) &&
      !isNaN(new Date(value).getTime()) //check valid date
    ) {
      value =
        new DatePipe('en-us').transform(value, 'dd/MM/yyyy HH:mm:ss') ?? value;
    }
    return value;
  }
}
