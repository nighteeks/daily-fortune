BEGIN;

CREATE TABLE IF NOT EXISTS "user" (
    id BIGSERIAL PRIMARY KEY,
    openid VARCHAR(64) UNIQUE,
    device_id VARCHAR(128) UNIQUE,
    nickname VARCHAR(64) NOT NULL DEFAULT '',
    avatar TEXT,
    fortune_points INTEGER NOT NULL DEFAULT 0 CHECK (fortune_points >= 0),
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),
    CHECK (openid IS NOT NULL OR device_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS sign_system (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(64) NOT NULL UNIQUE,
    total_signs INTEGER NOT NULL CHECK (total_signs > 0),
    description TEXT,
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT)
);

CREATE TABLE IF NOT EXISTS sign_level (
    id BIGSERIAL PRIMARY KEY,
    system_id BIGINT NOT NULL,
    name VARCHAR(32) NOT NULL,
    rank INTEGER NOT NULL,
    weight NUMERIC(10,4) NOT NULL CHECK (weight > 0),
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),
    CONSTRAINT fk_sign_level_system
        FOREIGN KEY (system_id) REFERENCES sign_system(id) ON DELETE CASCADE,
    CONSTRAINT uq_sign_level_system_name UNIQUE (system_id, name),
    CONSTRAINT uq_sign_level_system_rank UNIQUE (system_id, rank),
    CONSTRAINT uq_sign_level_id_system UNIQUE (id, system_id)
);

CREATE TABLE IF NOT EXISTS sign (
    id BIGSERIAL PRIMARY KEY,
    system_id BIGINT NOT NULL,
    level_id BIGINT NOT NULL,
    sign_number INTEGER NOT NULL CHECK (sign_number > 0),
    title VARCHAR(128) NOT NULL,
    poem TEXT NOT NULL,
    summary TEXT,
    image_url TEXT,
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),

    CONSTRAINT fk_sign_system
        FOREIGN KEY (system_id) REFERENCES sign_system(id) ON DELETE RESTRICT,
    CONSTRAINT fk_sign_level
        FOREIGN KEY (level_id) REFERENCES sign_level(id) ON DELETE RESTRICT,
    CONSTRAINT fk_sign_level_system_match
        FOREIGN KEY (level_id, system_id) REFERENCES sign_level(id, system_id) ON DELETE RESTRICT,
    CONSTRAINT uq_sign_system_sign_number UNIQUE (system_id, sign_number),
    CONSTRAINT uq_sign_id_system UNIQUE (id, system_id)
);

CREATE TABLE IF NOT EXISTS user_draw (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    system_id BIGINT NOT NULL,
    sign_id BIGINT NOT NULL,
    draw_date DATE NOT NULL,
    draw_type VARCHAR(16) NOT NULL CHECK (draw_type IN ('daily', 'paid', 'resign')),
    replaced BOOLEAN NOT NULL DEFAULT FALSE,
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),

    CONSTRAINT fk_user_draw_user
        FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_draw_system
        FOREIGN KEY (system_id) REFERENCES sign_system(id) ON DELETE RESTRICT,
    CONSTRAINT fk_user_draw_sign
        FOREIGN KEY (sign_id) REFERENCES sign(id) ON DELETE RESTRICT,
    CONSTRAINT fk_user_draw_sign_system_match
        FOREIGN KEY (sign_id, system_id) REFERENCES sign(id, system_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_user_draw_draw_date ON user_draw(draw_date);

CREATE TABLE IF NOT EXISTS user_sign_collection (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    sign_id BIGINT NOT NULL,
    obtained_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),

    CONSTRAINT fk_collection_user
        FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    CONSTRAINT fk_collection_sign
        FOREIGN KEY (sign_id) REFERENCES sign(id) ON DELETE CASCADE,
    CONSTRAINT uq_user_sign_collection UNIQUE (user_id, sign_id)
);

CREATE TABLE IF NOT EXISTS fortune_log (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    amount INTEGER NOT NULL CHECK (amount <> 0),
    type VARCHAR(16) NOT NULL CHECK (type IN ('login', 'share', 'draw', 'resign', 'recharge')),
    description TEXT,
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),

    CONSTRAINT fk_fortune_log_user
        FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_explanation_cache (
    id BIGSERIAL PRIMARY KEY,
    sign_id BIGINT NOT NULL,
    type VARCHAR(16) NOT NULL CHECK (type IN ('general', 'career', 'love', 'study')),
    content TEXT NOT NULL,
    model VARCHAR(64),
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),

    CONSTRAINT fk_ai_cache_sign
        FOREIGN KEY (sign_id) REFERENCES sign(id) ON DELETE CASCADE,
    CONSTRAINT uq_ai_cache_sign_type UNIQUE (sign_id, type)
);

CREATE TABLE IF NOT EXISTS event_log (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT,
    event_name VARCHAR(64) NOT NULL,
    event_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    platform VARCHAR(32),
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),

    CONSTRAINT fk_event_log_user
        FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_event_log_event_name ON event_log(event_name);
CREATE INDEX IF NOT EXISTS idx_event_log_created_at ON event_log(created_at);

COMMIT;
