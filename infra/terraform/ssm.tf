locals {
  # Standard SSM parameters are free. Empty variables become CHANGE_ME, which the
  # app rejects at boot for DATABASE_URL and JWT_SECRET.
  secret_seeds = {
    DATABASE_URL           = var.neon_database_url
    JWT_SECRET             = var.jwt_secret
    AI_API_KEY             = var.ai_api_key
    PAYMENT_WEBHOOK_SECRET = var.payment_webhook_secret
  }
}

resource "aws_ssm_parameter" "secret" {
  # Keys are not sensitive; values are looked up separately so for_each accepts them.
  for_each = toset(["DATABASE_URL", "JWT_SECRET", "AI_API_KEY", "PAYMENT_WEBHOOK_SECRET"])

  name  = "/${var.project}/${each.key}"
  type  = "SecureString"
  value = local.secret_seeds[each.key] != "" ? local.secret_seeds[each.key] : "CHANGE_ME"

  lifecycle {
    ignore_changes = [value]
  }
}

# Not secrets, so plain String. Seeded once, then edited in SSM like the secrets.
resource "aws_ssm_parameter" "ai_setting" {
  for_each = {
    AI_BASE_URL = var.ai_base_url
    AI_MODEL    = var.ai_model
  }

  name  = "/${var.project}/${each.key}"
  type  = "String"
  value = each.value

  lifecycle {
    ignore_changes = [value]
  }
}

# Owned by Terraform, so it follows the ElastiCache endpoint.
resource "aws_ssm_parameter" "redis_url" {
  name  = "/${var.project}/REDIS_URL"
  type  = "SecureString"
  value = "redis://${aws_elasticache_replication_group.main.primary_endpoint_address}:6379/0"
}
