create table account(id uuid primary key, email varchar(255) unique not null, name varchar(255) not null, hash varchar(255) not null, epoch bigint not null, created timestamptz default now());
create table profile(id uuid primary key references account on delete cascade, pdf bytea not null, source text not null, fields text not null, updated timestamptz default now());
create table practice(id uuid primary key, owner uuid not null references account on delete cascade, created timestamptz not null, finished timestamptz, role varchar(255) not null, mode varchar(255) not null, items text not null, revision bigint not null, score integer check(score between 0 and 100));
create index practice_history on practice(owner,created desc);
create table rating(id uuid primary key, session_id uuid unique not null references practice on delete cascade, helpful boolean not null);
