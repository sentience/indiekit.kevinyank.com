# Indiekit server for https://kevinyank.com

[Indiekit](https://getindiekit.com) runs on the Synology NAS in the **indiekit-git** Portainer stack. The stack tracks **docker-compose.yml** on **main** and pulls the Linux AMD64 app image from GHCR. The DSM reverse proxy serves [indiekit.kevinyank.com](https://indiekit.kevinyank.com) over HTTPS and forwards to port 7000 on the NAS.

## Release and deploy the app

1. Review and merge npm or Node base image updates from Dependabot. CI builds and smoke-tests the app and MongoDB using disposable data.
2. On **main**, Changesets compares **package.json**, **package-lock.json**, and **Dockerfile** with the last app version bump. Changes to any of these files, including base image digest updates, automatically queue a patch. Changesets opens the release PR ready for review. The release PR updates the app version, changelog, and Compose image tag together. For other image inputs such as **.indiekitrc.json**, add a changeset using `npm ci --prefix .changeset` and `.changeset/node_modules/.bin/changeset`.
3. Review the release PR and merge it when ready. The workflow needs GitHub's **Allow GitHub Actions to create and approve pull requests** setting. Use **Approve workflows to run** on the PR if prompted.
4. Wait for **Publish image** to succeed in CI on **main**. That job publishes the exact version referenced by Compose and records the digest. If the GHCR package requires authentication, select a registry credential with package read access in Portainer.
5. In Portainer, open **indiekit-git** and choose **Pull and redeploy**. Enable **Re-pull image and redeploy**, then select **Update**. Keep GitOps polling disabled. A poll can pick up the new Compose tag before GHCR publication finishes, or apply a MongoDB update before its backup is ready.

## Check the deployment

- In Portainer, confirm both containers are healthy, the app uses the intended GHCR tag and digest, and MongoDB mounts the external **indiekit-mongo-data** volume at **/data/db**.
- Open the public site. The home page should redirect to login. Check the signed-in view can read existing data and OAuth discovery returns HTTP 200 at **/.well-known/oauth-authorization-server**.
- Manage production values under the stack's **Environment variables**. Use **.env.sample** for the variable names. Keep production values outside Git and image builds. Validate Compose locally with `docker compose --env-file .env.sample config --quiet`.

## MongoDB maintenance and rollback

Dependabot checks the MongoDB 4.4 image separately. Review the MongoDB patch and merge it when ready, then use the same Portainer **Pull and redeploy** action. A MongoDB image update does not require an Indiekit image release. Back up the database before changing its image and verify the backup can be restored into a separate volume. Preserve **indiekit-mongo-data** through redeployments and recovery.

MongoDB 4.4 reached end of life on February 29, 2024. The NAS has an Intel Celeron J3455 without AVX, which MongoDB 5.0 and later require. Moving to a supported database version needs a separate migration on a compatible host. [MongoDB lifecycle](https://www.mongodb.com/legal/support-policy/lifecycles) · [MongoDB platform requirements](https://www.mongodb.com/docs/manual/administration/production-notes/)

For an app rollback, use a known-good Git release ref with the same compatible MongoDB image and external volume. Check both image references before redeploying. If database recovery is needed, retain the active volume and verify the restored backup in a separate volume before switching the stack to it.
