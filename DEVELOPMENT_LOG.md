# Development Log

## Completed

- Inspected the existing Django and React scaffold.
- Confirmed Django system checks pass.
- Confirmed PostgreSQL port 5434 is reachable.
- Confirmed Ollama is reachable and `llama3.2:1b` is installed.
- Added environment-based Django, database, CORS, JWT, and Ollama configuration.
- Added a custom email-based user model.
- Added signup, login, logout, refresh, and token blacklisting.
- Added Chat and Message models with user ownership and database indexes.
- Added chat/message API endpoints.
- Added Ollama service integration with bounded context and error handling.
- Added backend authentication and ownership tests.
- Added React authentication pages and central Axios client.
- Added protected chat routes and responsive ChatGPT-like interface.
- Added README and beginner-friendly project documentation.

## Files Created or Changed

- `backend/config/settings.py`
- `backend/config/urls.py`
- `backend/accounts/models.py`
- `backend/accounts/serializers.py`
- `backend/accounts/views.py`
- `backend/accounts/urls.py`
- `backend/accounts/admin.py`
- `backend/accounts/tests.py`
- `backend/chatbot/models.py`
- `backend/chatbot/serializers.py`
- `backend/chatbot/views.py`
- `backend/chatbot/urls.py`
- `backend/chatbot/services.py`
- `backend/chatbot/admin.py`
- `backend/chatbot/tests.py`
- `backend/.env`
- `backend/.gitignore`
- `backend/requirements.txt`
- `frontend/.env`
- `frontend/.gitignore`
- `frontend/src/App.jsx`
- `frontend/src/main.jsx`
- `frontend/src/App.css`
- `frontend/src/index.css`
- `frontend/src/services/api.js`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/pages/Login.jsx`
- `frontend/src/pages/Signup.jsx`
- `frontend/src/pages/ChatPage.jsx`
- `README.md`
- `docs/PROJECT_EXPLANATION.md`

## Commands Executed

- `python manage.py check`
- `python manage.py makemigrations accounts chatbot`
- `python manage.py migrate`
- `python manage.py test accounts chatbot`
- `npm run build`
- `python manage.py runserver 127.0.0.1:8000`
- `npm run dev -- --host 127.0.0.1`

## Errors Encountered and Fixes

- Initial settings used SQLite: corrected to PostgreSQL environment configuration.
- Requirements file was UTF-16 encoded: replaced it with a normal UTF-8 pip requirements file.
- Authentication attempted Django `authenticate(email=...)`, but Django's default backend uses `username`: corrected login validation to look up the custom email user and verify the password hash directly.
- Chat URL needed both GET and POST on `/api/chats/<id>/messages/`: combined both methods in `MessageCreateView`.

## Verification

- Django system check passed.
- 4 backend tests passed.
- React production build passed.
- PostgreSQL migrations applied successfully.
- Ollama live test returned `live test passed`.
- Foreign-chat request returned 404.
- Refresh rotation and logout blacklisting were verified.
