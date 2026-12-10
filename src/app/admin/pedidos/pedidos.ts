import { Component, computed, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminOrderItemInput, SupabaseService } from '../../services/supabase';
import { Dialog } from '../../components/dialog/dialog';

export interface CatalogProductOption {
  id: string;
  name: string;
  category?: string;
  price: number;
  discount_price?: number | null;
  stock_quantity?: number;
  is_active?: boolean;
}

export interface DraftOrderItem extends AdminOrderItemInput {
  product_name: string;
}

@Component({
  selector: 'app-pedidos',
  standalone: true,
  imports: [CommonModule, FormsModule, Dialog],
  templateUrl: './pedidos.html',
  styleUrl: './pedidos.scss',
})
export class Pedidos implements OnInit {
  readonly crmService = inject(SupabaseService);
  private readonly platformId = inject(PLATFORM_ID);

  // Estados de listado
  orders = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  startDate = signal<string>(this.getDefaultStartDate());
  endDate = signal<string>(this.getDefaultEndDate());

  // Estados del Modal de Detalles
  isModalOpen = signal<boolean>(false);
  selectedOrder = signal<any>(null);
  orderItems = signal<any[]>([]);
  isLoadingDetails = signal<boolean>(false);
  isUpdating = signal<boolean>(false);

  // Estados de Abono en Detalles
  abonoInput = signal<number>(0);
  isSavingAbono = signal<boolean>(false);

  // Estados del Modal de Nuevo / Editar Pedido
  isCreateModalOpen = signal<boolean>(false);
  isCreatingOrder = signal<boolean>(false);
  isLoadingProducts = signal<boolean>(false);
  isLoadingEditItems = signal<boolean>(false);
  editingOrderId = signal<string | null>(null);
  editingOrderDisplayId = signal<string | null>(null);
  readonly isEditMode = computed(() => this.editingOrderId() !== null);
  catalogProducts = signal<CatalogProductOption[]>([]);

  // Campos del Formulario de Nuevo Pedido
  newCustomerName = signal<string>('');
  newCustomerEmail = signal<string>('');
  newCustomerPhone = signal<string>('');
  newBillingRazonSocial = signal<string>('');
  newBillingRucCi = signal<string>('');
  newShippingCity = signal<string>('Quito');
  newShippingSector = signal<string>('');
  newShippingAddress = signal<string>('');
  newOrderStatus = signal<string>('pendiente');
  newOrderPaidAmount = signal<number>(0);

  // Selector temporal para agregar ítems al nuevo pedido
  selectedProductId = signal<string>('');
  itemQuantityInput = signal<number>(1);
  itemUnitPriceInput = signal<number>(0);
  draftItems = signal<DraftOrderItem[]>([]);

  // Totales reactivos del nuevo pedido
  readonly draftOrderTotal = computed(() => {
    const sum = this.draftItems().reduce(
      (acc, item) => acc + Number(item.quantity) * Number(item.unit_price),
      0
    );
    return Math.round(sum * 100) / 100;
  });

  readonly draftPendingBalance = computed(() => {
    const total = this.draftOrderTotal();
    const paid = Number(this.newOrderPaidAmount() || 0);
    return Math.max(0, Math.round((total - paid) * 100) / 100);
  });

  // Dialog State
  dialogMessage = signal<string | null>(null);
  dialogType = signal<'success' | 'error'>('success');

  getDefaultStartDate(): string {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  }

  getDefaultEndDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  closeDialog(): void {
    this.dialogMessage.set(null);
  }

  ngOnInit(): void {
    this.loadOrders();
    this.loadCatalogProducts();
  }

  async loadOrders(): Promise<void> {
    this.isLoading.set(true);
    try {
      const data = await this.crmService.getAllOrders(this.startDate(), this.endDate());
      this.orders.set(data);
    } catch (error) {
      console.error('Error al cargar pedidos:', error);
    } finally {
      this.isLoading.set(false);
    }
  }

  async loadCatalogProducts(): Promise<void> {
    this.isLoadingProducts.set(true);
    try {
      const products = await this.crmService.getAllProducts();
      const mapped: CatalogProductOption[] = (products || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: Number(p.price || 0),
        discount_price: p.discount_price != null ? Number(p.discount_price) : null,
        stock_quantity: p.stock_quantity,
        is_active: p.is_active,
      }));
      this.catalogProducts.set(mapped);

