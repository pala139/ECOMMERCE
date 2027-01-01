-- Optional local demo data. Existing products, categories, users and orders are preserved.
-- Safe to run again: inserts only names that do not already exist.
START TRANSACTION;
INSERT INTO categories (name, description, created_at)
SELECT c.name, c.description, NOW(6)
FROM (
    SELECT 'Electronics' AS name, 'Everyday technology and audio essentials' AS description
    UNION ALL SELECT 'Home & Living', 'Thoughtful details for a welcoming space'
    UNION ALL SELECT 'Fashion', 'Easy styles for your everyday'
    UNION ALL SELECT 'Books', 'Stories, ideas and space to create'
    UNION ALL SELECT 'Everyday essentials', 'Small finds for your daily routine'
) c WHERE NOT EXISTS (SELECT 1 FROM categories existing WHERE existing.name = c.name);

INSERT INTO products (name, description, price, stock_quantity, category_id, created_at)
SELECT p.name, p.description, p.price, 25, c.id, NOW(6)
FROM (
    SELECT 1 AS seq, 'Everyday Canvas Tote' AS name, 'A roomy canvas tote for errands, work and the little things in between.' AS description, 599.00 AS price, 'Fashion' AS category
    UNION ALL SELECT 2, 'The Quiet Morning', 'A collection of short essays on slowing down and finding joy in ordinary days.', 399.00, 'Books'
    UNION ALL SELECT 3, 'Wireless Workday Laptop', 'A compact 14-inch laptop for everyday browsing, writing and staying connected.', 42999.00, 'Electronics'
    UNION ALL SELECT 4, 'Soft Cotton Everyday Shirt', 'A relaxed cotton shirt with a comfortable fit and easy everyday styling.', 1199.00, 'Fashion'
    UNION ALL SELECT 5, 'Ceramic Morning Mug', 'A comfortable ceramic mug for your first coffee or your afternoon tea.', 449.00, 'Everyday essentials'
    UNION ALL SELECT 6, 'Everyday Running Shoes', 'Lightweight everyday shoes with a flexible sole and breathable upper.', 2199.00, 'Fashion'
    UNION ALL SELECT 7, 'Warm Glow Table Lamp', 'Bring a soft, welcoming glow to your bedside table or reading corner.', 1799.00, 'Home & Living'
    UNION ALL SELECT 8, 'Classic Everyday Watch', 'A clean everyday watch with a comfortable strap and easy-to-read dial.', 2499.00, 'Fashion'
    UNION ALL SELECT 9, 'Creative Notes Hardcover', 'A hardcover notebook with 192 ruled pages for your next idea, list or story.', 349.00, 'Books'
    UNION ALL SELECT 10, 'Studio Wireless Headphones', 'Comfortable over-ear headphones for your favourite playlists and everyday listening.', 2499.00, 'Electronics'
    UNION ALL SELECT 11, 'The Everyday Cotton Collection', 'An easy cotton wardrobe essential designed for comfort through the day.', 899.00, 'Fashion'
    UNION ALL SELECT 12, 'Calm Corner Cushion Set', 'A pair of soft textured cushions to make your favourite corner even cosier.', 1299.00, 'Home & Living'
    UNION ALL SELECT 13, 'Weekend Reading Collection', 'Three original short story collections for slow weekends and quiet evenings.', 799.00, 'Books'
    UNION ALL SELECT 14, 'Everyday Ceramic Cup', 'A simple glazed ceramic cup that feels right at home on your desk.', 399.00, 'Everyday essentials'
    UNION ALL SELECT 15, 'Everyday Knit Sneakers', 'Easygoing knit sneakers for city walks and everyday adventures.', 1899.00, 'Fashion'
    UNION ALL SELECT 16, 'Classic Minimal Watch', 'A minimal watch with a slim profile, simple markers and a comfortable everyday strap.', 1999.00, 'Fashion'
) p JOIN categories c ON c.name = p.category
WHERE NOT EXISTS (SELECT 1 FROM products existing WHERE existing.name = p.name)
ORDER BY p.seq;
COMMIT;
