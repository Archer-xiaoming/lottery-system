-- 重构场次和口令管理逻辑
-- 1. 修改 lottery_sessions 表，添加抽奖人数和中奖率模式字段
ALTER TABLE lottery_sessions 
ADD COLUMN participant_count INTEGER DEFAULT 0,
ADD COLUMN probability_mode TEXT DEFAULT 'custom' CHECK (probability_mode IN ('custom', 'random')),
ADD COLUMN probability_settings JSONB DEFAULT '{}',
ADD COLUMN codes_generated BOOLEAN DEFAULT FALSE;

-- 2. 先处理现有数据，再修改 lottery_codes 表约束
-- 这部分将在步骤5中处理

-- 3. 创建索引优化查询性能
CREATE INDEX IF NOT EXISTS idx_lottery_codes_session_id ON lottery_codes(session_id);
CREATE INDEX IF NOT EXISTS idx_lottery_sessions_status ON lottery_sessions(status);

-- 4. 添加约束确保只有一个活跃场次
CREATE OR REPLACE FUNCTION ensure_single_active_session()
RETURNS TRIGGER AS $$
BEGIN
  -- 如果新状态是 active，将其他场次设为 inactive
  IF NEW.status = 'active' THEN
    UPDATE lottery_sessions 
    SET status = 'inactive' 
    WHERE id != NEW.id AND status = 'active';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建触发器
DROP TRIGGER IF EXISTS trigger_single_active_session ON lottery_sessions;
CREATE TRIGGER trigger_single_active_session
  BEFORE UPDATE ON lottery_sessions
  FOR EACH ROW
  EXECUTE FUNCTION ensure_single_active_session();

-- 5. 更新现有数据，确保兼容性
-- 将现有未关联场次的口令关联到默认场次
DO $$
DECLARE
  default_session_id UUID;
BEGIN
  -- 获取或创建默认场次
  SELECT id INTO default_session_id 
  FROM lottery_sessions 
  WHERE name = '默认场次' 
  LIMIT 1;
  
  IF default_session_id IS NULL THEN
    INSERT INTO lottery_sessions (name, description, status, participant_count, probability_mode)
    VALUES ('默认场次', '系统默认创建的场次', 'inactive', 0, 'custom')
    RETURNING id INTO default_session_id;
  END IF;
  
  -- 更新未关联场次的口令
  UPDATE lottery_codes 
  SET session_id = default_session_id 
  WHERE session_id IS NULL;
END $$;

-- 现在可以安全地设置NOT NULL约束
ALTER TABLE lottery_codes 
ALTER COLUMN session_id SET NOT NULL;

-- 6. 添加注释
COMMENT ON COLUMN lottery_sessions.participant_count IS '该场次的抽奖人数';
COMMENT ON COLUMN lottery_sessions.probability_mode IS '中奖率模式：custom=自定义概率，random=随机分配';
COMMENT ON COLUMN lottery_sessions.probability_settings IS '中奖率设置的JSON数据';
COMMENT ON COLUMN lottery_sessions.codes_generated IS '是否已生成口令码';

-- 7. 更新RLS策略
-- 确保匿名用户可以读取活跃场次信息
DROP POLICY IF EXISTS "Allow anonymous read active sessions" ON lottery_sessions;
CREATE POLICY "Allow anonymous read active sessions" ON lottery_sessions
  FOR SELECT USING (status = 'active');

-- 8. 创建视图方便查询活跃场次信息
CREATE OR REPLACE VIEW active_session_info AS
SELECT 
  s.*,
  COUNT(lc.id) as total_codes,
  COUNT(CASE WHEN lc.is_used = false THEN 1 END) as unused_codes,
  COUNT(CASE WHEN lc.is_used = true THEN 1 END) as used_codes
FROM lottery_sessions s
LEFT JOIN lottery_codes lc ON s.id = lc.session_id
WHERE s.status = 'active'
GROUP BY s.id;

-- 授予视图访问权限
GRANT SELECT ON active_session_info TO anon, authenticated;