      if (mapped.length > 0 && !this.selectedProductId()) {
        this.onProductSelectionChange(mapped[0].id);
      }
    } catch (error) {
      console.error('Error al cargar catálogo de productos:', error);
    } finally {
      this.isLoadingProducts.set(false);
    }
  }

  // =========================================================================
  // MODAL DE CREACIÓN Y EDICIÓN DE PEDIDOS DESDE ADMINISTRADOR
  // =========================================================================

  openCreateModal(): void {
    this.editingOrderId.set(null);
    this.editingOrderDisplayId.set(null);
    this.resetCreateForm();
    this.isCreateModalOpen.set(true);

    if (this.catalogProducts().length === 0) {
      this.loadCatalogProducts();
    } else {
      this.onProductSelectionChange(this.catalogProducts()[0].id);
    }
  }

  async openEditModal(order: any): Promise<void> {
    if (!order) return;

    const targetId = order.original_id || order.id;
    this.editingOrderId.set(targetId);
    this.editingOrderDisplayId.set(order.id);

    this.newCustomerName.set(order.customer || order.shipping_address?.fullName || '');
    this.newCustomerEmail.set(order.email || '');
    this.newCustomerPhone.set(order.shipping_address?.phone || '');
    this.newBillingRazonSocial.set(order.billing_razon_social || '');
    this.newBillingRucCi.set(order.billing_ruc_ci || '');
    this.newShippingCity.set(order.shipping_address?.city || '');
    this.newShippingSector.set(order.shipping_address?.sector || '');
    this.newShippingAddress.set(order.shipping_address?.address || '');
    this.newOrderStatus.set(order.status || 'pendiente');
    this.newOrderPaidAmount.set(Number(order.paid_amount || 0));
    this.draftItems.set([]);
    this.itemQuantityInput.set(1);

    this.isCreateModalOpen.set(true);
    this.isLoadingEditItems.set(true);

    try {
      const [items] = await Promise.all([
        this.crmService.getOrderDetails(targetId),
        this.catalogProducts().length === 0 ? this.loadCatalogProducts() : Promise.resolve(),
      ]);

      const mappedDraft: DraftOrderItem[] = (items || []).map((item: any) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
      }));
      this.draftItems.set(mappedDraft);

      if (this.catalogProducts().length > 0 && !this.selectedProductId()) {
        this.onProductSelectionChange(this.catalogProducts()[0].id);
      }
    } catch (error: any) {
      console.error('Error al cargar los productos del pedido para editar:', error);
      this.dialogType.set('error');
      this.dialogMessage.set('No se pudieron cargar los productos del pedido para editar.');
    } finally {
      this.isLoadingEditItems.set(false);
    }
  }

  openEditFromDetails(): void {
    const current = this.selectedOrder();
    if (!current) return;
    this.isModalOpen.set(false);
    this.openEditModal(current);
  }

  closeCreateModal(): void {
    this.isCreateModalOpen.set(false);
    this.editingOrderId.set(null);
    this.editingOrderDisplayId.set(null);
    this.isLoadingEditItems.set(false);
  }

  resetCreateForm(): void {
    this.newCustomerName.set('');
    this.newCustomerEmail.set('');
    this.newCustomerPhone.set('');
    this.newBillingRazonSocial.set('');
    this.newBillingRucCi.set('');
    this.newShippingCity.set('Quito');
    this.newShippingSector.set('');
    this.newShippingAddress.set('');
    this.newOrderStatus.set('pendiente');
    this.newOrderPaidAmount.set(0);
    this.draftItems.set([]);
    this.itemQuantityInput.set(1);

    const firstProduct = this.catalogProducts()[0];
    if (firstProduct) {
      this.onProductSelectionChange(firstProduct.id);
    } else {
      this.selectedProductId.set('');
      this.itemUnitPriceInput.set(0);
    }
  }

  getEffectiveProductPrice(product: CatalogProductOption): number {
    if (product.discount_price && product.discount_price > 0 && product.discount_price < product.price) {
      return product.discount_price;
    }
    return product.price;
  }

  onProductSelectionChange(productId: string): void {
    this.selectedProductId.set(productId);
    const product = this.catalogProducts().find((p) => p.id === productId);
    if (product) {
      this.itemUnitPriceInput.set(this.getEffectiveProductPrice(product));
    }
  }

  addProductToDraft(): void {
    const productId = this.selectedProductId();
    const product = this.catalogProducts().find((p) => p.id === productId);
    if (!product) {
      this.dialogType.set('error');
      this.dialogMessage.set('Selecciona un producto del catálogo para agregar.');
      return;
    }

    const quantity = Math.floor(Number(this.itemQuantityInput()));
    const unitPrice = Number(this.itemUnitPriceInput());

    if (isNaN(quantity) || quantity < 1) {
      this.dialogType.set('error');
      this.dialogMessage.set('La cantidad debe ser al menos 1 unidad.');
      return;
    }

    if (isNaN(unitPrice) || unitPrice < 0) {
      this.dialogType.set('error');
      this.dialogMessage.set('Ingresa un precio unitario válido.');
      return;
    }

    this.draftItems.update((items) => {
      const existingIndex = items.findIndex(
        (i) => i.product_id === product.id && Number(i.unit_price) === unitPrice
      );
      if (existingIndex >= 0) {
        return items.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...items,
        {
          product_id: product.id,
          product_name: product.name,
          quantity,
          unit_price: unitPrice,
        },
      ];
    });

    this.itemQuantityInput.set(1);
  }

  updateDraftItemQuantity(index: number, delta: number): void {
    this.draftItems.update((items) =>
      items
        .map((item, idx) => (idx === index ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  }

  updateDraftItemUnitPrice(index: number, newPrice: number): void {
    const parsed = Number(newPrice);
    if (isNaN(parsed) || parsed < 0) return;
    this.draftItems.update((items) =>
      items.map((item, idx) => (idx === index ? { ...item, unit_price: parsed } : item))
    );
  }

  removeDraftItem(index: number): void {
    this.draftItems.update((items) => items.filter((_, idx) => idx !== index));
  }

  setQuickNewOrderAbono(percentage: number): void {
    const total = this.draftOrderTotal();
    const calculated = Math.round(total * percentage * 100) / 100;
    this.newOrderPaidAmount.set(calculated);
    if (percentage === 1 && total > 0 && this.newOrderStatus() === 'pendiente') {
      this.newOrderStatus.set('pagado');
    }
  }

  async submitNewOrder(): Promise<void> {
    const fullName = this.newCustomerName().trim();
    const email = this.newCustomerEmail().trim();
    const items = this.draftItems();

    if (!fullName) {
      this.dialogType.set('error');
      this.dialogMessage.set('Por favor ingresa el nombre completo del cliente.');
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.dialogType.set('error');
      this.dialogMessage.set('Por favor ingresa un correo electrónico válido o déjalo vacío.');
      return;
    }

    if (items.length === 0) {
      this.dialogType.set('error');
      this.dialogMessage.set('Agrega al menos un producto del catálogo al pedido.');
      return;
    }

    const total = this.draftOrderTotal();
    let paidAmount = Number(this.newOrderPaidAmount() || 0);
    if (isNaN(paidAmount) || paidAmount < 0) {
      this.dialogType.set('error');
      this.dialogMessage.set('El monto de abono inicial debe ser mayor o igual a 0.');
      return;
    }
    if (paidAmount > total) {
      paidAmount = total;
      this.newOrderPaidAmount.set(total);
    }

    const payload = {
      fullName,
      email,
      phone: this.newCustomerPhone().trim(),
      city: this.newShippingCity().trim(),
      sector: this.newShippingSector().trim(),
      address: this.newShippingAddress().trim(),
      billingRazonSocial: this.newBillingRazonSocial().trim() || fullName,
      billingRucCi: this.newBillingRucCi().trim() || '9999999999999',
      status: this.newOrderStatus(),
      paidAmount,
      items,
    };

    this.isCreatingOrder.set(true);
    const editId = this.editingOrderId();

    try {
      if (editId) {
        const updatedOrder = await this.crmService.updateAdminOrder(editId, payload);

        this.orders.update((list) =>
          list.map((o) => (o.original_id === editId || o.id === updatedOrder.id ? updatedOrder : o))
        );

        if (this.selectedOrder() && (this.selectedOrder().original_id === editId || this.selectedOrder().id === updatedOrder.id)) {
          this.selectedOrder.set(updatedOrder);
          this.abonoInput.set(Number(updatedOrder.paid_amount || 0));
          this.orderItems.set(
            items.map((i) => ({
              product_id: i.product_id,
              product_name: i.product_name,
              quantity: i.quantity,
              unit_price: i.unit_price,
            }))
          );
        }

        this.closeCreateModal();
        this.dialogType.set('success');
        this.dialogMessage.set(
          `Pedido ${updatedOrder.id} actualizado exitosamente en la base de datos por $${updatedOrder.total_amount.toFixed(2)}.`
        );
      } else {
        const createdOrder = await this.crmService.createAdminOrder(payload);

        // Asegurar que la fecha fin incluya hoy para que el nuevo pedido sea visible de inmediato
        const today = this.getDefaultEndDate();
        if (this.endDate() < today) {
          this.endDate.set(today);
        }

        // Insertamos el pedido recién creado al inicio de la tabla para interacción inmediata
        this.orders.update((list) => [
          createdOrder,
          ...list.filter((o) => o.original_id !== createdOrder.original_id),
        ]);

        this.closeCreateModal();
        this.dialogType.set('success');
        this.dialogMessage.set(
          `Pedido ${createdOrder.id} registrado exitosamente en la base de datos por $${createdOrder.total_amount.toFixed(2)}.`
        );
      }
    } catch (error: any) {
      console.error(editId ? 'Error al actualizar pedido:' : 'Error al crear pedido manual:', error);
      this.dialogType.set('error');
      this.dialogMessage.set(
        `No se pudo guardar el pedido: ${error?.message || 'Verifica los permisos de Supabase (RLS) e intenta nuevamente.'}`
      );
    } finally {
      this.isCreatingOrder.set(false);
    }
  }

  // =========================================================================
  // MODAL DE DETALLES E INTERACCIÓN CON PEDIDOS EXISTENTES
  // =========================================================================

  async openOrderDetails(order: any): Promise<void> {
    this.selectedOrder.set(order);
    this.abonoInput.set(Number(order.paid_amount || 0));
    this.isModalOpen.set(true);
    this.isLoadingDetails.set(true);

    try {
      const targetId = order.original_id || order.id;
      const items = await this.crmService.getOrderDetails(targetId);
      this.orderItems.set(items);
    } catch (error) {
      console.error('Error al cargar items del pedido:', error);
    } finally {
      this.isLoadingDetails.set(false);
    }
  }

  printReceipt(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.print();
    }
  }

  getPendingBalance(order: any): number {
    if (!order) return 0;
    const total = Number(order.total_amount || 0);
    const paid = Number(order.paid_amount || 0);
    return Math.max(0, total - paid);
  }

  setQuickAbono(percentage: number): void {
    const order = this.selectedOrder();
    if (!order) return;
    const total = Number(order.total_amount || 0);
    const calculated = Math.round(total * percentage * 100) / 100;
    this.abonoInput.set(calculated);
  }

  async saveAbono(): Promise<void> {
    const order = this.selectedOrder();
    if (!order) return;

    let amount = Number(this.abonoInput());
    if (isNaN(amount) || amount < 0) {
      this.dialogType.set('error');
      this.dialogMessage.set('Por favor ingresa un monto de abono válido (mayor o igual a 0).');
      return;
    }

    const total = Number(order.total_amount || 0);
    if (amount > total) {
      amount = total;
      this.abonoInput.set(total);
    }

    this.isSavingAbono.set(true);
    try {
      const targetId = order.original_id || order.id;
      let autoStatus: string | undefined = undefined;
      if (amount >= total && order.status === 'pendiente') {
        autoStatus = 'pagado';
      }

      await this.crmService.updateOrderAbono(targetId, amount, autoStatus);

      const updatedStatus = autoStatus || order.status;
      this.selectedOrder.update((o: any) => ({
        ...o,
        paid_amount: amount,
        status: updatedStatus,
      }));

      this.orders.update((list: any[]) =>
        list.map((o) =>
          o.id === order.id || o.original_id === targetId
            ? { ...o, paid_amount: amount, status: updatedStatus }
            : o
        )
      );

      this.dialogType.set('success');
      const pending = Math.max(0, total - amount);
      if (pending === 0) {
        this.dialogMessage.set(`Abono total de $${amount.toFixed(2)} registrado con éxito. Pedido pagado.`);
      } else {
        this.dialogMessage.set(
          `Abono de $${amount.toFixed(2)} registrado exitosamente. Saldo restante: $${pending.toFixed(2)}.`
        );
      }
    } catch (error: any) {
      console.error('Error al guardar el abono:', error);
      this.dialogType.set('error');
      this.dialogMessage.set(`No se pudo registrar el abono: ${error?.message || 'Error desconocido'}`);
    } finally {
      this.isSavingAbono.set(false);
    }
  }

  sendInvoiceEmail(): void {
    const order = this.selectedOrder();
    if (!order || !order.email) {
      this.dialogType.set('error');
      this.dialogMessage.set('El pedido no tiene un correo electrónico registrado.');
      return;
    }

    const items = this.orderItems();
    const itemsText =
      items.length > 0
        ? items.map((i) => `• ${i.quantity}x ${i.product_name} - $${(i.quantity * i.unit_price).toFixed(2)}`).join('\n')
        : `• Total del pedido: $${order.total_amount.toFixed(2)}`;

    const paidAmount = Number(order.paid_amount || 0);
    const totalAmount = Number(order.total_amount || 0);
    const pendingBalance = Math.max(0, totalAmount - paidAmount);

    let paymentSummaryText = `TOTAL DEL PEDIDO: $${totalAmount.toFixed(2)}\n`;
    if (paidAmount > 0) {
      paymentSummaryText += `ABONO REALIZADO: $${paidAmount.toFixed(2)}\n`;
      paymentSummaryText += `SALDO PENDIENTE POR PAGAR: $${pendingBalance.toFixed(2)}\n`;
    } else {
      paymentSummaryText = `TOTAL A PAGAR: $${totalAmount.toFixed(2)}\n`;
    }

    const subject = encodeURIComponent(`Comprobante de Pedido #${order.id} | Estancos D.C.`);
    const body = encodeURIComponent(
      `Estimado/a ${order.billing_razon_social || order.customer},\n\n` +
        `Gracias por tu compra en Estancos Destilería Artesanal Ecuatoriana. A continuación encontrarás el resumen y comprobante de tu pedido:\n\n` +
        `--------------------------------------------------\n` +
        `N° PEDIDO: ${order.id}\n` +
        `FECHA: ${this.formatDate(order.created_at)}\n` +
        `ESTADO: ${(order.status || 'Pendiente').toUpperCase()}\n` +
        `--------------------------------------------------\n\n` +
        `DATOS DE FACTURACIÓN:\n` +
        `Razón Social / Nombre: ${order.billing_razon_social || 'Consumidor Final'}\n` +
        `RUC / C.I.: ${order.billing_ruc_ci || '9999999999999'}\n` +
        `Correo: ${order.email}\n` +
        `Dirección de Envío: ${order.shipping_address?.address || 'N/A'}, ${order.shipping_address?.sector || ''}, ${order.shipping_address?.city || ''}\n\n` +
        `DETALLE DE PRODUCTOS:\n` +
        `${itemsText}\n\n` +
        `RESUMEN DE PAGO:\n` +
        `${paymentSummaryText}\n` +
        `--------------------------------------------------\n` +
        `Puedes guardar o imprimir este comprobante como respaldo de tu compra.\n\n` +
        `Atentamente,\n` +
        `Estancos Destilería Artesanal Ecuatoriana\n` +
        `WhatsApp: +593 99 858 1721\n` +
        `estancos.d.c@outlook.com`
    );

    if (isPlatformBrowser(this.platformId)) {
      window.open(`mailto:${order.email}?subject=${subject}&body=${body}`, '_blank');
    }

    this.dialogType.set('success');
    this.dialogMessage.set(`Se abrió tu gestor de correo para enviar el comprobante a ${order.email}`);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    setTimeout(() => {
      this.selectedOrder.set(null);
      this.orderItems.set([]);
    }, 300);
  }

  async updateStatus(newStatus: string): Promise<void> {
    if (!this.selectedOrder() || this.selectedOrder().status === newStatus) return;

    this.isUpdating.set(true);
    try {
      await this.crmService.updateOrderStatus(this.selectedOrder().original_id, newStatus);

      this.selectedOrder.update((order: any) => ({ ...order, status: newStatus }));
      this.orders.update((list: any[]) =>
        list.map((o) => (o.id === this.selectedOrder().id ? { ...o, status: newStatus } : o))
      );

      this.dialogType.set('success');
      this.dialogMessage.set('Estado actualizado exitosamente');
    } catch (error) {
      console.error('Error', error);
      this.dialogType.set('error');
      this.dialogMessage.set('Hubo un error al actualizar el estado');
    } finally {
      this.isUpdating.set(false);
    }
  }

  formatDate(dateString: string): string {
    const options: Intl.DateTimeFormatOptions = {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    };
    return new Date(dateString).toLocaleDateString('es-ES', options);
  }

  onStartDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.startDate.set(input.value);
    this.loadOrders();
  }

  onEndDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.endDate.set(input.value);
    this.loadOrders();
  }
}
