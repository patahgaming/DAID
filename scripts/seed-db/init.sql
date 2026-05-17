-- SRD 5e Database Schema
-- Auto-executed by MySQL on first initialization

CREATE TABLE IF NOT EXISTS srd_entries (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    category    VARCHAR(50)  NOT NULL COMMENT 'Folder name: Classes, Spells, Monsters, etc.',
    entry_name  VARCHAR(255) NOT NULL COMMENT 'MD filename without .md extension',
    title       VARCHAR(255)          COMMENT 'First H1 heading from the file',
    content     LONGTEXT     NOT NULL COMMENT 'Full markdown content',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_category   (category),
    INDEX idx_entry_name (entry_name),
    FULLTEXT idx_content (content)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS srd_seed_status (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    seed_key    VARCHAR(100) UNIQUE NOT NULL,
    seeded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
