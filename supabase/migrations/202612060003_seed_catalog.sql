-- ============================================================================
-- AetherBite Phase 3 — Idempotent Initial Seed Data
-- ============================================================================

INSERT INTO public.business_settings (
  id, brand_name, minimum_order_amount, tax_rate_percent,
  allow_guest_checkout, is_ordering_paused, whatsapp_business_number, support_email
) VALUES (
  1, 'AetherBite Corporate Kitchen', 149, 5.00,
  TRUE, FALSE, '919876543210', 'desk-support@aetherbite.in'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.business_hours (day_of_week, open_time, close_time, is_closed) VALUES
  (0, '09:00', '20:00', TRUE),
  (1, '07:30', '22:30', FALSE),
  (2, '07:30', '22:30', FALSE),
  (3, '07:30', '22:30', FALSE),
  (4, '07:30', '22:30', FALSE),
  (5, '07:30', '22:30', FALSE),
  (6, '08:00', '21:00', FALSE)
ON CONFLICT (day_of_week) DO NOTHING;

INSERT INTO public.buildings (id, name, tower_name, business_park, delivery_fee, is_delivery_available, estimated_transit_minutes) VALUES
  ('bld-cyber-a', 'Cyber Park Tower A', 'Tower A (North Wing)', 'Cyber Park Business District', 15, TRUE, 6),
  ('bld-cyber-b', 'Cyber Park Tower B', 'Tower B (South Wing)', 'Cyber Park Business District', 20, TRUE, 8),
  ('bld-apex', 'Apex Fintech Hub', 'Main Atrium Tower', 'Apex Commercial Complex', 25, TRUE, 10),
  ('bld-horizon', 'Horizon Tech Center', 'Tower C (Maintenance)', 'Horizon Park', 35, FALSE, 14)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.categories (id, slug, name, description, display_order) VALUES
  ('cat-1', 'fast-food', 'Fast Food', 'Crispy quick bites between meetings', 1),
  ('cat-2', 'snacks', 'Snacks', 'Evening crunch & desk munchies', 2),
  ('cat-3', 'tea', 'Tea', 'Kulhad masala chai & herbal infusions', 3),
  ('cat-4', 'coffee', 'Coffee', 'Single-origin espresso & iced cold brews', 4),
  ('cat-5', 'cold-drinks', 'Cold Drinks', 'Cold-pressed juices & sparkling coolers', 5),
  ('cat-6', 'breakfast', 'Breakfast', 'Energizing morning bowls & parathas', 6),
  ('cat-7', 'lunch', 'Lunch', 'Hearty rice bowls, thalis & curries', 7),
  ('cat-8', 'dinner', 'Dinner', 'Late-shift warm gourmet plates', 8),
  ('cat-9', 'desserts', 'Desserts', 'Artisan brownies, cheesecakes & gulab jamun', 9),
  ('cat-10', 'healthy-food', 'Healthy Food', 'Macro-balanced salads & keto protein boxes', 10),
  ('cat-11', 'bakery', 'Bakery', 'Butter croissants, sourdough & puffs', 11),
  ('cat-12', 'sandwiches', 'Sandwiches', 'Grilled paninis & sourdough club melts', 12),
  ('cat-13', 'burgers', 'Burgers', 'Brioche smash burgers & crispy patties', 13),
  ('cat-14', 'pizza', 'Pizza', 'Stone-baked Neapolitan & thin crust', 14),
  ('cat-15', 'indian-food', 'Indian Food', 'Authentic biryanis, tikkas & homestyle thalis', 15),
  ('cat-16', 'meal-combos', 'Meal Combos', 'Curated meal + beverage value bundles', 16),
  ('cat-17', 'corporate-meals', 'Corporate Meals', 'Executive boxes & team lunch platters', 17),
  ('cat-18', 'special-offers', 'Special Offers', 'Today''s chef drops & tower flash deals', 18)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.coupons (code, title, description, discount_type, discount_value, max_discount, min_order_amount) VALUES
  ('OFFICE15', '15% Corporate Perk', '15% off up to Rs 120 on orders above Rs 199', 'percentage', 15, 120, 199),
  ('LUNCH50', 'Rs 50 Flat Lunch Drop', 'Flat Rs 50 off on orders above Rs 299', 'flat', 50, NULL, 299),
  ('CORP100', 'Rs 100 Team Feast', 'Flat Rs 100 off on orders above Rs 599', 'flat', 100, NULL, 599)
ON CONFLICT (code) DO NOTHING;
