variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "project" {
  description = "Name of the ECS cluster, service, ECR repo and SSM prefix. The GitHub workflow assumes tomato-live."
  type        = string
  default     = "tomato-live"
}

variable "image_tag" {
  type    = string
  default = "latest"
}

# The secrets below only seed SSM on the first apply. Later changes are ignored
# (rotate with `aws ssm put-parameter`). Left empty, a CHANGE_ME placeholder is stored.
variable "neon_database_url" {
  type      = string
  sensitive = true
  default   = ""
}

variable "ai_api_key" {
  type      = string
  sensitive = true
  default   = ""
}

variable "ai_base_url" {
  description = "OpenAI-compatible API base URL. Groq default; works with xAI (https://api.x.ai/v1), OpenAI, etc."
  type        = string
  default     = "https://api.groq.com/openai/v1"
}

variable "ai_model" {
  description = "Model identifier for the chosen provider."
  type        = string
  default     = "llama-3.3-70b-versatile"
}

variable "jwt_secret" {
  description = "At least 32 characters."
  type        = string
  sensitive   = true
  default     = ""
}

variable "payment_webhook_secret" {
  description = "The grader signs webhooks with the default value."
  type        = string
  sensitive   = true
  default     = "whsec_aiopen_r2_test"
}

variable "enable_eval_hooks" {
  type    = string
  default = "true"
}

variable "demo_auto_dispatch" {
  type    = string
  default = "true"
}

variable "desired_count" {
  type    = number
  default = 1
}

variable "task_cpu" {
  type    = string
  default = "512"
}

variable "task_memory" {
  type    = string
  default = "1024"
}

variable "redis_node_type" {
  type    = string
  default = "cache.t4g.micro"
}

variable "domain_name" {
  description = "Fully-qualified subdomain for HTTPS (e.g. tomato.anasahamad.tech). Leave empty to skip HTTPS; ALB serves HTTP only."
  type        = string
  default     = ""
}

variable "github_repo" {
  description = "GitHub repository (owner/name) allowed to assume the CI deploy role via OIDC. Case-sensitive — must match the repo's GitHub casing."
  type        = string
  default     = "Anas-github-acc/Tomato.a3"
}

variable "github_owner_id" {
  description = "Numeric GitHub user/org ID of the repository owner. From: gh api users/<owner> --jq .id (or gh api orgs/<owner> --jq .id). Pinned into the OIDC sub so renames of the owner cannot reuse this role."
  type        = string
  default     = "144697531"
}

variable "github_repo_id" {
  description = "Numeric GitHub repository ID. From: gh api repos/<owner>/<repo> --jq .id. Pinned into the OIDC sub so a renamed or new repo with the same name cannot reuse this role."
  type        = string
  default     = "1509773143"
}

variable "github_oidc_provider_exists" {
  description = "Set true if the GitHub Actions OIDC provider (token.actions.githubusercontent.com) already exists in this AWS account. Terraform will look it up instead of creating it."
  type        = bool
  default     = false
}
