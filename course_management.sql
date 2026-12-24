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