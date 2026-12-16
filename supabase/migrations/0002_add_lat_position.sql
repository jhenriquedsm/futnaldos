-- ============================================================================
-- FUTNALDOS — Add LAT (Lateral) to player_position enum
-- Execute no SQL Editor do seu projeto Supabase após 0001_initial_schema.sql
-- ============================================================================

alter type public.player_position add value if not exists 'LAT';
