import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SupabaseService, TastingRecord } from '../../services/supabase';
import { Dialog } from '../../components/dialog/dialog';

@Component({
  selector: 'app-admin-catas',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Dialog],
  templateUrl: './admin-catas.html',
  styleUrl: './admin-catas.scss',
})
export class AdminCatas implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly crmService = inject(SupabaseService);

  tastings = signal<TastingRecord[]>([]);
  isLoading = signal<boolean>(true);
  activeFilter = signal<'todas' | 'en_destileria' | 'fuera_destileria'>('todas');

  readonly filteredTastings = computed(() => {
    const filter = this.activeFilter();
    const list = this.tastings();
    if (filter === 'todas') return list;
    return list.filter((t) => t.location_type === filter);
  });

  readonly inHouseCount = computed(
    () => this.tastings().filter((t) => t.location_type === 'en_destileria').length
  );
  readonly offSiteCount = computed(
    () => this.tastings().filter((t) => t.location_type === 'fuera_destileria').length
  );

  // Modal Slide State
  isModalOpen = signal<boolean>(false);
  selectedTasting = signal<TastingRecord | null>(null);
  selectedFile = signal<File | null>(null);
  imagePreview = signal<string | null>(null);
  isSaving = signal<boolean>(false);
  isDeleting = signal<boolean>(false);

  // Dialog State
  dialogMessage = signal<string | null>(null);
  dialogType = signal<'success' | 'error'>('success');

  tastingForm = this.fb.group({
    name: ['', Validators.required],
    location_type: ['en_destileria' as 'en_destileria' | 'fuera_destileria', Validators.required],
    price: [0, [Validators.required, Validators.min(0)]],
    has_discount: [false],
    discount_price: [null as number | null],
    duration: ['2 horas', Validators.required],
    min_attendees: [1, [Validators.required, Validators.min(1)]],
    max_attendees: [15, [Validators.required, Validators.min(1)]],
    pairing_description: [''],
    includes_text: [''],
    short_description: [''],
    description: [''],
    is_active: [true],
    image_url: [''],
  });

  ngOnInit(): void {
    this.loadTastings();
  }

  closeDialog(): void {
    this.dialogMessage.set(null);
  }

  setFilter(filter: 'todas' | 'en_destileria' | 'fuera_destileria'): void {
    this.activeFilter.set(filter);
  }

  async loadTastings(): Promise<void> {
    this.isLoading.set(true);
    try {
      const data = await this.crmService.getAllTastingsAdmin();
      this.tastings.set(data);
    } catch (error) {
      console.error('Error cargando catas:', error);
      this.dialogType.set('error');
      this.dialogMessage.set('No se pudieron cargar las catas y experiencias.');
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

  openEditModal(tasting: TastingRecord | null): void {
    this.selectedTasting.set(tasting);
    this.selectedFile.set(null);
    this.imagePreview.set(tasting?.image_url || null);

    if (tasting) {
      const hasDiscount = tasting.discount_price !== null && Number(tasting.discount_price) > 0;
      const includesText = Array.isArray(tasting.includes) ? tasting.includes.join('\n') : '';
      this.tastingForm.patchValue({
        name: tasting.name,
        location_type: tasting.location_type || 'en_destileria',
        price: tasting.price,
        has_discount: hasDiscount,
        discount_price: tasting.discount_price ?? null,
        duration: tasting.duration || '2 horas',
        min_attendees: tasting.min_attendees || 1,
        max_attendees: tasting.max_attendees || 15,
        pairing_description: tasting.pairing_description || '',
        includes_text: includesText,
        short_description: tasting.short_description || '',
        description: tasting.description || '',
        is_active: tasting.is_active,
        image_url: tasting.image_url || '',
      });
    } else {
      const defaultLocation =
        this.activeFilter() === 'fuera_destileria' ? 'fuera_destileria' : 'en_destileria';
      this.tastingForm.reset({
        name: '',
        location_type: defaultLocation,
        price: 0,
        has_discount: false,
        discount_price: null,
        duration: '2 horas',
        min_attendees: defaultLocation === 'fuera_destileria' ? 6 : 1,
        max_attendees: defaultLocation === 'fuera_destileria' ? 40 : 15,
        pairing_description: '',
        includes_text: '',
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
    const control = this.tastingForm.get(field);
    return control ? control.invalid && (control.dirty || control.touched) : false;
  }

  async saveTasting(): Promise<void> {
    if (this.tastingForm.invalid) {
      this.tastingForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    try {
      const val = this.tastingForm.value;
      let finalImageUrl = val.image_url || '';

      if (this.selectedFile()) {
        finalImageUrl = await this.crmService.uploadProductImage(this.selectedFile()!);
      }

      const includesList = (val.includes_text || '')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      const payload: Partial<TastingRecord> = {
        name: val.name || '',
        location_type: (val.location_type as 'en_destileria' | 'fuera_destileria') || 'en_destileria',
        price: Number(val.price || 0),
        discount_price: val.has_discount && val.discount_price ? Number(val.discount_price) : null,
        duration: val.duration || '2 horas',
        min_attendees: Number(val.min_attendees || 1),
        max_attendees: Number(val.max_attendees || 15),
        pairing_description: val.pairing_description || '',
        includes: includesList,
        short_description: val.short_description || '',
        description: val.description || '',
        is_active: Boolean(val.is_active),
        image_url: finalImageUrl,
      };

      const editing = this.selectedTasting();
      if (editing) {
        const updated = await this.crmService.updateTastingAdmin(editing.id, payload);
        this.tastings.update((list) => list.map((t) => (t.id === editing.id ? updated : t)));
        this.dialogType.set('success');
        this.dialogMessage.set(`Cata "${updated.name}" actualizada correctamente.`);
      } else {
        const created = await this.crmService.createTastingAdmin(payload);
        this.tastings.update((list) => [created, ...list]);
        this.dialogType.set('success');
        this.dialogMessage.set(`Cata "${created.name}" registrada correctamente en la tabla tastings.`);
      }

      this.closeModal();
    } catch (error: any) {
      console.error('Error guardando cata:', error);
      this.dialogType.set('error');
      this.dialogMessage.set(
        `No se pudo guardar la cata: ${error?.message || 'Asegúrate de haber ejecutado la migración SQL en Supabase.'}`
      );
    } finally {
      this.isSaving.set(false);
    }
  }

  async deleteSelectedTasting(): Promise<void> {
    const current = this.selectedTasting();
    if (!current) return;

    this.isDeleting.set(true);
    try {
      await this.crmService.deleteTastingAdmin(current.id);
      this.tastings.update((list) => list.filter((t) => t.id !== current.id));
      this.closeModal();
      this.dialogType.set('success');
      this.dialogMessage.set(`Cata "${current.name}" eliminada.`);
    } catch (error: any) {
      console.error('Error eliminando cata:', error);
      this.dialogType.set('error');
      this.dialogMessage.set(`No se pudo eliminar: ${error?.message || 'Error desconocido'}`);
    } finally {
      this.isDeleting.set(false);
    }
  }
}
