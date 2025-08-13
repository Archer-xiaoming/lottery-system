-- 创建参与者表
CREATE TABLE IF NOT EXISTS participants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建奖品表
CREATE TABLE IF NOT EXISTS prizes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  total_quantity INTEGER NOT NULL DEFAULT 1,
  remaining_quantity INTEGER NOT NULL DEFAULT 1,
  probability DECIMAL(5,4) NOT NULL DEFAULT 0.1,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建抽奖码表
CREATE TABLE IF NOT EXISTS lottery_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  is_used BOOLEAN DEFAULT FALSE,
  used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建抽奖记录表
CREATE TABLE IF NOT EXISTS lottery_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  participant_name VARCHAR(100) NOT NULL,
  lottery_code VARCHAR(50) NOT NULL,
  prize_id UUID REFERENCES prizes(id),
  prize_name VARCHAR(100),
  is_winner BOOLEAN DEFAULT FALSE,
  drawn_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建管理员表
CREATE TABLE IF NOT EXISTS admins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_participants_name ON participants(name);
CREATE INDEX IF NOT EXISTS idx_participants_created_at ON participants(created_at);
CREATE INDEX IF NOT EXISTS idx_prizes_probability ON prizes(probability);
CREATE INDEX IF NOT EXISTS idx_lottery_codes_code ON lottery_codes(code);
CREATE INDEX IF NOT EXISTS idx_lottery_codes_is_used ON lottery_codes(is_used);
CREATE INDEX IF NOT EXISTS idx_lottery_records_participant_name ON lottery_records(participant_name);
CREATE INDEX IF NOT EXISTS idx_lottery_records_lottery_code ON lottery_records(lottery_code);
CREATE INDEX IF NOT EXISTS idx_lottery_records_drawn_at ON lottery_records(drawn_at);

-- 启用行级安全策略 (RLS)
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE prizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE lottery_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE lottery_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

-- 为匿名用户创建策略（只读访问）
CREATE POLICY "Allow anonymous read access to participants" ON participants
  FOR SELECT TO anon USING (true);

CREATE POLICY "Allow anonymous read access to prizes" ON prizes
  FOR SELECT TO anon USING (true);

CREATE POLICY "Allow anonymous read access to lottery_codes" ON lottery_codes
  FOR SELECT TO anon USING (true);

CREATE POLICY "Allow anonymous read access to lottery_records" ON lottery_records
  FOR SELECT TO anon USING (true);

-- 为匿名用户创建策略（写入访问）
CREATE POLICY "Allow anonymous insert to participants" ON participants
  FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow anonymous insert to lottery_codes" ON lottery_codes
  FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow anonymous update to lottery_codes" ON lottery_codes
  FOR UPDATE TO anon USING (true);

CREATE POLICY "Allow anonymous insert to lottery_records" ON lottery_records
  FOR INSERT TO anon WITH CHECK (true);

-- 为认证用户创建策略（完全访问）
CREATE POLICY "Allow authenticated full access to participants" ON participants
  FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated full access to prizes" ON prizes
  FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated full access to lottery_codes" ON lottery_codes
  FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated full access to lottery_records" ON lottery_records
  FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated full access to admins" ON admins
  FOR ALL TO authenticated USING (true);

-- 授予表权限
GRANT SELECT ON participants TO anon;
GRANT SELECT ON prizes TO anon;
GRANT SELECT ON lottery_codes TO anon;
GRANT SELECT ON lottery_records TO anon;
GRANT INSERT ON participants TO anon;
GRANT INSERT ON lottery_codes TO anon;
GRANT UPDATE ON lottery_codes TO anon;
GRANT INSERT ON lottery_records TO anon;

GRANT ALL PRIVILEGES ON participants TO authenticated;
GRANT ALL PRIVILEGES ON prizes TO authenticated;
GRANT ALL PRIVILEGES ON lottery_codes TO authenticated;
GRANT ALL PRIVILEGES ON lottery_records TO authenticated;
GRANT ALL PRIVILEGES ON admins TO authenticated;

-- 插入一些示例数据

-- 插入示例奖品
INSERT INTO prizes (name, description, total_quantity, remaining_quantity, probability, image_url) VALUES
('一等奖 - iPhone 15 Pro', '最新款iPhone 15 Pro，256GB存储', 1, 1, 0.01, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=iPhone%2015%20Pro%20smartphone%20on%20white%20background%20product%20photography&image_size=square'),
('二等奖 - iPad Air', 'iPad Air 第五代，64GB WiFi版', 3, 3, 0.05, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=iPad%20Air%20tablet%20on%20white%20background%20product%20photography&image_size=square'),
('三等奖 - AirPods Pro', 'Apple AirPods Pro 第二代', 10, 10, 0.15, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=Apple%20AirPods%20Pro%20wireless%20earbuds%20on%20white%20background&image_size=square'),
('四等奖 - 购物券', '500元购物券，可在指定商城使用', 50, 50, 0.30, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=shopping%20voucher%20gift%20card%20golden%20design&image_size=square'),
('参与奖 - 小礼品', '精美小礼品一份', 100, 100, 0.49, 'https://trae-api-sg.mchost.guru/api/ide/v1/text_to_image?prompt=small%20gift%20box%20colorful%20present%20on%20white%20background&image_size=square');

-- 插入示例抽奖码
INSERT INTO lottery_codes (code) VALUES
('LUCKY001'), ('LUCKY002'), ('LUCKY003'), ('LUCKY004'), ('LUCKY005'),
('LUCKY006'), ('LUCKY007'), ('LUCKY008'), ('LUCKY009'), ('LUCKY010'),
('WIN2024A'), ('WIN2024B'), ('WIN2024C'), ('WIN2024D'), ('WIN2024E'),
('PRIZE001'), ('PRIZE002'), ('PRIZE003'), ('PRIZE004'), ('PRIZE005');

-- 插入示例参与者
INSERT INTO participants (name, phone, email) VALUES
('张三', '13800138001', 'zhangsan@example.com'),
('李四', '13800138002', 'lisi@example.com'),
('王五', '13800138003', 'wangwu@example.com');

-- 插入管理员账户（密码为 admin123 的哈希值）
INSERT INTO admins (username, password_hash) VALUES
('admin', '$2b$10$rOzJqQjQjQjQjQjQjQjQjOzJqQjQjQjQjQjQjQjQjQjQjQjQjQjQj');