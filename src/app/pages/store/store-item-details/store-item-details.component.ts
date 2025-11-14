import { Component, inject, signal, ChangeDetectionStrategy, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { CardModule } from 'primeng/card';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { ToastService } from '@services/toast-service';
import { DataService } from '@services/data.service';
import { LoadingService } from '@services/loading.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';



// واجهة لتعريف المنتج
interface Product {
  Id: number;
  NameAr: string;
  NameEn?: string;
  Description: string;
  HowToUse?: string;
  Specifications?: string;
  ItemUnits: any;
}

// واجهة لعنصر السلة
interface CartItem {
  id: number;
  name: string;
  price: number;
  img: string;
  productId: number;
  qty: number;
}

@Component({
  selector: 'app-store-item-details',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    TranslateModule,
    CardModule,
    TableModule,
    ButtonModule,
    InlineSVGModule,
  ],
  templateUrl: './store-item-details.component.html',
  styleUrls: ['./store-item-details.component.scss'],
})
export class StoreItemDetailsComponent {
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  private dataService = inject(DataService);
  private loadingService = inject(LoadingService);
  private translate = inject(TranslateService);
  router = inject(Router);

  // إشارات لإدارة الحالة
  itemData = signal<Product | null>(null);
  itemPreview = signal<Product[]>([]);
  loading = signal<boolean>(false);

  // أعمدة الجدول
  cols = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'Description', header: 'Description' },
    { field: 'HowToUse', header: 'HowToUse' },
    { field: 'Specifications', header: 'Specifications' },
  ];

  constructor() {
    this.getItemId();
  }

  private getItemId() {
    const queryParams = this.route.snapshot.queryParams;
    if (queryParams['id']) {
      const itemId = JSON.parse(queryParams['id']);
      this.getData(itemId);
    } else {
      this.handleError('Item ID not provided');
    }
  }

  async getData(itemId: number) {
    this.loading.set(true);
    try {
      const response = await firstValueFrom(
        this.dataService.get(`${apiUrl}/XtraAndPos_Store/GetItemById?id=${itemId}`)
      );
      if (response.IsSuccess) {
        const product: Product = response.Obj.item;
        this.itemData.set(product);
        this.itemPreview.set([product]);
      } else {
        this.handleError(response.Message || 'Failed to load item details');
      }
    } catch (error: any) {
      this.handleError(error.message || 'Failed to load item details');
    } finally {
      this.loading.set(false);
    }
  }
  goToCart() {
    this.router.navigate(['store/cart']);
  }
  cartItemCount = computed(() => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    return cart.length;
  });

  async getImage(path: string | undefined): Promise<string> {
    if (!path) {
      return 'assets/images/placeholder.jpg';
    }
    try {
      const response = await firstValueFrom(
        this.dataService.get(`${apiUrl}/XtraAndPos_FtpService/DownloadFile?path=${encodeURIComponent(path)}`)
      );
      if (response.IsSuccess) {
        return response.Obj;
      }
      return 'assets/images/placeholder.jpg';
    } catch (error: any) {
      return 'assets/images/placeholder.jpg';
    }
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
      cart.push({ ...this.cartItem }); // Create a new object to avoid mutating cartItem
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    this.toast.show('تم الإضافة إلى السلة بنجاح', {
      classname: Toast.success,
    });
  }
  private handleError(message: string) {
    this.loading.set(false);
    this.toast.show(Toast.error, {
      message: this.translate.instant(message),
    });
  }
}