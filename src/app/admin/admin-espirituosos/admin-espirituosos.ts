import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SpiritRecord, SupabaseService } from '../../services/supabase';
import { Dialog } from '../../components/dialog/dialog';

@Component({
  selector: 'app-admin-espirituosos',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Dialog],
  templateUrl: './admin-espirituosos.html',
  styleUrl: './admin-espirituosos.scss',
})
export class AdminEspirituosos implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly crmService = inject(SupabaseService);

  spirits = signal<SpiritRecord[]>([]);
  isLoading = signal<boolean>(true);
  activeFilter = signal<'todos' | 'ron' | 'whisky'>('todos');

  readonly filteredSpirits = computed(() => {
    const filter = this.activeFilter();
    const list = this.spirits();
    if (filter === 'todos') return list;
    return list.filter((s) => s.spirit_type === filter);
  });

  readonly ronCount = computed(() => this.spirits().filter((s) => s.spirit_type === 'ron').length);
  readonly whiskyCount = computed(() => this.spirits().filter((s) => s.spirit_type === 'whisky').length);

  // Modal Slide State
  isModalOpen = signal<boolean>(false);
  selectedSpirit = signal<SpiritRecord | null>(null);
  selectedFile = signal<File | null>(null);
  imagePreview = signal<string | null>(null);
  isSaving = signal<boolean>(false);
  isDeleting = signal<boolean>(false);

  // Dialog State
  dialogMessage = signal<string | null>(null);
  dialogType = signal<'success' | 'error'>('success');

  spiritForm = this.fb.group({
    name: ['', Validators.required],
    spirit_type: ['ron' as 'ron' | 'whisky', Validators.required],
    style: [''],
    abv: ['40% Vol.'],
    age: [''],
    volume_ml: [750, [Validators.min(50)]],
    case_bottles: [6, [Validators.min(1)]],
    price: [0, [Validators.required, Validators.min(0)]],
    case_price: [null as number | null],
    has_discount: [false],
    discount_price: [null as number | null],
    stock_quantity: [0, [Validators.required, Validators.min(0)]],
    short_description: [''],
    description: [''],
    nose: [''],
    palate: [''],
    finish: [''],
    is_featured: [false],
    is_active: [true],
    image_url: [''],
  });

  ngOnInit(): void {
    this.loadSpirits();
  }

  closeDialog(): void {
    this.dialogMessage.set(null);
  }

  setFilter(filter: 'todos' | 'ron' | 'whisky'): void {
    this.activeFilter.set(filter);
  }

  async loadSpirits(): Promise<void> {
    this.isLoading.set(true);
    try {
      const data = await this.crmService.getAllSpiritsAdmin();
      this.spirits.set(data);
    } catch (error) {
      console.error('Error cargando espirituosos:', error);
      this.dialogType.set('error');
      this.dialogMessage.set('No se pudieron cargar los espirituosos.');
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

  openEditModal(spirit: SpiritRecord | null): void {
    this.selectedSpirit.set(spirit);
    this.selectedFile.set(null);
    this.imagePreview.set(spirit?.image_url || null);

    if (spirit) {
      const hasDiscount = spirit.discount_price !== null && Number(spirit.discount_price) > 0;
      this.spiritForm.patchValue({
        name: spirit.name,
        spirit_type: spirit.spirit_type,
        style: spirit.style || '',
        abv: spirit.abv || '40% Vol.',
        age: spirit.age || '',
        volume_ml: spirit.volume_ml || 750,
        case_bottles: spirit.case_bottles || 6,
        price: spirit.price,
        case_price: spirit.case_price ?? null,
        has_discount: hasDiscount,
        discount_price: spirit.discount_price ?? null,
        stock_quantity: spirit.stock_quantity,
        short_description: spirit.short_description || '',
        description: spirit.description || '',
        nose: spirit.tasting_notes?.nose || '',
        palate: spirit.tasting_notes?.palate || '',
        finish: spirit.tasting_notes?.finish || '',
        is_featured: Boolean(spirit.is_featured),
        is_active: spirit.is_active,
        image_url: spirit.image_url || '',
      });
    } else {
      this.spiritForm.reset({
        name: '',
        spirit_type: this.activeFilter() === 'whisky' ? 'whisky' : 'ron',
        style: '',
        abv: '40% Vol.',
        age: '',
        volume_ml: 750,
        case_bottles: 6,
        price: 0,
        case_price: null,
        has_discount: false,
        discount_price: null,
        stock_quantity: 0,
        short_description: '',
        description: '',
        nose: '',
        palate: '',
        finish: '',
        is_featured: false,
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
    const control = this.spiritForm.get(field);
    return control ? control.invalid && (control.dirty || control.touched) : false;
  }

  async saveSpirit(): Promise<void> {
    if (this.spiritForm.invalid) {
      this.spiritForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    try {
      const val = this.spiritForm.value;
      let finalImageUrl = val.image_url || '';

      if (this.selectedFile()) {
        finalImageUrl = await this.crmService.uploadProductImage(this.selectedFile()!);
      }

      const payload: Partial<SpiritRecord> = {
        name: val.name || '',
        spirit_type: (val.spirit_type as 'ron' | 'whisky') || 'ron',
        style: val.style || '',
        abv: val.abv || '40% Vol.',
        age: val.age || '',
        volume_ml: Number(val.volume_ml || 750),
        case_bottles: Number(val.case_bottles || 6),
        price: Number(val.price || 0),
        case_price: val.case_price != null && val.case_price !== ('' as any) ? Number(val.case_price) : null,
        discount_price: val.has_discount && val.discount_price ? Number(val.discount_price) : null,
        stock_quantity: Number(val.stock_quantity || 0),
        short_description: val.short_description || '',
        description: val.description || '',
        tasting_notes: {
          nose: val.nose || '',
          palate: val.palate || '',
          finish: val.finish || '',
        },
        is_featured: Boolean(val.is_featured),
        is_active: Boolean(val.is_active),
        image_url: finalImageUrl,
      };

      const editing = this.selectedSpirit();
      if (editing) {
        const updated = await this.crmService.updateSpiritAdmin(editing.id, payload);
        this.spirits.update((list) => list.map((s) => (s.id === editing.id ? updated : s)));
        this.dialogType.set('success');
        this.dialogMessage.set(`Espirituoso "${updated.name}" actualizado correctamente.`);
      } else {
        const created = await this.crmService.createSpiritAdmin(payload);
        this.spirits.update((list) => [created, ...list]);
        this.dialogType.set('success');
        this.dialogMessage.set(`Espirituoso "${created.name}" registrado correctamente en la tabla spirits.`);
      }

      this.closeModal();
    } catch (error: any) {
      console.error('Error guardando espirituoso:', error);
      this.dialogType.set('error');
      this.dialogMessage.set(
        `No se pudo guardar el espirituoso: ${error?.message || 'Asegúrate de haber ejecutado la migración SQL en Supabase.'}`
      );
    } finally {
      this.isSaving.set(false);
    }
  }

  async deleteSelectedSpirit(): Promise<void> {
    const current = this.selectedSpirit();
    if (!current) return;

    this.isDeleting.set(true);
    try {
      await this.crmService.deleteSpiritAdmin(current.id);
      this.spirits.update((list) => list.filter((s) => s.id !== current.id));
      this.closeModal();
      this.dialogType.set('success');
      this.dialogMessage.set(`Espirituoso "${current.name}" eliminado.`);
    } catch (error: any) {
      console.error('Error eliminando espirituoso:', error);
      this.dialogType.set('error');
      this.dialogMessage.set(`No se pudo eliminar: ${error?.message || 'Error desconocido'}`);
    } finally {
      this.isDeleting.set(false);
    }
  }
}
