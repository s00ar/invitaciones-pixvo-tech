alter table public.exclusive_events drop constraint if exists exclusive_events_design_check;
alter table public.exclusive_events add constraint exclusive_events_design_check check(design in ('azul','isa'));
