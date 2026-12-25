resource "aws_cloudwatch_log_group" "app" {
  name              = "/${var.project}"
  retention_in_days = 7
}
