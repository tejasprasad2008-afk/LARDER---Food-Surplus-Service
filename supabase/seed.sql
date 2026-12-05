-- seed.sql
-- Realistic Hyderabad demo data (8 businesses across Gachibowli, Madhapur, HITEC City, Banjara Hills).
-- All FSSAI numbers below are clearly marked DEMO placeholders (999900000000xx).

INSERT INTO auth.users (id, email) VALUES
  ('11111111-1111-1111-1111-111111111101', 'demo-bakes@example.com'),
  ('11111111-1111-1111-1111-111111111102', 'demo-cafe@example.com'),
  ('11111111-1111-1111-1111-111111111103', 'demo-crust@example.com'),
  ('11111111-1111-1111-1111-111111111104', 'demo-tiffin@example.com'),
  ('11111111-1111-1111-1111-111111111105', 'demo-pastry@example.com'),
  ('11111111-1111-1111-1111-111111111106', 'demo-kitchen@example.com'),
  ('11111111-1111-1111-1111-111111111107', 'demo-deli@example.com'),
  ('11111111-1111-1111-1111-111111111108', 'demo-roast@example.com'),
  ('22222222-2222-2222-2222-222222222201', 'demo-customer@example.com')
ON CONFLICT (id) DO NOTHING;

INSERT INTO profiles (id, role, display_name, consent_accepted_at) VALUES
  ('11111111-1111-1111-1111-111111111101', 'business', 'Deccan Oven Owner', now()),
  ('11111111-1111-1111-1111-111111111102', 'business', 'Chai & Crumb Owner', now()),
  ('11111111-1111-1111-1111-111111111103', 'business', 'Gachibowli Crust Owner', now()),
  ('11111111-1111-1111-1111-111111111104', 'business', 'Madhapur Tiffin House', now()),
  ('11111111-1111-1111-1111-111111111105', 'business', 'Banjara Patisserie', now()),
  ('11111111-1111-1111-1111-111111111106', 'business', 'Cyber Towers Kitchen', now()),
  ('11111111-1111-1111-1111-111111111107', 'business', 'Jubilee Deli & Bakes', now()),
  ('11111111-1111-1111-1111-111111111108', 'business', 'KBR Park Roastery', now()),
  ('22222222-2222-2222-2222-222222222201', 'customer', 'Aarav (Demo Customer)', now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO businesses (id, owner_id, name, address, lat, lng, phone, fssai_number, verified, cancel_cutoff_minutes) VALUES
  ('aaaa1111-1111-1111-1111-111111111101', '11111111-1111-1111-1111-111111111101', 'Deccan Oven Bakery (Demo)', 'DLF Cyber City Rd, Gachibowli, Hyderabad', 17.4483, 78.3489, '+919849000001', '99990000000001', true, 30),
  ('aaaa1111-1111-1111-1111-111111111102', '11111111-1111-1111-1111-111111111102', 'Chai & Crumb Cafe (Demo)', 'Ayyappa Society Main Rd, Madhapur, Hyderabad', 17.4486, 78.3908, '+919849000002', '99990000000002', true, 30),
  ('aaaa1111-1111-1111-1111-111111111103', '11111111-1111-1111-1111-111111111103', 'Gachibowli Crust & Loaf (Demo)', 'Telecom Nagar, Gachibowli, Hyderabad', 17.4401, 78.3596, '+919849000003', '99990000000003', true, 20),
  ('aaaa1111-1111-1111-1111-111111111104', '11111111-1111-1111-1111-111111111104', 'Madhapur Millet Kitchen (Demo)', '100 Feet Rd, Madhapur, Hyderabad', 17.4435, 78.3872, '+919849000004', '99990000000004', true, 30),
  ('aaaa1111-1111-1111-1111-111111111105', '11111111-1111-1111-1111-111111111105', 'Banjara Hills Patisserie (Demo)', 'Road No. 12, Banjara Hills, Hyderabad', 17.4156, 78.4347, '+919849000005', '99990000000005', true, 45),
  ('aaaa1111-1111-1111-1111-111111111106', '11111111-1111-1111-1111-111111111106', 'HITEC Bowl & Wrap (Demo)', 'Mindspace Rd, HITEC City, Hyderabad', 17.4432, 78.3772, '+919849000006', '99990000000006', true, 30),
  ('aaaa1111-1111-1111-1111-111111111107', '11111111-1111-1111-1111-111111111107', 'HITEC Craft Deli (Demo)', 'Inorbit Mall Rd, HITEC City, Hyderabad', 17.4359, 78.3826, '+919849000007', '99990000000007', true, 30),
  ('aaaa1111-1111-1111-1111-111111111108', '11111111-1111-1111-1111-111111111108', 'Banjara Roast & Bake (Demo)', 'Road No. 3, Banjara Hills, Hyderabad', 17.4239, 78.4480, '+919849000008', '99990000000008', true, 30)
ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
  id, business_id, title, description, category, diet_type, allergens,
  original_price, start_price, floor_price, quantity_total, quantity_left,
  made_at, best_before, drop_start, pickup_start, pickup_end, status
) VALUES
  (
    'bbbb1111-1111-1111-1111-111111111101',
    'aaaa1111-1111-1111-1111-111111111101',
    'Multigrain Sourdough Loaf',
    'Baked this morning. Great for toast or sandwiches.',
    'bread', 'veg', ARRAY['gluten'],
    220, 140, 80, 6, 4,
    now() - interval '4 hours', now() + interval '10 hours',
    now() - interval '30 minutes', now(), now() + interval '4 hours', 'live'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111102',
    'aaaa1111-1111-1111-1111-111111111102',
    'Butter Croissant Box (2 pcs)',
    'Flaky French-style croissants from the afternoon batch.',
    'pastry', 'egg', ARRAY['gluten', 'dairy', 'egg'],
    260, 160, 95, 5, 3,
    now() - interval '3 hours', now() + interval '8 hours',
    now() - interval '20 minutes', now(), now() + interval '3 hours', 'live'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111103',
    'aaaa1111-1111-1111-1111-111111111103',
    'Garlic Herb Focaccia',
    'Olive oil focaccia tray slices.',
    'bread', 'veg', ARRAY['gluten'],
    180, 110, 65, 8, 5,
    now() - interval '2 hours', now() + interval '9 hours',
    now(), now(), now() + interval '3 hours 30 minutes', 'live'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111104',
    'aaaa1111-1111-1111-1111-111111111104',
    'Millet Khichdi & Curd Bowl',
    'Warm evening batch packed in food-grade boxes.',
    'meal', 'veg', ARRAY['dairy'],
    200, 120, 75, 10, 6,
    now() - interval '1 hour', now() + interval '5 hours',
    now(), now(), now() + interval '2 hours 30 minutes', 'live'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111105',
    'aaaa1111-1111-1111-1111-111111111105',
    'Belgian Chocolate Truffle Slice',
    'Rich chocolate sponge slice.',
    'cake', 'egg', ARRAY['gluten', 'dairy', 'egg'],
    240, 150, 90, 4, 2,
    now() - interval '5 hours', now() + interval '12 hours',
    now() - interval '15 minutes', now(), now() + interval '4 hours', 'live'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111106',
    'aaaa1111-1111-1111-1111-111111111106',
    'Grilled Chicken Pesto Sandwich',
    'Freshly grilled on multigrain panini.',
    'sandwich', 'non-veg', ARRAY['gluten', 'dairy', 'nuts'],
    250, 155, 95, 5, 3,
    now() - interval '2 hours', now() + interval '4 hours',
    now(), now(), now() + interval '2 hours', 'live'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111107',
    'aaaa1111-1111-1111-1111-111111111107',
    'Paneer Tikka Focaccia Sandwich',
    'Spiced paneer with mint mayo.',
    'sandwich', 'veg', ARRAY['gluten', 'dairy'],
    210, 130, 80, 6, 4,
    now() - interval '2 hours', now() + interval '5 hours',
    now(), now(), now() + interval '3 hours', 'live'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111108',
    'aaaa1111-1111-1111-1111-111111111108',
    'Cinnamon Roll Pack (2 pcs)',
    'Glazed cinnamon swirls from afternoon bake.',
    'pastry', 'veg', ARRAY['gluten', 'dairy'],
    220, 135, 85, 6, 4,
    now() - interval '3 hours', now() + interval '8 hours',
    now(), now(), now() + interval '3 hours 30 minutes', 'live'
  )
ON CONFLICT (id) DO NOTHING;
