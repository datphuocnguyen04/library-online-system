-- =============================================================
--  Library Online System - database structure (no real data)
--  Run once on an EMPTY PostgreSQL database:
--      psql "YOUR_DATABASE_URL" -f schema.sql
--  Or paste it into the SQL editor of Neon / Supabase.
-- =============================================================


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;

COMMENT ON EXTENSION unaccent IS 'text search dictionary that removes accents';

SET default_tablespace = '';

SET default_table_access_method = heap;

CREATE TABLE public.books (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title character varying(255) NOT NULL,
    author character varying(255),
    category character varying(100),
    cover text,
    total_copies integer DEFAULT 1,
    available_copies integer DEFAULT 1,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    description text,
    aliases text
);

CREATE TABLE public.issue_reports (
    id integer NOT NULL,
    loan_id uuid,
    reason text NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    admin_response text,
    user_id uuid,
    resolved_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE SEQUENCE public.issue_reports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.issue_reports_id_seq OWNED BY public.issue_reports.id;

CREATE TABLE public.loans (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    book_id uuid,
    borrow_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    due_date timestamp without time zone NOT NULL,
    return_date timestamp without time zone,
    status character varying(50) DEFAULT 'BORROWED'::character varying,
    start_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    renewal_count integer DEFAULT 0
);

CREATE TABLE public.notifications (
    id integer NOT NULL,
    user_id uuid,
    title character varying(255),
    message text,
    type character varying(50),
    reference_id integer,
    is_read boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;

CREATE TABLE public.otp_codes (
    id integer NOT NULL,
    user_id uuid,
    otp_code character varying(6) NOT NULL,
    is_used boolean DEFAULT false,
    expires_at timestamp without time zone DEFAULT (now() + '00:10:00'::interval) NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

CREATE SEQUENCE public.otp_codes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.otp_codes_id_seq OWNED BY public.otp_codes.id;

CREATE TABLE public.reserves (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    book_id uuid,
    "position" integer,
    status character varying(50) DEFAULT 'RESERVED'::character varying,
    reserved_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    priority_expires_at timestamp without time zone,
    start_date date,
    end_date date
);

CREATE TABLE public.settings (
    id integer NOT NULL,
    library_name character varying(255) DEFAULT 'Troy University Library'::character varying,
    fine_per_day numeric(10,2) DEFAULT 5.00,
    max_loan_days integer DEFAULT 14,
    maintenance_mode boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE SEQUENCE public.settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.settings_id_seq OWNED BY public.settings.id;

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    name character varying(255),
    role character varying(50) DEFAULT 'student'::character varying,
    student_id character varying(50),
    avatar text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE ONLY public.issue_reports ALTER COLUMN id SET DEFAULT nextval('public.issue_reports_id_seq'::regclass);

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);

ALTER TABLE ONLY public.otp_codes ALTER COLUMN id SET DEFAULT nextval('public.otp_codes_id_seq'::regclass);

ALTER TABLE ONLY public.settings ALTER COLUMN id SET DEFAULT nextval('public.settings_id_seq'::regclass);

ALTER TABLE ONLY public.books
    ADD CONSTRAINT books_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.issue_reports
    ADD CONSTRAINT issue_reports_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.loans
    ADD CONSTRAINT loans_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.otp_codes
    ADD CONSTRAINT otp_codes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.reserves
    ADD CONSTRAINT reserves_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_student_id_key UNIQUE (student_id);

ALTER TABLE ONLY public.issue_reports
    ADD CONSTRAINT issue_reports_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.loans
    ADD CONSTRAINT loans_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books(id);

ALTER TABLE ONLY public.loans
    ADD CONSTRAINT loans_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.otp_codes
    ADD CONSTRAINT otp_codes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.reserves
    ADD CONSTRAINT reserves_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books(id);

ALTER TABLE ONLY public.reserves
    ADD CONSTRAINT reserves_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


-- =============================================================
--  Starter data
-- =============================================================

-- Default library settings (the app reads the row with id = 1)
INSERT INTO public.settings (id, library_name, fine_per_day, max_loan_days, maintenance_mode)
VALUES (1, 'Troy University Library', 5.00, 14, false);
SELECT pg_catalog.setval('public.settings_id_seq', 1, true);

-- Starter admin account
--   Email:    admin@library.local
--   Password: Admin@123   <-- CHANGE THIS right after your first login!
INSERT INTO public.users (email, password, name, role)
VALUES ('admin@library.local', '$2b$10$3fgrqqGWd.mC35YteeE3xOAAI/GwZEgG8IR2s0C9zYrBqs7hmNwAW', 'Administrator', 'admin');
