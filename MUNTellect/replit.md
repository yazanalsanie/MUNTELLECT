# Overview

This is a **Model United Nations (MUN) Resolution Management System** built for delegates, chairs, and administrators to submit, review, and manage resolution documents. The application provides a complete workflow for MUN conferences including committee management, resolution submission with document upload capabilities, real-time notifications via WebSocket, and role-based access control for different user types (delegates, chairs, and admins).

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React SPA** with TypeScript using Vite as the build tool
- **Component-based architecture** using shadcn/ui components built on Radix UI primitives
- **Tailwind CSS** for styling with a custom design system and CSS variables for theming
- **Client-side routing** with Wouter for navigation
- **State management** through React Query for server state and React Context for authentication
- **Real-time updates** via WebSocket connection for notifications

## Backend Architecture
- **Express.js server** with TypeScript providing REST API endpoints
- **Session-based authentication** using Passport.js with local strategy and PostgreSQL session store
- **Role-based authorization** with three user types: admin, chair, and delegate
- **File upload handling** with Multer for document processing and mammoth for Word document parsing
- **WebSocket server** for real-time notifications and updates
- **Modular route structure** with dedicated handlers for authentication, committees, and resolutions

## Data Storage Solutions
- **PostgreSQL database** hosted on Neon with connection pooling
- **Drizzle ORM** for type-safe database operations and schema management
- **Relational schema** with users, committees, and resolutions tables with proper foreign key relationships
- **Session storage** in PostgreSQL using connect-pg-simple for persistent login sessions

## Authentication and Authorization
- **Passport.js local strategy** with username/password authentication
- **Scrypt-based password hashing** with salt for secure credential storage
- **Express sessions** with PostgreSQL backing for scalable session management
- **Role-based access control** enforcing permissions at both route and UI component levels
- **Protected routes** with authentication middleware and redirect handling

# External Dependencies

## Core Framework Dependencies
- **React 18** with TypeScript for the frontend framework
- **Express.js** for the backend web server
- **Vite** for development server and build tooling
- **Node.js** runtime environment

## Database and ORM
- **PostgreSQL** database hosted on Neon serverless platform
- **Drizzle ORM** with PostgreSQL adapter for database operations
- **@neondatabase/serverless** for serverless PostgreSQL connections

## Authentication and Security
- **Passport.js** with local strategy for authentication
- **express-session** for session management
- **connect-pg-simple** for PostgreSQL session storage
- **Node.js crypto module** for password hashing with scrypt

## UI and Styling
- **Radix UI** component primitives for accessible UI components
- **Tailwind CSS** for utility-first styling
- **shadcn/ui** component library built on Radix UI
- **Lucide React** for consistent iconography

## File Processing and Communication
- **Multer** for handling multipart file uploads
- **Mammoth** for parsing Word documents to extract text content
- **WebSocket (ws)** for real-time bidirectional communication
- **React Query (@tanstack/react-query)** for server state management and caching

## Development and Build Tools
- **TypeScript** for static type checking across the entire stack
- **ESBuild** for fast server-side bundling
- **PostCSS** with Autoprefixer for CSS processing
- **Zod** for runtime type validation and schema parsing