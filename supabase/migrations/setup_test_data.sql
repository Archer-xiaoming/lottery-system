-- 设置测试数据用于奖品预览功能测试

-- 首先清理现有数据
DELETE FROM lottery_records;
DELETE FROM lottery_codes;
DELETE FROM lottery_sessions;
DELETE FROM prizes;

-- 插入测试奖品
INSERT INTO prizes (name, description, total_quantity, remaining_quantity, probability, image_url) VALUES
('一等奖 - iPhone 15 Pro', '最新款iPhone 15 Pro，256GB存储', 1, 1, 0.01, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=iPhone%2015%20Pro%20smartphone%20on%20white%20background%20product%20photography&image_size=square'),
('二等奖 - iPad Air', 'iPad Air 第五代，64GB WiFi版', 3, 3, 0.05, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=iPad%20Air%20tablet%20on%20white%20background%20product%20photography&image_size=square'),
('三等奖 - AirPods Pro', 'Apple AirPods Pro 第二代', 10, 10, 0.15, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20AirPods%20Pro%20wireless%20earbuds%20on%20white%20background&image_size=square'),
('四等奖 - 购物券', '500元购物券，可在指定商城使用', 50, 50, 0.30, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=shopping%20voucher%20gift%20card%20golden%20design&image_size=square'),
('参与奖 - 小礼品', '精美小礼品一份', 100, 100, 0.49, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=small%20gift%20box%20colorful%20present%20on%20white%20background&image_size=square'),
('特别奖 - 智能手表', 'Apple Watch Series 9', 2, 2, 0.02, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20Watch%20smartwatch%20on%20white%20background&image_size=square');

-- 插入测试场次
INSERT INTO lottery_sessions (name, description, status, participant_count, probability_mode, probability_settings, codes_generated) 
VALUES ('新年抽奖活动', '2024年新年特别抽奖活动', 'active', 20, 'custom', '{}', true);

-- 获取场次ID
DO $$
DECLARE
    session_id UUID;
BEGIN
    SELECT id INTO session_id FROM lottery_sessions WHERE name = '新年抽奖活动';
    
    -- 插入测试口令码
    INSERT INTO lottery_codes (code, session_id, is_used) VALUES
    ('TEST001', session_id, false),
    ('TEST002', session_id, false),
    ('TEST003', session_id, false),
    ('TEST004', session_id, false),
    ('TEST005', session_id, false);
END $$;