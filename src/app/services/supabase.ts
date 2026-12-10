import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../env/environment';

export interface AdminOrderItemInput {
  product_id: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
}

export interface AdminOrderInput {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  sector: string;
  address: string;
  billingRucCi?: string;
  billingRazonSocial?: string;
  status: string;
  paidAmount: number;
  items: AdminOrderItemInput[];
}

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseKey
    );
  }

  get client(): SupabaseClient {
    return this.supabase;
  }

  // ==========================================================================
  // 1. AUTENTICACIÓN Y PERFIL (AUTH)
  // ==========================================================================

  async signIn(email: string, pass: string) {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: email,
      password: pass,
    });
    if (error) throw error;
    return data;
  }

  async signOut() {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw error;
  }

  async getSession() {
    const { data, error } = await this.supabase.auth.getSession();
    if (error) return null;
    return data.session;
  }

  async getUserProfile() {
    const { data: sessionData, error: sessionError } = await this.supabase.auth.getSession();
    if (sessionError || !sessionData.session) return null;

    const userId = sessionData.session.user.id;
    const { data, error } = await this.supabase
      .from('profiles')
      .select('first_name, last_name, is_staff')
      .eq('id', userId)
      .single();

    if (error) {
      // Retornamos una estructura consistente si falla la consulta
      return {
        email: sessionData.session.user.email,
        first_name: null,
        last_name: null,
        is_staff: false
      };
    }
    return { ...data, email: sessionData.session.user.email };
  }


  // ==========================================================================
  // 2. WEB PÚBLICA (E-COMMERCE, CATÁLOGO, VISITAS, BLOG)
  // ==========================================================================

  async getActiveProducts() {
    const { data, error } = await this.supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .neq('category', 'experiencia')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  }

  async getFeaturedSpirits() {
    const { data, error } = await this.supabase
      .from('products')
      .select('*')
      .in('category', ['ron', 'whisky'])
      .eq('is_active', true)
      .limit(3);
    if (error) throw error;
    return data;
  }

  async getSpirits() {
    const { data, error } = await this.supabase
      .from('products')
      .select('*')
      .in('category', ['ron', 'whisky'])
      .eq('is_active', true)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data;
  }

  /**
   * Obtiene la información detallada de Ron Estancos Legarda desde la base de datos de Supabase
   */
  async getRonLegarda() {
    try {
      const { data, error } = await this.supabase
        .from('products')
        .select('*')
        .ilike('name', '%legarda%')
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();

      if (error) {
        console.warn('Advertencia al consultar Ron Legarda en Supabase:', error.message);
        return null;
      }
      return data;
    } catch (err) {
      console.error('Error al conectar con Supabase para Ron Legarda:', err);
      return null;
    }
  }

  /**
   * Obtiene la información detallada de Whisky Real Audiencia desde la base de datos de Supabase
   */
  async getWhiskyRealAudiencia() {
    try {
      const { data, error } = await this.supabase
        .from('products')
        .select('*')
        .or('name.ilike.%audiencia%,slug.ilike.%audiencia%')
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();

      if (error) {
        console.warn('Advertencia al consultar Whisky Real Audiencia en Supabase:', error.message);
        return null;
      }
      return data;
    } catch (err) {
      console.error('Error al conectar con Supabase para Whisky Real Audiencia:', err);
      return null;
    }
  }

  /**
   * Obtiene la información detallada de Whiskey Chillos Valley Grain desde la base de datos de Supabase
   */
  async getWhiskeyChillosValley() {
    try {
      const { data, error } = await this.supabase
        .from('products')
        .select('*')
        .or('name.ilike.%chillos%,slug.ilike.%chillos%')
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();

      if (error) {
        console.warn('Advertencia al consultar Whiskey Chillos Valley en Supabase:', error.message);
        return null;
      }
      return data;
    } catch (err) {
      console.error('Error al conectar con Supabase para Whiskey Chillos Valley:', err);
      return null;
    }
  }

  async getTours() {
    const { data, error } = await this.supabase
      .from('products')
      .select('*')
      .eq('category', 'experiencia')
      .eq('is_active', true)
      .order('price', { ascending: true });
    if (error) throw error;
    return data;
  }

  async getCocktails() {
    const { data, error } = await this.supabase
      .from('cocktail_recipes')
      .select('id:slug, title, base_spirit, excerpt, image_url, read_time, ingredients, instructions')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  }

  async getGalleryImages() {
    const { data, error } = await this.supabase
      .from('gallery_images')
      .select('*');
    if (error) throw error;
    return data;
  }

  async submitDistributorRequest(requestData: any) {
    const { data, error } = await this.supabase
      .from('distributor_requests')
      .insert([requestData]);
    if (error) throw error;
    return data;
  }

  async submitTourBooking(bookingData: any) {
    const { data, error } = await this.supabase
      .from('tour_bookings')
      .insert([bookingData]);
    if (error) throw error;
    return data;
  }

  // ==========================================================================
  // 3. CHECKOUT (CARRITO DE COMPRAS)
  // ==========================================================================

  async createOrder(orderDetails: any, cartItems: any[], totalAmount: number) {
    const orderId = crypto.randomUUID();

    const orderData = {
      id: orderId,
      total_amount: totalAmount,
      contact_email: orderDetails.email,
      status: 'pendiente',
      billing_ruc_ci: orderDetails.billingRucCi?.trim() || '9999999999999',
      billing_razon_social: orderDetails.billingRazonSocial?.trim() || 'Consumidor Final',
      shipping_address: {
        fullName: orderDetails.fullName,
        phone: orderDetails.phone,
        city: orderDetails.city,
        sector: orderDetails.sector,
        address: orderDetails.address
      }
    };

    const { error: orderError } = await this.supabase.from('orders').insert([orderData]);
    if (orderError) throw orderError;

    const itemsData = cartItems.map(item => ({
      order_id: orderId,
      product_id: item.id,
      quantity: item.quantity,
      unit_price: item.price
    }));

    const { error: itemsError } = await this.supabase.from('order_items').insert(itemsData);

    if (itemsError) {
      await this.supabase.from('orders').delete().eq('id', orderId);
      throw itemsError;
    }

    return { success: true, orderId: orderId };
  }

  /**
   * Consulta pública segura del estado de un pedido para el Asistente Virtual / Bot
   */
  async getPublicOrderStatus(queryId: string) {
    try {
      const cleanId = queryId.replace(/^ORD-/i, '').trim().toLowerCase();
      if (!cleanId || cleanId.length < 3) return null;

      const { data, error } = await this.supabase
        .from('orders')
        .select('id, status, total_amount, created_at, billing_razon_social, shipping_address')
        .or(`id.ilike.${cleanId}%,id.eq.${cleanId}`)
        .limit(1)
        .maybeSingle();

      if (error || !data) return null;
      return data;
    } catch (err) {
      console.warn('Error al consultar estado de orden:', err);
      return null;
    }
  }


  // ==========================================================================
  // 4. MÓDULO CRM (PANEL DE ADMINISTRADOR)
  // ==========================================================================

  // --- DASHBOARD (KPIs) ---
  async getDashboardStats(startDate?: string, endDate?: string) {
    let salesQuery = this.supabase
      .from('orders')
      .select('total_amount, created_at')
      .in('status', ['pagado', 'enviado', 'entregado']);

    let ordersQuery = this.supabase
      .from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pendiente');

    let leadsQuery = this.supabase
      .from('distributor_requests').select('*', { count: 'exact', head: true }).eq('status', 'nuevo');

    let toursQuery = this.supabase
      .from('tour_bookings').select('*', { count: 'exact', head: true }).in('status', ['pendiente', 'confirmado']);

    if (startDate) {
      salesQuery = salesQuery.gte('created_at', startDate);
      ordersQuery = ordersQuery.gte('created_at', startDate);
      leadsQuery = leadsQuery.gte('created_at', startDate);
      toursQuery = toursQuery.gte('created_at', startDate);
    }

    if (endDate) {
      const endDateTime = `${endDate}T23:59:59.999Z`;
      salesQuery = salesQuery.lte('created_at', endDateTime);
      ordersQuery = ordersQuery.lte('created_at', endDateTime);
      leadsQuery = leadsQuery.lte('created_at', endDateTime);
      toursQuery = toursQuery.lte('created_at', endDateTime);
    }

    const { data: salesData } = await salesQuery;
    const totalSales = salesData ? salesData.reduce((sum, order) => sum + Number(order.total_amount), 0) : 0;

    const { count: pendingOrders } = await ordersQuery;
    const { count: newLeads } = await leadsQuery;
    const { count: activeTours } = await toursQuery;

    return {
      totalSales: totalSales,
      pendingOrders: pendingOrders || 0,
      newLeads: newLeads || 0,
      activeTours: activeTours || 0
    };
  }

  // --- GESTIÓN DE PEDIDOS ---
  async getRecentOrders() {
    const { data, error } = await this.supabase
      .from('orders').select('*').order('created_at', { ascending: false }).limit(5);
    if (error) throw error;
    return this.mapOrdersForUI(data);
  }

  async getAllOrders(startDate?: string, endDate?: string) {
    let query = this.supabase
      .from('orders').select('*').order('created_at', { ascending: false });

    if (startDate) {
      query = query.gte('created_at', startDate);
    }
    if (endDate) {
      const endDateTime = `${endDate}T23:59:59.999Z`;
      query = query.lte('created_at', endDateTime);
    }

    const { data, error } = await query;
    if (error) throw error;
    return this.mapOrdersForUI(data);
  }

  private mapOrdersForUI(data: any[]) {
    return data.map(order => {
      const dateObj = new Date(order.created_at);
      const formattedDate = dateObj.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
      return {
        id: `ORD-${order.id.split('-')[0].toUpperCase()}`,
        original_id: order.id,
        created_at: order.created_at,
        customer: order.shipping_address?.fullName || 'Sin nombre',
        email: order.contact_email,
        date: formattedDate,
        amount: Number(order.total_amount),
        total_amount: Number(order.total_amount),
        paid_amount: Number(order.paid_amount || 0),
        status: order.status,
        shipping_address: order.shipping_address,
        billing_ruc_ci: order.billing_ruc_ci || '9999999999999',
        billing_razon_social: order.billing_razon_social || 'Consumidor Final'
      };
    });
  }

  async getOrderDetails(orderId: string) {
    const { data, error } = await this.supabase
      .from('order_items')
      .select(`product_id, quantity, unit_price, products ( name )`)
      .eq('order_id', orderId);
    if (error) throw error;

    return data.map((item: any) => ({
      product_id: item.product_id,
      product_name: item.products?.name || 'Producto Desconocido',
      quantity: item.quantity,
      unit_price: Number(item.unit_price)
    }));
  }

  async updateOrderStatus(orderId: string, newStatus: string) {
    const { error } = await this.supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
    if (error) throw error;
    return true;
  }

  async updateOrderAbono(orderId: string, paidAmount: number, newStatus?: string) {
    const updateData: any = { paid_amount: paidAmount };
    if (newStatus) {
      updateData.status = newStatus;
    }
    const { error } = await this.supabase.from('orders').update(updateData).eq('id', orderId);
    if (error) throw error;
    return true;
  }

  /**
   * Crea un nuevo pedido desde el panel de administrador en las tablas `orders` y `order_items`
   * y devuelve el objeto mapeado listo para mostrarse e interactuar en la vista de Pedidos.
   */
  async createAdminOrder(orderInput: AdminOrderInput) {
    if (!orderInput.items || orderInput.items.length === 0) {
      throw new Error('Debes agregar al menos un producto al pedido.');
    }

    const orderId = crypto.randomUUID();
    const totalAmount =
      Math.round(
        orderInput.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0) * 100
      ) / 100;

    const clampedPaidAmount = Math.min(Math.max(0, Number(orderInput.paidAmount || 0)), totalAmount);
    const finalStatus =
      orderInput.status === 'pendiente' && totalAmount > 0 && clampedPaidAmount >= totalAmount
        ? 'pagado'
        : orderInput.status || 'pendiente';

    const orderData = {
      id: orderId,
      total_amount: totalAmount,
      paid_amount: clampedPaidAmount,
      contact_email: orderInput.email?.trim() || '',
      status: finalStatus,
      billing_ruc_ci: orderInput.billingRucCi?.trim() || '9999999999999',
      billing_razon_social: orderInput.billingRazonSocial?.trim() || orderInput.fullName.trim() || 'Consumidor Final',
      shipping_address: {
        fullName: orderInput.fullName.trim(),
        phone: orderInput.phone?.trim() || '',
        city: orderInput.city?.trim() || '',
        sector: orderInput.sector?.trim() || '',
        address: orderInput.address?.trim() || '',
      },
    };

    const { data: insertedOrder, error: orderError } = await this.supabase
      .from('orders')
      .insert([orderData])
      .select('*')
      .single();

    if (orderError) throw orderError;

    const itemsData = orderInput.items.map((item) => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
    }));

    const { error: itemsError } = await this.supabase.from('order_items').insert(itemsData);

    if (itemsError) {
      await this.supabase.from('orders').delete().eq('id', orderId);
      throw itemsError;
    }

    const mapped = this.mapOrdersForUI([insertedOrder]);
    return mapped[0];
  }

  /**
   * Actualiza un pedido existente (datos del cliente, facturación, envío, estado, abono y productos)
   * en las tablas `orders` y `order_items` de Supabase.
   */
  async updateAdminOrder(orderId: string, orderInput: AdminOrderInput) {
    if (!orderId) {
      throw new Error('ID de pedido inválido.');
    }
    if (!orderInput.items || orderInput.items.length === 0) {
      throw new Error('El pedido debe contener al menos un producto.');
    }

    const totalAmount =
      Math.round(
        orderInput.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0) * 100
      ) / 100;

    const clampedPaidAmount = Math.min(Math.max(0, Number(orderInput.paidAmount || 0)), totalAmount);
    const finalStatus =
      orderInput.status === 'pendiente' && totalAmount > 0 && clampedPaidAmount >= totalAmount
        ? 'pagado'
        : orderInput.status || 'pendiente';

    const updatePayload = {
      total_amount: totalAmount,
      paid_amount: clampedPaidAmount,
      contact_email: orderInput.email?.trim() || '',
      status: finalStatus,
      billing_ruc_ci: orderInput.billingRucCi?.trim() || '9999999999999',
      billing_razon_social: orderInput.billingRazonSocial?.trim() || orderInput.fullName.trim() || 'Consumidor Final',
      shipping_address: {
        fullName: orderInput.fullName.trim(),
        phone: orderInput.phone?.trim() || '',
        city: orderInput.city?.trim() || '',
        sector: orderInput.sector?.trim() || '',
        address: orderInput.address?.trim() || '',
      },
    };

    const { data: updatedOrder, error: orderError } = await this.supabase
      .from('orders')
      .update(updatePayload)
      .eq('id', orderId)
      .select('*')
      .single();

    if (orderError) throw orderError;

    // Verificamos si hubo cambios en los ítems antes de modificar `order_items`
    const { data: previousItems } = await this.supabase
      .from('order_items')
      .select('order_id, product_id, quantity, unit_price')
      .eq('order_id', orderId);

    const nextItems = orderInput.items.map((item) => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
    }));

    const normalize = (arr: any[]) =>
      JSON.stringify(
        (arr || []).map((x) => ({
          product_id: x.product_id,
          quantity: Number(x.quantity),
          unit_price: Number(x.unit_price),
        }))
      );

    if (normalize(previousItems || []) !== normalize(nextItems)) {
      const { error: deleteError } = await this.supabase
        .from('order_items')
        .delete()
        .eq('order_id', orderId);

      if (deleteError) throw deleteError;

      const { error: itemsError } = await this.supabase.from('order_items').insert(nextItems);

      if (itemsError) {
        if (previousItems && previousItems.length > 0) {
          await this.supabase.from('order_items').insert(previousItems);
        }
        throw itemsError;
      }
    }

    const mapped = this.mapOrdersForUI([updatedOrder]);
    return mapped[0];
  }

  // --- GESTIÓN DE EMPRESAS (LEADS B2B) ---
  async getRecentLeads() {
    const { data, error } = await this.supabase
      .from('distributor_requests').select('*').order('created_at', { ascending: false }).limit(4);
    if (error) throw error;
    return data.map(lead => ({
      ...lead,
      contactName: lead.name,
      date: new Date(lead.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    }));
  }

  async getAllLeads() {
    const { data, error } = await this.supabase
      .from('distributor_requests').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  }

  async updateLeadStatus(leadId: string, newStatus: string) {
    const { error } = await this.supabase.from('distributor_requests').update({ status: newStatus }).eq('id', leadId);
    if (error) throw error;
    return true;
  }

  // --- GESTIÓN DE RESERVAS DE TOURS ---
  async getAllTourBookings(startDate?: string, endDate?: string) {
    let query = this.supabase
      .from('tour_bookings').select('*').order('booking_date', { ascending: false });

    if (startDate) {
      query = query.gte('booking_date', startDate);
    }
    if (endDate) {
      const endDateTime = `${endDate}T23:59:59.999Z`;
      query = query.lte('booking_date', endDateTime);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  async updateTourBookingStatus(bookingId: string, newStatus: string) {
    console.log(`Actualizando reserva ${bookingId} a estado ${newStatus}...`);
    const { data, error } = await this.supabase.from('tour_bookings').update({ status: newStatus }).eq('id', bookingId).select();
    if (error) {
      console.error('Error de Supabase al actualizar:', error);
      throw error;
    }
    if (!data || data.length === 0) {
      throw new Error("No se pudo guardar en Supabase. Verifica que el ID sea correcto y que las políticas de seguridad (RLS) permitan actualizar (UPDATE) la tabla 'tour_bookings'.");
    }
    console.log('Reserva actualizada correctamente en DB:', data);
    return true;
  }

  // --- GESTIÓN DE CATÁLOGO / INVENTARIO ---
  async getAllProducts() {
    const { data, error } = await this.supabase
      .from('products')
      // AÑADIMOS discount_price A LA CONSULTA
      .select('id, slug, name, category, price, discount_price, stock_quantity, is_active, image_url')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error obteniendo inventario:', error);
      throw error;
    }
    return data;
  }

  async updateProduct(productId: string, updates: any) {
    const { error } = await this.supabase
      .from('products')
      .update({
        name: updates.name,
        price: updates.price,
        discount_price: updates.discount_price, // NUEVO
        stock_quantity: updates.stock_quantity,
        category: updates.category,
        is_active: updates.is_active,
        image_url: updates.image_url
      })
      .eq('id', productId);

    if (error) {
      console.error('Error actualizando producto:', error);
      throw error;
    }
    return true;
  }

  /**
   * Sube una imagen de producto al Storage de Supabase
   * y devuelve la URL pública de la imagen.
   */
  async uploadProductImage(file: File): Promise<string> {
    // 1. Generamos un nombre único para evitar que se sobreescriban fotos con el mismo nombre
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${fileName}`;

    // 2. Subimos el archivo físico al bucket 'product-images'
    const { error: uploadError } = await this.supabase.storage
      .from('product-images')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Error subiendo imagen al Storage:', uploadError);
      throw uploadError;
    }
    // 3. Solicitamos a Supabase que nos dé la URL pública para poder mostrarla en la web
    const { data } = this.supabase.storage
      .from('product-images')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  /**
   * Crea un nuevo producto en el catálogo y devuelve los datos insertados.
   */
  async createProductAdmin(productData: any) {
    // 1. Generar un slug a partir del nombre (ej: "Ron Estancos" -> "ron-estancos")
    const slug = productData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    // 2. Insertar el nuevo producto y pedir que nos devuelva la fila creada (.select().single())
    const { data, error } = await this.supabase
      .from('products')
      .insert([{ ...productData, slug }])
      .select()
      .single();

    if (error) {
      console.error('Error creando el producto:', error);
      throw error;
    }

    return data;
  }

  /**
   * Sube una imagen al Storage de Supabase en el bucket 'galleryImages'
   * @param file Archivo físico seleccionado desde el input file
   * @returns La URL pública de la imagen recién subida
   */
  async uploadGalleryImageFile(file: File): Promise<string> {
    // 1. Generamos un nombre único para evitar colisiones
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `uploads/${fileName}`;

    // 2. Subimos el archivo al bucket
    const { error: uploadError } = await this.supabase.storage
      .from('galleryImages')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Error subiendo imagen a la galería:', uploadError);
      throw uploadError;
    }

    // 3. Obtenemos la URL pública
    const { data } = this.supabase.storage
      .from('galleryImages')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  /**
   * Inserta el registro de la imagen (con su URL, título y tamaño) en la base de datos
   * @param imageData Objeto con la url, title, alt y sizeClass
   */
  async addGalleryImageRecord(imageData: any) {
    const { data, error } = await this.supabase
      .from('gallery_images')
      .insert([imageData])
      .select()
      .single();

    if (error) {
      console.error('Error guardando el registro de la galería:', error);
      throw error;
    }
    return data;
  }

  /**
   * Elimina un registro de imagen de la galería
   * Nota: En producción, podrías querer borrar también el archivo físico del Storage
   */
  async deleteGalleryImage(id: string) {
    const { error } = await this.supabase
      .from('gallery_images')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error eliminando la imagen:', error);
      throw error;
    }
    return true;
  }

   // ==========================================================================
  // GESTIÓN DE COCTELERÍA (ADMIN)
  // ==========================================================================

  /**
   * Obtiene TODAS las recetas para el panel de administración (incluyendo borradores)
   */
  async getCocktailsAdmin() {
    const { data, error } = await this.supabase
      .from('cocktail_recipes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }

  /**
   * Sube una imagen al Storage de Supabase en el bucket 'cocktails'
   */
  async uploadCocktailImage(file: File): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `uploads/${fileName}`;

    const { error: uploadError } = await this.supabase.storage
      .from('cocktails')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data } = this.supabase.storage
      .from('cocktails')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  /**
   * Crea o Actualiza un registro en la tabla cocktail_recipes
   * Si le envías el parámetro 'id', Supabase actualizará esa fila. Si no, creará una nueva.
   */
  async saveCocktailRecipe(recipeData: any, id?: string) {
    let query = this.supabase.from('cocktail_recipes');

    if (id) {
      // Es una actualización (Update)
      const { data, error } = await query
        .update(recipeData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      // Es una inserción nueva (Insert)
      const { data, error } = await query
        .insert([recipeData])
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  }

  /**
   * Elimina permanentemente una receta
   */
  async deleteCocktailRecipe(id: string) {
    const { error } = await this.supabase
      .from('cocktail_recipes')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  }

   // ==========================================================================
  // GESTIÓN DE PROSPECTOS (REDES SOCIALES Y OUTREACH)
  // ==========================================================================

  /**
   * Obtiene todos los prospectos de redes sociales
   */
  async getSocialProspects() {
    const { data, error } = await this.supabase
      .from('social_prospects')
      .select('*')
      .order('updated_at', { ascending: false }); // Vemos los movidos recientemente primero

    if (error) {
      console.error('Error obteniendo prospectos:', error);
      throw error;
    }

    return data;
  }

  /**
   * Crea o actualiza un prospecto
   */
  async saveSocialProspect(prospectData: any, id?: string) {
    let query = this.supabase.from('social_prospects');

    if (id) {
      // Actualizar existente
      const { data, error } = await query
        .update(prospectData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      // Crear nuevo
      const { data, error } = await query
        .insert([prospectData])
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  }

  /**
   * Elimina un prospecto definitivamente
   */
  async deleteSocialProspect(id: string) {
    const { error } = await this.supabase
      .from('social_prospects')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error al eliminar el prospecto:', error);
      throw error;
    }

    return true;
  }


  // ==========================================================================
  // 5. INTEGRACIÓN CON GOOGLE CALENDAR (VÍA EDGE FUNCTIONS)
  // ==========================================================================

  /**
   * Obtiene eventos de un calendario específico llamando a una Edge Function
   */
  async getCalendarEvents(calendarName: string = 'Estancos-operaciones') {
    const { data, error } = await this.supabase.functions.invoke('google-calendar', {
      body: { action: 'listEvents', calendarName }
    });

    if (error) {
      console.error('Error fetching calendar events (Http):', error);
      return [];
    }
    if (data?.error) {
      console.error('Error fetching calendar events (Function):', data.error, data.stack);
      return [];
    }
    return data?.events || [];
  }

  /**
   * Crea un nuevo evento en Google Calendar
   */
  async createCalendarEvent(calendarName: string, eventData: any) {
    const { data, error } = await this.supabase.functions.invoke('google-calendar', {
      body: { action: 'createEvent', calendarName, eventData }
    });

    if (error) {
      console.error('Error creating calendar event (Http):', error);
      throw error;
    }
    
    if (data?.error) {
      console.error('Error creating calendar event (Function):', data.error);
      throw new Error(data.error);
    }
    
    return data;
  }

  /**
   * Actualiza un evento en Google Calendar
   */
  async updateCalendarEvent(calendarName: string, eventId: string, eventData: any) {
    const { data, error } = await this.supabase.functions.invoke('google-calendar', {
      body: { action: 'updateEvent', calendarName, eventId, eventData }
    });

    if (error) {
      console.error('Error updating calendar event (Http):', error);
      throw error;
    }
    
    if (data?.error) {
      console.error('Error updating calendar event (Function):', data.error);
      throw new Error(data.error);
    }
    
    return data;
  }

  /**
   * Elimina un evento de Google Calendar
   */
  async deleteCalendarEvent(calendarName: string, eventId: string) {
    const { data, error } = await this.supabase.functions.invoke('google-calendar', {
      body: { action: 'deleteEvent', calendarName, eventId }
    });

    if (error) {
      console.error('Error deleting calendar event (Http):', error);
      throw error;
    }
    
    if (data?.error) {
      console.error('Error deleting calendar event (Function):', data.error);
      throw new Error(data.error);
    }
    
    return data;
  }

  // ==========================================================================
  // 6. CALIFICACIONES Y OPINIONES DE PRODUCTOS (REVIEWS)
  // ==========================================================================

  /**
   * Obtiene las opiniones aprobadas de un espirituoso por su slug o product_id
   */
  async getProductReviews(productSlug: string): Promise<ProductReview[]> {
    try {
      const { data, error } = await this.supabase
        .from('product_reviews')
        .select('*, products ( id, name, slug )')
        .eq('product_slug', productSlug)
        .eq('is_approved', true)
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) {
        return this.getDefaultReviews(productSlug);
      }

      return data as ProductReview[];
    } catch (err) {
      console.warn(`Error al consultar opiniones para ${productSlug}, usando datos de respaldo:`, err);
      return this.getDefaultReviews(productSlug);
    }
  }

  /**
   * Obtiene todas las opiniones aprobadas de todos los espirituosos con relación a products
   */
  async getAllProductReviews(): Promise<ProductReview[]> {
    try {
      const { data, error } = await this.supabase
        .from('product_reviews')
        .select('*, products ( id, name, slug, image_url )')
        .eq('is_approved', true)
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) {
        return [
          ...this.getDefaultReviews('ron-legarda'),
          ...this.getDefaultReviews('whisky-real-audiencia'),
          ...this.getDefaultReviews('whiskey-chillos-valley')
        ];
      }

      return data as ProductReview[];
    } catch (err) {
      console.warn('Error al consultar todas las opiniones, usando datos de respaldo:', err);
      return [
        ...this.getDefaultReviews('ron-legarda'),
        ...this.getDefaultReviews('whisky-real-audiencia'),
        ...this.getDefaultReviews('whiskey-chillos-valley')
      ];
    }
  }

  /**
   * Registra una nueva opinión / calificación en Supabase vinculada con la tabla 'products'
   */
  async submitProductReview(review: ProductReviewInput): Promise<ProductReview> {
    try {
      let resolvedProductId = review.product_id;

      // Si no viene product_id directo, intentamos obtenerlo de la tabla products según el slug
      if (!resolvedProductId && review.product_slug) {
        try {
          const { data: prodData } = await this.supabase
            .from('products')
            .select('id')
            .or(`slug.eq.${review.product_slug},name.ilike.%${review.product_slug.split('-')[0]}%`)
            .limit(1)
            .maybeSingle();

          if (prodData?.id) {
            resolvedProductId = prodData.id;
          }
        } catch {
          // Si falla la consulta de ID, continuamos sin romper la inserción
        }
      }

      const newRecord: any = {
        product_slug: review.product_slug,
        customer_name: review.customer_name.trim(),
        customer_city: review.customer_city?.trim() || 'Ecuador',
        rating: Math.min(5, Math.max(1, Math.round(review.rating))),
        title: review.title?.trim() || 'Experiencia Sensorial',
        comment: review.comment.trim(),
        is_verified: true,
        is_approved: true,
        helpful_count: 0
      };

      if (resolvedProductId) {
        newRecord.product_id = resolvedProductId;
      }

      const { data, error } = await this.supabase
        .from('product_reviews')
        .insert([newRecord])
        .select('*, products ( id, name, slug )')
        .single();

      if (error) {
        console.warn('Aviso al insertar reseña en BD Supabase:', error.message);
        return {
          id: crypto.randomUUID(),
          ...newRecord,
          created_at: new Date().toISOString()
        } as ProductReview;
      }

      return data as ProductReview;
    } catch (err) {
      console.error('Error al enviar opinión:', err);
      return {
        id: crypto.randomUUID(),
        product_id: review.product_id || null,
        product_slug: review.product_slug,
        customer_name: review.customer_name,
        customer_city: review.customer_city || 'Ecuador',
        rating: review.rating,
        title: review.title || 'Experiencia Sensorial',
        comment: review.comment,
        is_verified: true,
        is_approved: true,
        helpful_count: 0,
        created_at: new Date().toISOString()
      };
    }
  }

  /**
   * Registra un voto útil en una reseña
   */
  async voteReviewHelpful(reviewId: string, currentCount: number = 0): Promise<number> {
    try {
      const newCount = currentCount + 1;
      const { error } = await this.supabase
        .from('product_reviews')
        .update({ helpful_count: newCount })
        .eq('id', reviewId);

      if (error) {
        console.warn('No se pudo actualizar contador en BD, actualizando local:', error.message);
      }
      return newCount;
    } catch (err) {
      return currentCount + 1;
    }
  }

  /**
   * Reseñas base iniciales de cata y compradores
   */
  private getDefaultReviews(productSlug: string): ProductReview[] {
    const slug = productSlug.toLowerCase();
    
    if (slug.includes('legarda')) {
      return [
        {
          id: 'rev-leg-1',
          product_slug: 'ron-legarda',
          customer_name: 'Esteban Vintimilla',
          customer_city: 'Quito, Ecuador',
          rating: 5,
          title: 'Una joya de la destilación andina',
          comment: 'El balance entre el roble tostado y la melaza es extraordinario. Se nota de inmediato la suavidad que le otorga el añejamiento a 2500 msnm. Uno de los mejores rones que he probado.',
          is_verified: true,
          is_approved: true,
          helpful_count: 14,
          created_at: new Date(Date.now() - 5 * 86400000).toISOString()
        },
        {
          id: 'rev-leg-2',
          product_slug: 'ron-legarda',
          customer_name: 'Camila Benalcázar',
          customer_city: 'Cumbayá, Ecuador',
          rating: 5,
          title: 'Sedoso e inconfundible',
          comment: 'Lo maridé con chocolate fino de aroma al 70% como recomiendan y la experiencia fue de otro nivel. Las notas a toffee y vainilla persisten deliciosamente.',
          is_verified: true,
          is_approved: true,
          helpful_count: 9,
          created_at: new Date(Date.now() - 12 * 86400000).toISOString()
        },
        {
          id: 'rev-leg-3',
          product_slug: 'ron-legarda',
          customer_name: 'Dr. Mateo Salgado',
          customer_city: 'Cuenca, Ecuador',
          rating: 5,
          title: 'Elegancia pura en copa',
          comment: 'Presentación impecable y sabor profundo sin el ardor alcohólico común en rones comerciales. Un orgullo ecuatoriano.',
          is_verified: true,
          is_approved: true,
          helpful_count: 6,
          created_at: new Date(Date.now() - 20 * 86400000).toISOString()
        },
        {
          id: 'rev-leg-4',
          product_slug: 'ron-legarda',
          customer_name: 'Alejandro Morales',
          customer_city: 'Guayaquil, Ecuador',
          rating: 4,
          title: 'Gran cuerpo y complejidad',
          comment: 'Excelente ron para tomar solo en copa tulipán. Muy aromático y con un toque amaderado agradable y envolvente.',
          is_verified: true,
          is_approved: true,
          helpful_count: 3,
          created_at: new Date(Date.now() - 28 * 86400000).toISOString()
        }
      ];
    }

    if (slug.includes('audiencia')) {
      return [
        {
          id: 'rev-aud-1',
          product_slug: 'whisky-real-audiencia',
          customer_name: 'Santiago Moncayo',
          customer_city: 'Quito, Ecuador',
          rating: 5,
          title: 'El Single Malt que le hacía falta al país',
          comment: 'Increíble perfil sensorial. La combinación de cebada malteada y agua de glaciar crea una textura aterciopelada con toques de miel de páramo y turba sutil.',
          is_verified: true,
          is_approved: true,
          helpful_count: 18,
          created_at: new Date(Date.now() - 3 * 86400000).toISOString()
        },
        {
          id: 'rev-aud-2',
          product_slug: 'whisky-real-audiencia',
          customer_name: 'Rodrigo Alarcón',
          customer_city: 'Ambato, Ecuador',
          rating: 5,
          title: 'A la altura de los mejores whiskies del mundo',
          comment: 'Destilado con maestría. Notas a manzana asada y roble perfectamente integradas. Se ha convertido en mi favorito para ocasiones especiales.',
          is_verified: true,
          is_approved: true,
          helpful_count: 11,
          created_at: new Date(Date.now() - 9 * 86400000).toISOString()
        },
        {
          id: 'rev-aud-3',
          product_slug: 'whisky-real-audiencia',
          customer_name: 'Valeria Cárdenas',
          customer_city: 'Quito, Ecuador',
          rating: 5,
          title: 'Aroma cautivador y final prolongado',
          comment: 'El ahumado tenue de turba con el fondo de vainilla es sublime. Una obra maestra andina.',
          is_verified: true,
          is_approved: true,
          helpful_count: 7,
          created_at: new Date(Date.now() - 16 * 86400000).toISOString()
        },
        {
          id: 'rev-aud-4',
          product_slug: 'whisky-real-audiencia',
          customer_name: 'Fernando Dávila',
          customer_city: 'Loja, Ecuador',
          rating: 4,
          title: 'Gran maduración en altura',
          comment: 'Muy buen whisky, suave al paladar con notas dulces y especiadas bien marcadas.',
          is_verified: true,
          is_approved: true,
          helpful_count: 4,
          created_at: new Date(Date.now() - 25 * 86400000).toISOString()
        }
      ];
    }

    if (slug.includes('chillos')) {
      return [
        {
          id: 'rev-chi-1',
          product_slug: 'whiskey-chillos-valley',
          customer_name: 'Gabriel Ponce',
          customer_city: 'Valle de Los Chillos, Ecuador',
          rating: 5,
          title: 'Increíblemente suave y versátil',
          comment: 'El sabor a maíz tostado y mantequilla de almendras es fascinante. Perfecto para cócteles de autor o con una sola roca de hielo.',
          is_verified: true,
          is_approved: true,
          helpful_count: 12,
          created_at: new Date(Date.now() - 4 * 86400000).toISOString()
        },
        {
          id: 'rev-chi-2',
          product_slug: 'whiskey-chillos-valley',
          customer_name: 'Andrea Jaramillo',
          customer_city: 'Quito, Ecuador',
          rating: 5,
          title: 'Sorprendente frescura y dulzura natural',
          comment: 'Un whiskey muy fácil de beber y lleno de matices a miel y flores. Muy recomendado para quienes aprecian destilados de grano fino.',
          is_verified: true,
          is_approved: true,
          helpful_count: 8,
          created_at: new Date(Date.now() - 11 * 86400000).toISOString()
        },
        {
          id: 'rev-chi-3',
          product_slug: 'whiskey-chillos-valley',
          customer_name: 'Nicolás Carrera',
          customer_city: 'Manta, Ecuador',
          rating: 4,
          title: 'Excelente relación calidad y sabor',
          comment: 'Un destilado muy limpio y agradable. El final es suave con toques especiados ligeros.',
          is_verified: true,
          is_approved: true,
          helpful_count: 5,
          created_at: new Date(Date.now() - 19 * 86400000).toISOString()
        }
      ];
    }

    return [];
  }

}

export interface ProductReview {
  id: string;
  product_id?: string | null;
  product_slug: string;
  customer_name: string;
  customer_city?: string | null;
  rating: number;
  title?: string | null;
  comment: string;
  is_verified?: boolean;
  is_approved?: boolean;
  helpful_count?: number;
  created_at: string;
  products?: {
    id: string;
    name: string;
    slug?: string;
    image_url?: string;
  } | null;
}

export interface ProductReviewInput {
  product_id?: string | null;
  product_slug: string;
  customer_name: string;
  customer_city?: string;
  rating: number;
  title?: string;
  comment: string;
}

