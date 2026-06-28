/**
 * @file client.js
 * @description Inicialización del cliente de Supabase para Templo de Hierro.
 */

const SUPABASE_URL = 'https://upoxqxqdbakutspfrgyy.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable__9_3w55PlZJBebGkPEIQMg_0ihkZdVV';

// Creamos la instancia del cliente utilizando la librería global expuesta por el CDN
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
