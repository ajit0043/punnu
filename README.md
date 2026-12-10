# Project Hub Software

Project Hub is a hiring and delivery workspace. Applicant tracking (jobs, candidates, and a stage pipeline) sits next to project management (projects, owners, and tasks). The React web app, Flutter mobile app, and Django API share one login.

## Run everything with Docker

From this folder:

```bash
docker compose up --build
```

| Service | Address |
| --- | --- |
| Web app | http://localhost:8080 |
| API | http://localhost:8000/api/health/ |
| Django admin | http://localhost:8080/admin/ |
| Mobile web build | http://localhost:8081 |
| Postgres | localhost:5432 |

The first start builds the images, migrates the database, and loads demo data. Postgres data is kept in the `pgdata` volume. `docker compose down` stops the stack without deleting that data.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@atspmp.com | Admin@12345 |
| Recruiter | recruiter@atspmp.com | Recruiter@12345 |
| Manager | manager@atspmp.com | Manager@12345 |
| Member | member@atspmp.com | Member@12345 |

New registrations join as members. The admin account can also open Django admin.

## Mobile app on a device

The Docker service on port 8081 is the Flutter app compiled for the browser. To run the native app:

```bash
cd mobile
flutter pub get
flutter run --dart-define=API_BASE=http://localhost:8000/api
```

The login screen has an API address field.

- iOS simulator and desktop: `http://localhost:8000/api`
- Android emulator: `http://10.0.2.2:8000/api`
- A phone on the same Wi-Fi: `http://YOUR-COMPUTER-IP:8000/api`

The local API is HTTP so debug builds allow cleartext traffic. Use HTTPS before any real deployment, and replace `SECRET_KEY` in `docker-compose.yml`.

## Local development without Docker

API, using SQLite when `POSTGRES_HOST` is not set:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

Web app, with the API proxied from port 5173:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## API

Authenticated requests send `Authorization: Bearer <access>`.

- `POST /api/auth/login/` with `email` and `password`
- `POST /api/auth/refresh/` with `refresh`
- `POST /api/auth/register/`
- `GET /api/auth/me/`
- `GET /api/dashboard/`
- `GET/POST /api/jobs/`, `/api/candidates/`, `/api/applications/`, `/api/projects/`, `/api/tasks/`
- `GET/PATCH/DELETE` the same paths with an id
- `GET /api/meta/` for the choice lists
- `GET /api/users/` for assignment lists

Application stages are `applied`, `screening`, `interview`, `offer`, `hired`, and `rejected`.
