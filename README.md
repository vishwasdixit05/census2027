# Ghar

Independent Census 2027 preparation worksheet. No government affiliation. The 40 topics follow https://toolninja.in/tools/census-2027-questions with original prompts in Hindi and English. Questions 36–39 ask if numbers are ready. Official filing is at https://se.census.gov.in/.

## Start locally

Use Node.js 24 from the unpacked folder. No packages or database are required.

    node server.mjs --init
    node server.mjs

Save the generated admin password privately on the first run. Initialization refuses to overwrite .env. Open http://127.0.0.1:3000/ or http://127.0.0.1:3000/admin for search. Use the exact hostname. Stop with Ctrl+C.

## Hosting

GitHub Pages can serve index.html alone as a local worksheet. It cannot run admin or sharing. For the full application run the server on a persistent single-host volume with an HTTPS reverse proxy to 127.0.0.1 port 3000. Set ORIGIN in .env to the exact public HTTPS origin without a trailing slash. Configure the proxy to overwrite X-Real-IP with the client IP and rate limit requests. Serve only through the Node process. Never expose the project folder or commit .env or private/. Keep the encryption key separate from backups. Verify the privacy notice, authorization and deletion process before inviting residents.

## Data

Refresh or closing the worksheet loses answers. Print to PDF before closing and protect that copy. No individual answers are uploaded. Optional sharing sends CN, CHN, size, number answered and consent, with a server timestamp. The operator is Vishwas Dixit, 9336463647. Unverified submissions can repeat. Encrypted files in private/ expire after 30 days, checked each minute while running and on startup. For early removal the operator must remove the corresponding file on the server. Session cookies expire after 30 minutes. .env holds the key, salt and password hash.
