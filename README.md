# Indiekit server for https://kevinyank.com

[Indiekit](https://getindiekit.com) runs on the Synology NAS. The production stack uses **docker-compose.yml** from **main**, an Indiekit image published to GHCR for Linux AMD64, and the existing external **indiekit-mongo-data** volume.

## Releases and deployment

1. Update the package manifest and lockfile as needed, then install the release tooling with `npm ci --prefix .changeset` and add a changeset with `.changeset/node_modules/.bin/changeset`. CI smoke-tests the production Compose stack with disposable data.
2. Once the change is merged, the Changesets workflow maintains a draft release PR. It updates the package version, changelog and Compose image tag. The repository setting **Allow GitHub Actions to create and approve pull requests** must be enabled. Select **Approve workflows to run** on the release PR if GitHub requests it. Review the changes and merge when ready.
3. Wait for **Publish image** in the main-branch CI run. The workflow publishes the matching version to GHCR and records its digest. If GHCR keeps the package private, select a GHCR registry credential with package read access in Portainer.
4. In Portainer, open the **indiekit** stack and choose **Pull and redeploy**. Enable **Re-pull image and redeploy** and select **Update**. Keep GitOps polling disabled.

Dependabot checks the MongoDB 4.4 image line. MongoDB 4.4 reached end of life on February 29, 2024. The NAS has an Intel Celeron J3455 without AVX, which MongoDB 5.0 and later require. Moving to a supported database version needs a separate migration on a compatible host. [MongoDB lifecycle](https://www.mongodb.com/legal/support-policy/lifecycles) · [MongoDB platform requirements](https://www.mongodb.com/docs/manual/administration/production-notes/)

## First Portainer cutover

The first Changesets release publishes the existing Indiekit version as container release **1.0.1**. The cutover keeps the live MongoDB 4.4.29 image and feature compatibility version 4.4. DSM Web Station serves the existing domain and TLS certificate through a Docker Project portal whose generated nginx upstream is `http://127.0.0.1:7000`. Keep the Web Station portal and its DSM project registration in place during cutover, and preserve app port 7000 and MongoDB client port 27018.

1. Verify GHCR publication and pull access before scheduling downtime. In Portainer, prepare a **Repository** stack named **indiekit**, Git ref **refs/heads/main**, and Compose path **docker-compose.yml**. Copy the seven values from the existing NAS **.env** into the stack's **Environment variables**. Keep the values out of Git and diagnostics. Leave polling off.
2. Record the existing app and database checks, DSM portal configuration, image IDs and volume mounts. Retain **/volume1/NAS/sites/indiekit.kevinyank.com** and its original Compose file, configuration and **.env**. Preserve the running app and MongoDB images for rollback. The local app image contains a production **.env** and Git metadata. Keep any saved copy private.
3. Stop Indiekit first, then stop MongoDB cleanly. From the inspected Docker volume mountpoint, make a cold archive of **indiekit-mongo-data** in a restricted backup directory outside Git. Preserve numeric ownership and permissions. Record a SHA-256 checksum and verify the archive. The original Mongo image also mounts an empty anonymous **/data/configdb** volume. Recheck that it is empty before cutover.
4. Restore the archive into a separate disposable volume and start the exact pinned MongoDB image on an isolated network without published ports. Verify authenticated ping, version and feature compatibility version. Compare database and collection counts to the pre-cutover baseline without printing records. If backup or restore verification fails, restart the original services and defer cutover.
5. Once the restore has passed, remove only the two stopped legacy containers so Portainer can use their names and host ports. Deploy the prepared Git stack. Check that Web Station still routes to port 7000 after deployment and after a DSM nginx reload. If the Docker Project integration stops serving the hostname, roll back and plan a DSM-managed reverse proxy to the same upstream before retrying. Verify that **indiekit-mongo** mounts the existing external volume, is healthy, and still runs MongoDB 4.4.29 with FCV 4.4. Confirm **indiekit-app** uses the published image and becomes healthy. Check that the public root redirects to login, the login page and OAuth discovery return HTTP 200 over valid HTTPS, and an authenticated read-only view shows existing data. Verify an existing MongoDB client can connect on port 27018 if that access is used.

### Rollback

If the cutover fails, stop the Portainer app first and remove the failed stack while preserving **indiekit-mongo-data**. From the original Synology deployment directory, verify that **kyank/indiekit:latest** and **mongo:4** still point at the recorded image IDs. Start the original stack with `docker compose -p indiekit up -d --no-build --pull never`. Repeat the authenticated database and public app checks. Prefer restarting against the original volume, which retains any writes since cutover. If the volume itself needs recovery, retain it for reconciliation and recover the verified archive into a separate volume before switching over.

```sh
docker compose --env-file .env.sample config --quiet
```

Use the sample file for configuration validation and isolated smoke tests. Production credentials live in Portainer and the restricted legacy deployment directory.
