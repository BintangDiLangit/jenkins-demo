# test-jenkins-dew

Minimal project for testing a **Jenkins multibranch pipeline** that builds a Docker image and deploys to a single VPS (prod for `main`, dev for `dev`).

## Project layout

- **backend/** — Express API with `GET /` and `GET /health`, Dockerized.
- **deploy/** — Docker Compose files used on the VPS (`docker-compose.prod.yml`, `docker-compose.dev.yml`).
- **Jenkinsfile** — Multibranch pipeline: Checkout → Build Docker → Deploy Prod (main) / Deploy Dev (dev).

## Jenkins setup (existing Jenkins)

### 1. Create a Multibranch Pipeline job

1. In Jenkins: **New Item** → name (e.g. `test-jenkins-dew`) → **Multibranch Pipeline** → OK.
2. Under **Branch Sources** add your Git source (e.g. GitHub/GitLab), point to this repo.
3. Set **Credentials** for the repo if private (e.g. `git-credentials-id`).
4. Under **Branch Discovery**, choose “Discover all branches” or limit to “All branch names” / “Filter by name” (e.g. `main`, `dev`).
5. **Build Configuration**: “by Jenkinsfile” — use the repo’s `Jenkinsfile` (default).
6. Save.

### 2. Credentials to add in Jenkins

Create these credentials (Manage Jenkins → Credentials) and use the **exact IDs** below so the Jenkinsfile finds them:

| ID | Type | Description |
|----|------|-------------|
| `server-ssh-credentials-id` | SSH Username with private key | Private key used to SSH into the VPS. |
| `deployment-server-ip` | Secret text | VPS IP or hostname. |
| `deployment-server-user` | Secret text | SSH username on the VPS (e.g. `aira`). |

Optional: if your Git repo is private, add a credential for it and set **GIT_CREDENTIALS_ID** in the Jenkinsfile `environment` to that ID.

### 3. Environment variables in the Jenkinsfile

Default values are in the Jenkinsfile `environment` block:

- `DEPLOYMENT_PATH` — prod app directory on VPS (default: `/home/aira/www/test-jenkins-dew`).
- `DEPLOYMENT_PATH_DEV` — dev app directory on VPS (default: `/home/aira/www/test-jenkins-dew-dev`).

Change them in the Jenkinsfile if your paths differ.

## VPS preparation

On the server where you deploy:

1. **Docker** and **Docker Compose** (v2) installed.
2. **SSH access**: the key stored in `server-ssh-credentials-id` must be able to log in as the user in `deployment-server-user` (e.g. `aira`).
3. No need to create the deployment directories manually; the pipeline creates `DEPLOYMENT_PATH` and `DEPLOYMENT_PATH_DEV` and copies the image tarball and `docker-compose.yml` there.

## Pipeline behaviour

- **Every branch**: Checkout → Build backend Docker image → save as `backend-image-${BUILD_NUMBER}.tar.gz`.
- **Branch `main`**: Deploy to prod path: copy tarball + `deploy/docker-compose.prod.yml` as `docker-compose.yml`, `docker load`, `docker compose up -d`. Backend listens on host port **5001**.
- **Branch `dev`**: Deploy to dev path: same steps with `deploy/docker-compose.dev.yml`. Backend listens on host port **5002**.
- **Post** (always): Remove local tarballs and run `docker system prune -f` on the Jenkins agent.

## Local run (optional)

```bash
cd backend && npm install && npm start
# GET http://localhost:5001/ and http://localhost:5001/health
```

Docker:

```bash
docker build -t test-jenkins-dew-backend:local -f backend/Dockerfile ./backend
docker run -p 5001:5001 -e NODE_ENV=development test-jenkins-dew-backend:local
```
