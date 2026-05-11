# Transaction Aggregation API

A production-grade RESTful API for aggregating customer financial transaction data from multiple sources, featuring comprehensive categorization and multi-dimensional analytics.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/Node-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3+-blue.svg)](https://www.typescriptlang.org/)
[![Docker](https://img.shields.io/badge/Docker-Supported-2496ED.svg)](https://www.docker.com/)

## Table of Contents

- [Features](#features)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Quick Start](#quick-start)
  - [Configuration](#configuration)
- [Core Documentation](#core-documentation)
  - [Base URL](#base-url)
  - [Authentication](#authentication)
  - [Rate Limiting](#rate-limiting)
  - [Pagination](#pagination)
  - [Response Format](#response-format)
  - [Error Handling](#error-handling)
- [API Reference](#api-reference)
  - [Health Check](#health-check)
  - [Authentication Endpoints](#authentication-endpoints)
  - [Transaction Endpoints](#transaction-endpoints)
  - [Aggregation Endpoints](#aggregation-endpoints)
- [Data Models](#data-models)
- [Security Features](#security-features)
- [Testing & Quality](#testing--quality)
- [Development & Contribution](#development--contribution)
  - [Project Structure](#project-structure)
  - [Local Development Setup](#local-development-setup)
- [Deployment](#deployment)
- [Support & Community](#support--community)
- [License](#license)

## Features

- **Core Financials:** Full CRUD operations for financial transactions.
- **Advanced Aggregation:** Multi-dimensional analytics with grouping by month, category, and source.
- **Smart Categorization:** Automatic categorization of transactions based on description and merchant data.
- **Authentication & Authorization:** Secure JWT-based authentication with bcrypt password hashing.
- **Security:** Production-ready security with Helmet, CORS, rate limiting, and comprehensive input validation.
- **Performance:** Gzip compression, efficient in-memory data structures, and pagination for optimized response times.
- **Developer Experience:** Full TypeScript support, integrated Winston logging with rotation, and Docker containerization.
- **Testing:** Unit and integration tests using Jest and Supertest.

## Getting Started

### Prerequisites

- **Node.js** 18+ and **npm** 9+
- **Docker & Docker Compose** (optional, for containerized deployment)

### Installation

1.  **Clone the repository**
    ```bash
    git clone <repository-url>
    cd transaction-aggregation-api
    ```

Install dependencies

```bash
npm install
Quick Start
Configure environment
```

```bash
cp .env.example .env
# Edit .env with your configuration
Run in development mode
```

```bash
npm run dev
The API will be available at http://localhost:3000.
```

# Configuration
All configuration is managed through environment variables. Create a .env file from the provided .env.example template.

Variable                  Description	                      Default
---------                 -----------                       --------
NODE_ENV                  Application environment	          development
PORT                      Server port	                      3000
JWT_SECRET                Secret key for signing JWTs       (must be changed)
JWT_EXPIRES_IN            JWT token expiration time         24h
JWT_REFRESH_EXPIRES_IN    Refresh token expiration time     7d
CORS_ORIGIN               Allowed CORS origin               *
RATE_LIMIT_WINDOW         Rate limit window in ms           900000 (15 min)
RATE_LIMIT_MAX            Max requests per window           100
LOG_LEVEL                 Winston logging level             info
LOG_FILE                  Log file path	                    logs/app.log

# Core Documentation

Base URL

http://localhost:3000/api/v1

## Authentication
The API uses JSON Web Tokens (JWT) for authentication.

Scheme: Bearer token.

Process:

Obtain a token via the /auth/login or /auth/register endpoints.
Include the token in the Authorization header for all protected routes: Authorization: Bearer <your_token>.
Demo Credentials:

Email: demo@example.com
Password: Demo@123

## Rate Limiting

Default Limit: 100 requests per IP address every 15 minutes.

Configuration: Adjustable via the RATE_LIMIT_MAX and RATE_LIMIT_WINDOW environment variables.

## Pagination

All endpoints that return lists of resources support pagination based on page and limit query parameters.

Parameters: page (default: 1), limit (default: 20).

Response: Pagination metadata is included in the metadata object of the response envelope.

Response Format
All successful and failed responses follow a consistent JSON structure.

Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful",
  "metadata": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "version": "1.0.0",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5
    }
  }
}
```

## Error Handling

Errors are returned in a standardized format, providing a descriptive message and, where appropriate, validation details.

Error Response

```json
{
  "success": false,
  "data": null,
  "message": "Validation failed",
  "metadata": {
    "timestamp": "2024-01-15T10:35:00.000Z",
    "version": "1.0.0",
    "errors": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  }
}
```

Common HTTP Status Codes:

200 OK: Request successful.

201 Created: Resource created successfully.

400 Bad Request: Invalid input or validation error.

401 Unauthorized: Missing or invalid authentication token.

404 Not Found: Resource not found.

429 Too Many Requests: Rate limit exceeded.

500 Internal Server Error: An unexpected server error.

# API Reference

Health Check
Get Service Health
GET /api/v1/health

Response: Returns the current service status, timestamp, and uptime.

Response Example:

```json
{
  "success": true,
  "data": {
    "status": "UP",
    "uptime": 12345
  },
  "message": "Service is healthy"
}
```

## Authentication Endpoints

### Register a New User
POST /api/v1/auth/register

Content-Type: application/json

Request Body:

```json
{
  "email": "user@example.com",
  "password": "Secure@123",
  "firstName": "John",
  "lastName": "Doe"
}
```

Status Code: 201 Created

### Login
POST /api/v1/auth/login

Content-Type: application/json

Request Body:

```json
{
  "email": "demo@example.com",
  "password": "Demo@123"
}
```

Success Response (200 OK): Contains access and refresh tokens.

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGci...",
    "refreshToken": "eyJhbGci..."
  },
  "message": "Login successful"
}
```

### Get User Profile

GET /api/v1/auth/profile

Authorization: Bearer <token>

Success Response (200 OK): Returns the authenticated user's profile details (excluding password).

## Transaction Endpoints

### Create a Transaction

POST /api/v1/transactions

Authorization: Bearer <token>

Content-Type: application/json

Request Body:

```json
{
  "amount": 150.00,
  "currency": "USD",
  "type": "debit",
  "description": "Grocery shopping at Walmart",
  "source": "bank"
}
```

Status Code: 201 Created

### List Transactions
GET /api/v1/transactions

Authorization: Bearer <token>

Query Parameters:
| Parameter | Type                | Description
| :---      | :---                | :---
| page      | integer             | Page number for pagination.
| limit     | integer             | Number of items per page.
| startDate | string (YYYY-MM-DD) | Filter transactions from this date.
| endDate   | string (YYYY-MM-DD) | Filter transactions until this date.
| type      | string              | Filter by transaction type (credit, debit).

Example Request: GET /api/v1/transactions?page=1&limit=20&startDate=2024-01-01&endDate=2024-12-31&type=debit

### Get Transaction by ID
GET /api/v1/transactions/:id

Authorization: Bearer <token>

Path Parameters: id (string) - The unique identifier of the transaction.

## Aggregation Endpoints

### Get Aggregated Data

GET /api/v1/aggregation

Authorization: Bearer <token>

Query Parameters:
| Parameter | Type                | Description
| :---      | :---                | :---
| startDate | string (YYYY-MM-DD) | Start date for the aggregation period.
| endDate   | string (YYYY-MM-DD) | End date for the aggregation period.
| groupBy   | string              | Dimension for aggregation (week, month, category).

### Get Monthly Summary

GET /api/v1/aggregation/summary

Authorization: Bearer <token>

Get Trends
GET /api/v1/aggregation/trends

Authorization: Bearer <token>

Query Parameters:
| Parameter | Type    | Description
| :---      | :---    | :---
| months    | integer | Number of past months to analyze for trends. Default is 6.

# Data Models

Transaction Object
Field       Type    Description
id	        string	Unique identifier for the transaction.
amount	    number	The monetary value of the transaction.
currency    string	ISO 4217 currency code (e.g., USD).
type        enum    credit or debit.
description	string	User-defined description of the transaction.
source      string	Origin of the transaction (bank, credit_card, mobile_money, investment).
category    string	Auto-categorized or user-assigned category (e.g., Groceries).
createdAt   string  (date-time)	Timestamp of when the transaction record was created.

Security Features
Feature	Description	Details
HTTP Security Headers	Critical security headers via Helmet.	CSP, XSS Protection, HSTS, NoSniff, and more.
Password Hashing	One-way hashing with bcryptjs.	Salt rounds: 12. Passwords are never returned in API responses.
Input Validation	Request-level sanitization and validation.	Uses express-validator for body and query parameters.
CORS	Configurable cross-origin resource sharing.	Manage allowed origins via the CORS_ORIGIN env variable.

# Testing & Quality
Run all tests:

```bash
npm test
Run tests with coverage report:
```

```bash
npm run test:coverage
Run tests in watch mode (for development):
```

```bash
npm run test:watch
Test Structure:
```

tests/unit/: Tests for individual services and utilities.

tests/integration/: End-to-end tests for API endpoints.

# Development & Contribution

## Project Structure

transaction-aggregation-api/
├── src/
│   ├── config/          # Application configuration
│   ├── controllers/     # Route handlers (request/response)
│   ├── middleware/       # Custom Express middleware
│   ├── routes/          # API route definitions
│   ├── services/        # Core business logic
│   ├── types/           # TypeScript type definitions
│   ├── utils/           # Shared utility functions
│   ├── validators/      # Input validation schemas
│   └── app.ts           # Application entry point
├── tests/
│   ├── unit/
│   └── integration/
├── .env.example         # Environment variable template
├── docker-compose.yml
├── Dockerfile
├── jest.config.js
├── package.json
└── tsconfig.json

# Local Development Setup

Follow the steps in Getting Started to install dependencies and configure environment variables.

The npm run dev command starts the server with hot-reloading for rapid development.

Use the Health Check endpoint to verify the server is running.

# Deployment

## Docker (Recommended)

Build and start the container:

```bash
docker-compose up --build -d
Ensure your production environment variables are set.
```

## Manual Deployment
Build the TypeScript application:

```bash
npm run build
Start the server with a process manager like PM2:
```

```bash
pm2 start dist/app.js --name transaction-api -i max
```

# Support & Community
Issue Tracker: Please report bugs or request features through the project's issue tracker.

Contributions: Pull requests are welcome. Please ensure your code adheres to the existing style and includes relevant tests.

# License
This project is licensed under the MIT License - see the LICENSE file for details.