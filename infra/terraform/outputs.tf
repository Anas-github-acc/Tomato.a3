output "alb_dns_name" {
  value = aws_lb.main.dns_name
}

output "ecr_repository_url" {
  value = aws_ecr_repository.app.repository_url
}

output "redis_endpoint" {
  value = aws_elasticache_replication_group.main.primary_endpoint_address
}

output "log_group_name" {
  value = aws_cloudwatch_log_group.app.name
}

output "ci_deploy_role_arn" {
  description = "Set as the AWS_DEPLOY_ROLE_ARN secret in GitHub."
  value       = aws_iam_role.ci_deploy.arn
}

output "ecr_registry" {
  description = "Set as the ECR_REGISTRY secret in GitHub (no repo suffix)."
  value       = split("/", aws_ecr_repository.app.repository_url)[0]
}

output "aws_region" {
  description = "Set as the AWS_REGION secret in GitHub."
  value       = var.aws_region
}

output "acm_validation_records" {
  description = "Add these CNAME records to your DNS provider to validate the ACM certificate."
  value = local.https_enabled ? [
    for d in aws_acm_certificate.main[0].domain_validation_options : {
      name  = d.resource_record_name
      type  = d.resource_record_type
      value = d.resource_record_value
    }
  ] : []
}

output "https_cname_target" {
  description = "After cert validates, add: <domain_name> CNAME <this value> at your DNS provider."
  value       = local.https_enabled ? aws_lb.main.dns_name : ""
}
