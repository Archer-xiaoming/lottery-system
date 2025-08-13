-- 删除默认场次及其相关的口令码记录
-- 这个迁移文件会正确处理外键约束

-- 首先删除与默认场次相关的口令码
DELETE FROM lottery_codes 
WHERE session_id IN (
  SELECT id FROM lottery_sessions 
  WHERE name IN ('默认抽奖场次', '默认场次')
);

-- 删除与默认场次相关的抽奖记录（如果有的话）
DELETE FROM lottery_records 
WHERE session_id IN (
  SELECT id FROM lottery_sessions 
  WHERE name IN ('默认抽奖场次', '默认场次')
);

-- 最后删除默认场次记录
DELETE FROM lottery_sessions 
WHERE name IN ('默认抽奖场次', '默认场次');