TRUNCATE TABLE reservations RESTART IDENTITY CASCADE;

TRUNCATE TABLE idempotency_keys RESTART IDENTITY CASCADE;

TRUNCATE TABLE users RESTART IDENTITY CASCADE;

TRUNCATE TABLE items RESTART IDENTITY CASCADE;

INSERT INTO
    users (name, wallet_balance)
SELECT 'User-' || generate_series, 10000
FROM generate_series(1, 1000);

INSERT INTO
    items (
        id,
        name,
        stock,
        price,
        created_at,
        updated_at
    )
VALUES (
        1,
        'iPhone 15',
        9,
        1200,
        NOW(),
        NOW()
    ),
    (
        2,
        'Samsung TV',
        9,
        700,
        NOW(),
        NOW()
    ),
    (
        3,
        'Gaming Laptop',
        9,
        2500,
        NOW(),
        NOW()
    ),
    (
        4,
        'Headphones',
        9,
        100,
        NOW(),
        NOW()
    ),
    (
        5,
        'Mechanical Keyboard',
        9,
        150,
        NOW(),
        NOW()
    );
