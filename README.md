# AI Chatbot

A full-stack AI-powered chatbot application built using Next.js,
Spring Boot, MongoDB and Ollama.

## Features

- AI-powered conversations using Llama 3.2
- Context-aware conversation memory
- User registration and login
- JWT-based authentication
- BCrypt password hashing
- User-specific chat history
- Persistent MongoDB storage
- Rename and delete conversations
- Markdown response formatting
- Syntax highlighting
- Copy code and AI responses
- Automatic chat scrolling
- Responsive dark-mode interface

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js, React, Tailwind CSS |
| Backend | Java, Spring Boot |
| Database | MongoDB |
| AI Model | Ollama - Llama 3.2 |
| Authentication | JWT, Spring Security, BCrypt |
| Version Control | Git, GitHub |

## Project Architecture

    User
      |
    Next.js Frontend
      |
    Spring Boot REST API
      |
      +-- MongoDB Database
      |
      +-- Ollama AI Model

## Prerequisites

- Java 21 or compatible newer version
- Node.js and npm
- MongoDB
- Ollama
- Git

## Installation and Setup

### 1. Download the AI model

```bash
ollama pull llama3.2
```

Ensure Ollama and MongoDB are running.

### 2. Configure JWT Secret

Run the following in PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Keep the JWT secret private. Generating a new secret invalidates
previously issued tokens.

### 3. Start the Backend

In the same PowerShell terminal:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Backend URL: http://localhost:8080

### 4. Start the Frontend

Open another terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:3000

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/test | Test backend connection |
| POST | /api/auth/signup | Register user |
| POST | /api/auth/login | Authenticate user |
| POST | /api/chat | Generate AI response |
| GET | /api/chat/history | Retrieve chat history |
| PUT | /api/chat/{chatId}/rename | Rename conversation |
| DELETE | /api/chat/{chatId} | Delete conversation |

Chat endpoints require a valid JWT bearer token.

## Security Features

- Password hashing using BCrypt
- JWT-based authentication
- Protected chat API endpoints
- User-specific data isolation
- Conversation ownership validation
- Environment-based JWT secret configuration

## Future Enhancements

- Streaming AI responses
- File uploads
- Voice interaction
- Multiple AI model selection
- Cloud deployment

## Project Status

Functional local MVP completed.

Production deployment and additional security hardening
are planned for future development.

