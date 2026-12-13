// Configuration publique du site.
// La clé "anon" Supabase est conçue pour être publique : la sécurité repose sur
// les règles RLS décrites dans docs/SUPABASE.md et supabase/schema.sql.
export const SUPABASE_URL = 'https://pbyghuwvqagkirkwcpda.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBieWdodXd2cWFna2lya3djcGRhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDk0NzYxNDQsImV4cCI6MjA2NTA1MjE0NH0.hfwb9xzsh4m3I1Qkf_SGY8VeTNEZDWliIzl4w8Frmfg';

export const REQUEST_TIMEOUT_MS = 8000;
export const REVIEW_COOLDOWN_MS = 60_000; // un avis par minute et par navigateur
export const LIMITS = { nom: 60, avis: 500, avisMin: 10 };
