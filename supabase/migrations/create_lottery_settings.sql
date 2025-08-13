-- 创建抽奖设置表
CREATE TABLE lottery_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key VARCHAR UNIQUE NOT NULL,
  setting_value TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 启用RLS
ALTER TABLE lottery_settings ENABLE ROW LEVEL SECURITY;

-- 为anon角色授予读取权限
GRANT SELECT ON lottery_settings TO anon;

-- 为authenticated角色授予完整权限
GRANT ALL PRIVILEGES ON lottery_settings TO authenticated;

-- 创建RLS策略
CREATE POLICY "Allow public read access" ON lottery_settings
  FOR SELECT USING (true);

CREATE POLICY "Allow authenticated full access" ON lottery_settings
  FOR ALL USING (true);

-- 创建更新时间触发器
CREATE TRIGGER update_lottery_settings_updated_at
    BEFORE UPDATE ON lottery_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 插入默认设置
INSERT INTO lottery_settings (setting_key, setting_value, description) VALUES
('probability_mode_enabled', 'true', '是否启用中奖率模式，启用时按设置的概率抽奖，关闭时随机抽取'),
('random_mode_description', '关闭中奖率模式时，所有人都有机会随机抽到任意奖品', '随机模式说明');