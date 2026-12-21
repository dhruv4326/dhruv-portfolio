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

# The code
git clone https://github.com/dhruv4326/dhruv-portfolio.git
cd dhruv-portfolio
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

## Everyday commands (on the server, in ~/dhruv-portfolio)

| What | Command |
|---|---|
| Ship new code | `git pull && docker compose up -d --build` |
| Change the profile | edit `backend/app/profile.md`; no restart needed |
| Change a key or limit | edit `.env`, then `docker compose up -d` |
| See logs | `docker compose logs -f api` (or `agent`, `web`) |
| Read visitor messages | `docker compose exec api python -m scripts.messages` |
| Restart everything | `docker compose restart` |

Only one agent should run against the LiveKit project. While the server is live, don't run `app.agent dev` on your laptop, or it may answer some calls.

Oracle can reclaim Always Free instances that stay almost idle for 7 days. Visitor traffic and the agent's connection usually keep it active. Upgrading the account to Pay As You Go removes that rule, and the free resources stay free.
