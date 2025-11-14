import { Component, inject, signal, computed, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { NavigationExtras, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { PaginatorModule } from 'primeng/paginator';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { ToastService } from '@services/toast-service';
import { DataService } from '@services/data.service';
import { LoadingService } from '@services/loading.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { firstValueFrom } from 'rxjs';
import { tap } from 'rxjs/operators';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';

interface Product {
  Id: number;
  NameAr: string;
  NameEn?: string;
  Description: string;
  ItemUnits: any[];
}

interface Pagination {
  totalRecords: number;
  pageSize: number;
  currentPage: number;
}

@Component({
  selector: 'app-store',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    TableModule,
    ButtonModule,
    PaginatorModule,
    TranslateModule,
    InlineSVGModule,
    CardModule,
    ReactiveFormsModule,
    InputTextModule,
  ],
  templateUrl: './store.component.html',
  styleUrls: ['./store.component.scss'],
})
export class StoreComponent {
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private dataService = inject(DataService);
  private loadingService = inject(LoadingService);
  private translate = inject(TranslateService);
  private cdr = inject(ChangeDetectorRef);
  router = inject(Router);

  products = signal<Product[]>([]);
  pagination = signal<Pagination>({ totalRecords: 0, pageSize: 10, currentPage: 0 });
  loading = signal<boolean>(false);
  cartItemCount = computed(() => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    return cart.length;
  });

  searchForm = this.fb.group({
    searchTerm: ['', [Validators.maxLength(100)]],
  });

  totalPages = computed(() => Math.ceil(this.pagination().totalRecords / this.pagination().pageSize));

  constructor() {
    this.getItems();
  }

  getItems(): void {
    this.loading.set(true);
    let params: any = {
      pageNumber: this.pagination().currentPage + 1, // Adjust if API uses zero-based
      pageSize: this.pagination().pageSize,
    };
    const searchValue = this.searchForm.get('searchTerm')?.value;
    if (searchValue) {
      params.searchTerm = searchValue.toString();
    }
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_Store/GetPagedItems`, { params })
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.setData(res);
              this.loading.set(false);
            } else {
              this.handleError(res.Message || 'Failed to load products');
              this.loading.set(false);
            }
          })
        )
    ).catch((error: any) => {
      this.handleError(error.message || 'Failed to load products');
      this.loading.set(false);
    });
  }

  private setData(res: any) {
    const products: Product[] = res?.Obj?.PagedResult || [];
    const totalRecords: number = res?.Obj?.TotalCount || 0; // تغيير من totalRecords إلى TotalCount
    console.log('Products:', products, 'Total Records:', totalRecords); // تصحيح أخطاء
    this.products.set(products);
    this.pagination.update((prev) => ({
      ...prev,
      totalRecords,
    }));
    this.cdr.detectChanges(); // التأكد من تحديث واجهة المستخدم
  }

  cartItem: { id: number; name: string; price: number; img: string; productId: number; qty: number } = {
    id: 0,
    name: '',
    price: 0,
    img: '',
    productId: 0,
    qty: 0,
  };

  addToCart(itemData: Product) {
    this.cartItem.name = itemData.NameAr;
    this.cartItem.id = itemData.Id;
    this.cartItem.productId = itemData.ItemUnits[0].Id;
    this.cartItem.price = itemData.ItemUnits[0].Price;
    this.cartItem.img = itemData.ItemUnits[0]?.ItemImages[0]?.Image;
    this.cartItem.qty = 1;
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existingItem = cart.find((item: any) => item.productId === this.cartItem.productId);
    if (existingItem) {
      existingItem.qty += 1;
    } else {
      cart.push({ ...this.cartItem });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    this.toast.show('تم الإضافة إلى السلة بنجاح', {
      classname: Toast.success,
    });
  }

  itemClicked(item: Product) {
    const navigationExtras: NavigationExtras = {
      queryParams: { id: JSON.stringify(item.Id) },
    };
    this.router.navigate(['/store/store-item-details'], navigationExtras);
  }

  goToCart() {
    this.router.navigate(['store/cart']);
  }

  changePage(event: any) {
    console.log('Page Change Event:', event); // Debug
    this.pagination.update((prev) => ({
      ...prev,
      currentPage: event.page,
      pageSize: event.rows,
    }));
    this.getItems();
  }

  onSearch() {
    this.pagination.update((prev) => ({ ...prev, currentPage: 0 }));
    this.getItems();
  }

  private handleError(message: string) {
    this.toast.show(Toast.error, {
      message: this.translate.instant(message),
    });
  }
}