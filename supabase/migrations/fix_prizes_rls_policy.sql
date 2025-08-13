-- 修复prizes表的RLS策略，允许匿名用户插入、更新和删除奖品
-- 这是为了支持管理员功能，在实际生产环境中应该使用更严格的认证

-- 为匿名用户添加INSERT策略
CREATE POLICY "Allow anonymous insert to prizes" ON prizes
  FOR INSERT TO anon WITH CHECK (true);

-- 为匿名用户添加UPDATE策略
CREATE POLICY "Allow anonymous update to prizes" ON prizes
  FOR UPDATE TO anon USING (true);

-- 为匿名用户添加DELETE策略
CREATE POLICY "Allow anonymous delete to prizes" ON prizes
  FOR DELETE TO anon USING (true);

-- 授予匿名用户对prizes表的完整权限
GRANT INSERT ON prizes TO anon;
GRANT UPDATE ON prizes TO anon;
GRANT DELETE ON prizes TO anon;