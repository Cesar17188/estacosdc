import { describe, beforeEach, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Pedidos } from './pedidos';
import { SupabaseService } from '../../services/supabase';

describe('Pedidos', () => {
  let component: Pedidos;
  let fixture: ComponentFixture<Pedidos>;
  let supabaseMock: any;

  const existingOrder = {
    id: 'ORD-12345678',
    original_id: '12345678-uuid',
    created_at: new Date().toISOString(),
    customer: 'Carlos Pérez',
    email: 'carlos@example.com',
    total_amount: 90,
    paid_amount: 45,
    status: 'pendiente',
    shipping_address: {
      fullName: 'Carlos Pérez',
      phone: '0999999999',
      city: 'Quito',
      sector: 'Norte',
      address: 'Av. Amazonas',
    },
    billing_ruc_ci: '1712345678',
    billing_razon_social: 'Carlos Pérez',
  };

  beforeEach(async () => {
    supabaseMock = {
      getAllOrders: vi.fn().mockResolvedValue([existingOrder]),
      getSellableCatalogForOrders: vi.fn().mockResolvedValue([
        { id: 'prod-1', name: 'Ron Legarda', domain: 'spirit', categoryLabel: 'Ron', price: 45, discount_price: null, is_active: true },
        { id: 'prod-2', name: 'Copa Glencairn', domain: 'merchandising', categoryLabel: 'Merch · Cristalería', price: 18, discount_price: null, is_active: true },
      ]),
      getOrderDetails: vi.fn().mockResolvedValue([
        { product_id: 'prod-1', product_name: 'Ron Legarda', quantity: 2, unit_price: 45 },
      ]),
      createAdminOrder: vi.fn().mockResolvedValue({
        ...existingOrder,
        id: 'ORD-NEW00001',
        original_id: 'new00001-uuid',
      }),
      updateAdminOrder: vi.fn().mockResolvedValue({
        ...existingOrder,
        customer: 'Carlos Pérez Actualizado',
        total_amount: 135,
        paid_amount: 135,
        status: 'pagado',
      }),
    };

    await TestBed.configureTestingModule({
      imports: [Pedidos],
      providers: [{ provide: SupabaseService, useValue: supabaseMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(Pedidos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and load catalog products for order entry and editing', () => {
    expect(component).toBeTruthy();
    expect(component.catalogProducts().length).toBe(2);
    expect(component.orders().length).toBe(1);
  });

  it('should add items to draft, compute total, and save new order via SupabaseService', async () => {
    component.openCreateModal();
    component.onProductSelectionChange('prod-1');
    component.itemQuantityInput.set(2);
    component.addProductToDraft();

    expect(component.draftItems().length).toBe(1);
    expect(component.draftOrderTotal()).toBe(90);

    component.newCustomerName.set('Carlos Pérez');
    component.newCustomerEmail.set('carlos@example.com');
    component.newOrderPaidAmount.set(45);

    await component.submitNewOrder();

    expect(supabaseMock.createAdminOrder).toHaveBeenCalledTimes(1);
    expect(component.orders()[0].id).toBe('ORD-NEW00001');
    expect(component.isCreateModalOpen()).toBe(false);
  });

  it('should load existing order into edit modal and persist updates via updateAdminOrder', async () => {
    await component.openEditModal(existingOrder);

    expect(component.isEditMode()).toBe(true);
    expect(component.newCustomerName()).toBe('Carlos Pérez');
    expect(component.draftItems().length).toBe(1);

    component.newCustomerName.set('Carlos Pérez Actualizado');
    component.updateDraftItemQuantity(0, 1); // 2 -> 3 * $45 = $135
    component.setQuickNewOrderAbono(1); // 100% -> $135, status -> pagado

    await component.submitNewOrder();

    expect(supabaseMock.updateAdminOrder).toHaveBeenCalledTimes(1);
    expect(component.orders()[0].customer).toBe('Carlos Pérez Actualizado');
    expect(component.orders()[0].total_amount).toBe(135);
    expect(component.orders()[0].status).toBe('pagado');
    expect(component.isCreateModalOpen()).toBe(false);
  });
});
