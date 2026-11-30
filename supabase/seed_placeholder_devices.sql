-- PLACEHOLDER catalogue for testing the shop. NOT real stock or real prices.
-- Run AFTER migrations 001-004 and AFTER a seller account exists
-- (sign up in the app as a seller, e.g. the Silver account).
-- Attaches every device to the first seller found. Delete these rows before launch:
--   delete from public.products where description like '[PLACEHOLDER]%';

do $$
declare
  s uuid;
begin
  select id into s from public.sellers order by created_at limit 1;
  if s is null then
    raise exception 'No seller found. Sign up a seller account in the app first.';
  end if;

  insert into public.products
    (seller_id, name, description, price, category, stock_qty, brand, model, storage, condition_grade, warranty_days)
  values
    (s, 'Samsung Galaxy A15',        '[PLACEHOLDER] Sealed, full box.',             135.00, 'phones',   5, 'Samsung', 'Galaxy A15', '128GB', 'new',       30),
    (s, 'Samsung Galaxy A35 5G',     '[PLACEHOLDER] Sealed, full box.',             260.00, 'phones',   3, 'Samsung', 'Galaxy A35', '128GB', 'new',       30),
    (s, 'Tecno Spark 20',            '[PLACEHOLDER] Sealed, full box.',             110.00, 'phones',   6, 'Tecno',   'Spark 20',   '128GB', 'new',       30),
    (s, 'Xiaomi Redmi 13C',          '[PLACEHOLDER] Sealed, full box.',             120.00, 'phones',   4, 'Xiaomi',  'Redmi 13C',  '128GB', 'new',       30),
    (s, 'iPhone 11',                 '[PLACEHOLDER] Refurbished, battery health checked.', 230.00, 'phones', 2, 'Apple', 'iPhone 11', '64GB',  'good',      30),
    (s, 'iPhone 12',                 '[PLACEHOLDER] Refurbished, battery health checked.', 330.00, 'phones', 2, 'Apple', 'iPhone 12', '128GB', 'excellent', 30),
    (s, 'Dell Latitude 7480',        '[PLACEHOLDER] Refurbished business laptop.',  285.00, 'laptops',  2, 'Dell',    'Latitude 7480', '256GB SSD / 8GB RAM', 'good', 30),
    (s, 'Hisense 43" Smart TV',      '[PLACEHOLDER] Sealed, full box.',             245.00, 'tvs',      2, 'Hisense', '43A6',       '43 inch', 'new',     30),
    (s, 'JBL Go 3 Speaker',          '[PLACEHOLDER] Sealed, full box.',              38.00, 'audio',    8, 'JBL',     'Go 3',       null,    'new',       30),
    (s, 'Philips Rechargeable Shaver','[PLACEHOLDER] Sealed, full box.',             32.00, 'grooming', 6, 'Philips', 'Series 3000', null,    'new',       30);
end $$;
