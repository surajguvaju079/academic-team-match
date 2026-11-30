-- Additive schema migration 3
CREATE TABLE IF NOT EXISTS notification_destinations (notification_id VARCHAR(64) PRIMARY KEY,destination VARCHAR(160) NOT NULL,FOREIGN KEY(notification_id) REFERENCES notifications(id));

CREATE TABLE IF NOT EXISTS profile_values (user_id VARCHAR(64) NOT NULL,kind VARCHAR(30) NOT NULL,value VARCHAR(160) NOT NULL,PRIMARY KEY(user_id,kind,value),FOREIGN KEY(user_id) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS project_values (project_id VARCHAR(64) NOT NULL,kind VARCHAR(30) NOT NULL,value VARCHAR(160) NOT NULL,level INTEGER NOT NULL,ordinal INTEGER NOT NULL,PRIMARY KEY(project_id,kind,value),FOREIGN KEY(project_id) REFERENCES projects(id));

CREATE TABLE IF NOT EXISTS recommendation_evaluations (id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,project_id VARCHAR(64) NOT NULL,version VARCHAR(64) NOT NULL,result TEXT NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(project_id) REFERENCES projects(id));
