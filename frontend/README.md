SalesDuo Frontend

Setup

1. Install dependencies: `npm install`.
2. Start the dev server: `npm start`.

By default the frontend talks to `http://localhost:4000`. Ensure the backend is running and CORS is allowed.

Custom backend URL

You can point the frontend to a different backend (for example the test server on port 4010) by setting the `REACT_APP_API_BASE` env var before starting the dev server:

```powershell
# Windows PowerShell
$env:REACT_APP_API_BASE = 'http://localhost:4010'
npm start
```

Or on Unix/macOS:

```bash
REACT_APP_API_BASE=http://localhost:4010 npm start
```
