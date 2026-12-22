import {routedListingImage, fallbackListingImage, IMAGE_WORKER} from './listingImageRouting.js';
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const recoveryRoute = window.location.pathname.replace(/\/$/, '') === '/reset-password' || new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery';
export const supabase = url && anonKey ? createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
}) : null;
// Public reads must never inherit a stale or signed-in account session.
export const publicSupabase = url && anonKey ? createClient(url, anonKey, {
  // No second Auth client: public requests use only the configured public key.
  accessToken: async () => null
}) : null;
export function logPublicError(operation, error) {
  console.error(`[MERK public] ${operation}`, {code: error?.code, message: error?.message, details: error?.details, hint: error?.hint});
}
export const backendConfigured = Boolean(supabase);

export async function signUp({ email, password, displayName }) {
  if (!supabase) throw new Error('MERK backend is not configured yet.');
  return supabase.auth.signUp({ email, password, options: { data: { display_name: displayName }, emailRedirectTo: `${window.location.origin}/auth/callback` } });
}
export async function signIn({ email, password }) {
  if (!supabase) throw new Error('MERK backend is not configured yet.');
  return supabase.auth.signInWithPassword({ email, password });
}
export async function signOut() {
  if (!supabase) return;
  return supabase.auth.signOut();
}
export async function createListing(input) {
  if (!supabase) throw new Error('MERK backend is not configured yet.');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Sign in before posting an advertisement.');
  const { data, error } = await supabase.from('listings').insert({ ...input, seller_id: user.id, status: 'pending_review', currency: 'GHS' }).select().single();
  if (error) throw error;
  return data;
}
export async function browseListings({ search = '', categoryId = null, region = null, city = null, limit = 40 } = {}) {
  if (!supabase) return { data: [], error: new Error('MERK backend is not configured yet.') };
  let request = publicSupabase.from('listings').select('*, categories(name), listing_images(storage_path,sort_order), profiles:profiles!listings_seller_id_fkey(display_name,region,city)').eq('status','active').order('created_at',{ascending:false}).limit(limit);
  if (categoryId) request = request.eq('category_id', categoryId);
  if (region) request = request.eq('region', region);
  if (city) request = request.eq('city', city);
  if (search.trim()) request = request.textSearch('title', search.trim(), { type: 'websearch', config: 'english' });
  return request;
}

const imageOrigin = import.meta.env.VITE_MERK_IMAGE_ORIGIN || IMAGE_WORKER;
export function listingPhotoUrl(path) {
  const direct = supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl;
  return routedListingImage(path, direct, imageOrigin);
}
export function listingPhotoFallback(event) {
  fallbackListingImage(event, url, imageOrigin);
}
