-- 删除现有的RLS策略
DROP POLICY IF EXISTS "Enable read access for all users" ON "public"."prizes";
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON "public"."prizes";
DROP POLICY IF EXISTS "Enable update for users based on email" ON "public"."prizes";
DROP POLICY IF EXISTS "Enable delete for users based on email" ON "public"."prizes";
DROP POLICY IF EXISTS "Allow anonymous read" ON "public"."prizes";
DROP POLICY IF EXISTS "Allow anonymous insert" ON "public"."prizes";
DROP POLICY IF EXISTS "Allow anonymous update" ON "public"."prizes";
DROP POLICY IF EXISTS "Allow anonymous delete" ON "public"."prizes";
DROP POLICY IF EXISTS "Allow all operations" ON "public"."prizes";
DROP POLICY IF EXISTS "Allow all select" ON "public"."prizes";
DROP POLICY IF EXISTS "Allow all insert" ON "public"."prizes";
DROP POLICY IF EXISTS "Allow all update" ON "public"."prizes";
DROP POLICY IF EXISTS "Allow all delete" ON "public"."prizes";

-- 确保RLS已启用
ALTER TABLE "public"."prizes" ENABLE ROW LEVEL SECURITY;

-- 创建允许所有操作的新策略
CREATE POLICY "Allow all select" ON "public"."prizes" 
  FOR SELECT 
  USING (true);

CREATE POLICY "Allow all insert" ON "public"."prizes" 
  FOR INSERT 
  WITH CHECK (true);

CREATE POLICY "Allow all update" ON "public"."prizes" 
  FOR UPDATE 
  USING (true) 
  WITH CHECK (true);

CREATE POLICY "Allow all delete" ON "public"."prizes" 
  FOR DELETE 
  USING (true);

-- 确保anon和authenticated角色有正确的权限
GRANT ALL PRIVILEGES ON "public"."prizes" TO anon;
GRANT ALL PRIVILEGES ON "public"."prizes" TO authenticated;
GRANT USAGE ON SEQUENCE "public"."prizes_id_seq" TO anon;
GRANT USAGE ON SEQUENCE "public"."prizes_id_seq" TO authenticated;