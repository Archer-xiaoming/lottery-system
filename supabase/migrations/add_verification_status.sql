-- 为lottery_records表添加核销状态字段
-- 用于跟踪中奖记录是否已经核销

ALTER TABLE lottery_records 
ADD COLUMN is_verified BOOLEAN DEFAULT FALSE;

-- 添加索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_lottery_records_is_verified ON lottery_records(is_verified);

-- 为匿名用户添加更新核销状态的权限
CREATE POLICY "Allow anonymous update verification status" ON lottery_records
  FOR UPDATE TO anon 
  USING (true) 
  WITH CHECK (true);

-- 授予匿名用户更新权限
GRANT UPDATE ON lottery_records TO anon;

-- 添加注释
COMMENT ON COLUMN lottery_records.is_verified IS '核销状态：true表示已核销，false表示未核销';