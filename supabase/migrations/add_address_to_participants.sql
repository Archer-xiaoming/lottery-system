-- 为participants表添加地址字段
ALTER TABLE participants ADD COLUMN address TEXT;

-- 添加注释
COMMENT ON COLUMN participants.address IS '参与者地址信息';