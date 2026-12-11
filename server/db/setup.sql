-- One-time setup for a local MySQL server (8.0.16 or newer).
-- Run it as root (or another admin account), for example:
--   mysql -u root -p -e "source backend/db/setup.sql"
-- It creates the database and the app user that DATABASE_URL in .env points to.
-- If you change the name or password here, change DATABASE_URL to match.

CREATE DATABASE IF NOT EXISTS resume
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

CREATE USER IF NOT EXISTS 'resume'@'localhost' IDENTIFIED BY 'resume';
GRANT ALL PRIVILEGES ON resume.* TO 'resume'@'localhost';
FLUSH PRIVILEGES;
