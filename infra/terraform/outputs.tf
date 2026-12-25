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

output "ci_deploy_policy_json" {
  description = "Attach to the GitHub OIDC deploy role."
  value       = data.aws_iam_policy_document.ci_deploy.json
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
