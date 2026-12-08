-- Classora school tables; existing users and TeamMatch records are preserved.

CREATE TABLE IF NOT EXISTS school_classes (id VARCHAR(64) PRIMARY KEY,name VARCHAR(100) NOT NULL,section VARCHAR(30) NOT NULL,academic_year VARCHAR(40) NOT NULL,room VARCHAR(80) NOT NULL,UNIQUE(name,section,academic_year));

CREATE TABLE IF NOT EXISTS school_subjects (id VARCHAR(64) PRIMARY KEY,class_id VARCHAR(64) NOT NULL,teacher_id VARCHAR(64) NOT NULL,name VARCHAR(120) NOT NULL,code VARCHAR(40) NOT NULL,FOREIGN KEY(class_id) REFERENCES school_classes(id),FOREIGN KEY(teacher_id) REFERENCES users(id),UNIQUE(class_id,code));

CREATE TABLE IF NOT EXISTS school_enrolments (class_id VARCHAR(64) NOT NULL,student_id VARCHAR(64) NOT NULL,roll_number VARCHAR(30) NOT NULL,PRIMARY KEY(class_id,student_id),UNIQUE(class_id,roll_number),FOREIGN KEY(class_id) REFERENCES school_classes(id),FOREIGN KEY(student_id) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS school_guardians (guardian_id VARCHAR(64) NOT NULL,student_id VARCHAR(64) NOT NULL,relationship VARCHAR(50) NOT NULL,PRIMARY KEY(guardian_id,student_id),FOREIGN KEY(guardian_id) REFERENCES users(id),FOREIGN KEY(student_id) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS school_schedule (id VARCHAR(64) PRIMARY KEY,subject_id VARCHAR(64) NOT NULL,weekday INTEGER NOT NULL,start_time VARCHAR(5) NOT NULL,end_time VARCHAR(5) NOT NULL,room VARCHAR(80) NOT NULL,meeting_url TEXT NOT NULL,FOREIGN KEY(subject_id) REFERENCES school_subjects(id));

CREATE TABLE IF NOT EXISTS school_attendance (subject_id VARCHAR(64) NOT NULL,student_id VARCHAR(64) NOT NULL,lesson_date VARCHAR(10) NOT NULL,status VARCHAR(20) NOT NULL,note TEXT NOT NULL,taken_by VARCHAR(64) NOT NULL,updated_at VARCHAR(40) NOT NULL,PRIMARY KEY(subject_id,student_id,lesson_date),FOREIGN KEY(subject_id) REFERENCES school_subjects(id),FOREIGN KEY(student_id) REFERENCES users(id),FOREIGN KEY(taken_by) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS school_assignments (id VARCHAR(64) PRIMARY KEY,subject_id VARCHAR(64) NOT NULL,title VARCHAR(160) NOT NULL,instructions TEXT NOT NULL,due_at VARCHAR(40) NOT NULL,max_score INTEGER NOT NULL,status VARCHAR(20) NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(subject_id) REFERENCES school_subjects(id));

CREATE TABLE IF NOT EXISTS school_submissions (id VARCHAR(64) PRIMARY KEY,assignment_id VARCHAR(64) NOT NULL,student_id VARCHAR(64) NOT NULL,body TEXT NOT NULL,link TEXT NOT NULL,file_id VARCHAR(64) NOT NULL,submitted_at VARCHAR(40) NOT NULL,score REAL,feedback TEXT NOT NULL,graded_at VARCHAR(40) NOT NULL,UNIQUE(assignment_id,student_id),FOREIGN KEY(assignment_id) REFERENCES school_assignments(id),FOREIGN KEY(student_id) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS school_files (id VARCHAR(64) PRIMARY KEY,assignment_id VARCHAR(64) NOT NULL,owner_id VARCHAR(64) NOT NULL,name VARCHAR(180) NOT NULL,mime VARCHAR(80) NOT NULL,path TEXT NOT NULL,size INTEGER NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(assignment_id) REFERENCES school_assignments(id),FOREIGN KEY(owner_id) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS school_feedback (id VARCHAR(64) PRIMARY KEY,subject_id VARCHAR(64) NOT NULL,student_id VARCHAR(64) NOT NULL,author_id VARCHAR(64) NOT NULL,category VARCHAR(30) NOT NULL,body TEXT NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(subject_id) REFERENCES school_subjects(id),FOREIGN KEY(student_id) REFERENCES users(id),FOREIGN KEY(author_id) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS school_exams (id VARCHAR(64) PRIMARY KEY,class_id VARCHAR(64) NOT NULL,title VARCHAR(160) NOT NULL,max_score INTEGER NOT NULL,pass_score INTEGER NOT NULL,status VARCHAR(20) NOT NULL,created_at VARCHAR(40) NOT NULL,published_at VARCHAR(40) NOT NULL,FOREIGN KEY(class_id) REFERENCES school_classes(id));

CREATE TABLE IF NOT EXISTS school_marks (exam_id VARCHAR(64) NOT NULL,subject_id VARCHAR(64) NOT NULL,student_id VARCHAR(64) NOT NULL,score REAL,status VARCHAR(20) NOT NULL,remark TEXT NOT NULL,entered_by VARCHAR(64) NOT NULL,updated_at VARCHAR(40) NOT NULL,PRIMARY KEY(exam_id,subject_id,student_id),FOREIGN KEY(exam_id) REFERENCES school_exams(id),FOREIGN KEY(subject_id) REFERENCES school_subjects(id),FOREIGN KEY(student_id) REFERENCES users(id),FOREIGN KEY(entered_by) REFERENCES users(id));
