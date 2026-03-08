BEGIN;

INSERT INTO sign_system (id, name, total_signs, description)
VALUES (1, '观音灵签', 100, 'MVP阶段上线签系')
ON CONFLICT (id)
DO UPDATE SET
  name = EXCLUDED.name,
  total_signs = EXCLUDED.total_signs,
  description = EXCLUDED.description;

SELECT setval(
  pg_get_serial_sequence('sign_system', 'id'),
  GREATEST((SELECT COALESCE(MAX(id), 1) FROM sign_system), 1),
  true
);

WITH level_seed(name, rank, weight) AS (
  VALUES
    ('上上', 1, 12.0),
    ('中吉', 2, 30.0),
    ('中平', 3, 38.0),
    ('下下', 4, 20.0)
)
INSERT INTO sign_level (system_id, name, rank, weight)
SELECT 1, name, rank, weight
FROM level_seed
ON CONFLICT (system_id, name)
DO UPDATE SET
  rank = EXCLUDED.rank,
  weight = EXCLUDED.weight;

WITH curated(sign_number, level_name, title, poem, summary) AS (
  VALUES
    (1, '上上', '霁雪初晴', '拨云见日正当时，百事逢春可自知。', '近期运势回升，宜稳中求进。'),
    (2, '中吉', '小桥流水', '清风徐来心自安，渐进不争亦成事。', '顺其自然，耐心等待节奏。'),
    (3, '中平', '山路迂回', '弯路虽长终有尽，保持脚力自通达。', '现阶段先积累，步伐不必过快。'),
    (4, '下下', '寂夜守灯', '黑夜行舟需系缆，保守本心待天明。', '近期重在风险控制，先守后攻。'),
    (5, '中吉', '春苗待雨', '一滴甘霖润新芽，待时而发不必催。', '机会在酝酿，先做准备工作。'),
    (6, '上上', '金风送喜', '佳音忽自远方来，家门今日喜气开。', '近期容易收到好消息，适合推进关键事项。'),
    (7, '中平', '渡口观潮', '朝起暮落皆有序，进退之间见真章。', '维持观察与调整，避免冲动决策。'),
    (8, '下下', '风雨未歇', '连日风雨障前程，缓步而行可减损。', '适合降低预期，把精力放在确定性上。'),
    (9, '中吉', '水面生明', '微波不动映天光，守得云开见月明。', '保持稳定心态，很快会看到进展。'),
    (10, '中平', '单骑过桥', '桥窄人多宜让步，一退可保万事平。', '先协调再推进，人际层面尤需注意。'),
    (11, '中吉', '松间闻钟', '远钟入耳心神定，正念所向事自成。', '聚焦主线目标，效率会明显提升。'),
    (12, '下下', '石路难行', '山高路陡勿急走，若要安全先定心。', '诸事从简，避免过度承诺。')
),
generated(sign_number, level_name, title, poem, summary) AS (
  SELECT
    gs AS sign_number,
    CASE
      WHEN gs % 10 IN (1, 2) THEN '上上'
      WHEN gs % 10 IN (3, 4, 5) THEN '中吉'
      WHEN gs % 10 IN (6, 7, 8, 9) THEN '中平'
      ELSE '下下'
    END AS level_name,
    FORMAT('观音灵签第%s签', gs) AS title,
    FORMAT('观音灵签第%s签签诗：行稳致远，守正而进。', gs) AS poem,
    FORMAT('第%s签提示：先稳住节奏，专注可控事项，循序推进。', gs) AS summary
  FROM generate_series(13, 100) AS gs
),
all_signs AS (
  SELECT * FROM curated
  UNION ALL
  SELECT * FROM generated
),
level_map AS (
  SELECT id, name
  FROM sign_level
  WHERE system_id = 1
)
INSERT INTO sign (system_id, level_id, sign_number, title, poem, summary, image_url)
SELECT
  1 AS system_id,
  lm.id AS level_id,
  s.sign_number,
  s.title,
  s.poem,
  s.summary,
  FORMAT('https://example.com/signs/guanyin-%s.jpg', LPAD(s.sign_number::text, 3, '0')) AS image_url
FROM all_signs s
JOIN level_map lm ON lm.name = s.level_name
ON CONFLICT (system_id, sign_number)
DO UPDATE SET
  level_id = EXCLUDED.level_id,
  title = EXCLUDED.title,
  poem = EXCLUDED.poem,
  summary = EXCLUDED.summary,
  image_url = EXCLUDED.image_url;

UPDATE sign_system ss
SET total_signs = sub.total
FROM (
  SELECT system_id, COUNT(1)::int AS total
  FROM sign
  GROUP BY system_id
) AS sub
WHERE ss.id = sub.system_id;

COMMIT;
