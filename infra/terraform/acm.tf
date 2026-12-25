locals {
  https_enabled = var.domain_name != ""
}

resource "aws_acm_certificate" "main" {
  count             = local.https_enabled ? 1 : 0
  domain_name       = var.domain_name
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }

  tags = { Name = var.project }
}

resource "aws_acm_certificate_validation" "main" {
  count           = local.https_enabled ? 1 : 0
  certificate_arn = aws_acm_certificate.main[0].arn

  timeouts {
    create = "30m"
  }
}
