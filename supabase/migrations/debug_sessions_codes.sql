-- 查询所有场次和对应的口令码数量
SELECT 
    s.id,
    s.name,
    s.codes_generated,
    s.participant_count,
    COUNT(c.id) as actual_codes_count
FROM lottery_sessions s
LEFT JOIN lottery_codes c ON s.id = c.session_id
GROUP BY s.id, s.name, s.codes_generated, s.participant_count
ORDER BY s.created_at DESC;

-- 查询最近创建的场次的详细信息
SELECT 
    s.*,
    array_agg(c.code ORDER BY c.created_at) as codes
FROM lottery_sessions s
LEFT JOIN lottery_codes c ON s.id = c.session_id
WHERE s.created_at > NOW() - INTERVAL '1 day'
GROUP BY s.id
ORDER BY s.created_at DESC
LIMIT 5;