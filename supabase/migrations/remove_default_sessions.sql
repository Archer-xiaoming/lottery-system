-- 删除默认场次数据
-- 这个迁移文件用于清理之前创建的默认场次

-- 删除所有名为"默认抽奖场次"或"默认场次"的场次
-- 注意：这会级联删除相关的口令码和抽奖记录
DELETE FROM lottery_sessions 
WHERE name IN ('默认抽奖场次', '默认场次');

-- 添加注释说明
COMMENT ON TABLE lottery_sessions IS '抽奖场次表 - 已清理默认场次数据';