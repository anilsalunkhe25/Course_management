create database course_management;
use course_management;

CREATE TABLE courses (
    course_id INT PRIMARY KEY AUTO_INCREMENT,
    course_name VARCHAR(150) NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_planned_hours DECIMAL(8,2) NOT NULL,
    status ENUM(
        'upcoming',
        'ongoing',
        'completed',
        'cancelled'
    ) DEFAULT 'upcoming',

    CHECK (end_date >= start_date),
    CHECK (total_planned_hours > 0)
);

CREATE TABLE modules (
    module_id INT PRIMARY KEY AUTO_INCREMENT,
    course_id INT NOT NULL,
    module_name VARCHAR(150) NOT NULL,
    description TEXT,
    planned_hours DECIMAL(8,2) NOT NULL,
    status ENUM(
        'upcoming',
        'ongoing',
        'completed',
        'cancelled'
    ) DEFAULT 'upcoming',

    FOREIGN KEY (course_id)
        REFERENCES courses(course_id),

    CHECK (planned_hours > 0)
);

CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(15) UNIQUE,
    designation VARCHAR(100),

    role ENUM(
        'admin',
        'instructor',
        'coordinator',
        'staff'
    ) DEFAULT 'staff',

    status ENUM(
        'active',
        'inactive',
        'suspended'
    ) DEFAULT 'active'
);

CREATE TABLE schedules (
    schedule_id INT PRIMARY KEY AUTO_INCREMENT,

    course_id INT NOT NULL,
    module_id INT NOT NULL,
    staff_id INT NOT NULL,

    schedule_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    session_type ENUM(
        'lecture',
        'training',
        'lab',
        'workshop'
    ) DEFAULT 'lecture',

    topic VARCHAR(255),

    status ENUM(
        'scheduled',
        'completed',
        'cancelled'
    ) DEFAULT 'scheduled',

    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (course_id)
        REFERENCES courses(course_id),

    FOREIGN KEY (module_id)
        REFERENCES modules(module_id),

    FOREIGN KEY (staff_id)
        REFERENCES users(user_id),

    FOREIGN KEY (created_by)
        REFERENCES users(user_id),

    CHECK (end_time > start_time)
);

CREATE TABLE teaching_logs (
    log_id INT PRIMARY KEY AUTO_INCREMENT,

    schedule_id INT NOT NULL,
    staff_id INT NOT NULL,

    topics_covered TEXT NOT NULL,

    actual_start_time TIME,
    actual_end_time TIME,

    hours_completed DECIMAL(5,2),

    remarks TEXT,

    status ENUM(
        'pending',
        'approved',
        'rejected'
    ) DEFAULT 'pending',

    reviewed_by INT,
    rejection_reason TEXT,

    reviewed_at TIMESTAMP NULL,

    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (schedule_id)
        REFERENCES schedules(schedule_id),

    FOREIGN KEY (staff_id)
        REFERENCES users(user_id),

    FOREIGN KEY (reviewed_by)
        REFERENCES users(user_id),

    CHECK (
        hours_completed IS NULL OR hours_completed >= 0
    )
);

-- updated database according to api implementation


ALTER TABLE users
MODIFY role ENUM('admin', 'staff') DEFAULT 'staff';

ALTER TABLE courses
MODIFY status ENUM(
    'upcoming',
    'ongoing',
    'completed'
) DEFAULT 'upcoming';

ALTER TABLE modules
MODIFY status ENUM(
    'upcoming',
    'ongoing',
    'completed'
) DEFAULT 'upcoming';

ALTER TABLE schedules
DROP FOREIGN KEY schedules_ibfk_3;

ALTER TABLE schedules
DROP COLUMN staff_id;

ALTER TABLE schedules
MODIFY session_type ENUM(
    'theory',
    'lab',
    'practical'
) DEFAULT 'theory';

ALTER TABLE schedules
MODIFY status ENUM(
    'scheduled',
    'completed',
    'missed',
    'cancelled'
) DEFAULT 'scheduled';


SHOW CREATE TABLE schedules;

CREATE TABLE schedule_staff (
    schedule_id INT NOT NULL,
    staff_id INT NOT NULL,

    PRIMARY KEY (schedule_id, staff_id),

    FOREIGN KEY (schedule_id)
        REFERENCES schedules(schedule_id),

    FOREIGN KEY (staff_id)
        REFERENCES users(user_id)
);

CREATE TABLE weekly_schedules (
    weekly_schedule_id INT PRIMARY KEY AUTO_INCREMENT,
    course_id INT NOT NULL,
    module_id INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    working_days JSON NOT NULL,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (course_id)
        REFERENCES courses(course_id),

    FOREIGN KEY (module_id)
        REFERENCES modules(module_id),

    FOREIGN KEY (created_by)
        REFERENCES users(user_id),

    CHECK (end_date >= start_date)
);

CREATE TABLE weekly_schedule_sessions (
    template_id INT PRIMARY KEY AUTO_INCREMENT,
    weekly_schedule_id INT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    session_type ENUM(
        'theory',
        'lab',
        'practical'
    ) DEFAULT 'theory',
    topic VARCHAR(255),

    FOREIGN KEY (weekly_schedule_id)
        REFERENCES weekly_schedules(weekly_schedule_id),

    CHECK (end_time > start_time)
);

CREATE TABLE weekly_session_staff (
    template_id INT NOT NULL,
    staff_id INT NOT NULL,

    PRIMARY KEY (template_id, staff_id),

    FOREIGN KEY (template_id)
        REFERENCES weekly_schedule_sessions(template_id),

    FOREIGN KEY (staff_id)
        REFERENCES users(user_id)
);

ALTER TABLE schedules
ADD COLUMN weekly_schedule_id INT NULL,
ADD CONSTRAINT fk_schedules_weekly
    FOREIGN KEY (weekly_schedule_id)
    REFERENCES weekly_schedules(weekly_schedule_id);
    
    ALTER TABLE teaching_logs
ADD CONSTRAINT unique_schedule_staff_log
UNIQUE (schedule_id, staff_id);