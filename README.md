# Pakki Baat

Voice-first multilingual employment agreement assistant for Hindi and Marathi.

## Start the prototype

Install Docker Desktop, then from the repository root run:

```sh
docker compose up --build
```

Open **http://localhost:3000**. The React app is served on port 3000 and the FastAPI service on port 8000. Docker Compose builds and starts both services; no `.env` file or Google credentials are needed to display the app. The sample experience is available from the home screen. Real text translation and voice transcription need Google Cloud credentials; without them, the app stays available and explains that the provider is not configured when those actions are used.

To configure Google Cloud, copy `.env.example` to `.env`, set `GOOGLE_CLOUD_PROJECT`, and put the service-account JSON at `secrets/google-credentials.json`. Never commit the credential file. Then rebuild and start with `docker compose up --build`.

Stop the services with `Ctrl+C`. Use `docker compose down` to remove the containers.

## Local development

Start the API from `backend` with `uvicorn app.main:app --reload --port 8000`. In another terminal, start the UI from `frontend` with `npm install` and `npm run dev`. Copy `frontend/.env.example` to `frontend/.env.local` to select real API mode; its Vite proxy sends `/api` requests to the local backend.

The backend stores conversations in memory for this prototype. Development participant IDs are not production authentication.

## Create a live demo with Render

The root render.yaml deploys the React frontend and FastAPI backend together as one Docker web service. The main screen and sample or typed-statement flows work without Google Cloud credentials; live transcription and translation need them.

Create the service from the Render Blueprint using the free plan. Free web services sleep after 15 minutes without traffic and may take about a minute to wake. Free usage has monthly limits; check the current limits in Render before deploying.
