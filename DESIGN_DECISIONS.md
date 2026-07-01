# Design Decisions

This document records the major engineering decisions made during the development of the Real-Time Collaborative Task Board.

The purpose of this document is to show not only what was built, but why specific technical choices were made.

## Decision 1: Full-Stack Browser-Based Application

A browser-based interface was chosen because it makes the project immediately understandable and accessible to reviewers.

Instead of requiring users to run a command-line tool, reviewers can interact with the system visually.

## Decision 2: Java Spring Boot Backend

Java and Spring Boot were chosen for the backend because they support strong object-oriented design, layered architecture, REST APIs, database integration, and testing.

This fits the software engineering focus of the portfolio.

## Decision 3: React TypeScript Frontend

React with TypeScript was chosen for the frontend because it provides a structured way to build interactive user interfaces.

TypeScript adds static typing, which helps reduce mistakes as the frontend grows.

## Decision 4: PostgreSQL Database

PostgreSQL was chosen because the project needs reliable persistent storage for boards, columns, tasks, users, and activity history.

A relational database also allows the project to demonstrate database schema design and relationships.

## Decision 5: WebSockets for Real-Time Collaboration

WebSockets are planned for real-time board updates because they allow the server to push changes to connected clients.

This is more suitable for collaboration than making the frontend repeatedly ask the backend for updates.

## Decision 6: Step-by-Step Incremental Development

The project will be built in small phases.

This reduces complexity and makes it easier to test each part before adding the next feature.