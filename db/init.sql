-- schema

-- Assumption: This table would already exist per the project spec 
CREATE TABLE accounts (
    id INT PRIMARY KEY,
    country             VARCHAR(2) NOT NULL,
    policy              VARCHAR(16) NOT NULL,
    relationship_status VARCHAR(16) NOT NULL,
    credits             INT NOT NULL DEFAULT 0
);

CREATE TABLE notification_definitions (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    type                VARCHAR(8) NOT NULL,                -- 'filter' | 'csv' | 'event'
    headline            VARCHAR(255) NOT NULL,              
    subheadline         VARCHAR(255),
    icon_url            VARCHAR(2048),
    link                VARCHAR(2048),                      
    active              BOOLEAN NOT NULL DEFAULT FALSE,
    removed             BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- event
    event_type          VARCHAR(32),
    delay_days          INT,

    -- filter
    filter_countries    JSON,
    filter_policies     JSON,
    filter_statuses     JSON,
    credits_min         INT,
    credits_max         INT,

    -- csv
    send_date           DATETIME,

    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_type_active (type, active)
);

CREATE TABLE notification_instances (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    definition_id       INT NOT NULL,
    account_id          INT NOT NULL,
    went_live_at        DATETIME NOT NULL,
    dedup_key           VARCHAR(16),
    clicked             BOOLEAN NOT NULL DEFAULT FALSE,
    clicked_at          DATETIME,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_inst_def      FOREIGN KEY (definition_id) REFERENCES notification_definitions(id),
    CONSTRAINT fk_inst_acct     FOREIGN KEY (account_id)    REFERENCES accounts(id),

    UNIQUE KEY uq_dedup (definition_id, account_id, dedup_key),
    INDEX idx_feed (account_id, went_live_at) 
);

-- seed data
INSERT INTO accounts(id, country, policy, relationship_status, credits) VALUES
    (1, 'US', 'Monthly', 'New Member', 0),
    (2, 'US', 'Annual', 'Friend', 1),
    (3, 'CA', 'Monthly', 'BFF', 3),
    (4, 'US', 'Annual', 'BFF', 5),
    (5, 'CA', 'Annual', 'New Member', 2),
    (6, 'US', 'Monthly', 'Friend', 0);