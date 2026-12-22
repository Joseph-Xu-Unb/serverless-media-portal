# Phase 1: setup and deployment

None of this has run on AWS yet. Deploy to a **test stage** first and leave `production` alone until
the checks at the end pass.

**Do not merge this into `master` yet.** `master` now deploys straight to production through GitHub
Actions (`.github/workflows/deploy.yml`). Do the steps below first. The deploy role in
`.github/aws/github-actions-deploy-role.yml` also lacks permissions this version needs, so the
workflow would fail until it is extended: creating and changing S3 buckets, the DynamoDB limits
table, CloudFront distributions, public keys and origin access control, the MediaConvert IAM role,
the EventBridge rule, and new API paths. Deploy the test stage from your own computer; the workflow
only covers production.

Deploy the final branch, `phase1-6-playback`. The earlier `phase1-*` branches show the work step by
step but lack the fixes made after review.

## 1. Settings in `backend/env.yml`

| Setting | For a test stage |
| --- | --- |
| `stage` | `test` (this creates separate, empty tables and buckets) |
| `cloudfrontPrivateKeyParameter` | `/serverless-media-portal/test/cloudfront-private-key` |
| `cloudfrontPublicKey` | your public key (step 2) |
| `frontendUrl` | the address of the test web app, without a trailing slash |
| `senderEmail` | an address verified in Amazon SES, or `""` |
| `ownerUsername` | your username |

## 2. Make the key that signs video links

```sh
openssl genrsa -out cf-private.pem 2048
openssl rsa -pubout -in cf-private.pem -out cf-public.pem
aws ssm put-parameter --region ca-central-1 --type SecureString \
  --name /serverless-media-portal/test/cloudfront-private-key --value file://cf-private.pem
rm cf-private.pem
```

Paste the whole of `cf-public.pem` under `cloudfrontPublicKey: |` in `env.yml`, indented two spaces.
Never commit or send the private key. To replace a key later, the CloudFront public key resource in
`serverless.yml` needs a new name; it can't be edited in place.

## 3. Email (Amazon SES, `ca-central-1`)

Verify the sender address or domain. A new SES account is in the *sandbox* and can only send to
addresses you have also verified, so request production access before inviting people. Without
email, verify members yourself on the Moderation page.

## 4. Deploy

```sh
cd backend && npm install && npx serverless deploy
```

Put the printed `apiGatewayUrl` in `frontend/.env`, then build and publish the front end.
`imageCloudfrontDomain` and `videoCloudfrontDomain` are no longer read by the front end.

On an existing site, **publish the new front end at the same time as the back end**: the old one
asks for unsigned links, which stop working.

## 5. Once, after the first deploy

- Log in, add your own admin user, and delete "Temporary Admin User" (its password is public).
- If videos were uploaded before this version: `npx serverless invoke -f convertExistingVideos`.
  They keep playing while they convert, and the originals are kept.

## 6. Check on a test stage

Use an iPhone, an Android phone and WeChat.

- [ ] An iPhone `.mov` (upright) uploads, converts, and plays on all three.
- [ ] A clip with no sound converts.
- [ ] A copied video address without its `?Expires=...` part is refused.
- [ ] A test member gets the email, posts, and cannot see your private videos.
- [ ] Their public video appears once converted; Hide on the Moderation page takes it down.
- [ ] A 51 MB file and a third video in one day are refused.
- [ ] Forwarding a public video in WeChat shows the cover.
- [ ] Double-tap, press-and-hold, the progress bar and swiping all behave.

## Good to know

- Video links last about four hours. A page left open longer needs a reload.
- The daily limit resets at midnight UTC (8 pm in New Brunswick in winter).
- New costs: MediaConvert per minute of video, and SES per email.
- Videos are Public or Private. Every Public video can be forwarded. Members' videos are not
  reviewed first: use reports, Hide and Block on the Moderation page.
- Back-end tests: `node --test backend/test/*.test.js` (no AWS account needed; the cover test also
  needs `ffmpeg`).
