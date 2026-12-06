-- SiMasjid · Hak akses Data API
-- Proyek Supabase baru tidak lagi otomatis memberi akses tabel di schema public ke peran API.
-- Tanpa ini, aplikasi mendapat "permission denied" walau login berhasil.
-- Keamanan data tetap dijaga oleh Row Level Security di setiap tabel.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
