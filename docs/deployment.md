# Deployment

The app runs as one arm64 container on ECS Fargate behind an ALB, with
ElastiCache Redis and Neon Postgres. Infrastructure lives in
[`deploy/terraform`](../deploy/terraform/README.md).

## Prerequisites

- AWS account and AWS CLI credentials that can create VPC, ECS, ECR, ELB, ElastiCache, IAM, SSM and CloudWatch resources
- Neon account
- xAI (Grok) or other OpenAI-compatible API key (for `/api/support/ask`)
- Terraform 1.6 or later, Docker with buildx, Go 1.23 and a C compiler

## From zero to a live `/healthz`

Follow steps 1 to 8 in the [Terraform README](../deploy/terraform/README.md#apply).
In short: `terraform apply`, put the secrets in SSM, run migrations, push the
image, force a new deployment, `curl /healthz`.

## CI/CD

- `.github/workflows/ci.yml` vets, migrates and tests on every push and pull request.
- `.github/workflows/deploy.yml` builds, pushes and redeploys on every push to `main`.

Create the deploy role once ([instructions](../deploy/terraform/README.md#github-actions-deploy-role-one-time)),
then set these under Settings, Secrets and variables, Actions:

| Secret | Value |
|---|---|
| `AWS_DEPLOY_ROLE_ARN` | `arn:aws:iam::ACCOUNT_ID:role/tomato-live-deploy` |
| `AWS_REGION` | `ap-south-1` |
| `ECR_REGISTRY` | `ACCOUNT_ID.dkr.ecr.ap-south-1.amazonaws.com` |

The workflow does **not** run migrations or `terraform apply`. When a push adds a
file under `migrations/`, run `go run ./cmd/server migrate up` against Neon
(README step 5) before merging. Deploy tasks fail until the infrastructure and
role exist.

## Secrets and configuration

| Setting | Where it lives | How to change |
|---|---|---|
| `DATABASE_URL`, `JWT_SECRET`, `AI_API_KEY`, `PAYMENT_WEBHOOK_SECRET` | SSM `/tomato-live/*` (SecureString) | `aws ssm put-parameter --overwrite`, then redeploy |
| `AI_BASE_URL`, `AI_MODEL` | SSM `/tomato-live/*` (String) | `aws ssm put-parameter --overwrite`, then redeploy |
| `REDIS_URL` | SSM, written by Terraform | Follows the ElastiCache endpoint |
| `ENABLE_EVAL_HOOKS`, size, task count, region | Terraform variables | `terraform apply` |
| Other app settings | Task environment in `ecs.tf`, else defaults in `internal/config` | Edit and `terraform apply` |

Terraform seeds the SSM secrets once and then ignores their values, so changing
the matching variable later has no effect. Running tasks read secrets only at
start, so redeploy after any change:

    aws ecs update-service --cluster tomato-live --service tomato-live --force-new-deployment

To set the AI key and switch provider or model:

    aws ssm put-parameter --overwrite --type SecureString \
      --name /tomato-live/AI_API_KEY --value 'xai-...'
    aws ssm put-parameter --overwrite --type String \
      --name /tomato-live/AI_MODEL --value 'grok-3'
    aws ssm put-parameter --overwrite --type String \
      --name /tomato-live/AI_BASE_URL --value 'https://api.x.ai/v1'

## Rotating the payment webhook secret

> **Warning:** keep `whsec_aiopen_r2_test` while the grader is testing. It signs
> its webhooks with that value, and any other value makes them all fail. The
> value is public, so anyone can forge payments until you rotate it.

After grading:

    aws ssm put-parameter --overwrite --type SecureString \
      --name /tomato-live/PAYMENT_WEBHOOK_SECRET --value "whsec_$(openssl rand -hex 24)"

Redeploy, and give the payment provider the new value. There is no overlap
window: events signed with the old secret are rejected once the new task is up.

`ENABLE_EVAL_HOOKS=true` also lets anyone create test users. Set
`enable_eval_hooks = "false"` or tear down once grading ends.

## Logs and troubleshooting

    aws logs tail /tomato-live --follow

| Symptom | Likely cause |
|---|---|
| `CannotPullContainerError` | No image pushed yet, or it was not built for `linux/arm64` |
| Task exits at boot with `config:` error | A secret is still `CHANGE_ME` or `JWT_SECRET` is under 32 characters |
| API returns errors about missing tables | Migrations not run |
| 503 from the ALB | No healthy task yet; check the service events |

## Teardown

    terraform -chdir=deploy/terraform destroy -var-file=terraform.tfvars

This removes the AWS resources, including pushed images. Delete the Neon project,
the `tomato-live-deploy` IAM role and the GitHub secrets by hand.

## Cost

About **$28-31 for 14 days** ($60-66 per month) with one task, one
`cache.t4g.micro` node and one ALB. See the
[breakdown](../deploy/terraform/README.md#cost).
