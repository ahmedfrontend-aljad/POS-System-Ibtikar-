import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // Import FormsModule for ngModel
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToastService } from '@services/toast-service';
import { Toast } from '@enums/toast.enum';
import { InlineSVGModule } from 'ng-inline-svg-2';

interface CartItem {
  id: number;
  name: string;
  price: number;
  img: string;
  productId: number;
  qty: number;
}

@Component({
  selector: 'app-shopping-cart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    TableModule,
    ButtonModule,
    InputNumberModule,
    TranslateModule,
    FormsModule,
        InlineSVGModule,
  ],
  templateUrl: './shopping-cart.component.html',
  styleUrls: ['./shopping-cart.component.scss'],
})
export class ShoppingCartComponent {
  private toast = inject(ToastService);
  private translate = inject(TranslateService);
  router = inject(Router);

  cartItems = signal<CartItem[]>([]);
  totalPrice = computed(() => {
    return this.cartItems().reduce((total, item) => total + item.price * item.qty, 0);
  });

  constructor() {
    this.loadCart();
  }

  loadCart() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    this.cartItems.set(cart);
  }

  updateQuantity(item: CartItem, value: number | null) {
    if (value === null || value < 0) return; // Handle invalid values
    const cart = this.cartItems();
    const updatedCart = cart.map((cartItem) =>
      cartItem.productId === item.productId ? { ...cartItem, qty: value } : cartItem
    );
    this.cartItems.set(updatedCart.filter((cartItem) => cartItem.qty > 0));
    localStorage.setItem('cart', JSON.stringify(this.cartItems()));
    this.toast.show('تم تحديث الكمية بنجاح', { classname: Toast.success });
  }

  removeItem(item: CartItem) {
    const cart = this.cartItems().filter((cartItem) => cartItem.productId !== item.productId);
    this.cartItems.set(cart);
    localStorage.setItem('cart', JSON.stringify(cart));
    this.toast.show('تم إزالة المنتج من السلة', { classname: Toast.success });
  }

  checkout() {
    if (this.cartItems().length === 0) {
      this.toast.show('السلة فارغة', { classname: Toast.error });
      return;
    }

    // Business Logic: Apply discounts or validate cart
    const total = this.totalPrice();
    let discount = 0;
    if (total > 500) {
      discount = total * 0.1; // 10% discount for orders over 500 SAR
      this.toast.show(`تم تطبيق خصم 10% بقيمة ${discount.toFixed(2)} ريال`, {
        classname: Toast.success,
      });
    }

    // Navigate to checkout page with cart details
    const navigationExtras = {
      state: {
        cartItems: this.cartItems(),
        total: total - discount,
        discount,
      },
    };
    this.router.navigate(['/checkout'], navigationExtras);
  }
}