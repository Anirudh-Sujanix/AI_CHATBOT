# Local AI Chatbot

A private ChatGPT-style chatbot built with React, Django REST Framework, PostgreSQL, and a local Ollama model.

## Features

- Email/password signup and login
- Simple JWT access and refresh tokens
- Refresh-token rotation and logout blacklisting
- Multiple independent users
- Conversation creation, history, opening, and deletion
- PostgreSQL-backed chat and message storage
- Local AI responses from `llama3.2:1b`
- Responsive dark ChatGPT-like interface
- Per-user API authorization and chat ownership

## Architecture

```text
React (Vite)
    |
    | Axios + Bearer JWT
    v
Django REST Framework
    |             |
    | SQL        | Ollama HTTP API
    v             v
PostgreSQL     llama3.2:1b
```

## Technology Stack

- React 19, Vite, React Router, Axios
- Python 3.12, Django 5.2, Django REST Framework
- Simple JWT
- PostgreSQL
- Ollama

## Project Structure

```text
AI_CHATBOT/
  backend/
    accounts/       # Custom user model and authentication APIs
    chatbot/        # Chat and message models, APIs and Ollama service
    config/         # Django settings and root URLs
    manage.py
  frontend/
    src/
      context/      # Authentication state
      pages/        # Login, signup and chatbot pages
      services/     # Central Axios API client
```

## Prerequisites

- Python 3.12
- Node.js 26
- PostgreSQL on `localhost:5434`
- Ollama at `http://localhost:11434`

## Backend Setup

From the project folder:

```powershell
cd backend
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Create `backend/.env` and set at least:

```dotenv
DB_NAME=ai_chatbot_db
DB_USER=postgres
DB_PASSWORD=<your-local-postgres-password>
DB_HOST=localhost
DB_PORT=5434
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.2:1b
DJANGO_SECRET_KEY=<a-long-random-secret>
```

Create or verify the PostgreSQL database, then run migrations:

```powershell
python manage.py makemigrations accounts chatbot
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

## Ollama Setup

Confirm Ollama and the model are available:

```powershell
ollama pull llama3.2:1b
ollama list
```

The backend does not fall back to a cloud provider.

## Frontend Setup

Create `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api
```

Then run:

```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173`.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/signup/` | Create a user |
| POST | `/api/auth/login/` | Obtain access and refresh tokens |
| POST | `/api/auth/logout/` | Blacklist a refresh token |
| POST | `/api/auth/token/refresh/` | Rotate and refresh tokens |
| GET | `/api/chats/` | List the current user's chats |
| POST | `/api/chats/` | Create a chat |
| GET | `/api/chats/<id>/` | Open a chat |
| DELETE | `/api/chats/<id>/` | Delete a chat |
| GET | `/api/chats/<id>/messages/` | List messages |
| POST | `/api/chats/<id>/messages/` | Send a message and receive the AI response |

All chat endpoints require `Authorization: Bearer <access_token>`.

## Postman Examples

### Signup

```http
POST http://127.0.0.1:8000/api/auth/signup/
Content-Type: application/json
```

```json
{
  "email": "person@example.com",
  "first_name": "Person",
  "last_name": "Example",
  "password": "StrongPass123!",
  "confirm_password": "StrongPass123!"
}
```

### Login

```json
{
  "email": "person@example.com",
  "password": "StrongPass123!"
}
```

### Send a Message

```http
POST http://127.0.0.1:8000/api/chats/1/messages/
Authorization: Bearer <access-token>
Content-Type: application/json
```

```json
{"content": "Explain REST APIs"}
```

## Testing

```powershell
cd backend
python manage.py test accounts chatbot
python manage.py check
```

Frontend build:

```powershell
cd frontend
npm run build
```

## Troubleshooting

- **Cannot connect to PostgreSQL:** Confirm PostgreSQL is running and that port 5434 is reachable. Verify `backend/.env` password and database name.
- **Ollama connection refused:** Start Ollama, confirm `ollama list`, and verify `OLLAMA_HOST`.
- **Model not found:** Run `ollama pull llama3.2:1b`.
- **401 Unauthorized:** Login again or refresh the access token.
- **CORS error:** Add the frontend origin to `CORS_ALLOWED_ORIGINS`.
- **Migration state missing:** Run `python manage.py makemigrations accounts chatbot` followed by `python manage.py migrate`.
