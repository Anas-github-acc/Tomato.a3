# Terraform: Tomato Live on AWS

ECS Fargate (arm64) behind an ALB, one ElastiCache Redis node, Neon Postgres outside AWS.
Run every command from the repository root unless it starts with `cd`.

## Apply

1. Install Terraform 1.6 or later, the AWS CLI and Docker (with buildx).
2. `aws configure` and choose region `ap-south-1`.
3. Create a Neon project (Singapore or the nearest region) and copy its **direct**
   connection string (not the `-pooler` one), ending in `?sslmode=require`.
4. Create the infrastructure:

       cd deploy/terraform
       cp terraform.tfvars.example terraform.tfvars
       terraform init
       terraform apply -var-file=terraform.tfvars
       cd ../..

5. Store the secrets:

       export AWS_REGION=ap-south-1
       aws ssm put-parameter --overwrite --type SecureString \
         --name /tomato-live/DATABASE_URL --value 'postgres://USER:PASS@HOST/tomato?sslmode=require'
       aws ssm put-parameter --overwrite --type SecureString \
         --name /tomato-live/JWT_SECRET --value "$(openssl rand -hex 32)"
       aws ssm put-parameter --overwrite --type SecureString \
         --name /tomato-live/AI_API_KEY --value 'xai-...'

   `PAYMENT_WEBHOOK_SECRET` is already set to the grader's value.

   Then create the database schema (needs Go and a C compiler):

       DATABASE_URL='postgres://USER:PASS@HOST/tomato?sslmode=require' \
       JWT_SECRET="$(openssl rand -hex 32)" \
       go run ./cmd/server migrate up

6. Build and push the image:

       ECR=$(terraform -chdir=deploy/terraform output -raw ecr_repository_url)
       aws ecr get-login-password | docker login --username AWS --password-stdin "${ECR%/*}"
       docker buildx build --platform linux/arm64 --provenance=false -t "$ECR:latest" --push .

7. Start the new image:

       aws ecs update-service --cluster tomato-live --service tomato-live --force-new-deployment
       aws ecs wait services-stable --cluster tomato-live --services tomato-live

8. Verify:

       curl http://$(terraform -chdir=deploy/terraform output -raw alb_dns_name)/healthz

9. Teardown: `terraform -chdir=deploy/terraform destroy -var-file=terraform.tfvars`

Between steps 4 and 7 the service fails to start tasks because there is no image
yet. This is expected.

## GitHub Actions deploy role (one time)

1. Add the OIDC provider (skip if the account already has it):

       aws iam create-open-id-connect-provider \
         --url https://token.actions.githubusercontent.com \
         --client-id-list sts.amazonaws.com

2. Create the role. Replace `OWNER/REPO` and `ACCOUNT_ID`:

       cat > /tmp/trust.json <<'JSON'
       {
         "Version": "2012-10-17",
         "Statement": [{
           "Effect": "Allow",
           "Principal": {"Federated": "arn:aws:iam::ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com"},
           "Action": "sts:AssumeRoleWithWebIdentity",
           "Condition": {"StringEquals": {
             "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
             "token.actions.githubusercontent.com:sub": "repo:OWNER/REPO:ref:refs/heads/main"
           }}
         }]
       }
       JSON
       aws iam create-role --role-name tomato-live-deploy \
         --assume-role-policy-document file:///tmp/trust.json
       aws iam put-role-policy --role-name tomato-live-deploy --policy-name deploy \
         --policy-document "$(terraform -chdir=deploy/terraform output -raw ci_deploy_policy_json)"

3. Set the repository secrets listed in [docs/deployment.md](../../docs/deployment.md).

Keep the `sub` condition exact. A wildcard would let other branches, or pull
requests, assume the role in a public repository.

## HTTPS (needs your own domain)

Request an ACM certificate in the same region and validate it by DNS. Then add an
`aws_lb_listener` on port 443 (`protocol = "HTTPS"`, `certificate_arn`,
`ssl_policy = "ELBSecurityPolicy-TLS13-1-2-2021-06"`, forwarding to
`aws_lb_target_group.app`), allow 443 in `aws_security_group.alb`, and point a
CNAME at the ALB. Until then, tokens travel over plain HTTP.

## Shortcuts taken for a 14-day demo

| Choice | For production |
|---|---|
| Redis in public subnets, locked down by security group | Private subnets |
| `transit_encryption_enabled = false` | `true`, and use a `rediss://` URL |
| One Redis node, one task | Replica with failover, 2+ tasks |
| Local Terraform state (contains secrets, git-ignored) | Encrypted S3 backend |
| On-demand Fargate | Add `FARGATE_SPOT` to `capacity_providers` and use a capacity provider strategy instead of `launch_type` |

## Cost

Approximate `ap-south-1` list prices; check the AWS pricing pages before relying on them.

| Item | Per month | 14 days |
|---|---|---|
| Fargate arm64, 0.5 vCPU / 1 GiB | $15 | $7 |
| ALB (hours plus light LCU use) | $19 | $9 |
| ElastiCache `cache.t4g.micro` | $13 | $6 |
| Public IPv4 addresses (2 ALB, 1 task) | $11 | $5 |
| CloudWatch logs, ECR, data transfer | $2-8 | $1-4 |
| **Total** | **$60-66** | **$28-31** |

Neon (free tier) and AI API usage are billed separately.
