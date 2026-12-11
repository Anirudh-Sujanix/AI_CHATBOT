# Project Explanation

## Beginner-Friendly Overview

This application has two main programs:

1. The React frontend is what the user sees and controls.
2. The Django backend validates requests, manages users and chats, talks to PostgreSQL, and asks Ollama for AI answers.

The browser never reads the PostgreSQL database directly. It calls Django HTTP APIs. This keeps security and database logic in the backend.

## File Responsibilities

### Backend

- `backend/config/settings.py`: Django configuration, PostgreSQL, CORS, JWT, and Ollama settings.
- `backend/config/urls.py`: Connects `/api/auth/` and `/api/` to application routes.
- `backend/accounts/models.py`: Defines the custom email-based user.
- `backend/accounts/serializers.py`: Validates signup/login and formats user data.
- `backend/accounts/views.py`: Implements signup, login, and logout.
- `backend/accounts/urls.py`: Authentication endpoint paths.
- `backend/chatbot/models.py`: Defines Chat and Message database tables.
- `backend/chatbot/serializers.py`: Converts database records to JSON.
- `backend/chatbot/views.py`: Enforces ownership and handles chat/message operations.
- `backend/chatbot/services.py`: Separates Ollama communication from API views.

### Frontend

- `frontend/src/services/api.js`: Central Axios client and JWT refresh interceptor.
- `frontend/src/context/AuthContext.jsx`: Stores the logged-in user and authentication state.
- `frontend/src/pages/Login.jsx`: Email/password login form.
- `frontend/src/pages/Signup.jsx`: Account creation form.
- `frontend/src/pages/ChatPage.jsx`: Chat sidebar, message list, composer, and logout UI.
- `frontend/src/App.jsx`: Route definitions and protected routes.

## Signup and Login

During signup, Django validates that passwords match and pass Django's password validators. It stores only a secure password hash, never the plain password. Email addresses are normalized and uniqueness is enforced.

During login, Django looks up the email and verifies the password hash. On success, Simple JWT creates an access token and refresh token. The React app stores both plus basic user information in browser storage.

## JWT Authentication

A JWT access token is short-lived and sent as `Authorization: Bearer <token>`. Django verifies it before returning private chat data. A refresh token obtains a new access token.

This project enables refresh-token rotation and blacklisting. A refresh token is single-use; when used, a replacement is issued and the old token is blacklisted. Logout blacklists the current refresh token.

Browser storage is convenient but can be read by JavaScript. This implementation does not claim it is fully secure. A production application should additionally use secure HTTP-only cookies, CSRF protections, and appropriate threat controls.

## React to Django Communication

The Axios client is configured with `VITE_API_BASE_URL`. Every authenticated request receives the access token from the browser. If Django returns 401, the client uses the refresh endpoint once. If refresh fails, it clears local session data and redirects to login.

## Django to PostgreSQL

Django models describe database tables. Migrations convert those model definitions into PostgreSQL tables. Views filter Chats by `chat.user == request.user`, preventing cross-user access. Deleting a chat cascades to its messages.

## Django to Ollama

`chatbot/services.py` creates an Ollama client and calls the configured model. The view builds recent message context from the current chat, sends it to Ollama, and saves the returned assistant text as a Message.

Recent history is limited to the latest 30 messages. This keeps requests useful and bounded. The service never sends messages from another chat or another user.

## Sending a Message

1. React POSTs to `/api/chats/<chat_id>/messages/`.
2. Axios attaches the JWT access token.
3. Django verifies the JWT and retrieves the chat only when it belongs to the user.
4. Django validates and saves the user Message.
5. Django loads the latest messages in chronological order.
6. Django asks Ollama for a response using only this chat's context.
7. Django saves the assistant Message.
8. Django returns the user message, assistant message, and chat metadata.
9. React inserts both messages and updates the sidebar.

## Loading Previous Chats

React requests `GET /api/chats/`. Django filters all chats by the authenticated user and orders by recent updates. Opening a chat requests `GET /api/chats/<id>/`, where Django again checks ownership and returns chronological messages.

## Multiple-User Isolation

Every Chat has a foreign key to its user. Every view for a chat starts by filtering by `id` and `request.user`. A foreign chat returns 404 instead of revealing that it exists.
