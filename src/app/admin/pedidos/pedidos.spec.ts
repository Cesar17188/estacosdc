import { describe, beforeEach, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Pedidos } from './pedidos';
import { SupabaseService } from '../../services/supabase';

describe('Pedidos', () => {
  let component: Pedidos;
  let fixture: ComponentFixture<Pedidos>;
  let supabaseMock: any;

  beforeEach(async () => {
    supabaseMock = {
      getAllOrders: vi.fn().mockResolvedValue([]),
      getAllProducts: vi.fn().mockResolvedValue([
        { id: 'prod-1', name: 'Ron Legarda', price: 45, discount_price: null, is_active: true },
        { id: 'prod-2', name: 'Whisky Real Audiencia', price: 65, discount_price: 60, is_active: true },
      ]),
      getOrderDetails: vi.fn().mockResolvedValue([]),
      createAdminOrder: vi.fn().mockResolvedValue({
        id: 'ORD-12345678',
        original_id: '12345678-uuid',
        created_at: new Date().toISOString(),
        customer: 'Carlos Pérez',
        email: 'carlos@example.com',
        total_amount: 90,
        paid_amount: 45,
        status: 'pendiente',
        shipping_address: { fullName: 'Carlos Pérez', phone: '0999999999', city: 'Quito', sector: 'Norte', address: 'Av. Amazonas' },
        billing_ruc_ci: '1712345678',
        billing_razon_social: 'Carlos Pérez',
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

  it('should create and load catalog products for manual order entry', () => {
    expect(component).toBeTruthy();
    expect(component.catalogProducts().length).toBe(2);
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
    expect(component.orders().length).toBe(1);
    expect(component.orders()[0].id).toBe('ORD-12345678');
    expect(component.isCreateModalOpen()).toBe(false);
  });
});
