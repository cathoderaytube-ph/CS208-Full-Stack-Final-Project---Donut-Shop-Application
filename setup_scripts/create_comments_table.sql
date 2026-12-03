-- Downtown Donuts: comments table
-- Run with:  sudo mysql -u root -p < ./setup_scripts/create_comments_table.sql
-- Safe to re-run: it drops and recreates the table with sample data.

CREATE DATABASE IF NOT EXISTS donut_comments;
USE donut_comments;

DROP TABLE IF EXISTS comments;

CREATE TABLE comments (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(50)  NOT NULL,                              -- validated: 1-50 chars
  body       VARCHAR(500) NOT NULL,                              -- validated: 1-500 chars
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,    -- set by the server
  PRIMARY KEY (id),
  INDEX idx_comments_created (created_at)                        -- speeds up pagination
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24 placeholder comments so pagination (10 per page -> 3 pages) can be demoed.
INSERT INTO comments (name, body, created_at) VALUES
  ('Avery L.', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.', NOW() - INTERVAL 2 HOUR),
  ('Jordan M.', 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.', NOW() - INTERVAL 5 HOUR),
  ('Sam T.', 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.', NOW() - INTERVAL 9 HOUR),
  ('Riley K.', 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.', NOW() - INTERVAL 20 HOUR),
  ('Casey P.', 'Curabitur pretium tincidunt lacus. Nulla gravida orci a odio.', NOW() - INTERVAL 30 HOUR),
  ('Morgan D.', 'Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris.', NOW() - INTERVAL 50 HOUR),
  ('Taylor R.', 'Integer in mauris eu nibh euismod gravida. Duis ac tellus et risus vulputate vehicula.', NOW() - INTERVAL 75 HOUR),
  ('Jamie W.', 'Donec lobortis risus a elit. Etiam tempor. Ut ullamcorper, ligula eu tempor congue, eros est euismod turpis.', NOW() - INTERVAL 100 HOUR),
  ('Quinn S.', 'Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas.', NOW() - INTERVAL 130 HOUR),
  ('Drew H.', 'Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae.', NOW() - INTERVAL 170 HOUR),
  ('Parker B.', 'Mauris ac mauris sed pede pellentesque fermentum. Maecenas adipiscing ante non diam sodales hendrerit.', NOW() - INTERVAL 220 HOUR),
  ('Reese N.', 'Sed lectus. Integer euismod lacus luctus magna. Quisque cursus, metus vitae pharetra auctor.', NOW() - INTERVAL 280 HOUR),
  ('Avery L.', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.', NOW() - INTERVAL 350 HOUR),
  ('Jordan M.', 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.', NOW() - INTERVAL 430 HOUR),
  ('Sam T.', 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.', NOW() - INTERVAL 520 HOUR),
  ('Riley K.', 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.', NOW() - INTERVAL 640 HOUR),
  ('Casey P.', 'Curabitur pretium tincidunt lacus. Nulla gravida orci a odio.', NOW() - INTERVAL 760 HOUR),
  ('Morgan D.', 'Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris.', NOW() - INTERVAL 900 HOUR),
  ('Taylor R.', 'Integer in mauris eu nibh euismod gravida. Duis ac tellus et risus vulputate vehicula.', NOW() - INTERVAL 1100 HOUR),
  ('Jamie W.', 'Donec lobortis risus a elit. Etiam tempor. Ut ullamcorper, ligula eu tempor congue, eros est euismod turpis.', NOW() - INTERVAL 1300 HOUR),
  ('Quinn S.', 'Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas.', NOW() - INTERVAL 1500 HOUR),
  ('Drew H.', 'Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae.', NOW() - INTERVAL 1800 HOUR),
  ('Parker B.', 'Mauris ac mauris sed pede pellentesque fermentum. Maecenas adipiscing ante non diam sodales hendrerit.', NOW() - INTERVAL 2100 HOUR),
  ('Reese N.', 'Sed lectus. Integer euismod lacus luctus magna. Quisque cursus, metus vitae pharetra auctor.', NOW() - INTERVAL 2500 HOUR);