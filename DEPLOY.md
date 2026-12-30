# Deploying to Oracle Cloud (Always Free)

One server runs everything with Docker Compose (`docker-compose.yml`):

- **web**: Caddy. Serves the site, gets the HTTPS certificate on its own, and forwards `/api` to the API.
- **api**: FastAPI. Handles text chat, call tokens and messages.
- **agent**: the voice agent. It connects out to LiveKit Cloud, so it needs no open port.

The agent uses about 1 GB of memory, so use the free **Ampere A1 (ARM)** shape. The free AMD micro VM, with 1 GB, is too small.

## 1. Create the server (once)

1. Sign up at cloud.oracle.com and choose home region **India West (Mumbai)** or **India South (Hyderabad)**. This can't be changed later. The card is only used to verify you.
2. Go to **Compute → Instances → Create instance**:
   - Image: **Ubuntu 24.04**.
   - Shape: **Ampere → VM.Standard.A1.Flex**, 2 OCPU and 12 GB memory. You can use up to 4 OCPU and 24 GB for free.
     If you see "Out of capacity", try another availability domain, or try again later.
   - Networking: keep "Assign a public IPv4 address" turned on.
   - SSH keys: download the private key and keep it safe.
3. Note the instance's **public IP**.
4. Open the web ports. Go to **Instance → Subnet → Default security list → Add ingress rules**, source `0.0.0.0/0`:
   - TCP 80
   - TCP 443
   - UDP 443
5. Make the IP permanent (optional, recommended): **Networking → Reserved public IPs**, then attach it to the instance.

## 2. Point the domain at it (GoDaddy)

In GoDaddy, go to **My Products → dhruvsaini.in → DNS** and add or edit these records:

| Type  | Name | Value          | TTL    |
|-------|------|----------------|--------|
| A     | @    | the public IP  | 600    |
| CNAME | www  | @              | 1 hour |

Delete any other `A @` record, such as GoDaddy's "Parked" one. To check it, run `nslookup dhruvsaini.in`; it should show your IP. This can take from a few minutes up to an hour.

## 3. Set up the server (once)

```bash
ssh -i oracle-key.key ubuntu@<public IP>

# Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu && exit   # log in again after this

# Oracle's Ubuntu image blocks ports in its own firewall too. Open 80 and 443:
sudo iptables -I INPUT 6 -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -p tcp --dport 443 -j ACCEPT
sudo iptables -I INPUT 6 -p udp --dport 443 -j ACCEPT
sudo netfilter-persistent save

# The network shared with other projects on this server
docker network create edge

# The code
git clone https://github.com/dhruv4326/dhruv-portfolio.git portfolio
cd portfolio
cp .env.example .env
nano .env      # paste the keys, set DOMAIN=dhruvsaini.in, keep MAX_CALLS_PER_HOUR=5
chmod 600 .env
```

If the GitHub repo is private, `git clone` asks for a username and password. Use a GitHub personal access token as the password, with read-only access to this repo.

## 4. Start it

```bash
docker compose up -d --build
docker compose logs -f web     # wait for "certificate obtained successfully", then Ctrl+C
```

Open https://dhruvsaini.in. Check that a text question works and that a call starts.

## 5. Automatic deploys from GitHub

Every push to `main` runs `.github/workflows/deploy.yml`: the backend tests and the site build, then the server runs `deploy/deploy.sh`, which pulls `main`, rebuilds and checks that the site is healthy. If a test or build fails, the live site stays as it was.

GitHub connects with its own SSH key. To set it up:

1. Create it on your laptop: `ssh-keygen -t ed25519 -N "" -C github-actions-deploy -f github_deploy`
2. On the server, add the public key to `~/.ssh/authorized_keys` on one line, limited to deploying:
   `restrict,command="/home/ubuntu/portfolio/deploy/deploy.sh" <contents of github_deploy.pub>`
3. On GitHub, go to **Settings > Secrets and variables > Actions** and add a repository secret named `DEPLOY_KEY` with the contents of `github_deploy`, or its base64 on one line (`base64 -w0 github_deploy`), which is easier to paste.
4. For a new server, update the host key in `deploy.yml` with the first two fields of `/etc/ssh/ssh_host_ed25519_key.pub`.

Don't edit the code on the server: the deploy stops if it finds changes there. `.env` is not in Git, so it is still edited on the server.

To undo a bad change, run `git revert <commit>` on your laptop and push.

## Everyday commands (on the server, in ~/portfolio)

| What | Command |
|---|---|
| Ship new code | push to `main`; by hand: `bash deploy/deploy.sh` |
| Change the profile | edit `backend/app/profile.md` on your laptop and push |
| Change a key or limit | edit `.env`, then `docker compose up -d` |
| See logs | `docker compose logs -f api` (or `agent`, `web`) |
| Read visitor messages | `docker compose exec api python -m scripts.messages` |
| Restart everything | `docker compose restart` |

Only one agent should run against the LiveKit project. While the server is live, don't run `app.agent dev` on your laptop, or it may answer some calls.

Oracle can reclaim Always Free instances that stay almost idle for 7 days. Visitor traffic and the agent's connection usually keep it active. Upgrading the account to Pay As You Go removes that rule, and the free resources stay free.
