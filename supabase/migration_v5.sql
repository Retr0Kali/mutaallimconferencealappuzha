-- Run ONCE in Supabase SQL Editor: allows walk-in registrations without a phone number.
-- (Unique constraint still blocks duplicate phone numbers; empty phones are allowed many times.)
alter table participants alter column mobile drop not null;
alter table participants alter column whatsapp drop not null;
