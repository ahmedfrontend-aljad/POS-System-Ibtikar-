import * as QRCode from 'qrcode-generator';
import { inject, Injectable } from '@angular/core';
import { HelpersService } from './helpers.service';
import { USER_PROFILE } from '@constants/general.constant';

@Injectable({
  providedIn: 'root',
})
export class IbsonReportService {
  helpers = inject(HelpersService);

  openSehaReport(rowData: any): void {
    const { totalPriceAfterVat, vat, items } =
      this.generateInvoiceDetails(rowData);
    const formattedDate = this.formatDate();
    const qrData = this.generateQrData(formattedDate, totalPriceAfterVat, vat);
    const qrImgTag = this.generateQrCode(qrData);
    const paymentType = this.getPaymentType(rowData.PaymentType);
    const content = this.generateHtmlReport(
      rowData,
      items,
      qrImgTag,
      paymentType,
      formattedDate
    );
    this.openInNewWindow(content);
  }
  openSehaInvReport(rowData: any): void {
    const { totalPriceAfterVat, vat, items } =
      this.generateStoreDetails(rowData);
    const formattedDate = this.formatDate();
    const paymentType = this.getPaymentType(rowData.PaymentType);
    const content = this.generateInvHtmlReport(
      rowData,
      items,
      paymentType,
      formattedDate
    );
    this.openInNewWindow(content);
  }
  generateInvoiceDetails(rowData: any) {
    let totalPriceAfterVat = 0;
    let vat = 0;
    let items = '';
    rowData.SaleInvoiceDetails.forEach((element: any) => {
      totalPriceAfterVat += element.TotalPriceAfterVat || 0;
      vat += element.Vat || 0;
      items += `
        <tr>
          <td>${element.ItemCode}</td>
          <td>${element.NameAr}</td>
          <td>${element.Quantity}</td>
          <td>${element.Price}</td>
          <td>${element.TotalPriceAfterVat}</td>
        </tr>
      `;
    });
    return { totalPriceAfterVat, vat, items };
  }

  generateStoreDetails(rowData: any) {
    let totalPriceAfterVat = 0;
    let vat = 0;
    let items = '';
    let serial = 1;

    rowData.TransferDetails.forEach((element: any) => {
      totalPriceAfterVat += element.TotalPriceAfterVat || 0;
      vat += element.Vat || 0;
      items += `
        <tr>
          <td>${serial}</td>
          <td>${element.NameAr}</td>
          <td>${element.ItemCode}</td>
          <td>${element.Quantity}</td>
          <td>${element.Price}</td>
          <td>${element.TotalPriceAfterVat}</td>
        </tr>
      `;
      serial++;
    });

    return { totalPriceAfterVat, vat, items };
  }

  formatDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  generateQrData(
    formattedDate: string,
    totalPriceAfterVat: number,
    vat: number
  ): string {
    const companyName = 'شركة مياه صحه للصناعة';
    const taxNo =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.BranchSettings
        ?.TaxNo || '';
    return `${companyName},${taxNo},${formattedDate},${totalPriceAfterVat},${vat}`;
  }

  generateQrCode(qrData: string): string {
    const qr = QRCode(0, 'M');
    qr.addData(qrData);
    qr.make();
    return qr.createImgTag(4);
  }

  getPaymentType(paymentTypeCode: number): string {
    switch (paymentTypeCode) {
      case 1:
        return 'كاش';
      case 2:
        return 'آجل';
      case 3:
        return 'فيزا';
      default:
        return 'لايوجد';
    }
  }

  generateHtmlReport(
    rowData: any,
    items: string,
    qrImgTag: string,
    paymentType: string,
    formattedDate: string
  ): string {
    return `
      <!DOCTYPE html>
      <html lang="ar">
        <head>
          <meta charset="UTF-8">
          <title>فاتورة مبيعات/فاتوره ضريبيه</title>
          <style>
            .Custom1 div { position: absolute; margin-top: 1cm; }
            .Custom1 .bDate { top: 0.8cm; right: 2.5cm; }
            .Custom1 .bNo { top: 0.8cm; right: 14cm; }
            .Custom1 .bAgent { top: 1.5cm; right: 2.5cm; }
            .Custom1 .bPayMethod { top: 1.5cm; right: 14cm; }
            .Custom1 table { width: 20.2cm; left: 1cm; direction: ltr; top: 4cm; position: absolute; border-collapse: collapse; text-align: center; }
            .Custom1 .bQrCode { top: 7.8cm; right: 11cm; }
            .Custom1 .invTotal { top: 8.5cm; right: 2cm; }
            .Custom1 .invDiscount { top: 9.3cm; right: 2cm; }
            .Custom1 .invVat { top: 10.1cm; right: 2cm; }
            .Custom1 .totalWithVat { top: 10.9cm; right: 2cm; }
          </style>
        </head>
        <body>
          <div class="Custom1">
            <div class="bDate">${formattedDate}</div>
            <div class="bNo">${rowData.DocNo}</div>
            <div class="bAgent">${rowData.ClientName}</div>
            <div class="bPayMethod">${paymentType}</div>
            <table>${items}</table>
            <div class="bQrCode">${qrImgTag}</div>
            <div class="invTotal">${rowData.TotalInvoice}</div>
            <div class="invDiscount">${rowData.TotalDisc}</div>
            <div class="invVat">${rowData.TotalInvoiceVatAmount}</div>
            <div class="totalWithVat">${rowData.TotalInvoiceAfterVat}</div>
          </div>
        </body>
      </html>
    `;
  }
  generateInvHtmlReport(
    rowData: any,
    items: string,
    paymentType: string,
    formattedDate: string
  ): string {
    return `
      <!DOCTYPE html>
      <html lang="ar">
        <head>
          <meta charset="UTF-8">
          <title>تحويل مخزوني</title>
          <style>
            .Custom1 div { position: absolute; margin-top: 1cm; }
            .Custom1 .bDate { top: 0.8cm; right: 2.5cm; }
            .Custom1 .bNo { top: 0.8cm; right: 14cm; }
            .Custom1 .bAgent { top: 1.5cm; right: 2.5cm; }
            .Custom1 .bPayMethod { top: 1.5cm; right: 14cm; }
            .Custom1 .createdBy { top: 2.5cm; right: 8cm; }
            .Custom1 table { width: 20.2cm; left: 1cm; direction: ltr; top: 4cm; position: absolute; border-collapse: collapse; text-align: center; }
            .Custom1 .bQrCode { top: 7.8cm; right: 11cm; }
            .Custom1 .invTotal { top: 8.5cm; right: 2cm; }
            .Custom1 .invDiscount { top: 9.3cm; right: 2cm; }
            .Custom1 .invVat { top: 10.1cm; right: 2cm; }
            .Custom1 .totalWithVat { top: 10.9cm; right: 2cm; }
          </style>
        </head>
        <body>
          <div class="Custom1">
            <div class="bDate">${rowData.FromStoreName}</div>
            <div class="bNo">${rowData.ToStoreName}</div>
            <div class="bAgent">${formattedDate}</div>
            <div class="bPayMethod">${rowData.DocNo}</div>
            <div class="createdBy">${rowData.CreatedBy}</div>

            <table>${items}</table>
          </div>
        </body>
      </html>
    `;
  }
  openInNewWindow(content: string): void {
    const newWin = window.open('');
    newWin?.document.open();
    newWin?.document.write(content);
    newWin?.document.close();
  }
}
