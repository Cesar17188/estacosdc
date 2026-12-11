import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MerchandisingRecord, SupabaseService } from '../../services/supabase';
import { Dialog } from '../../components/dialog/dialog';

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Dialog],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.scss',
})
export class Catalogo implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly crmService = inject(SupabaseService);

  products = signal<MerchandisingRecord[]>([]);
  isLoading = signal<boolean>(true);
  activeSubcategory = signal<string>('todos');

  readonly subcategories = [
    { value: 'accesorios', label: 'Accesorios' },
    { value: 'cristaleria', label: 'Cristalería' },
    { value: 'indumentaria', label: 'Indumentaria' },
    { value: 'regalos', label: 'Sets & Regalos' },
    { value: 'maridaje', label: 'Maridaje' },
  ];

  readonly filteredProducts = computed(() => {
    const filter = this.activeSubcategory();
    const list = this.products();
    if (filter === 'todos') return list;
    return list.filter((p) => (p.subcategory || 'accesorios').toLowerCase() === filter);
  });

  // Modal State
  isModalOpen = signal<boolean>(false);
  selectedProduct = signal<MerchandisingRecord | null>(null);

  // Estados para la Imagen
  selectedFile = signal<File | null>(null);
  imagePreview = signal<string | null>(null);
  isSaving = signal<boolean>(false);
  isDeleting = signal<boolean>(false);

  // Dialog State
  dialogMessage = signal<string | null>(null);
  dialogType = signal<'success' | 'error'>('success');

  productForm = this.fb.group({
    name: ['', Validators.required],
    subcategory: ['accesorios', Validators.required],
    sku: [''],
    price: [0, [Validators.required, Validators.min(0)]],
    has_discount: [false],
    discount_price: [null as number | null],
    stock_quantity: [0, [Validators.required, Validators.min(0)]],
    short_description: [''],
    description: [''],
    is_active: [true],
    image_url: [''],
  });

  ngOnInit(): void {
    this.loadProducts();
  }

  closeDialog(): void {
    this.dialogMessage.set(null);
  }

  setSubcategory(sub: string): void {
    this.activeSubcategory.set(sub);
  }

  async loadProducts(): Promise<void> {
    this.isLoading.set(true);
    try {
      const data = await this.crmService.getAllMerchandisingAdmin();
      this.products.set(data);
    } catch (error) {
      console.error('Error cargando merchandising:', error);
      this.dialogType.set('error');
      this.dialogMessage.set('No se pudo cargar el inventario de merchandising.');
    } finally {
      this.isLoading.set(false);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.selectedFile.set(file);
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        this.imagePreview.set((e.target?.result as string) || null);
      };
      reader.readAsDataURL(file);
    }
  }

  openEditModal(product: MerchandisingRecord | null): void {
    this.selectedProduct.set(product);
    this.selectedFile.set(null);
    this.imagePreview.set(product?.image_url || null);

    if (product) {
      const hasDiscount = product.discount_price !== null && Number(product.discount_price) > 0;
      this.productForm.patchValue({
        name: product.name,
        subcategory: product.subcategory || 'accesorios',
        sku: product.sku || '',
        price: product.price,
        has_discount: hasDiscount,
        discount_price: product.discount_price ?? null,
        stock_quantity: product.stock_quantity,
        short_description: product.short_description || '',
        description: product.description || '',
        is_active: product.is_active,
        image_url: product.image_url || '',
      });
    } else {
      this.productForm.reset({
        name: '',
        subcategory: this.activeSubcategory() === 'todos' ? 'accesorios' : this.activeSubcategory(),
        sku: '',
        price: 0,
        has_discount: false,
        discount_price: null,
        stock_quantity: 0,
        short_description: '',
        description: '',
        is_active: true,
        image_url: '',
      });
    }

    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  isInvalid(field: string): boolean {
    const control = this.productForm.get(field);
    return control ? control.invalid && (control.dirty || control.touched) : false;
  }

  async saveProduct(): Promise<void> {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    try {
      const val = this.productForm.value;
      let finalImageUrl = val.image_url || '';

      if (this.selectedFile()) {
        finalImageUrl = await this.crmService.uploadProductImage(this.selectedFile()!);
      }

      const payload: Partial<MerchandisingRecord> = {
        name: val.name || '',
        subcategory: val.subcategory || 'accesorios',
        sku: val.sku || '',
        price: Number(val.price || 0),
        discount_price: val.has_discount && val.discount_price ? Number(val.discount_price) : null,
        stock_quantity: Number(val.stock_quantity || 0),
        short_description: val.short_description || '',
        description: val.description || '',
        is_active: Boolean(val.is_active),
        image_url: finalImageUrl,
      };

      const editing = this.selectedProduct();
      if (editing) {
        const updated = await this.crmService.updateMerchandisingAdmin(editing.id, payload);
        this.products.update((list) => list.map((p) => (p.id === editing.id ? updated : p)));
        this.dialogType.set('success');
        this.dialogMessage.set(`Producto de merchandising "${updated.name}" actualizado correctamente.`);
      } else {
        const created = await this.crmService.createMerchandisingAdmin(payload);
        this.products.update((list) => [created, ...list]);
        this.dialogType.set('success');
        this.dialogMessage.set(`Producto "${created.name}" registrado correctamente en la tabla merchandising.`);
      }

      this.closeModal();
    } catch (error: any) {
      console.error('Error guardando merchandising:', error);
      this.dialogType.set('error');
      this.dialogMessage.set(
        `Error guardando el producto: ${error?.message || 'Asegúrate de haber ejecutado la migración SQL en Supabase.'}`
      );
    } finally {
      this.isSaving.set(false);
    }
  }

  async deleteSelectedProduct(): Promise<void> {
    const current = this.selectedProduct();
    if (!current) return;

    this.isDeleting.set(true);
    try {
      await this.crmService.deleteMerchandisingAdmin(current.id);
      this.products.update((list) => list.filter((p) => p.id !== current.id));
      this.closeModal();
      this.dialogType.set('success');
      this.dialogMessage.set(`Producto "${current.name}" eliminado.`);
    } catch (error: any) {
      console.error('Error eliminando producto:', error);
      this.dialogType.set('error');
      this.dialogMessage.set(`No se pudo eliminar: ${error?.message || 'Error desconocido'}`);
    } finally {
      this.isDeleting.set(false);
    }
  }

  getSubcategoryLabel(sub: string): string {
    const found = this.subcategories.find((s) => s.value === (sub || '').toLowerCase());
    return found ? found.label : sub || 'Accesorios';
  }
}
