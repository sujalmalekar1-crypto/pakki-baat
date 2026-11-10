# Pakki Baat Frontend

React + Vite frontend for the Pakki Baat employment-agreement workflow.

## Run locally

```sh
npm install
npm run dev
```

The app uses in-memory mock responses by default. They let you exercise conversation creation, message entry, and agreement review without a running backend. Mock data resets when the page reloads.

## Connect to FastAPI

Copy `.env.example` to `.env.local`, then set:

```sh
VITE_API_MODE=real
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Restart the Vite server after changing environment values. Real mode calls the routes in `../docs/API_CONTRACT.md`. It uses same-origin credentials and does not send a participant role; the backend must identify the signed-in participant. The backend must allow the frontend origin if it runs on another port.