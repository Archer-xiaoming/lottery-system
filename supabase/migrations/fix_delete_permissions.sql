-- 修复删除权限问题
-- 为匿名用户添加删除权限，解决中奖记录和场次删除失败的问题

-- 1. 为lottery_records表添加匿名用户删除权限
CREATE POLICY "Allow anonymous delete to lottery_records" ON lottery_records
  FOR DELETE TO anon USING (true);

-- 2. 为lottery_sessions表添加匿名用户完全权限
CREATE POLICY "Allow anonymous full access to lottery_sessions" ON lottery_sessions
  FOR ALL TO anon USING (true);

-- 3. 为lottery_codes表添加匿名用户删除权限（场次删除时需要）
CREATE POLICY "Allow anonymous delete to lottery_codes" ON lottery_codes
  FOR DELETE TO anon USING (true);

-- 4. 授予表级别的删除权限
GRANT DELETE ON lottery_records TO anon;
GRANT ALL PRIVILEGES ON lottery_sessions TO anon;
GRANT DELETE ON lottery_codes TO anon;

-- 5. 检查现有策略
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies 
WHERE tablename IN ('lottery_records', 'lottery_sessions', 'lottery_codes')
ORDER BY tablename, policyname;