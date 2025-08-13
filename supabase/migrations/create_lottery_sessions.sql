-- 创建抽奖场次管理表
CREATE TABLE lottery_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR NOT NULL,
  description TEXT,
  status VARCHAR DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'ended')),
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 启用RLS
ALTER TABLE lottery_sessions ENABLE ROW LEVEL SECURITY;

-- 为anon角色授予读取权限
GRANT SELECT ON lottery_sessions TO anon;

-- 为authenticated角色授予完整权限
GRANT ALL PRIVILEGES ON lottery_sessions TO authenticated;

-- 创建RLS策略
CREATE POLICY "Allow public read access" ON lottery_sessions
  FOR SELECT USING (true);

CREATE POLICY "Allow authenticated full access" ON lottery_sessions
  FOR ALL USING (true);

-- 为lottery_codes表添加session_id字段
ALTER TABLE lottery_codes ADD COLUMN session_id UUID REFERENCES lottery_sessions(id);

-- 为lottery_records表添加session_id字段
ALTER TABLE lottery_records ADD COLUMN session_id UUID REFERENCES lottery_records(id);

-- 创建更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为lottery_sessions表创建更新时间触发器
CREATE TRIGGER update_lottery_sessions_updated_at
    BEFORE UPDATE ON lottery_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 插入一个默认的抽奖场次
INSERT INTO lottery_sessions (name, description, status) 
VALUES ('默认抽奖场次', '系统默认创建的抽奖场次', 'inactive');